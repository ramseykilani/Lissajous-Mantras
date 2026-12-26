"""Stress-test the aperture result without changing the acoustic coordinate."""

from itertools import permutations
import numpy as np
from wall_stats import data, calibrate, reslice, location, NAMES, panels, RULES, WALL
from scoring import inputs, guides, classify, carrier, dump

# Hausdorff distances from Table 1 of Shi et al., Interspeech 2025 (pixels).
U, L, P, T, V, F = 1.913, 1.868, 1.664, 3.576, 2.436, 3.340
ERROR = np.hypot([U, L, P, P, V, F], [L, P, T, T, T, T])
GRID = np.linspace(0, 1, 1025)


def stress(d, f, subset, count=512):
    mask = np.isin(d["phone"], NAMES)
    if subset != "all":
        mask &= d["vowel"] == subset
    sp = d["speaker"][mask]
    names = d["phone"][mask]
    ids = []
    for s in np.unique(sp):
        cells = [np.flatnonzero((sp == s) & (names == k)) for k in NAMES]
        if all(len(v) for v in cells):
            ids.append(cells)
    if not ids:
        return {"n": 0}
    a = d["x"][mask][:, [0, 3, 8]]
    rng = np.random.default_rng(515)
    gap = a[:, :, 0, :] + f * ERROR * rng.uniform(-1, 1, (count, len(a), 3, 6))
    np.maximum(gap, 0, out=gap)
    delta = (gap[:, :, 0] + gap[:, :, 2]) / 2 - gap[:, :, 1]
    idx = delta.argmax(axis=-1)
    q = a[np.arange(len(a)), 1, 1, idx]
    tooth = a[:, 1, 1, 1]
    length = a[:, 1, 3, 0]
    per = []
    for cells in ids:
        shift = f * P * rng.uniform(-1, 1, (count, 1))
        per.append(
            [
                np.median(abs(q[:, v] - tooth[v] - shift / length[v]), axis=1)
                for v in cells
            ]
        )
    x = np.array(per).transpose(2, 0, 1)
    z = x.mean(axis=1)
    ok = np.diff(z, axis=1) > 0
    both = np.diff(x, axis=2) > 0
    return dict(
        n=len(ids),
        draws=count,
        mean=z.mean(axis=0),
        aggregateAdjacent=ok.mean(axis=0),
        aggregateFive=ok[:, :4].all(axis=1).mean(),
        aggregateSix=ok.all(axis=1).mean(),
        byPersonFive=both[:, :, :4].all(axis=2).mean(),
        byPersonSix=both.all(axis=2).mean(),
    )


def multisearch(all_models, n):
    # Scores share subjects. An exact count of attainable label permutations,
    # not a significance test on a sample of traditions.
    perm = list(permutations(range(n)))
    order = np.array(perm)
    x = np.array(all_models)[:, :n]
    outcome = np.all(np.diff(x[:, order], axis=2) > 0, axis=2)
    hit = outcome.sum(axis=0)
    return dict(
        models=len(x),
        labels=n,
        permutations=len(perm),
        attainable=(hit > 0).sum(),
        observed=hit[0],
        asOften=(hit >= hit[0]).sum(),
        maximum=hit.max(),
    )


def windows(d, guide):
    rows = {}
    for rule in RULES:
        z, _ = location(d, rule, 3)
        for label in [10, 25]:
            limits = []
            for s in np.unique(d["speaker"]):
                g = [(d["speaker"] == s) & (d["phone"] == c) for c in NAMES]
                if not all(q.any() for q in g):
                    continue
                limits.append(
                    [np.percentile(z[q], [label, 100 - label], axis=0) for q in g]
                )
            if not limits:
                continue
            lo, hi = np.stack(limits).mean(axis=0).transpose(1, 2, 0)
            for margin in [0, 0.025]:
                h = lo[..., None] + (hi - lo)[..., None] * (
                    0.5 - 0.5 * np.cos(np.pi * GRID)
                )
                h = margin + (1 - 2 * margin) * h
                w = np.sin(np.pi * GRID) ** 2 * 2 * np.sqrt(h * (1 - h))
                c = classify(carrier(h, w), guide)
                target = c["share"][:, np.arange(6), np.arange(6)]
                name = f"{rule}-p{label}-m{margin}"
                rows[name] = dict(
                    lo=h[..., 0],
                    hi=h[..., -1],
                    peak=c["top"],
                    fraction=target,
                    correct=c["ok"] & (c["region"] == np.arange(6)),
                )
    return rows


def run():
    from wall_stats import KEYS

    rows = [r for r in data() if len(r["times"])]
    lags, _ = calibrate(rows)
    g = guides(inputs())["studio"]
    out = {"axes": WALL, "noise": {}, "windows": {}, "repeats": {}}
    variants = []
    for clock in KEYS:
        d = reslice(rows, lags, clock)
        if clock in ("recorded", "calibrated"):
            for context in ["all", "AA"]:
                label = clock + "-" + context
                out["noise"][label] = {}
                a = {
                    k: v if context == "all" else v[d["vowel"] == context]
                    for k, v in d.items()
                }
                for f in [0, 0.125, 0.25, 0.5, 1.0]:
                    r = stress(d, f, context, 1 if not f else 512)
                    out["noise"][label][str(f)] = r
                    print(
                        label,
                        f,
                        r.get("n"),
                        r.get("aggregateFive"),
                        r.get("aggregateSix"),
                        flush=True,
                    )
                z, _ = location(a, "absolute", 3)
                people = []
                for s in np.unique(a["speaker"]):
                    ix = [
                        [
                            (a["speaker"] == s) & (a["phone"] == k) & (a["repeat"] == j)
                            for k in NAMES
                        ]
                        for j in [1, 2]
                    ]
                    if not all(p.any() for row in ix for p in row):
                        continue
                    people.append([[np.median(z[p, 0]) for p in row] for row in ix])
                x = np.array(people)
                if len(x):
                    ok = np.diff(x, axis=-1) > 0
                    out["repeats"][label] = dict(
                        n=len(x),
                        sameFive=ok[:, :, :4].all(axis=(1, 2)).sum(),
                        sameSix=ok.all(axis=(1, 2)).sum(),
                        adjacent=ok.all(axis=1).sum(axis=0),
                    )
                out["windows"][label] = windows(a, g)
        for rule in RULES:
            for t in [2, 3, 4]:
                z, _ = location(d, rule, t)
                q = panels(d, z, NAMES)
                if len(q):
                    variants.extend(q.mean(axis=0).T)
    out["permutations"] = {str(k): multisearch(variants, k) for k in [5, 6]}
    print(out["permutations"], out["repeats"])
    dump("stress.json", out)


if __name__ == "__main__":
    run()
