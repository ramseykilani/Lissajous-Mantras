"""Speaker-level contrasts. No recording or utterance transcripts in the outputs."""

from itertools import combinations
import numpy as np
from scoring import dump
from contacts import FOLDER, SHARDS, WINDOWS, BANDS

CHANNELS = ["forehead", "temple"]
TIMING = ["pooled", "zero", "early", "late", "phone"]
SEED = 1375


def load(shards):
    chunks = []
    for i in shards:
        with np.load(FOLDER / f"test-{i:02}.npz") as data:
            chunks.append(dict(data))
    cols = {
        k: np.concatenate([s[k] for s in chunks])
        for k in ["speaker", "utt", "phoneme", "prev", "after", "ratio", "confidence"]
    }
    cols["count"] = sum(int(s["count"]) for s in chunks)
    cols["total"] = sum(int(s["total"]) for s in chunks)
    return cols


def contrast(delta):
    """Mean of speaker differences in dB and a speaker bootstrap interval."""
    n = len(delta)
    if not n:
        return None
    rng = np.random.default_rng(SEED)
    ix = rng.integers(0, n, size=(5000, n))
    draws = delta[ix].mean(axis=1)
    return dict(
        n=n,
        mean=delta.mean(axis=0),
        median=np.median(delta, axis=0),
        positive=(delta > 0).sum(axis=0),
        bounds=np.quantile(draws, [0.025, 0.975], axis=0),
    )


def medians(data, order, minimum=3):
    counts = []
    rows = []
    for speaker in np.unique(data["speaker"]):
        vals = []
        sizes = []
        for phone in order:
            i = (data["speaker"] == speaker) & (data["phoneme"] == phone)
            if i.sum() < minimum:
                break
            vals.append(np.median(data["ratio"][i], axis=0))
            sizes.append(i.sum())
        if len(vals) == len(order):
            counts.append(sizes)
            rows.append(vals)
    return np.asarray(rows), np.asarray(counts)


def compare(data, order):
    obs, n = medians(data, order)
    if len(obs) < 2:
        return {"speakers": len(obs)}
    out = dict(
        speakers=len(obs),
        counts=n.sum(axis=0),
        means=obs.mean(axis=0),
        ordered=np.all(np.diff(obs, axis=1) > 0, axis=1).sum(axis=0),
        contrasts={},
    )
    for a, b in combinations(range(len(order)), 2):
        out["contrasts"][order[b] + "-" + order[a]] = contrast(obs[:, b] - obs[:, a])
    return out


def select(result, timing, window, band, channel):
    """Take one sensor comparison across speakers and phones."""
    i = (timing, window, band, channel)
    contrasts = {}
    for k, r in result["contrasts"].items():
        contrasts[k] = {
            col: (value if col == "n" else value[(...,) + i])
            for col, value in r.items()
        }
    return dict(
        speakers=result["speakers"],
        counts=result["counts"],
        means=result["means"][(...,) + i],
        ordered=result["ordered"][i],
        contrasts=contrasts,
    )


def preceding(data, phone, minimum=3):
    # All within-speaker same-symbol comparisons supported by >=3 events per condition.
    q = data["phoneme"] == phone
    prev = data["prev"]
    keys = sorted(set(prev[q]) - {"|", "̃", "<unk>"})
    by = {}
    for a, b in combinations(keys, 2):
        deltas = []
        for sid in np.unique(data["speaker"]):
            mask = q & (data["speaker"] == sid)
            v = mask & (prev == a)
            w = mask & (prev == b)
            if min(v.sum(), w.sum()) < minimum:
                continue
            r = data["ratio"][:, [0, 4], 0, 0, :]
            deltas.append(np.median(r[w], axis=0) - np.median(r[v], axis=0))
        if len(deltas) >= 3:
            by[b + "-" + a] = contrast(np.array(deltas))
    return dict(by=by, counts={c: int((q & (prev == c)).sum()) for c in keys})


def report(data):
    out = {
        "speakers": len(set(data["speaker"])),
        "sentences": data["count"],
        "symbols": data["total"],
        "accepted": len(data["phoneme"]),
        "phones": {},
        "predecessors": {k: preceding(data, k) for k in ["a", "m"]},
    }
    for order in ["aum", "aium", "lvj", "lvʁjʃ"]:
        r = compare(data, order)
        if r["speakers"] < 2:
            out["phones"][order] = r
            continue
        info = {
            ch: {TIMING[t]: select(r, t, 0, 0, c) for t in [0, 4]}
            for c, ch in enumerate(CHANNELS)
        }
        info["sensitivity"] = r
        out["phones"][order] = info
        if order in ["aum", "lvʁjʃ"]:
            for ch in CHANNELS:
                for t in ["pooled", "phone"]:
                    b = info[ch][t]
                    print(
                        order,
                        ch,
                        t,
                        b["speakers"],
                        b["counts"],
                        "means",
                        np.round(b["means"], 2),
                        "ordered",
                        b["ordered"],
                        flush=True,
                    )
                    if order == "aum":
                        for k, delta in b["contrasts"].items():
                            print(
                                " ",
                                k,
                                round(float(delta["mean"]), 2),
                                np.round(delta["bounds"], 2),
                                "positive",
                                delta["positive"],
                            )
    return out


def run():
    out = {"axes": [TIMING, WINDOWS, BANDS, CHANNELS], "sections": {}}
    halves = []
    for name, shards in [
        ("first", SHARDS[:3]),
        ("last", SHARDS[3:]),
        ("pooled", SHARDS),
    ]:
        print(name, flush=True)
        data = load(shards)
        halves.append(set(data["speaker"]))
        out["sections"][name] = report(data)
        print(
            "Predecessor pairs with >=3 speakers",
            [
                (k, len(v["by"]))
                for k, v in out["sections"][name]["predecessors"].items()
            ],
        )
    out["commonSpeakers"] = len(halves[0] & halves[1])
    print("Speakers in both sections", out["commonSpeakers"])
    dump("contacts.json", out)
    return out


if __name__ == "__main__":
    run()
