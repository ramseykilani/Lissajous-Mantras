"""Project real speech on A U M templates with normalized text held out.

All reference frames, including those from the other speech partition, are
out-of-fold. No body labels enter feature extraction, transforms or weights.
"""

from collections import Counter
from itertools import product
import json
import numpy as np
from acoustic_path import MAPS, project, energy, cepstral
from scoring import CACHE, dump, inputs, guides, classify
from speech_frames import FOLDER, METRICS
from sanskrit import PROBES

SPELLINGS = list(PROBES) + ["क्ष", "उ", "ऊ", "ओ"]
WINDOWS = {"whole": slice(None), "opening": slice(0, 9), "closing": slice(8, 17)}
SPLITS = ["scholar", "inTheWild"]
CONTROL = list("aAuUmiIon")


def load(slots):
    sections = []
    counts = Counter()
    for k in slots:
        p = FOLDER / f"{k}.npz"
        with np.load(p) as z:
            sections.append(dict(z))
        counts.update(json.loads(p.with_suffix(".json").read_text(encoding="utf8")))
    total = {k: np.concatenate([s[k] for s in sections]) for k in sections[0]}
    counts["texts"] = len(np.unique(total["group"]))
    counts["referenceTexts"] = len(np.unique(total["ref_group"]))
    return total, dict(counts)


def select(d):
    # Candidates remain separate even when a class has very little data.
    m = np.isin(d["phone"], SPELLINGS)
    use = {k: v[m] if not k.startswith("ref_") else v for k, v in d.items()}
    return use


def filters(d):
    a = d["agree"]
    return {
        "accepted": a,
        "available": np.ones(len(a), bool),
        "wordEnd": a & d["boundary"],
        "writtenM": a & (d["ending"] == "म्"),
        "writtenDot": a & (d["ending"] == "ं"),
    }


def average_groups(x, g):
    labels, i, n = np.unique(g, return_inverse=True, return_counts=True)
    z = np.zeros((len(labels), *x.shape[1:]))
    np.add.at(z, i, x)
    return z / n.reshape((len(n),) + (1,) * (x.ndim - 1))


def cells(d, mask):
    v = []
    for k in SPELLINGS:
        w = np.flatnonzero((d["phone"] == k) & mask)
        if not len(w):
            continue
        _, inverse, n = np.unique(
            d["group"][w], return_inverse=True, return_counts=True
        )
        v.append((k, w, (1 / n[inverse]) / len(n)))
    return v


def transform(x, dct):
    return cepstral(x) if dct else x.astype("f8")


def holdout(train, d, kind, coef, standard, abc, external):
    """One reference per scholar training fold. All other material is held out."""
    z = transform(d[kind][:, 1:-1], coef)
    obs = transform(d["ref_" + kind], coef)
    refs = transform(train["ref_" + kind], coef)
    q = np.empty((*z.shape[:-1], len(MAPS)))
    targets = np.empty((len(obs), len(MAPS)))
    for k in [-1] if external else range(5):
        if external:
            mask = ~np.isin(train["ref_group"], np.union1d(d["group"], d["ref_group"]))
            evaluate = np.ones(len(z), bool)
            check = np.ones(len(obs), bool)
        else:
            mask = train["ref_group"] % 5 != k
            evaluate = d["group"] % 5 == k
            check = d["ref_group"] % 5 == k
        ref = []
        for c in abc:
            learn = mask & (train["ref_phone"] == c)
            if not learn.any():
                raise ValueError("Empty anchor " + c)
            ref.append(average_groups(refs[learn], train["ref_group"][learn]))
        points = np.stack([np.median(v, axis=0) for v in ref])
        scale = np.maximum(np.concatenate(ref).std(axis=0), 1e-8) if standard else 1
        q[evaluate] = project(z[evaluate], points, scale)
        targets[check] = project(obs[check], points, scale)
    return q, targets


