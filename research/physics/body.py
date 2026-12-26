"""Seat-to-head sensitivity of fixed Studio and Local predictions.

Run after sweeps.py. See BODY.md for source tables, assumptions,
and the difference between a mean profile and an individual result.
"""

from fractions import Fraction
from math import ceil, floor
from itertools import product
import numpy as np
from direct import evaluate, occupied
from om import coordinates
from duration import integrated, basis, reverse_voice, record
from scoring import (
    CACHE,
    regions,
    carrier,
    classify,
    dump,
    guides,
    inputs,
    thresholds,
    verify,
)
from sweeps import BINS, conditions, geometry, source, render, MIX


# Gordon et al., NATICK/TR-89/044, measures 93,121,D7,D36,H30,H19,49.
# Sitting, navel, chest, notch, top-to-chin, top-to-glabella, eye. All cm.
MEAN = {
    "women": np.array([85.20, 22.76, 39.70, 55.29, 21.76, 8.83, 73.87]),
    "men": np.array([91.39, 23.46, 43.40, 59.65, 23.20, 9.62, 79.20]),
}
SD = {
    "women": np.array([3.49, 1.51, 2.74, 2.59, 0.85, 0.69, 3.32]),
    "men": np.array([3.56, 1.52, 2.45, 2.71, 0.88, 0.73, 3.42]),
}
DURATIONS = np.array([1 / 3, 25 / 64, 27 / 64, 5 / 11, 1 / 2, 2 / 3, 1.0])
Q = 0.5 - 0.5 * np.cos(np.pi * DURATIONS)
Q[[0, 4, 5]] = [0.25, 0.5, 0.75]
PERCENT = np.array([(a, b) for a in range(96) for b in range(a + 5, 101)])
SOUNDS = ["Laṃ", "Vaṃ", "Raṃ", "Yaṃ", "Haṃ", "Śaṃ", "Ṣaṃ"]
N = 1024
D = len(DURATIONS)


def ruler(cm, eye=False, base=0):
    H, n, c, s, m, g, e = cm
    brow = e if eye else H - g
    y = (np.array([base, (base + n) / 2, n, c, (s + H - m) / 2, brow, H]) - base) / (
        H - base
    )
    bounds = (np.array([s, H - m]) - base) / (H - base)
    assert np.all(np.diff(y) > 0) and y[3] < bounds[0] < bounds[1] < y[5]
    return y, bounds


def prepare(s):
    """Reference predictions and Fourier transforms. No guide inputs."""
    cases = conditions(s)
    h, area = coordinates(0, 1)
    tails = np.where(np.arange(N + 1)[None, :] / N >= (1 - DURATIONS)[:, None], area, 0)
    spectra = {}
    span = {}
    for key in ["live", "reference"]:
        x, w = (np.array([p[k][::4] for p in cases[key]]) for k in ["height", "area"])
        assert x.shape == w.shape == (len(SOUNDS), N + 1)
        span[key] = np.ptp(x, axis=-1)
        z = np.vstack([x, np.tile(h, (D, 1))])
        a = np.vstack([w, tails])
        spectra[key] = {b: carrier(z, a, b) for b in BINS}
    ps = spectra["reference"]
    for b in BINS:
        np.testing.assert_array_equal(ps[b][3], ps[b][5])
        np.testing.assert_array_equal(ps[b][2], ps[b][6])
    for i in range(len(SOUNDS)):
        for k, j in [("live", 0), ("reference", 2)]:
            verify(spectra[k][256][i], s["checks"][i][j])
    verify(ps[256][-1], s["om"])
    assert np.all(span["reference"] < 0.25)
    return spectra, span


