"""Audit independent phonation summaries and the final part of the Studio sweep.

Read DIRECT.md before interpreting any of the comparisons. No data download.
"""

from itertools import product

import numpy as np
from scipy.stats import t as student

from scoring import carrier, classify, dump, guides, inputs, thresholds, verify

# Pattanayak et al. (2025), doi:10.7860/JCDR/2025/77365.21111, tables 2–4.
# Rows are F before, F after, M before, M after. Columns are A, U, M.
# The third column is the first *nasal* mode N1, not an oral F1 estimate.
FIRST = np.array(
    [
        [689.02, 401.99, 373.49],
        [674.10, 413.57, 284.66],
        [554.05, 345.47, 134.19],
        [537.32, 334.46, 125.01],
    ]
)
FIRST_SD = np.array(
    [
        [42.38, 38.01, 70.63],
        [55.19, 31.44, 65.35],
        [56.46, 33.03, 17.83],
        [56.30, 22.52, 18.13],
    ]
)
SECOND = np.array(
    [
        [1255.85, 1029.49, 1327.30],
        [1214.30, 995.14, 1267.39],
        [1122.16, 848.97, 1239.37],
        [1090.90, 833.10, 1194.69],
    ]
)
SCALES = {
    "Hz": lambda f: f,
    "log": np.log,
    "reciprocal": lambda f: 1 / f,
    "ERB": lambda f: 21.4 * np.log10(1 + 0.00437 * f),
}

# Gigi Lo (2008), Table 2. Marginal means of RMS voltages.
# Habitual, resonant, strained. Nasal and non-nasal. Forehead, nose, thyroid.
SITES = np.array(
    [
        [[3.36, 4.13, 4.74], [2.87, 2.80, 4.25]],
        [[3.55, 5.72, 4.88], [3.25, 3.88, 4.46]],
        [[3.70, 4.89, 4.63], [3.28, 3.51, 4.38]],
    ]
)
START = {"O5-M10": 1 / 3, "half": 0.5, "A3-U3-M5": 6 / 11, "thirds": 2 / 3}
TAPERS = ["step", "attack", "Hann"]
RESOLUTIONS = [128, 256, 384]


def relative(values):
    return (values[..., 1] - values[..., 0]) / (values[..., 2] - values[..., 0])


def midpoints():
    """Transform the published means, never impute joint individual data."""
    # A simultaneous rectangular uncertainty set for 12 means. Pairings and
    # within-person correlations are unknown. Include 0.005 Hz rounding in
    # both the mean and reported SD, and use upper SD for the wider bound.
    radius = 0.005 + student.ppf(1 - 0.05 / (2 * FIRST.size), 47) * (
        FIRST_SD + 0.005
    ) / np.sqrt(48)
    signs = np.array(list(product([-1, 1], repeat=3)))
    box = FIRST[:, None] + signs[None] * radius[:, None]
    assert np.all(box[..., 0] > box[..., 2])
    table = {}
    for key, transform in SCALES.items():
        center = relative(transform(FIRST))
        corners = relative(transform(box))
        lo = corners.min(axis=1)
        hi = corners.max(axis=1)
        assert np.all((lo <= center) & (center <= hi))
        assert np.allclose(center, relative(2.3 * transform(FIRST) + 0.001))
        table[key] = dict(
            first=center,
            bounds=np.array([lo, hi]).T,
            containsMidpoint=(lo <= 0.5) & (0.5 <= hi),
            second=relative(transform(SECOND)),
        )
    # Nonparametric diagnostic. If A and M both shift one way, U cannot move
    # in the other direction under any single strictly monotone transformation
    # followed by taking the midpoint, even with separate endpoint scaling.
    changed = FIRST[1::2] - FIRST[::2]
    opposition = (changed[:, 0] * changed[:, 2] > 0) & (
        changed[:, 0] * changed[:, 1] < 0
    )
    gaps = box[1::2].max(axis=1) - box[::2].min(axis=1)
    return dict(
        order=np.all(np.diff(FIRST, axis=1) < 0, axis=1),
        orderCertainInBox=(np.diff(box, axis=2) < 0).all(axis=(1, 2)),
        shift=changed,
        opposition=opposition,
        maxChangeInBox=gaps,
        scales=table,
    )


def ratios(v):
    d = 20 * np.log10(v[..., 0, :] / v[..., 1, :])
    return np.stack(
        [d[..., 0] - d[..., 2], d[..., 1] - d[..., 2], d[..., 1] - d[..., 0]], axis=-1
    )


