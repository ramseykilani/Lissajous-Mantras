"""Exploratory matched transitions and carryover using only derived sensor features."""

from collections import defaultdict
import numpy as np
from scoring import dump
from contact_stats import load, SHARDS, contrast, medians


CONS = set("ptkbdɡfsvzʃʒlmnjwʁɲŋ")
VOWELS = set("aeiouyœɛøɔə")


def concatenate(numbers):
    # Sentence numbers restart in each shard. Split each one before grouping.
    chunks = []
    for i in numbers:
        q = load([i])
        q["utt"] = i * 1000 + q["utt"]
        chunks.append(q)
    return {
        k: np.concatenate([p[k] for p in chunks])
        for k in chunks[0]
        if k not in ["count", "total"]
    }


def transitions(data):
    """Only unambiguous adjacent reciprocal events. Use utterance-centered log ratios."""
    rows = []
    symbols = data["phoneme"]
    prev = data["prev"]
    after = data["after"]
    ids = data["utt"]
    cuts = np.flatnonzero(np.r_[True, ids[1:] != ids[:-1], True])
    for a, b in zip(cuts, cuts[1:]):
        first, second = defaultdict(list), defaultdict(list)
        for j in range(a, b):
            first[symbols[j], after[j]].append(j)
            second[prev[j], symbols[j]].append(j)
        for (l, r), ix in first.items():
            adj = second[l, r]
            if len(ix) != 1 or len(adj) != 1 or ix[0] + 1 != adj[0]:
                continue
            i = ix[0]
            rows.append(
                (
                    data["speaker"][i],
                    l,
                    r,
                    data["ratio"][i, [0, 4], 0, 0],
                    data["ratio"][i + 1, [0, 4], 0, 0],
                )
            )
    return rows


def changes(pairs):
    out = {}
    for seq in [
        "am",
        "ma",
        "um",
        "mu",
        "au",
        "ua",
        "im",
        "mi",
        "an",
        "na",
        "al",
        "la",
        "av",
        "va",
        "aʁ",
        "ʁa",
        "aj",
        "ja",
        "aʃ",
        "ʃa",
    ]:
        obs = defaultdict(list)
        for sid, a, b, x, y in pairs:
            if a + b == seq:
                obs[sid].append(y - x)
        if not obs:
            continue
        d = np.array([np.median(row, axis=0) for row in obs.values()])
        out[seq] = dict(nPairs=sum(map(len, obs.values())), **contrast(d))
        print(
            seq,
            out[seq]["nPairs"],
            len(d),
            "phone",
            np.round(out[seq]["mean"][1], 2),
            np.round(out[seq]["bounds"][:, 1].T, 2).tolist(),
            flush=True,
        )
    return out


def conditioned(pairs):
    """Within each speaker and same following phone, test retained contrast.
    Use two disjoint groups of sentences for measurement and prediction.
    Results may be weakly identified if the denominator is near zero."""
    blocks = defaultdict(lambda: defaultdict(list))
    for speaker, c, v, x, y in pairs:
        if c in CONS and v in VOWELS | {"m"}:
            blocks[speaker, v][c].append(np.stack([x, y]))
    return {
        key: {c: np.median(obs, axis=0) for c, obs in d.items()}
        for key, d in blocks.items()
    }


def carryover(first, last, vowels):
    one, two = conditioned(first), conditioned(last)
    obs = defaultdict(list)
    nCells = 0
    for speaker, v in sorted(one.keys() & two.keys()):
        if v not in vowels:
            continue
        a, b = one[speaker, v], two[speaker, v]
        keys = sorted(a.keys() & b.keys())
        if len(keys) < 3:
            continue
        p, q = [np.array([d[c] for c in keys]) for d in (a, b)]
        p -= p.mean(axis=0, keepdims=True)
        q -= q.mean(axis=0, keepdims=True)
        # shape (statistic, timing, sensor).
        denom = np.sum(p[:, 0] * q[:, 0], axis=0)
        numer = np.sum(p[:, 0] * q[:, 1] + p[:, 1] * q[:, 0], axis=0) / 2
        following = np.sum(p[:, 1] * q[:, 1], axis=0)
        obs[speaker].append(np.stack([denom, numer, following]) / (len(keys) - 1))
        nCells += len(keys)
    if len(obs) < 3:
        return {"n": len(obs), "nCells": nCells}
    x = np.stack([np.mean(z, axis=0) for z in obs.values()])
    r = x.mean(axis=0)
    rng = np.random.default_rng(42)
    s = x[rng.integers(0, len(obs), (5000, len(obs)))].mean(axis=1)
    lo, hi = np.quantile(s, [0.025, 0.975], axis=0)
    ratio = r[1] / r[0]
    bounds = np.quantile(s[:, 1] / s[:, 0], [0.025, 0.975], axis=0)
    return dict(
        n=len(obs),
        nCells=nCells,
        statistics=r,
        lower=lo,
        upper=hi,
        beta=ratio,
        bounds=bounds,
        stable=lo[0] > 0,
    )


def midpoint(data):
    """The halfway prediction is independent of unknown intercept or gain in log units."""
    rows, counts = medians(data, "aum")
    a, u, m = rows.transpose(1, 0, 2, 3, 4, 5)[:, :, [0, 4], 0, 0]
    return {
        "n": len(a),
        "halfResidual": contrast(u - (a + m) / 2),
        "quotientOfMeans": (u - a).mean(axis=0) / (m - a).mean(axis=0),
    }


def run():
    data = concatenate(SHARDS)
    first = transitions(concatenate(SHARDS[:3]))
    last = transitions(concatenate(SHARDS[3:]))
    out = {
        "changes": changes(first + last),
        "midpoint": midpoint(data),
        "retention": {},
    }
    for name, targets in [("a", {"a"}), ("m", {"m"}), ("oral", VOWELS)]:
        r = carryover(first, last, targets)
        out["retention"][name] = r
        print(
            "Retention",
            name,
            r["n"],
            r["nCells"],
            np.round(r.get("beta", 0), 2),
            r.get("stable"),
        )
    print("Midpoint", out["midpoint"])
    dump("pairs.json", out)


if __name__ == "__main__":
    run()