def assessment(spectra, markers, span=None):
    """Score all rulers without recomputing a signal. All sweeps use full Om."""
    y = np.atleast_2d(markers)
    assert np.all(np.diff(y, axis=1) > 0)
    edge = np.round((y[:, 1:] + y[:, :-1]) / 2, 14)
    zone = np.r_[0, 1, 2, 3, 4, 5, 5, np.full(D, 5)]
    area = np.clip((edge[:, 5, None] - np.maximum(edge[:, 4, None], 1 - Q)) / Q, 0, 1)
    center = np.round(1 - Q / 2, 14)
    in_brow = (edge[:, 4, None] <= center) & (center < edge[:, 5, None])
    majority = area > 0.5 + 1e-12
    assert (in_brow | ~majority).all()
    if np.all(y[:, -1] == 1):
        equivalent = (Q > 1 - y[:, 5, None] + 1e-12) & (Q < 1 - y[:, 4, None] - 1e-12)
        assert np.array_equal(majority, equivalent)
    out = {}
    for b, p in spectra.items():
        f = np.round(np.arange(b + 1) / b, 14)
        cuts = np.searchsorted(f, edge, side="left")
        indices = np.column_stack([np.zeros(len(y), int), cuts])
        i = np.arange(len(p))
        starts, ends = indices[:, zone], indices[:, zone + 1]
        cdf = np.column_stack([np.zeros(len(p)), np.cumsum(p, axis=1)])
        share = (cdf[i, ends] - cdf[i, starts]) / cdf[:, -1]
        near = p >= 0.99 * p.max(axis=1, keepdims=True)
        first, last = near.argmax(axis=1), b - near[:, ::-1].argmax(axis=1)
        peak = (starts <= first) & (last < ends)
        hit = (share > 0.5) & peak
        if span is not None:
            hit[:, :7] &= span < 1 - 1e-10
        lower = hit[:, :5].all(1)
        upper = in_brow & majority & (share[:, 7:] > 0.5)
        out[b] = dict(
            share=share[:, :7],
            hit=hit[:, :7],
            lower=lower,
            A=lower[:, None] & hit[:, 5:7],
            tailPower=share[:, 7:],
            tailArea=area,
            tailCenter=in_brow,
            tailB=upper,
            tailStrict=upper & peak[:, 7:],
            B=lower[:, None] & upper,
            strict=lower[:, None] & upper & peak[:, 7:],
            bottom=hit[:, :3].all(1),
            middle=hit[:, 3:5].all(1),
        )
    return out


def references(Y, spectra, spans):
    report = {}
    for name, y in Y.items():
        rows = {}
        for model, spec in spectra.items():
            tests = assessment(spec, y, spans[model])
            rows[model] = {}
            for b, r in tests.items():
                # Compare the vectorized and single-ruler routines for every case.
                check = classify(spec[b], y)
                targets = np.array([0, 1, 2, 3, 4, 5, 5])
                ref = (
                    check["ok"][:7]
                    & (check["region"][:7] == targets)
                    & (spans[model] < 1 - 1e-10)
                )
                np.testing.assert_array_equal(r["hit"][0], ref)
                np.testing.assert_allclose(
                    r["share"][0], check["share"][np.arange(7), targets], atol=1e-14
                )
                np.testing.assert_allclose(
                    r["tailPower"][0], check["share"][7:, 5], atol=1e-14
                )
                rows[model][b] = {k: v[0] for k, v in r.items()}
        report[name] = dict(centers=y, edges=thresholds(y), **rows)
    return report


def breakpoints(lo, hi, shift, extras=()):
    # If marker m moves, an adjacent boundary passes a bin k/b at
    # m = 2 k/b - other_marker. Add the exact area/center transitions.
    steps = [2 * np.arange(b + 1) / b - z for b, z in product(BINS, shift)]
    vals = np.round(np.concatenate([np.r_[lo, hi, extras], *steps]), 13)
    t = np.unique(vals[(vals >= lo - 1e-12) & (vals <= hi + 1e-12)])
    x = np.empty(len(t) * 2 - 1)
    x[::2] = t
    x[1::2] = (t[1:] + t[:-1]) / 2
    # Use the exact arithmetic of the bin ties in the scoring routines.
    for z in shift:
        for b in BINS:
            k = np.rint((x + z) * b / 2)
            ties = abs((x + z) * b / 2 - k) < 1e-10
            x[ties] = 2 * k[ties] / b - z
    return x


def intervals(x, mask):
    """Even index is a point, odd is the open interval it represents."""
    mask = np.asarray(mask, dtype=bool)
    transitions = np.diff(np.r_[0, mask, 0])
    start = np.flatnonzero(transitions == 1)
    end = np.flatnonzero(transitions == -1) - 1
    return [
        dict(
            low=float(x[i - i % 2]),
            high=float(x[j + j % 2]),
            closed=[i % 2 == 0, j % 2 == 0],
        )
        for i, j in zip(start, end, strict=True)
    ]


def allowable(y, bounds, spectra):
    """Potential placements among a continuum. No fit is used elsewhere."""
    # x influences only L,V,R. Throat influences only Y,H,Brow probes and Om.
    x = breakpoints(0, y[2], [0, y[2]])
    z = breakpoints(*bounds, [y[3], y[5]], extras=np.r_[1 - Q, 2 - Q - y[5]])
    a = np.tile(y, (len(x), 1))
    a[:, 1] = x
    # 0 and navel are excluded. Both have a well-defined limiting neighbor.
    a[0, 1] = a[1, 1] / 2
    a[-1, 1] = (a[-2, 1] + y[2]) / 2
    c = np.tile(y, (len(z), 1))
    c[:, 4] = z
    check_x = assessment(spectra, a)
    check_z = assessment(spectra, c)
    groups = {b: [b] for b in BINS}
    groups["all"] = list(BINS)
    report = {}
    for name, res in groups.items():
        bottom = np.all([check_x[b]["bottom"] for b in res], 0)
        bottom[[0, -1]] = False
        middle = np.all([check_z[b]["middle"] for b in res], 0)
        extra = np.all([check_z[b]["hit"][:, 5:7] for b in res], 0)
        row = dict(
            belly=intervals(x, bottom),
            throat=intervals(z, middle),
            A=[intervals(z, middle & r) for r in extra.T],
        )
        for k in ["tailB", "tailStrict"]:
            tail = np.all([check_z[b][k] for b in res], 0)
            row[k] = [intervals(z, middle & r) for r in tail.T]
        report[name] = row
    return report