def contacts():
    # Corner extrema suffice for monotone log-ratios. These are rounding
    # checks, not confidence bounds. Only marginal means were published.
    offsets = np.array(list(product([-0.005, 0.005], repeat=6))).reshape(1, 64, 2, 3)
    extremes = ratios(SITES[:, None] + offsets)
    center = ratios(SITES)
    gains = np.array([[0.2, 3.0, 0.8], [9.0, 0.5, 2.0], [1.1, 1.1, 0.1]])
    for g in gains:
        assert np.allclose(ratios(SITES * g), center)
    return dict(
        db=center,
        rounding=np.stack([extremes.min(axis=1), extremes.max(axis=1)], axis=-1),
    )


def identifiability():
    """Even noiseless before/after readout cannot resolve site x sound."""
    n = 6
    rank = np.linalg.matrix_rank(np.ones((15, n)))
    spatial = 7
    a = np.eye(n, spatial)
    b = np.roll(a, 1, axis=0)
    assert np.all(a.sum(axis=0) == b.sum(axis=0)) and np.all(a.argmax(1) != b.argmax(1))
    return dict(exposureRank=rank, nullDimension=spatial * (n - rank))


def occupied(ab, cut, guide):
    """Exact area-weighted dwell from cut through disappearance."""
    a, b = ab.T
    low = a + (b - a) * (0.5 - 0.5 * np.cos(np.pi * cut))
    edges = np.r_[0, thresholds(guide), 1]
    frac = np.clip((edges - low[:, None]) / (b - low)[:, None], 0, 1)
    return np.diff(frac, axis=-1)


def envelope(t, cut, taper):
    u = np.clip((t - cut) / (1 - cut), 0, 1)
    if taper == "step":
        return (t >= cut).astype(float)
    if taper == "attack":
        return 0.5 - 0.5 * np.cos(np.pi * np.minimum(u / 0.05, 1))
    if taper == "Hann":
        return np.sin(np.pi * u) ** 2
    raise ValueError(taper)


def direct_check(h, w, bins):
    """Direct inner products for every fourth frequency. Independent phase.

    For a sampled cosine, trapezoidal integration has the closed form
    sin(pi*t)/(2*n*tan(pi/(2*n))). Compare this and an explicit DFT to the
    same-grid algorithm used for the Studio carrier. Check full-spectrum mass.
    """
    n = len(h) - 1
    t = np.arange(n) / n
    a, b = h[0], h[-1]
    phase = (32 + bins * (a + b) / 2) * t - bins * (b - a) * np.sin(np.pi * t) / (
        4 * n * np.tan(np.pi / (2 * n))
    )
    samples = np.sqrt(w[:-1]) * np.exp(2j * np.pi * phase)
    f = 32 + np.arange(0, bins + 1, 4)
    p = abs(samples @ np.exp(-2j * np.pi * np.outer(t, f)) / n) ** 2
    np.testing.assert_allclose(
        np.sum(abs(np.fft.fft(samples) / n) ** 2), w[:-1].mean(), atol=2e-13, rtol=0
    )
    return np.max(abs(p - carrier(h, w, bins=bins)[::4]))


def evaluate(ab, cut, taper, guide, bins=256, n=1024, pad=1):
    t = np.arange(n + 1) / n
    u = 0.5 - 0.5 * np.cos(np.pi * t)
    w = np.sin(np.pi * t) * envelope(t, cut, taper) ** 2
    w[[0, -1]] = 0
    summaries = []
    for i in range(0, len(ab), 128):
        a, b = ab[i : i + 128].T
        h = a[:, None] + (b - a)[:, None] * u
        p = carrier(h, w, bins=bins, zero_pad=pad)
        result = classify(p, guide)
        share = result["share"][:, 5:]
        majority = share > 0.5
        success = result["ok"][:, None] & (result["region"][:, None] == [5, 6])
        captured = p.sum(axis=1) / (pad * w.sum() / n)
        assert np.all(captured <= 1 + 1e-10) and np.all(~success | majority)
        summaries.append((share, majority, success, captured, result["top"]))
    return [np.concatenate(v) for v in zip(*summaries)]


def metrics(trial, mask):
    p, major, hit, capture, top = [v[mask] for v in trial]
    out = dict(
        n=len(p),
        maxShares=p.max(0),
        majorityCount=major.sum(0),
        localCount=hit.sum(0),
        minCapture=capture.min(),
    )
    if len(p) == 1:
        out.update(shares=p[0], peak=top[0])
    return out


