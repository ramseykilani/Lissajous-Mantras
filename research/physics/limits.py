"""How much agreement is possible even if we can move *all* the boundaries?

These are deliberately answer-aware upper bounds. No fitted boundaries are
exported or reused. The simulator and all primary tests keep their own guides.
"""

import itertools
import json
import numpy as np
from scoring import CACHE, inputs, guides, carrier, classify, dump, regions
from sweeps import geometry, source, render, MIX, conditions, reference_index, BINS
from om import coordinates


def ordered_limit(p, fraction=0.5, peaks=True):
    """Exact decision for disjoint ascending arbitrary intervals on a finite grid.

    Each row of p is a distribution. The earliest feasible right boundary
    leaves the largest possible suffix for every later region. Induction
    therefore suffices, including multiple modes and strict mass thresholds.
    No requirement on unused bands, so the resulting test is optimistic.
    """
    n, bins = p.shape[0], p.shape[-1]
    start = np.zeros(n, dtype=int)
    ok = np.ones(n, dtype=bool)
    coords = np.arange(bins)[None, :]
    for row in p.transpose(1, 0, 2):
        mass = np.where(coords >= start[:, None], row, 0)
        threshold = fraction * row.sum(axis=-1)
        reached = (
            np.cumsum(mass, axis=-1)
            > threshold[:, None] + 1e-12 * row.sum(axis=-1)[:, None]
        )
        ok &= reached[:, -1]
        end = reached.argmax(axis=-1)
        if peaks:
            near = row >= 0.99 * row.max(axis=-1, keepdims=True)
            ok &= near.argmax(axis=-1) >= start
            end = np.maximum(end, bins - 1 - near[:, ::-1].argmax(axis=-1))
        start = end + 1
    return ok


def capacity(p):
    """Supremal common fraction, given wholly adjustable ordered scoring bands."""
    lo = 0.0
    hi = 1.0
    for _ in range(36):
        mid = (lo + hi) / 2
        if ordered_limit(p[None], mid, False)[0]:
            lo = mid
        else:
            hi = mid
    share = p / p.sum(axis=-1, keepdims=True)
    # Mass common to every distribution, with no mechanistic assumption.
    q = share.min(axis=0).sum()
    n = len(p)
    return dict(
        maxWorstMass=lo,
        common=q,
        upperMean=1 - (n - 1) * q / n,
        majority=ordered_limit(p[None], 0.5, False)[0],
        withPeaks=ordered_limit(p[None])[0],
    )


INDEX = {"five": list(range(5)), "sha": list(range(6)), "ssa": [0, 1, 2, 3, 4, 6]}


def comparisons(s):
    out = {}
    for name, rows in conditions(s).items():
        p = carrier(*[np.stack([q[k][::4] for q in rows]) for k in ["height", "area"]])
        out[name] = {key: capacity(p[ids]) for key, ids in INDEX.items()}
    return out


def diagnostic(s):
    y = guides(s)["studio"]
    c = geometry(s)
    ref = source(s)
    anchor = reference_index(s)
    with np.load(CACHE / "comparisons.npz") as raw:
        d = {
            k: raw[k]
            for k in ["which", "bins", "signature", "geometry", "gesture", "mixture"]
        }
    rows = np.flatnonzero(d["bins"] == 256)
    chosen = rows[np.unique(d["signature"][rows], return_index=True)[1]]
    i, j, m = [d[k][chosen] for k in ["geometry", "gesture", "mixture"]]
    x = c[d["which"][i]]
    ref_idx = np.flatnonzero(
        (np.max(abs(x - c[anchor]), axis=(1, 2)) < 1e-12) & (m == 0) & (j == 0)
    )
    assert len(ref_idx) == 1
    winners = []
    tests = {k: np.zeros((len(chosen), 3), bool) for k in INDEX}
    for gesture, dyn in enumerate(s["dynamics"]):
        for mixture, amount in enumerate(MIX):
            sel = np.flatnonzero((j == gesture) & (m == mixture))
            for u in range(0, len(sel), 64):
                ids = sel[u : u + 64]
                h, w = render(ref, x[ids], dyn, amount)
                p = carrier(h, w)
                f = classify(p, y)
                ok = (
                    f["ok"]
                    & (f["region"] == [0, 1, 2, 3, 4, 5, 5])
                    & (np.ptp(h, axis=-1) < 1 - 1e-10)
                )
                winners.extend(ids[ok[:, :5].all(axis=1)].tolist())
                for key, labels in INDEX.items():
                    # Any later band can only succeed if its first five can.
                    select = (
                        tests["five"][ids, 0]
                        if key != "five"
                        else np.ones(len(ids), bool)
                    )
                    if not select.any():
                        continue
                    q = p[select][:, labels, :]
                    a = ordered_limit(q, 0.5, False)
                    b = ordered_limit(q, 0.5, True)
                    short = (np.ptp(h[select][:, labels], axis=-1) < 1 - 1e-10).all(
                        axis=1
                    )
                    tests[key][ids[select]] = np.column_stack([a, b, b & short])
        print("checked", gesture, len(winners), flush=True)
    bound = {
        key: dict(
            total=len(v),
            mass=v[:, 0].sum(),
            plusPeak=v[:, 1].sum(),
            plusExtent=v[:, 2].sum(),
        )
        for key, v in tests.items()
    }
    # Keep only settings that pass the existing primary score before checking
    # resolution or perturbed guides. The 3^5 settings covary strongly.
    ids = np.array(winners)
    focus, area = map(
        np.stack, zip(*[render(ref, x[k], s["dynamics"][j[k]], MIX[m[k]]) for k in ids])
    )
    keep = np.flatnonzero(ids == ref_idx[0]).item()
    wins = {}

    def check(p, guide):
        score = classify(p, guide)
        return (score["ok"][:, :5] & (score["region"][:, :5] == np.arange(5))).all(
            axis=1
        )

    results = []
    for bins, pad in itertools.product(BINS, [1, 16, 32]):
        p = carrier(focus, area, bins, zero_pad=pad)
        good = check(p, y)
        wins[f"{bins}-{pad}"] = dict(success=good.sum(), reference=good[keep])
        results.append(good)
    stable = np.all(results, axis=0)
    jitters = {}
    p = carrier(focus, area)
    for d in [0.01, 0.025, 0.04, 0.05]:
        score = []
        for move in itertools.product([-d, 0, d], repeat=5):
            new = y + np.r_[0, move, 0]
            assert np.all(np.diff(new) > 0)
            score.append(check(p, new))
        q = np.array(score).sum(axis=0)
        jitters[str(d)] = dict(
            n=len(score),
            reference=q[keep],
            all=(q == len(score)).sum(),
            range=np.percentile(q, [0, 25, 50, 75, 100]),
        )
    return dict(
        upperLimits=bound,
        primary=len(ids),
        resolution=wins,
        allResolutions=stable.sum(),
        referenceStable=stable[keep],
        guideMoves=jitters,
    )