def placements(Y, spectra):
    """Changing only Om's range. Exhaustive on the prescribed integer grid."""
    low, high = PERCENT.T / 100
    out = {}
    common = {}
    for name, y in Y.items():
        edge = thresholds(y)
        cover = (low < edge[0]) & (high > edge[5])
        ab = PERCENT[cover] / 100
        # Ascending paths through all seven are wider than every Local cell.
        assert np.all((ab[:, 1] - ab[:, 0]) > 0.25)
        count = cover.sum()
        scores = assessment(spectra, y)
        row = dict(cross=count)
        for b in BINS:
            hit = np.zeros((len(ab), D), bool)
            strict = np.zeros_like(hit)
            for k, d in enumerate(DURATIONS):
                cut = 1 - d
                area = occupied(ab, cut, y)[:, 5]
                center = ab[:, 1] - 0.5 * (ab[:, 1] - ab[:, 0]) * Q[k]
                centered = (center >= edge[4]) & (center < edge[5])
                assert np.all(centered | (area <= 0.5 + 1e-12))
                p, major, success, _, _ = evaluate(ab, cut, "step", y, b)
                hit[:, k] = centered & (area > 0.5 + 1e-12) & major[:, 0]
                strict[:, k] = hit[:, k] & success[:, 0]
                full = (ab[:, 0] == 0) & (ab[:, 1] == 1)
                np.testing.assert_allclose(
                    p[full, 0], scores[b]["tailPower"][0, k], atol=2e-14
                )
            row[b] = dict(
                Brow=hit.sum(0), peak=strict.sum(0), lower=scores[b]["lower"][0]
            )
            if name in ("studio", "women", "men"):
                masks = {}
                for key, vals in [("Brow", hit), ("peak", strict)]:
                    full = np.zeros((len(PERCENT), D), bool)
                    full[cover] = vals
                    masks[key] = full
                    masks["map_" + key] = full & scores[b]["lower"][0]
                masks["cross"] = cover
                common.setdefault(b, []).append(masks)
        out[name] = row
    out["shared"] = {}
    for b in [*BINS, "all"]:
        rows = common[b] if b != "all" else sum(common.values(), [])
        shared = {k: np.all([r[k] for r in rows], 0) for k in rows[0]}
        out["shared"][b] = {k: v.sum(0) for k, v in shared.items()}
    return out


def analytic(cm, spectra):
    H, n, c, s, m, g, e = cm
    y, bounds = ruler(cm)
    G = y[5]
    span = 1 - (1 - G) / 2 - y[1] / 2
    qmin = 2 * (1 - G) / (1 + G)
    qmax = 2 * (1 - G) / (1 - y[2] / 2)

    def d(q):
        return np.arccos(1 - 2 * q) / np.pi

    assert np.isclose(1 - qmax * (1 - y[2] / 2) / 2, G)
    assert np.isclose((1 - qmin / 2) * (1 + G) / 2, G)
    high = {}
    for b, p in spectra.items():
        freq = np.flatnonzero(p[0] >= 0.99 * p[0].max())[-1] / b
        # At base offset x, root upper edge is (n-x)/(4(H-x)).
        high[b] = dict(lastTop=freq, offsetLimitCm=(n - 4 * freq * H) / (1 - 4 * freq))
    return dict(
        peakBound=high,
        maxCenter=7 / 8 + y[2] / 16,
        gap=G - (7 / 8 + y[2] / 16),
        targetDuration=d(2 * (1 - G)),
        exactDurationRange=d(np.array([qmin, qmax])),
        minimumSpan=span,
        areaPossible=Q * span < 1 - y[4],
        fullAreaPossible=(1 - G < Q) & (Q < 1 - y[4]),
        throat=bounds,
    )


def empirical_bound(group, c):
    """Conditional upper bound on the fraction with coefficient dot data <= 0."""
    mu, sd = MEAN[group], SD[group]
    low = mu @ c - 0.005 * abs(c).sum()
    sigma = (sd + 0.005) @ abs(c)
    bound = 1 if low <= 0 else sigma**2 / (sigma**2 + low**2)
    return dict(lowerMean=low, upperSD=sigma, upperFraction=bound)