def time_share(ab, cut, guide):
    """Dwell by elapsed time without the oval's area weighting."""
    a, b = ab.T
    edges = np.r_[0, thresholds(guide), 1]
    height = np.clip((edges - a[:, None]) / (b - a)[:, None], 0, 1)
    times = np.arccos(1 - 2 * height) / np.pi
    return np.diff(np.clip((times - cut) / (1 - cut), 0, 1), axis=-1)


def tail_identity(ab, guide):
    """Derive both majority limits by exact intersection length, then check them."""
    e = thresholds(guide)
    l, h = e[4:]
    a, b = ab.T
    assert np.all((a < e[0]) & (b > h))
    # q is the lower endpoint of the remaining path and x = (b-q)/(b-a).
    # Majority requires q>b-2(h-l) and q<2h-b simultaneously. Thus x is
    # in (2(b-h)/(b-a), 2(h-l)/(b-a)). The worst values over all-seven
    # endpoints use b=1,a=e[0] and b=1,a=0 respectively.
    assert 1 - h < h - l
    lo = 2 * (1 - h) / (1 - e[0])
    hi = 2 * (h - l)
    x = np.array([lo, hi])
    t = np.arccos(1 - 2 * x) / np.pi
    grid = np.arange(1, 1000) / 1000
    predicted = []
    for d in grid:
        remain = 0.5 - 0.5 * np.cos(np.pi * d)
        p = occupied(ab, 1 - d, guide)[:, 5]
        test = (2 * (b - h) / (b - a) < remain) & (remain < 2 * (h - l) / (b - a))
        np.testing.assert_array_equal(test, p > 0.5)
        predicted.append(np.all(test))
    p = occupied(ab, 2 / 3, guide)
    np.testing.assert_allclose(p[:, 5], 4 * (h - l) / (b - a), atol=1e-13, rtol=0)
    mean = (a + 7 * b) / 8
    assert np.all((l < mean) & (mean < h))
    exact = np.isclose(mean, guide[5], rtol=0, atol=1e-12)
    return dict(
        allSevenDurationInterior=t,
        durationGrid=grid[predicted][[0, -1]],
        equalThirdsCenterBounds=[7 * h / 8, (7 + e[0]) / 8],
        pairsAtBrowCenter=np.rint(100 * ab[exact]).astype(int),
        equalThirdsLowerBound=4 * (h - l),
        equalThirdsUpperBound=4 * (h - l) / (h - e[0]),
    )


def phase_control(branches, pairs, seven):
    """Post hoc sensitivity to guide, reference phase and weighting."""
    a, b = pairs.T
    subset = pairs[seven]
    full = (subset[:, 0] == 0) & (subset[:, 1] == 1)
    out = {}
    for label, guide in branches.items():
        checks = []
        for start, end in [(0, 1 / 3), (1 / 3, 2 / 3), (2 / 3, 1)]:
            left, right = [
                subset[:, 0] + np.ptp(subset, axis=1) * (0.5 - 0.5 * np.cos(np.pi * t))
                for t in (start, end)
            ]
            area = occupied(np.c_[left, right], 0, guide)
            time = time_share(subset, start, guide)
            if end < 1:
                time = (
                    time * (1 - start) - time_share(subset, end, guide) * (1 - end)
                ) / (end - start)
            t = np.arange(1025) / 1024
            h = subset[:, 0, None] + np.ptp(subset, axis=1)[:, None] * (
                0.5 - 0.5 * np.cos(np.pi * t)
            )
            p = carrier(h, np.sin(np.pi * t) * ((start <= t) & (t < end)))
            v = classify(p, guide)
            shares = v["share"]
            results = {}
            for name, row in [("area", area), ("time", time), ("power", shares)]:
                np.testing.assert_allclose(row.sum(1), 1, atol=1e-12, rtol=0)
                results[name] = dict(
                    full=row[full][0], majorities=(row > 0.5).sum(axis=0)
                )
            checks.append(results)
        out[label] = checks
    return out


