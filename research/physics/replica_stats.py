"""Validate vibration contrasts on the designated independent speakers."""

from collections import defaultdict
import json
import numpy as np
from replication import FOLDER, VALIDATION, HZ
from contact_stats import contrast, load, SHARDS
from bridge import predict, score
from scoring import CACHE, dump


def combine(files):
    parts = []
    for i in files:
        with np.load(FOLDER / f"validation-{i:02}.npz") as saved:
            parts.append(dict(saved))
    out = {
        k: np.concatenate([p[k] for p in parts])
        for k in parts[0]
        if k not in {"count", "total"}
    }
    out["count"] = sum(int(p["count"]) for p in parts)
    out["total"] = sum(int(p["total"]) for p in parts)
    # Recenter independently of which conditions have active frequency bins.
    q = out["narrow"].copy()
    cuts = np.flatnonzero(np.r_[True, np.diff(out["utt"]) != 0, True])
    for a, b in zip(cuts, cuts[1:]):
        q[a:b] -= np.median(q[a:b], axis=0, keepdims=True)
    out["centered"] = q
    return out


def summarize(x, order="aum"):
    x = np.array(x)
    if len(x) < 2:
        return {"n": len(x)}
    result = dict(
        n=len(x),
        means=x.mean(axis=0),
        ordered=(np.diff(x, axis=1) > 0).all(axis=1).sum(axis=0),
        differences={},
    )
    for j in range(len(order) - 1):
        for k in range(j + 1, len(order)):
            result["differences"][order[k] + "-" + order[j]] = contrast(
                x[:, k] - x[:, j]
            )
    if order == "aum":
        result["halfResidual"] = contrast(x[:, 1] - (x[:, 0] + x[:, 2]) / 2)
    return result


def matched(d, order, y):
    rows = []
    total = np.zeros(len(order), int)
    for sid in np.unique(d["speaker"]):
        groups = [(d["speaker"] == sid) & (d["phone"] == c) for c in order]
        n = [g.sum() for g in groups]
        if min(n) < 3:
            continue
        total += n
        rows.append([np.median(y[g], axis=0) for g in groups])
    return dict(counts=total, **summarize(rows, order))


def narrow(d, cut=20, minimum=3, center=True, order="aum"):
    # Within an exact Fourier frequency and speaker, compare phone medians.
    y = d["centered" if center else "narrow"]
    out = []
    for j in range(2):
        if cut is None:
            active = np.ones_like(d["relative"][:, j], dtype=bool)
        else:
            active = (d["relative"][:, j] >= -cut) & (d["level"][:, j, None] >= -35)
        spans = []
        rows = []
        bands = [[] for _ in range(3)]
        for sid in np.unique(d["speaker"]):
            mask = d["speaker"] == sid
            grouped = [np.flatnonzero(mask & (d["phone"] == c)) for c in order]
            if min(map(len, grouped)) < 3:
                continue
            support = np.array([active[ix].sum(axis=0) for ix in grouped])
            eligible = support.min(axis=0) >= minimum
            if not eligible.any():
                continue
            spans.append(eligible.sum())
            cells = []
            for ix in grouped:
                v = np.where(
                    active[ix][:, eligible, None], y[ix, j][:, eligible], np.nan
                )
                cells.append(np.nanmedian(v, axis=0))
            cells = np.stack(cells)
            rows.append(cells.mean(axis=1))
            for arr, subset in zip(
                bands, [HZ <= 300, (HZ > 300) & (HZ <= 600), HZ > 600]
            ):
                has = subset[eligible]
                if has.any():
                    arr.append(cells[:, has].mean(axis=1))
        out.append(
            dict(
                coverage=np.percentile(spans, [0, 50, 100]) if spans else [],
                all=summarize(rows, order),
                bands=[summarize(z, order) for z in bands],
            )
        )
    return out


def adjacent(d):
    ix = np.flatnonzero((np.diff(d["offset"]) == 1) & (np.diff(d["utt"]) == 0))
    assert (d["after"][ix] == d["phone"][ix + 1]).all()
    out = {}
    for seq in ["am", "ma", "om", "im", "an", "um", "au", "ua", "mu", "mi", "mo", "na"]:
        selected = ix[(d["phone"][ix] == seq[0]) & (d["after"][ix] == seq[1])]
        r = defaultdict(list)
        for i in selected:
            r[d["speaker"][i]].append(d["ratio"][i + 1, :, :2] - d["ratio"][i, :, :2])
        delta = np.array([np.median(v, axis=0) for v in r.values()])
        out[seq] = dict(
            n=len(r),
            events=len(selected),
            contrast=contrast(delta) if len(delta) > 1 else None,
        )
    return out


def count_sequences(d):
    mask = d["phone"] == "a"
    return {
        k: int((mask & (d["prev"] == k[0]) & (d["after"] == k[2])).sum())
        for k in ["lam", "vam", "ʁam", "jam", "ʃam"]
    }


def run():
    old = load(SHARDS)
    d = combine(VALIDATION)
    speakers = np.unique(d["speaker"])
    overlap = len(set(speakers) & set(old["speaker"]))
    if overlap:
        raise ValueError("Expected independent speakers")
    out = dict(
        sentences=d["count"],
        accepted=len(d["speaker"]),
        symbols=d["total"],
        speakers=len(speakers),
        overlap=overlap,
        pairs=adjacent(d),
        triples=count_sequences(d),
        narrow={},
        wide={},
        timing=["pooled", "phone"],
        sensors=["forehead", "temple"],
    )
    for order in ["aum", "lvj", "lvʁjʃ"]:
        out["wide"][order] = matched(d, order, d["ratio"][:, :, :2])
    for key, cut, n, center in [
        ("nominal", 20, 3, True),
        ("strict", 10, 3, True),
        ("loose", 30, 3, True),
        ("one", 20, 1, True),
        ("all", None, 3, True),
        ("noCenter", 20, 3, False),
    ]:
        out["narrow"][key] = narrow(d, cut, n, center)
    coef = np.array(
        json.loads((CACHE / "bridge.json").read_text(encoding="utf8"))["regression"]
    )
    pred = np.stack(
        [predict(w, d["predictors"][:, j]) for j, w in enumerate(coef)], axis=1
    )
    out["predictions"] = {
        "aum": matched(d, "aum", pred[:, :, :2]),
        "scores": [score(d["ratio"][:, j], pred[:, j]) for j in range(2)],
    }
    for key, a in [
        ("broad", out["wide"]["aum"]),
        *[(k, z[1]["all"]) for k, z in out["narrow"].items()],
    ]:
        print(key, a["n"], "ordered", a["ordered"])
        for seq, t in a["differences"].items():
            print(seq, np.round(t["mean"], 2), np.round(t["bounds"], 2), flush=True)
    print("Tested", len(speakers), d["count"], len(d["phone"]), out["triples"])
    dump("replication.json", out)


if __name__ == "__main__":
    run()