def variation(group):
    H, n, c, s, m, g, e = np.eye(7)
    # Inequalities are necessary only. Use a different duration or set of
    # endpoints per row if desired, without assuming any covariance.
    out = dict(
        equalCenterFull=empirical_bound(group, H - 8 * g),
        equalCenterAny=empirical_bound(group, 2 * H - 16 * g - n),
        equalCenterMid=empirical_bound(group, 4 * H - 32 * g - n),
    )
    for name, t in [("mid", (s + H - m) / 2), ("low", s)]:
        # Scale every length by H before applying moment bounds. With a
        # lower-belly at N/2 and full traversal, b-a > 1-G/2H-N/4H.
        rows = {}
        for key, span in [
            ("full", H),
            ("all", H - g / 2 - n / 4),
            ("free", H - g / 2 - n / 2),
        ]:
            rows[key] = [empirical_bound(group, q * span - H + t) for q in Q]
        out[name] = rows
    return out


def robustness(group, spectra):
    cm = MEAN[group]
    offset = np.arange(101) / 10
    rounding = cm + np.array(list(product([-0.005, 0.005], repeat=7)))
    stress = cm + np.r_[np.diag(SD[group]), -np.diag(SD[group])]
    out = {}
    for name, markers in [
        ("rounding", [ruler(c)[0] for c in rounding]),
        ("singleSD", [ruler(c)[0] for c in stress]),
        ("offset", [ruler(cm, base=x)[0] for x in offset]),
    ]:
        y = np.array(markers)
        checks = assessment(spectra, y)
        counts = {}
        for b, r in checks.items():
            counts[b] = {
                k: r[k].sum(0)
                for k in ("hit", "lower", "A", "B", "strict", "tailB", "tailStrict")
            }
            if name == "offset":
                counts[b]["passingOffsetsCm"] = offset[r["lower"]]
        out[name] = dict(n=len(y), results=counts, min=y.min(0), max=y.max(0))
    return out


# Sonenblum et al., 2020, Table 2. Apex tissue distance in cm, all reported means.
OFFSETS = (0, 0.95, 1.38, 1.53, 2.13)


def moving_markers(cm, b):
    """All scoring changes on a continuum of common vertical origin shifts."""
    H = cm[0]
    u = H * ruler(cm)[0]
    v = np.array([0, 0.5, 1, 1, 1, 1, 1])

    def midpoint(x):
        return (x[1:] + x[:-1]) / 2

    a = midpoint(u)
    k = midpoint(v)
    vals = np.arange(b + 1) / b

    def points(x, y, f):
        return [(x - f0 * H) / (y - f0) for f0 in f if abs(y - f0) > 1e-12]

    events = list(OFFSETS)
    for x, y in zip(a, k, strict=True):
        events += points(x, y, vals)
    # Area majority iff 1-G < q < 1-T, which also implies center in Brow.
    for x, y in zip(u[4:6], v[4:6], strict=True):
        events += points(x, y, 1 - Q)
    events = np.unique(np.round([d for d in events if 0 <= d <= max(OFFSETS)], 12))
    assert events[0] == 0 and events[-1] == max(OFFSETS)
    x = np.sort(np.r_[events, midpoint(events)])
    Y = np.array([ruler(cm, base=d)[0] for d in x])
    # Check the algebra used in generating all possible thresholds.
    exact = (a - k * x[:, None]) / (H - x[:, None])
    computed = (Y[:, 1:] + Y[:, :-1]) / 2
    np.testing.assert_allclose(computed, exact, atol=2e-14, rtol=0)
    # Each cutoff moves down, including ties at any coordinate. A tie rounds
    # upward in region and so has the same index as the right-hand interval.
    idx = np.ceil(np.round(exact * b, 10)).astype(int)
    assert np.all(np.diff(idx, axis=0) <= 0)
    np.testing.assert_array_equal(idx[3::2], idx[2:-1:2])
    return Y, x


def fixed_trials():
    """Matches the original full-precision representative of each signature."""
    with np.load(CACHE / "comparisons.npz") as d:
        cols = {
            k: d[k]
            for k in [
                "which",
                "geometry",
                "gesture",
                "mixture",
                "signature",
                "bins",
                "span",
                "studio_top",
                "studio_ok",
                "studio_region",
            ]
        }
    subset = {}
    for b in BINS:
        ids = np.flatnonzero(cols["bins"] == b)
        key = np.column_stack(
            [
                cols["which"][cols["geometry"][ids]],
                cols["gesture"][ids],
                cols["mixture"][ids],
            ]
        )
        order = np.lexsort(key.T[::-1])
        signatures, first = np.unique(cols["signature"][ids[order]], return_index=True)
        assert np.array_equal(signatures, np.arange(45012))
        subset[b] = ids[order[first]]
        selected = key[order[first]]
        if b == BINS[0]:
            settings = selected
        else:
            assert np.array_equal(selected, settings)
    return cols, subset, settings


def target_hits(power, span, y):
    v = classify(power, y)
    return v["ok"] & (v["region"] == [0, 1, 2, 3, 4, 5, 5]) & (span < 1 - 1e-10)