def placement(s):
    guide = guides(s)["studio"]
    d = json.loads((CACHE / "om.json").read_text(encoding="utf8"))
    pairs = np.array(d["positions"])
    a, b = pairs.T / 100
    A, U, M = np.round(a + np.array([0.025, 0.5, 0.975])[:, None] * (b - a), 12)
    R, H, B = regions(np.stack([A, U, M]), guide)
    broad = (a <= 1 / 3) & (b >= 2 / 3)
    # An independent textual hypothesis about the transition to silent phases.
    partial = (R == 2) & (H == 3) & (M > guide[4]) & (M < guide[5])
    marks = {}
    for tag, m in [
        ("navelHeartMouth", partial),
        ("strictNavelHeartMouth", partial & broad),
        ("navelThroatCrown", (R == 2) & (H == 4) & (B == 6)),
        ("strictNavelThroatCrown", broad & (R == 2) & (H == 4) & (B == 6)),
        ("navelHeartBrow", (R == 2) & (H == 3) & (B == 5)),
        ("navelHeartCrown", (R == 2) & (H == 3) & (B == 6)),
    ]:
        v = pairs[m]
        marks[tag] = dict(
            n=len(v),
            endCounts=np.bincount(regions(b[m], guide), minlength=7),
            startRange=[v[:, 0].min(), v[:, 0].max()] if len(v) else [],
            endRange=[v[:, 1].min(), v[:, 1].max()] if len(v) else [],
            reachesBrowCenter=np.count_nonzero(m & (b >= guide[5])),
            entersBrow=np.count_nonzero(
                m & (b > (guide[4] + guide[5]) / 2) & (a < (guide[5] + guide[6]) / 2)
            ),
            passesCrown=np.count_nonzero(m & (regions(b, guide) == 6)),
        )
    checks = {}
    for bins in BINS:
        ratios = []
        # Compare the strongest bin on each side of the midpoint.
        x = np.arange(bins + 1) / bins
        for i in range(0, len(pairs), 96):
            u, z = a[i : i + 96, None], b[i : i + 96, None]
            p = carrier(*coordinates(u, z), bins=bins)
            low = np.where(x <= (u + z) / 2, p, 0).max(axis=-1)
            high = np.where(x >= (u + z) / 2, p, 0).max(axis=-1)
            ratios.extend(np.minimum(low, high) / np.maximum(low, high))
        r = np.array(ratios)[broad]
        checks[bins] = dict(
            n=len(r),
            below99=np.sum(r < 0.99),
            worst=r.min(),
            pair=pairs[broad][r.argmin()],
        )
    return dict(text=marks, asymmetry=checks)


def main():
    s = inputs()
    cases = comparisons(s)
    print(
        "Capacity", {k: round(v["five"]["maxWorstMass"], 4) for k, v in cases.items()}
    )
    settings = diagnostic(s)
    print(settings)
    marks = placement(s)
    print(marks)
    dump("limits.json", dict(cases=cases, settings=settings, placement=marks))


if __name__ == "__main__":
    main()