def summarize(d, h, guide, db=None):
    # Avoid materializing the full FFT for all scenarios simultaneously.
    p = np.concatenate(
        [
            energy(h[i : i + 96], db[i : i + 96] if db is not None else None)
            for i in range(0, len(h), 96)
        ]
    )
    out = {}
    for label, filt in filters(d).items():
        if not filt.any():
            continue
        groups = cells(d, filt)
        names = [key for key, _, _ in groups]
        targets = np.array([min(SPELLINGS.index(s), 5) for s in names])
        power = np.stack([w @ p[idx] for _, idx, w in groups])
        result = classify(power, guide)
        share = result["share"][np.arange(len(groups)), targets]
        # Every trajectory is clipped inside the 2.5% / 97.5% voice interval.
        passing = result["ok"] & (result["region"] == targets)
        # Neither a written open vowel with a nasal nor a substring Om is an
        # independent sixth data point without a pronunciation check.
        ok = [k for k, b in zip(names, passing) if b and k not in "उऊओ"]
        n = sum(c in names for c in PROBES[:5])
        out[label] = dict(
            five=sum(c in ok for c in PROBES[:5]) if n == 5 else None, success=ok
        )
        if label == "accepted":
            per_text = []
            for c, idx, w in groups:
                texts = d["group"][idx]
                width = np.ptp(h[idx], axis=1)
                per_text.append(
                    np.median([np.median(width[texts == t]) for t in np.unique(texts)])
                )
            out[label].update(
                labels=names,
                peak=result["top"],
                targetShare=[None if s in "उऊओ" else r for s, r in zip(names, share)],
                medianTextSpan=per_text,
                medianTokenSpan=[
                    np.median(np.ptp(h[idx], axis=1)) for _, idx, w in groups
                ],
                meanStart=[w @ h[idx, 0] for _, idx, w in groups],
                meanEnd=[w @ h[idx, -1] for _, idx, w in groups],
            )
    return out


def counts(d):
    r = {}
    for label, filt in filters(d).items():
        r[label] = {
            c: dict(tokens=len(idx), texts=len(np.unique(d["group"][idx])))
            for c, idx, w in cells(d, filt)
        }
    r["reference"] = {c: int(np.sum(d["ref_phone"] == c)) for c in CONTROL}
    return r


def models(train, d, guide, external):
    result = {}
    for kind, coef, std, abc in product(
        ["shape", "centered"],
        [False, True],
        [False, True],
        ["aum", "Aum", "aUm", "AUm"],
    ):
        h, check = holdout(train, d, kind, coef, std, abc, external)
        ref = np.stack(
            [
                np.median(
                    average_groups(
                        check[d["ref_phone"] == k], d["ref_group"][d["ref_phone"] == k]
                    ),
                    axis=0,
                )
                for k in CONTROL
            ]
        )
        for j, name in enumerate(MAPS):
            key = "/".join(
                [abc, kind, "dct" if coef else "full", "scaled" if std else "raw", name]
            )
            result[key] = detail = dict(anchors=ref[:, j], settings={})
            for window, span in WINDOWS.items():
                positions = h[:, span, j]
                for level in [False, True]:
                    k = window + ("/level" if level else "/unit")
                    db = d["metrics"][:, 1:-1, 0][:, span] if level else None
                    detail["settings"][k] = summarize(d, positions, guide, db)
        print("Axis", external, kind, coef, std, abc, flush=True)
    return result


def physical(d, reference):
    """Orientation of scalar measurements is fixed by the reference A-M pair only."""

    def measures(data):
        m = data["metrics"]
        ref = data["ref_metrics"]
        # An earlier apparently ordered contrast. Test the sign as reported,
        # and both offsets, without counting these estimates as physical data.
        bridge = json.loads((CACHE / "bridge.json").read_text(encoding="utf8"))
        W = np.array(bridge["regression"])

        def extra(z):
            w = (W[:, :, 1] - W[:, :, 0]).T
            return z @ w[:-1] + w[-1]

        return (
            np.concatenate([m, extra(data["centered"])], axis=-1),
            np.concatenate([ref, extra(data["ref_centered"])], axis=-1),
        )

    m, r = measures(d)
    _, s = measures(reference)

    def group(data, y):
        return np.stack(
            [
                np.median(
                    average_groups(
                        y[data["ref_phone"] == k],
                        data["ref_group"][data["ref_phone"] == k],
                    ),
                    axis=0,
                )
                for k in CONTROL
            ]
        )

    anchors = group(reference, s)
    observed = group(d, r)
    direction = np.sign(anchors[CONTROL.index("m")] - anchors[CONTROL.index("a")])
    out = dict(
        features=METRICS + ["proxyPooled", "proxyPhone"],
        reference=anchors,
        observed=observed,
        direction=direction,
        windows={},
    )
    for key, mask in filters(d).items():
        groups = cells(d, mask)
        result = out["windows"][key] = {}
        for c, idx, w in groups:
            result[c] = np.einsum("i,itd->td", w, m[idx])
    return out