def records(hit, upper, strict):
    lower = hit[:, :5].all(axis=1)
    A = lower[:, None] & hit[:, 5:]
    B = lower[:, None] & upper
    C = lower[:, None] & strict
    return np.column_stack([lower, A, B, C])


def summarize(mask):
    count = mask.sum(axis=0)
    return dict(lower=count[0], A=count[1:3], B=count[3 : D + 3], strict=count[D + 3 :])


def dense_screen(power, Y):
    """Whole-pass readings of lower five, then final third of Om."""
    b = power.shape[-1] - 1
    targets = np.arange(6)
    edges = (Y[:, 1:] + Y[:, :-1]) / 2
    starts = np.ceil(np.round(edges * b, 10)).astype(int)
    rounded = np.searchsorted(np.round(np.arange(b + 1) / b, 14), np.round(edges, 14))
    np.testing.assert_array_equal(rounded, starts)
    first = np.column_stack([np.zeros(len(starts), int), starts[:, :-1]])
    cdf = np.concatenate(
        [np.zeros((*power.shape[:-1], 1)), np.cumsum(power, axis=-1)], axis=-1
    )
    share = (cdf[:, targets, starts] - cdf[:, targets, first]) / cdf[
        :, :, -1, None
    ].transpose(0, 2, 1)
    near = power >= 0.99 * power.max(axis=-1, keepdims=True)
    lo = near.argmax(-1)
    hi = b - near[..., ::-1].argmax(-1)
    fit = (lo[:, None, :] >= first) & (hi[:, None, :] < starts)
    # Compare leaders and power with the single-ruler routine on each end.
    for i in [0, 1, len(Y) - 1]:
        chk = classify(power, Y[i])
        np.testing.assert_allclose(
            share[:, i, :], chk["share"][:, targets, targets], atol=5e-12, rtol=0
        )
        np.testing.assert_array_equal(
            fit[:, i, :], (chk["region"] == targets) & ~chk["tied"]
        )
    assert ((Y[:, 4] < 0.75) & (Y[:, 5] > 0.75)).all()
    assert abs(share - 0.5).min() > 5e-11
    majority = share > 0.5
    top = fit & majority
    return dict(
        lower=top[:, :, :5].all(axis=(1, 2)),
        hum=majority[:, :, 5].all(),
        strict=top[:, :, 5].all(),
        weakest=share[:, :, :5].min((1, 2)),
        humMin=share[:, :, 5].min(),
    )


def joint_bounds(studio):
    """Corners suffice for the extrema of every linear fractional midpoint."""
    ys = [studio]
    for group, mu in MEAN.items():
        for signs, d in product(product([-1, 1], repeat=6), (0, max(OFFSETS))):
            cm = mu + np.r_[signs, 0] * SD[group]
            ys.append(ruler(cm, base=d)[0])
    y = np.vstack(ys)
    a = np.round((y[:, 1:] + y[:, :-1]) / 2, 14)
    left = np.r_[0, a.max(axis=0)[:-1]]
    right = a.min(axis=0)
    assert (left < right).all()
    return dict(
        left=left,
        right=right,
        min_y=y.min(0),
        max_y=y.max(0),
        areaMin=np.clip((a[:, 5] - np.maximum(0.75, a[:, 4])) / 0.25, 0, 1).min(),
        n=len(y),
    )


def exact_box(bounds):
    """Recover exact rational marker limits from centimetres at two decimals."""
    edge = []
    for key in ("min_y", "max_y"):
        # The largest denominator before reduction is twice a sitting
        # height in hundredths of a centimetre. Studio is also rational.
        row = [Fraction(float(y)).limit_denominator(20000) for y in bounds[key]]
        np.testing.assert_allclose(
            [float(v) for v in row], bounds[key], rtol=0, atol=2e-14
        )
        edge.append(row)
    low, high = edge
    assert all(a < b for a, b in zip(high[:-1], low[1:], strict=True))
    return low, high


def cut_indices(b, i, low, high):
    prev = Fraction(0) if i == 0 else high[i - 1]
    following = low[i + 1]
    # Move the center through every possible value. For each lower
    # cutoff find the first possible upper cutoff, handling exact ties.
    L, R = (low[i] + prev) / 2, (low[i] + following) / 2
    starts = np.arange(ceil(L * b), ceil((high[i] + prev) * b / 2) + 1)
    ends = np.maximum(ceil(R * b), starts + floor((R - L) * b))
    assert (ends > starts).all()
    # Independent verification by scanning every open cell of the
    # 1D partition. At a transition, ties give the previous index.
    a, t = float(low[i]), float(high[i])
    y = np.arange(b + 1) / b
    cuts = np.unique(
        np.round(
            np.clip(np.r_[a, t, 2 * y - float(prev), 2 * y - float(following)], a, t),
            13,
        )
    )
    probes = np.r_[a, 0.5 * (cuts[1:] + cuts[:-1])]
    x = np.ceil(np.round(b * (probes + float(prev)) / 2, 9)).astype(int)
    z = np.ceil(np.round(b * (probes + float(following)) / 2, 9)).astype(int)
    np.testing.assert_array_equal(starts, np.unique(x))
    np.testing.assert_array_equal(
        ends, np.minimum.reduceat(z, np.flatnonzero(np.r_[True, np.diff(x) > 0]))
    )
    return starts, ends