def main():
    ref = inputs()
    guide = guides(ref)["studio"]
    pairs = np.array([(i, j) for i in range(96) for j in range(i + 5, 101)]) / 100
    a, b = pairs.T
    edges = thresholds(guide)
    seven = (a < edges[0]) & (b > edges[-1])
    wide = (a <= 1 / 3) & (b >= 2 / 3)
    full = (a == 0) & (b == 1)
    assert full.sum() == 1 and np.all(~seven | wide) and np.all(~full | seven)
    masks = {"all": b > a, "wide": wide, "seven": seven, "full": full}
    # Additional interpretation matching Singh's complete A/U/M instructions.
    i, j = np.rint(pairs * 100).astype(int).T
    A, U, M = 39 * i + j, 20 * (i + j), i + 39 * j
    masks["navelHeartMouth"] = (
        (A >= 1000) & (A < 1720) & (U >= 1720) & (U < 2480) & (M > 2800) & (M < 3500)
    )
    masks["navelThroatCrown"] = (
        (A >= 1000) & (A < 1720) & (U >= 2480) & (U < 3150) & (M >= 3750)
    )
    m = midpoints()
    x = contacts()
    report = dict(
        identifiability=identifiability(), midpoints=m, contacts=x, windows={}
    )
    report["identity"] = tail_identity(pairs[seven], guide)
    report["controls"] = phase_control(guides(ref), pairs, seven)
    print("All seven", report["identity"], flush=True)
    n = 1024
    t = np.arange(n + 1) / n
    u = 0.5 - 0.5 * np.cos(np.pi * t)
    ink = np.sin(np.pi * t)
    ink[[0, -1]] = 0
    report["verification"] = verify(carrier(u, ink), ref["om"])
    residual = 0
    for label, cut in START.items():
        area = occupied(pairs, cut, guide)
        table = report["windows"][label] = dict(
            cut=cut,
            fullAreaCenter=0.75 - 0.25 * np.cos(np.pi * cut),
            fullDwell=area[full][0],
            maxDwellSeven=area[seven, 5:].max(0),
            tests={},
        )
        np.testing.assert_allclose(area.sum(1), 1, atol=1e-12, rtol=0)
        # Check conditional uniformity by numerical quadrature, independent
        # of the first Fourier transform. Use all seven-spanning pairs.
        t_check = np.linspace(cut, 1, 32768, endpoint=False) + (1 - cut) / (2 * 32768)
        g = 0.5 - 0.5 * np.cos(np.pi * t_check)
        w = np.sin(np.pi * t_check)
        for idx in np.flatnonzero(seven):
            trajectory = a[idx] + (b[idx] - a[idx]) * g
            mean = a[idx] + (b[idx] - a[idx]) * table["fullAreaCenter"]
            assert abs(np.average(trajectory, weights=w) - mean) < 1e-9
            region = np.searchsorted(edges, trajectory, side="right")
            dw = np.bincount(region, weights=w, minlength=7) / w.sum()
            np.testing.assert_allclose(dw, area[idx], atol=8e-5, rtol=0)
        for taper in TAPERS:
            hits = []
            stable = []
            majority = []
            for bins in RESOLUTIONS:
                trial = evaluate(pairs, cut, taper, guide, bins=bins)
                section = {k: metrics(trial, mask) for k, mask in masks.items()}
                hits.append(trial[2])
                # Check both frequency interpolation and temporal convergence.
                refs = []
                for samples, pad in [(2048, 1), (2048, 16)]:
                    probe = evaluate(
                        pairs[seven], cut, taper, guide, bins, n=samples, pad=pad
                    )
                    refs.append(probe[2])
                    section[f"seven{samples}x{pad}"] = metrics(probe, seven[seven])
                    section[f"seven{samples}x{pad}"]["maxShareChange"] = abs(
                        probe[0] - trial[0][seven]
                    ).max(axis=0)
                stable.append(np.logical_and.reduce([*refs, trial[2][seven]]))
                section["stableSeven"] = stable[-1].sum(0)
                majority.append(trial[1][seven])
                table["tests"][f"{taper}/{bins}"] = section
                for lo, hi in [(0, 1), (0.08, 0.94)]:
                    residual = max(
                        residual,
                        direct_check(
                            lo + (hi - lo) * u, ink * envelope(t, cut, taper) ** 2, bins
                        ),
                    )
                if bins == 256:
                    print(
                        label,
                        taper,
                        "full",
                        section["full"]["shares"],
                        "seven",
                        section["seven"]["localCount"],
                        flush=True,
                    )
            across = np.logical_and.reduce(hits)
            table[taper] = {k: across[mask].sum(0) for k, mask in masks.items()}
            table[taper]["stableSeven"] = np.logical_and.reduce(stable).sum(0)
            table[taper]["majoritySeven"] = np.logical_and.reduce(majority).sum(0)
            table[taper]["stableFull"] = np.logical_and.reduce(stable)[full[seven]][0]
    assert residual < 1e-10
    print("Direct DFT error", residual)
    report["directError"] = residual
    dump("direct.json", report)


if __name__ == "__main__":
    main()