def evaluate(out):
    agg = {}
    for label in SPLITS:
        table = out[label]["models"]
        result = {}
        for subset in ["accepted", "available", "wordEnd", "writtenM", "writtenDot"]:
            rows = [
                (key, s, q[subset])
                for key, series in table.items()
                for s, q in series["settings"].items()
                if subset in q and q[subset]["five"] is not None
            ]
            r = result[subset] = {}
            for step in ["all", *WINDOWS]:
                selected = [
                    (k, s, q) for k, s, q in rows if step == "all" or s.startswith(step)
                ]
                if not selected:
                    continue
                hits = np.array([q["five"] for _, _, q in selected])
                r[step] = dict(
                    n=len(hits),
                    histogram=np.bincount(hits, minlength=6),
                    maxFive=int(hits.max()),
                    countSix={
                        c: sum(
                            q["five"] == 5 and c in q["success"] for k, s, q in selected
                        )
                        if c in out[label]["counts"][subset]
                        else None
                        for c in ["श", "ष", "क्ष"]
                    },
                )
        good = np.array([q["anchors"] for q in table.values()])
        aum = np.array([[CONTROL.index(c) for c in key.split("/")[0]] for key in table])
        observed = good[np.arange(len(table))[:, None], aum]
        result["order"] = dict(
            n=len(table), ordered=np.all(np.diff(observed, axis=1) > 0, axis=1).sum()
        )
        print(label, result["accepted"], result["order"])
        agg[label] = result
    checks = {}
    for subset in ["accepted", "available", "wordEnd", "writtenM", "writtenDot"]:
        metrics = [out[split]["metrics"] for split in SPLITS]
        if not all(all(c in m["windows"][subset] for c in PROBES[:5]) for m in metrics):
            continue
        summaries = {}
        for abc in ["aum", "Aum", "aUm", "AUm"]:
            ids = [CONTROL.index(k) for k in abc]
            signs = np.sign(
                metrics[0]["reference"][ids[2]] - metrics[0]["reference"][ids[0]]
            )
            patterns = []
            anchor = []
            for m in metrics:
                arr = np.stack([m["windows"][subset][c] for c in PROBES[:5]])
                order = np.all(np.diff(arr, axis=0) * signs > 0, axis=0)
                valid = np.all(np.diff(m["observed"][ids], axis=0) * signs > 0, axis=0)
                patterns.append(order)
                anchor.append(valid)
            all_ok = patterns[0] & patterns[1]
            sums = all_ok & anchor[0] & anchor[1]
            summaries[abc] = dict(
                total=int(all_ok.size),
                within=[z.sum() for z in patterns],
                both=all_ok.sum(),
                bothWithAnchors=sums.sum(),
                passing=np.argwhere(sums),
            )
        checks[subset] = summaries
    print("Metrics", checks.get("accepted"))
    agg["metrics"] = checks
    return agg


def run(slots=range(5), store=True):
    guide = guides(inputs())["studio"]
    train, stat = load(slots)
    test, other = load([5])
    scholar, wild = map(select, [train, test])
    out = dict(
        refLabels=CONTROL,
        probes=SPELLINGS,
        sharedTexts=len(
            np.intersect1d(
                np.union1d(scholar["group"], scholar["ref_group"]),
                np.union1d(wild["group"], wild["ref_group"]),
            )
        ),
    )
    for key, data, info in [("scholar", scholar, stat), ("inTheWild", wild, other)]:
        print("Start", key, info, counts(data)["accepted"])
        out[key] = dict(
            info=info,
            counts=counts(data),
            metrics=physical(data, scholar),
            models=models(scholar, data, guide, key == "inTheWild"),
        )
    out["summary"] = evaluate(out)
    if store:
        dump("speech_axis.json", out)
    return out


if __name__ == "__main__":
    run()