def guaranteed_bands(bounds, b, i):
    low, high = bounds["min_y"], bounds["max_y"]
    prev = high[i - 1] if i else 0.0
    x = np.linspace(low[i], high[i], 33 if i else 2)
    L = b * 0.5 * (prev + x[1:])
    R = b * 0.5 * (low[i + 1] + x[:-1])
    assert (L < R).all()
    return list(zip(L, R, strict=True))


def integral_profiles(x, w, b, bounds):
    """Power measured by integrating the frequency continuum for each seed."""
    n = x.shape[-1] - 1
    f = x[:, :, :-1] * b
    phi = np.zeros_like(f)
    phi[:, :, 1:] = np.cumsum((np.pi / n) * (f[:, :, 1:] + f[:, :, :-1]), -1)
    voices = (np.sqrt(w[:, :, :-1]) * np.exp(1j * phi))[:, :, ::-1]
    out = np.ones((len(x), 5))
    for i in range(5):
        bands = guaranteed_bands(bounds, b, i)
        for j, z in enumerate(voices[:, i]):
            mass = integrated(z, 0, b)[-1]
            out[j, i] = min(integrated(z, u, v)[-1] for u, v in bands) / mass
    return out


def timing(bounds):
    """Every ending aligned to a native sample. Preserve each complete carrier."""
    low, high = exact_box(bounds)
    hum_min = (high[4] + high[5]) / 2
    hum_max = (low[5] + 1) / 2
    mask = (PERCENT[:, 0] / 100 < float(low[1]) / 2) & (
        PERCENT[:, 1] / 100 > float((high[5] + 1) / 2)
    )
    pairs = PERCENT[mask]
    pairs = pairs[np.argsort(100 - pairs[:, 1] + pairs[:, 0], kind="stable")] / 100
    assert np.array_equal(pairs[0], [0, 1])
    x, y = pairs.T
    width = (y - x)[:, None] * (0.5 - 0.5 * np.cos(np.pi * np.arange(1, N + 1) / N))
    area = (width > 2 * (y[:, None] - float(hum_max)) + 1e-12) & (
        width < float(1 - high[4]) - 1e-12
    )
    worst = np.ones_like(width)
    continuum = worst.copy()
    peak = area.copy()
    for b, step in product(BINS, (1, 2)):
        left, right = cut_indices(b, 5, low, high)
        bands = guaranteed_bands(bounds, b, 5)
        lo = ceil(b * hum_min)
        hi = ceil(b * hum_max)
        for i, (a, c) in enumerate(pairs):
            z = reverse_voice(a, c, b, step)
            p = np.cumsum(z[:, None] * basis(len(z), b), axis=0)
            power = abs(p[step - 1 :: step]) ** 2
            near = power >= 0.99 * power.max(1, keepdims=True)
            peak[i] &= ~near[:, :lo].any(1) & ~near[:, hi:].any(1)
            f = np.column_stack([np.zeros(N), np.cumsum(power, axis=1)])
            part = (f[:, right] - f[:, left]) / f[:, -1, None]
            worst[i] = np.minimum(worst[i], part.min(1))
            total = integrated(z, 0, b)
            mass = np.min([integrated(z, m, r) for m, r in bands], 0)
            continuum[i] = np.minimum(continuum[i], mass / total)
    assert min(np.min(abs(v - 0.5)) for v in [worst, continuum]) > 1e-10
    hit = area & (worst > 0.5)
    verified = hit & (continuum > 0.5)
    return dict(
        n=len(pairs),
        area=record(area),
        integer=record(hit),
        both=record(verified),
        strict=record(verified & peak),
        thirdNative=worst[:, N // 3 - 1].min(),
        thirdIntegral=continuum[:, N // 3 - 1].min(),
    )


def sliding(power, bounds):
    """Minimum region power on an axis-aligned box of normalized markers."""
    b = power.shape[-1] - 1
    low, high = exact_box(bounds)
    cdf = np.concatenate(
        [np.zeros((*power.shape[:-1], 1)), np.cumsum(power, axis=-1)], axis=-1
    )
    worst = np.empty(power.shape[:-1])
    for i in range(6):
        starts, ends = cut_indices(b, i, low, high)
        mass = (cdf[:, i, ends] - cdf[:, i, starts]) / cdf[:, i, -1, None]
        worst[:, i] = mass.min(1)
    assert abs(worst - 0.5).min() > 5e-11
    return worst


def robust(power, bounds):
    f = np.round(np.arange(power.shape[-1]) / (power.shape[-1] - 1), 14)
    inside = (f >= bounds["left"][:, None]) & (f < bounds["right"][:, None])
    p = (power * inside).sum(-1) / power.sum(-1)
    near = power >= 0.99 * power.max(-1, keepdims=True)
    peaks = (~near | inside).all(-1)
    test = (p > 0.5) & peaks
    assert abs(p - 0.5).min() > 5e-11
    worst = sliding(power, bounds)
    lo, hi = bounds["min_y"], bounds["max_y"]
    left = np.r_[0, (hi[1:] + hi[:-1])[:-1] / 2]
    right = (lo[1:] + lo[:-1]) / 2
    expanded = (f >= left.round(14)[:, None]) & (f < right.round(14)[:, None])
    expanded_peaks = (~near | expanded).all(-1)
    assert np.all(~expanded | inside)
    assert (worst >= (power * expanded).sum(-1) / power.sum(-1) - 5e-12).all()
    guaranteed = ((worst > 0.5) & expanded_peaks)[:, :5].all(1)
    return dict(
        sliding=worst[:, :5],
        humSliding=worst[0, 5],
        uniform=guaranteed,
        uniformPeaks=expanded_peaks[:, :5],
        humUniformPeak=expanded_peaks[0, 5],
        guaranteed=test[:, :5].all(1),
        peakFailure=(~peaks[:, :5]).any(1),
        limits=p[:, :5],
        peaks=peaks[:, :5],
        humLower=p[0, 5],
        humPeak=peaks[0, 5],
    )


def recheck(s, settings, ids):
    summary = {}
    passed = np.ones(len(ids), bool)
    exact = passed.copy()
    bounds = joint_bounds(guides(s)["studio"])
    rows = []
    for id, (loc, j, k) in zip(ids, settings[ids], strict=True):
        cfg = s["places"][loc]["config"]
        rows.append(dict(id=int(id), **cfg, **s["dynamics"][j], mix=MIX[k]))
    cells = geometry(s)
    tables = {}
    for n in (1024, 2048):
        src = source(s, n)
        h, w = map(
            np.stack,
            zip(
                *(
                    render(src, cells[loc], s["dynamics"][j], MIX[k])
                    for loc, j, k in settings[ids]
                )
            ),
        )
        x, area = coordinates(0, 1, n)
        area[np.arange(n + 1) / n < 2 / 3] = 0
        assert (np.ptp(h[:, :5], axis=-1) < 1 - 1e-10).all()
        for b, pad in product(BINS, (1, 16, 32)):
            f = b * pad
            if f not in tables:
                Y = [guides(s)["studio"]]
                for cm in MEAN.values():
                    u, _ = moving_markers(cm, f)
                    Y.extend([u[0], *u[1::2], u[-1]])
                tables[f] = np.vstack(Y)
            p = carrier(h[:, :5], w[:, :5], b, zero_pad=pad)
            tail = carrier(x, area, b, zero_pad=pad)
            combined = np.concatenate(
                [p, np.broadcast_to(tail, (len(p), 1, len(tail)))], axis=1
            )
            report = dense_screen(combined, tables[f])
            report["stress"] = robust(combined, bounds)
            if pad == 1:
                report["integrals"] = integral_profiles(h, w, b, bounds)
            summary[f"{n}/{b}/{pad}"] = report
            passed &= report["lower"] & report["hum"]
            exact &= report["lower"] & report["strict"]
            if n == 1024 and pad == 1:
                assert report["lower"].all() and report["strict"]
    return dict(
        settings=rows,
        checks=summary,
        passed=passed,
        strict=exact,
        bounds=bounds,
        timing=timing(bounds),
    )


def grid(s, spec):
    """No search over anatomy. Score every fixed model and all matched intersections."""
    data, where, settings = fixed_trials()
    cells = geometry(s)
    src = source(s)
    primary = guides(s)["studio"]
    names = [group + f"_{d:.2f}" for group in MEAN for d in OFFSETS]
    result = {}
    measures = {}
    for b in BINS:
        idx = where[b]
        spans = data["span"][idx]
        top = data["studio_top"][idx]
        labels = np.arange(5)
        named = {"studio": primary}
        for group, cm in MEAN.items():
            for d in OFFSETS:
                named[group + f"_{d:.2f}"] = ruler(cm, base=d)[0]
        # A single global maximum in each target is a necessary condition.
        # The continuum intersection includes Studio, so it is screened too.
        allowed = np.zeros(len(idx), bool)
        for y in named.values():
            allowed |= (
                (regions(top[:, :5], y) == labels) & (spans[:, :5] < 1 - 1e-10)
            ).all(1)
        ids = np.flatnonzero(allowed)
        ps = []
        for j in range(0, len(ids), 64):
            h, w = map(
                np.stack,
                zip(
                    *(
                        render(src, cells[loc], s["dynamics"][motion], MIX[mix])
                        for loc, motion, mix in settings[ids[j : j + 64]]
                    )
                ),
            )
            ps.append(carrier(h, w, b))
        power = np.concatenate(ps)
        np.testing.assert_allclose(power.argmax(axis=-1) / b, top[ids], atol=1e-11)
        rt = (
            data["studio_ok"][idx]
            & (data["studio_region"][idx] == [0, 1, 2, 3, 4, 5, 5])
            & (spans < 1 - 1e-10)
        )
        np.testing.assert_array_equal(target_hits(power, spans[ids], primary), rt[ids])
        assert not rt[~allowed, :5].all(1).any()
        row = {}

        def add(name, Y):
            # Every named ruler also gets stepped through the scoring routine
            # with exactly the original measurements. Varying continuous base
            # shifts need each distinct bin allocation only once.
            y = np.atleast_2d(Y)
            raw = ((y[:, 1:] + y[:, :-1]) / 2) * b
            starts = np.ceil(np.round(raw, 10)).astype(int)
            rounded = np.searchsorted(
                np.round(np.arange(b + 1) / b, 14), np.round(raw / b, 14), side="left"
            )
            np.testing.assert_array_equal(rounded, starts)
            indices = np.unique(starts, axis=0, return_index=True)[1]
            check = np.ones((len(ids), 7), bool)
            for ix in indices:
                check &= target_hits(power, spans[ids], y[ix])
            upper = assessment({b: spec[b]}, y)[b]
            combined = np.zeros((len(idx), 3 + 2 * D), bool)
            combined[ids] = records(
                check, upper["tailB"].all(0), upper["tailStrict"].all(0)
            )
            row[name] = combined

        for name, y in named.items():
            add(name, y)
        for group, cm in MEAN.items():
            Y, offsets = moving_markers(cm, b)
            add(group + "_continuous", np.vstack([Y[0], Y[1::2], Y[-1]]))
            np.testing.assert_array_equal(
                Y[np.isin(offsets, OFFSETS)],
                np.array([ruler(cm, base=d)[0] for d in OFFSETS]),
            )
        for d in OFFSETS:
            seated = [row[g + f"_{d:.2f}"] for g in MEAN]
            row[f"both_{d:.2f}"] = np.logical_and.reduce(seated)
            row[f"both_studio_{d:.2f}"] = row[f"both_{d:.2f}"] & row["studio"]
        row["allNamed"] = np.logical_and.reduce([row[k] for k in names + ["studio"]])
        row["allOffsets"] = np.logical_and.reduce(
            [row[g + "_continuous"] for g in MEAN] + [row["studio"]]
        )
        assert (row["allNamed"] | ~row["allOffsets"]).all()
        assert np.array_equal(row["studio"][:, 0], rt[:, :5].all(1))
        measures[b] = row
        print("screened", len(idx), "recomputed", len(ids), "at", b)
    for b in [*BINS, "all"]:
        rows = (
            measures[b]
            if b != "all"
            else {
                k: np.logical_and.reduce([measures[a][k] for a in BINS])
                for k in measures[BINS[0]]
            }
        )
        result[b] = {k: summarize(r) for k, r in rows.items()}
    assert (
        result[256]["studio"]["lower"] == 38 and result["all"]["studio"]["lower"] == 27
    )
    result["dense"] = recheck(s, settings, np.flatnonzero(rows["allOffsets"][:, 0]))
    return result


def run():
    s = inputs()
    spectra, spans = prepare(s)
    Y = guides(s)
    allow = {}
    checks = {}
    for group, cm in MEAN.items():
        for eye in [False, True]:
            name = group + ("_eye" if eye else "")
            y, span = ruler(cm, eye)
            Y[name] = y
            allow[name] = allowable(y, span, spectra["reference"])
        checks[group] = dict(
            analytic=analytic(cm, spectra["reference"]),
            variation=variation(group),
            robustness=robustness(group, spectra["reference"]),
        )
    out = dict(
        sounds=SOUNDS,
        durations=DURATIONS,
        examples=references(Y, spectra, spans),
        free=allow,
        checks=checks,
        placements=placements(Y, spectra["reference"]),
        grid=grid(s, spectra["reference"]),
    )
    for name, rows in out["examples"].items():
        trial = rows["reference"][256]
        print(
            name,
            np.round(rows["centers"], 4),
            np.round(trial["share"], 3),
            "B",
            trial["B"].astype(int),
        )
    for group, test in checks.items():
        print(group, "at 256", allow[group][256]["belly"])
        print(group, test["analytic"]["targetDuration"])
    print("shared endpoint counts", out["placements"]["shared"]["all"])
    dump("body.json", out)


if __name__ == "__main__":
    run()
