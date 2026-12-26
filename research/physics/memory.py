"""Offline acoustic decay comparisons. Read MEMORY.md before interpreting.

Seconds and hertz enter the passive decay envelope only. The Studio display
uses dimensionless positions and cycles per pass regardless of duration.
"""

from collections import defaultdict
from itertools import product
import zipfile

import numpy as np
from scipy.linalg import expm
from scipy.stats import spearmanr

from prefix import lag_budget, masks, quadratic, radius_cap, split, terms, waveform
from scoring import CACHE, carrier, classify, dump, guides, inputs
from sweeps import geometry, reference_index, render, source

# Hanna, Smith & Wolfe 2016, Table II, R1–R4, Hz. Excludes anti-resonances
# and the low-frequency tissue resonance. Group means, never minimum widths.
HSW = dict(
    menClosed=[45, 60, 65, 75],
    menPhonating=[85, 90, 85, 95],
    womenClosed=[70, 75, 75, 95],
    womenPhonating=[75, 90, 90, 90],
)
# Include 35 Hz, Fujimura & Lindqvist 1971, and the /m/ first formant, 60 Hz.
WIDTHS = sorted({0, 1, 2, 5, 10, 15, 20, 35, 60}.union(*HSW.values()))
SECONDS = [0.25, 0.5, 1, 3, 4, 10, 32]
GAINS = [1, 10, 100]
RESOLUTIONS = [(1024, 256), (1024, 128), (1024, 384), (2048, 256)]
BANDS = {
    "wide": (100, 300, 8000, 10000),
    "box": (100, 100, 10000, 10000),
    "low": (150, 300, 3000, 3500),
}
STEP = 0.961304  # Nominal spacing, Hz
SIZE = 32768
TIMES = np.arange(-SIZE // 2, SIZE // 2) / (SIZE * STEP)
INDICES = np.argsort(np.abs(TIMES))
FGRID = np.arange(SIZE // 2 + 1) * STEP


def amplitude(product):
    return np.exp(-np.pi * product)


def velocity(f, f0, width):
    # Transfer from force to velocity, normalized to unit resonant response.
    return 1j * width * f / (f0**2 - f**2 + 1j * width * f)


def check_oscillator():
    for f0, width in product([250, 500, 1500, 3500], WIDTHS):
        if width:
            limits = (np.sqrt(width**2 + 4 * f0**2) + np.array([-width, width])) / 2
            np.testing.assert_allclose(
                abs(velocity(limits, f0, width)) ** 2, 0.5, rtol=1e-10
            )
        # Direct integration of the second-order homogeneous equation by
        # matrix exponential, starting on the decaying complex mode.
        w = 2 * np.pi * f0
        a = -np.pi * width
        pole = a + 1j * np.sqrt(w**2 - a**2)
        gen = np.array([[0, w], [-w, 2 * a]])
        x0 = np.array([1, pole / w])
        for dt in [0.0001, 0.001, 0.01, 0.05, 0.1]:
            x = expm(gen * dt) @ x0
            np.testing.assert_allclose(
                x, x0 * np.exp(pole * dt), atol=1e-11, rtol=1e-10
            )
            np.testing.assert_allclose(abs(x[0]), amplitude(width * dt), atol=1e-11)
    return [
        {
            "widthHz": b,
            "time20dBms": 1000 * np.log(10) / (np.pi * b) if b else None,
            "timesMs": [20, 50, 100, 250],
            "amplitude": amplitude(b * np.array([0.02, 0.05, 0.1, 0.25])),
            "energy": amplitude(2 * b * np.array([0.02, 0.05, 0.1, 0.25])),
        }
        for b in WIDTHS
    ]


def durations():
    # Mirror carry.py's vowel labels and first two symmetric repetitions.
    # Label-only check on the same archive. No waveforms or tracks opened.
    vowels = set("a e^ e i y u o^ x x^ a~ e~ x~ o~ o".split())
    groups = defaultdict(list)
    with zipfile.ZipFile(CACHE / "PB2007.zip") as z:
        for path in sorted(z.namelist()):
            if not path.endswith(".lab"):
                continue
            rows = [
                line.split()
                for line in z.read(path).decode().splitlines()
                if line.strip()
            ]
            labels = [(int(a), int(b), k) for a, b, k in rows if not k.startswith("_")]
            if len(labels) != 3:
                continue
            v, c, u = [x[2] for x in labels]
            if v not in vowels or v != u or c in vowels:
                continue
            a, b, _ = labels[2]
            groups[v, c].append((b - a) / 1e7)
    out = {}
    for group in ["all", "a", "analogues"]:
        time = np.array(
            [
                s
                for (v, c), vs in groups.items()
                if len(vs) >= 2
                and (group != "a" or v == "a")
                and (group != "analogues" or c in ["l", "v", "j", "r", "s^"])
                for s in vs[:2]
            ]
        )
        assert time.min() > 0
        out[group] = dict(
            n=len(time),
            ms=np.percentile(time * 1000, [0, 5, 50, 95, 100]),
            decay={
                str(b): dict(
                    half=np.percentile(amplitude(time * b / 2), [50, 95, 100]),
                    late=np.percentile(amplitude(time * b * 0.9), [50, 95, 100]),
                )
                for b in WIDTHS
            },
        )
    assert out["all"]["n"] == 514
    return out


def taper(values):
    left, start, end, right = values
    if left == start:
        return ((FGRID >= left) & (FGRID <= right)).astype(float)
    up = np.clip((FGRID - left) / (start - left), 0, 1)
    down = np.clip((right - FGRID) / (right - end), 0, 1)
    return (1 - np.cos(np.pi * up)) * (1 - np.cos(np.pi * down)) / 4


def driven(response, width, k, delays, explicit=False):
    """An upper bound on any delayed output divided by best concurrent output.

    All inputs have length width and unit energy. The concurrent operator has
    Toeplitz entries g[j-k], while the delayed one has entries g[j+d+k+1] if
    input columns are counted backwards. 'response' is centered on its peak.
    """
    n = len(response)
    center = n // 2
    assert 2 * width + np.max(delays) <= center
    index = np.arange(1 - width, width)
    integral = np.r_[
        0.0, np.cumsum(response[center + index] * np.exp(-2j * np.pi * k / n * index))
    ]
    inside = integral[width:] - integral[:-width]
    # A complex test vector bounds the real operator as well. Its response
    # ratio is an energy-weighted mean over its real and imaginary parts.
    active = np.mean(abs(inside) ** 2)
    assert active > 0
    if explicit:
        ii = np.arange(width)
        mat = response[center + ii[:, None] - ii]
        v = np.exp(2j * np.pi * k / n * ii)
        np.testing.assert_allclose(mat @ v, v * inside, atol=1e-12)
        assert active <= np.linalg.norm(mat, 2) ** 2 * (1 + 1e-10)
    upper = []
    for d in delays:
        positions = center + d + np.arange(1, 2 * width)
        taps = response[positions]
        norm_f = (taps**2) @ (width - np.abs(index))
        # Restrict the impulse response to just these contributing lags.
        # The full circulant has squared norm equal to the largest squared
        # DFT magnitude, independent of a common shift.
        norm_c = np.max(abs(np.fft.rfft(taps, n=n)) ** 2)
        if explicit:
            matrix = response[center + d + 1 + ii[:, None] + ii]
            np.testing.assert_allclose(np.sum(matrix**2), norm_f)
            assert np.linalg.norm(matrix, 2) ** 2 <= min(norm_f, norm_c) * (1 + 1e-10)
        upper.append(min(norm_f, norm_c) / active)
    return np.asarray(upper)


def matrix_controls():
    rng = np.random.default_rng(7412)
    for n in (128, 256, 512):
        for width in [5, 11, 25]:
            sample = rng.normal(size=n)
            tests = [0, 3, 8]
            for k in [1, 25, n // 2]:
                driven(sample, width, k, tests, explicit=True)
                unit = np.zeros(n)
                unit[n // 2] = 1.0
                np.testing.assert_allclose(driven(unit, width, k, tests), 0.0)
                unit[n // 2 + 2 * width] = 2.0
                assert driven(unit, width, k, tests)[1] >= 3.999
    return 27


def spread(spec):
    x = np.fft.irfft(spec, n=SIZE)
    np.testing.assert_allclose(
        np.sum(x**2), 2 * np.sum(abs(spec) ** 2) / SIZE, rtol=1e-12
    )
    aligned = np.roll(x, SIZE // 2 - np.argmax(abs(x)))
    mass = aligned**2 / np.sum(x * x)
    cumulative = np.cumsum(mass[INDICES])
    zi = np.searchsorted(cumulative, [0.90, 0.99, 0.999])
    radii = 1000 * np.abs(TIMES[INDICES[zi]])
    before = np.array([mass[TIMES < -v].sum() for v in [0.02, 0.05, 0.1]])
    after = np.array([mass[TIMES > v].sum() for v in [0.02, 0.05, 0.1]])
    width = int(np.floor(0.15 * SIZE * STEP))
    delays = np.ceil(np.array([0.02, 0.05, 0.10, 0.15, 0.20]) * SIZE * STEP).astype(int)
    carrier_bin = int(np.flatnonzero(abs(spec) >= (1 - 1e-10) * np.max(abs(spec)))[0])
    delayed = driven(aligned, width, carrier_bin, delays)
    mirrored = driven(np.roll(aligned[::-1], 1), width, carrier_bin, delays)
    return dict(
        radii=radii,
        before=before,
        after=after,
        outside=before + after,
        delayedUpper=delayed,
        conjugateUpper=mirrored,
    )


def inverse_controls(windows):
    params = {"instant": np.ones_like(FGRID)}
    for b in [5, 35, 75]:
        params[str(b)] = velocity(FGRID, 1500, b)
    out = {}
    delay = np.exp(-2j * np.pi * np.arange(len(FGRID)) * 633 / SIZE)
    for name, spec in params.items():
        out[name] = {}
        for band, window in windows.items():
            result = spread(spec * window)
            moved = spread(spec * window * delay)
            for key, values in result.items():
                np.testing.assert_allclose(values, moved[key], atol=1e-12)
            out[name][band] = result
    assert out["instant"]["wide"]["outside"][1] < out["instant"]["box"]["outside"][1]
    for b in [5, 35, 75]:
        estimate = -np.log(1 - np.array([0.9, 0.99, 0.999])) / (2 * np.pi * b) * 1000
        np.testing.assert_allclose(out[str(b)]["wide"]["radii"], estimate, atol=1.0)
    return out


def dvtd():
    windows = {key: taper(limits) for key, limits in BANDS.items()}
    out = dict(controls=inverse_controls(windows), matrixChecks=matrix_controls())
    for method in ["measured", "calculated"]:
        files = sorted((CACHE / "tracts").glob("*-vvtf-" + method + ".txt"))
        assert len(files) == 44
        rows = {key: [] for key in windows}
        for path in files:
            f, mag, phase = np.loadtxt(path, skiprows=1).T
            n = np.searchsorted(FGRID, 10000)
            assert len(f) >= n and abs(f[:n] - FGRID[:n]).max() < 0.01
            support = FGRID[:n] >= 100
            assert np.min(f[:n][support]) >= 100 and np.max(f[:n][support]) <= 10000
            spec = np.zeros(len(FGRID), complex)
            spec[:n] = mag[:n] * np.exp(1j * phase[:n])
            for key, window in windows.items():
                rows[key].append(spread(spec * window))
        kind = np.array([int(path.name.split("-")[1]) for path in files])
        out[method] = {}
        for key, entries in rows.items():
            groups = {
                "all": np.ones(44, bool),
                "vowels": (kind < 9) | (kind > 14),
                "consonants": (kind >= 9) & (kind <= 14),
                "tenseA": kind == 1,
                "laxA": kind == 15,
            }
            out[method][key] = {
                s: dict(
                    n=int(mask.sum()),
                    **{
                        q: np.percentile(
                            np.array([e[q] for e in entries])[mask],
                            [0, 50, 100],
                            axis=0,
                        )
                        for q in entries[0]
                    },
                )
                for s, mask in groups.items()
            }
        out[method]["agreement"] = {}
        for band in ["box", "low"]:
            a, b = [
                np.array([r["radii"] for r in rows[k]])[:, 1] for k in ("wide", band)
            ]
            out[method]["agreement"][band] = dict(
                rank=float(spearmanr(a, b).statistic),
                medianAbsoluteMs=float(np.median(abs(a - b))),
            )
    return out


def lag_bounds(trial, h, w, n, bins, guide, target):
    """At moving cuts j, compute how large a suffix error could be tolerated.

    A single nonpositive upper bound excludes a majority for that class.
    Earlier samples may change without respecting the decay assumption.
    """
    z = waveform(h, w, bins)
    chosen, window = masks(n, bins, guide, target)
    first = int(np.ceil(n * trial["times"][1]))
    cuts = np.arange(first, int(0.56 * n) + 1, 4 * n // 1024)
    _, r = radius_cap(trial, h, w, cuts[-1])
    slack = []
    for j in cuts:
        tail, energy = split(z, j)
        tail2 = np.vdot(tail, tail).real
        c, v = terms(tail, j, chosen - 0.5 * window)
        free = c + 0.5 * energy + 2 * np.sqrt(energy) * np.linalg.norm(v) + 1e-8
        cap = r[:j]
        penalty, budget = lag_budget(cap, n, bins, 32, n // 512)
        bound = quadratic(tail, j, chosen, window, penalty, budget, 0.001)
        norms = np.sqrt(tail2 + np.array([energy, cap @ cap]))
        gaps = np.array([free, bound["halfGapBound"]])
        slack.append(np.sqrt(norms**2 - 2 * np.minimum(gaps, 0)) - norms)
    return first, cuts, np.array(slack)


def decay(u, bt, g):
    return np.minimum(1.0, g * amplitude(bt * np.maximum(u, 0.0)))


def phase_limit(d, bins):
    # Align with the last retained phase by a constant per pass. Include
    # both endpoints of each interval in the backward trapezoidal sum.
    steps = (np.pi * bins / len(d)) * (d[1:] + d[:-1])
    return np.r_[np.cumsum(steps[::-1])[::-1], 0.0]


def radial(h):
    return np.sqrt(2) * np.maximum(0, h * (1 - h)) ** 0.25


def perturbation(h, w, bins, d):
    """Squared complex error over each possible suffix. Two amplitude models."""
    a = np.sqrt(w)
    low, high = np.maximum(0, h - d), np.minimum(1, h + d)
    lo = np.minimum(radial(low), radial(high))
    hi = radial(np.clip(0.5, low, high))
    left = np.stack([np.maximum(0, a - d), lo])
    right = np.stack([np.minimum(1, a + d), hi])
    # The maximum distance for a fixed reference magnitude and angular
    # discrepancy grows up to pi. It is convex in the other magnitude.
    s2 = 4 * np.sin(0.5 * np.minimum(np.pi, phase_limit(d, bins))) ** 2
    sq = np.maximum((a - left) ** 2 + s2 * a * left, (a - right) ** 2 + s2 * a * right)
    return np.cumsum(sq[:, ::-1], axis=1)[:, ::-1]


def validate(h, w, first, bins, dt):
    """Directly perturb whole paths. Only the tail must obey the envelope."""
    n = len(h) - 1
    np.testing.assert_allclose(
        radial(h[first:n]), np.sqrt(w[first:n]), atol=2e-6, rtol=1e-5
    )
    base = waveform(h, w, bins)
    rng = np.random.default_rng(32078)
    for bt, g in product([0, 1, 10, 30, 75, 300, 1000], [1, 100]):
        d = decay(dt, bt, g)
        bound = perturbation(h[:-1], w[:-1], bins, d)
        for sign in [1.0, -1.0, rng.uniform(-1, 1, n)]:
            y = np.r_[np.clip(h[:-1] + sign * d, 0, 1), 1]
            # Integrate forward, independently of the suffix estimate.
            phases = 2 * np.pi / n * np.cumsum((32 + bins * (y[1:] + y[:-1]) / 2))
            z = np.exp(1j * np.r_[0.0, phases[:-1]])
            z *= base[-1] / abs(base[-1]) / z[-1]
            aa = np.clip(np.sqrt(w[:-1]) - sign * d, 0, 1)
            for i, a in enumerate([aa, radial(y[:-1])]):
                sq = abs(a * z - base) ** 2
                err = np.cumsum(sq[::-1])[::-1] - bound[i]
                assert np.max(err[first:]) < 1e-8
    return 14 * 3 * 2


def products(trial, h, w, n, bins, guide, target, check):
    """Sufficient BT products for exclusion. Round up to tenths, then recheck."""
    first, cuts, slack = lag_bounds(trial, h, w, n, bins, guide, target)
    delay = np.arange(n) / n - trial["times"][1]
    tests = validate(h, w, first, bins, delay) if check else 0
    bounds = []
    for g in GAINS:
        tested = {}

        def margins(i):
            if i not in tested:
                d = decay(delay, i / 10, g)
                cost = np.sqrt(perturbation(h[:-1], w[:-1], bins, d)[:, cuts])
                # shape (cut, prefix constraint, suffix constraint)
                tested[i] = slack[:, :, None] - cost.T[:, None, :]
            return tested[i]

        assert np.max(margins(0)) <= 0
        for prefix, ending in product(range(2), range(2)):

            def margin(i):
                return margins(i)[:, prefix, ending].max()

            row = dict(
                gain=g,
                prefix=["energy", "radius"][prefix],
                suffix=["amplitude", "angle"][ending],
            )
            lo, hi = 0, 50000
            if margin(hi) > 1e-6:
                while hi - lo > 1:
                    k = (lo + hi) // 2
                    if margin(k) > 1e-6:
                        hi = k
                    else:
                        lo = k
                assert margin(lo) <= 1e-6 and margin(hi) > 1e-6
                ix = np.argmax(margins(hi)[:, prefix, ending])
                row.update(product=hi / 10, cut=int(cuts[ix]), margin=margin(hi))
            else:
                row.update(product=None, cut=None, margin=None)
            bounds.append(row)
    return dict(text=trial["text"], bounds=bounds, syntheticChecks=tests)


def span_bound(h, visits, bt, g):
    """Minimal height span from consistent intervals inside vowel to nasal."""
    t = np.linspace(0, 1, h.shape[1])
    sel = (t >= visits[:, 1, None]) & (t <= visits[:, 2, None])
    d = decay(t - visits[:, 1, None], bt, g)
    minimum = np.min(np.where(sel, h + d, 3), axis=1)
    maximum = np.max(np.where(sel, h - d, -3), axis=1)
    return np.maximum(0, maximum - minimum)


def span_thresholds(s):
    """BT values above which every covered trajectory exceeds the given span."""
    visits = np.array([p["times"] for p in s["results"]])
    h = source(s)[0]
    out = []
    for g, threshold in product(GAINS, [0.25, 0.50, 0.75]):
        cutoff = []
        for idx in range(len(visits)):

            def sufficient(z):
                return (
                    span_bound(h[idx : idx + 1], visits[idx : idx + 1], z / 100, g)[0]
                    > threshold + 1e-6
                )

            low, high = 0, 50000
            assert not sufficient(low) and sufficient(high)
            while low + 1 < high:
                mid = (low + high) // 2
                if sufficient(mid):
                    high = mid
                else:
                    low = mid
            assert sufficient(high) and not sufficient(low)
            cutoff.append(high / 100)
        out.append(dict(gain=g, span=threshold, product=cutoff))
    return out


def inverse_gain(s, width=0.25):
    """Exact minimum gain for the relaxed discrete span constraint.

    Search all pairs. Resolve large values in log space and verify the answer
    by the independent overlap criterion on each side of the threshold.
    """
    h = source(s)[0]
    t = np.linspace(0, 1, h.shape[1])
    gains = []
    for trial, y in zip(s["results"], h, strict=True):
        _, v, m = trial["times"]
        active = (t >= v) & (t <= m)
        z = y[active]
        elapsed = t[active] - v
        i, j = np.nonzero((z[:, None] - z[None, :]) > width)
        gap = np.log(z[i] - z[j] - width)
        series = []
        for b, duration in product([35, 60, 75], SECONDS):
            log_residual = -np.pi * b * duration * elapsed
            values = gap - np.logaddexp(log_residual[i], log_residual[j])
            location = np.argmax(values)
            bound = values[location]

            def separation(error):
                change = np.exp(np.minimum(0, bound + error + log_residual))
                return np.max(z - change) - np.min(z + change)

            assert abs(separation(0) - width) < 1e-10
            assert separation(-0.1) > width > separation(0.1)
            series.append(
                dict(
                    bandwidth=b,
                    seconds=duration,
                    log10gain=bound / np.log(10),
                    afterVowel=[elapsed[j[location]], elapsed[i[location]]],
                )
            )
        gains.append(dict(text=trial["text"], series=series))
    return gains


def variants(s):
    """A forward sensitivity check interpolating only via passive memory."""
    ref = source(s)
    h, w, _ = ref
    guide = guides(s)["studio"]
    loc = geometry(s)[reference_index(s)]
    gesture = next(
        d for d in s["dynamics"] if d["mode"] == "local" and d["clock"] == "cosine"
    )
    local, ink = render(ref, loc, gesture)
    visits = np.array([p["times"] for p in s["results"]])
    t = np.linspace(0, 1, h.shape[1])
    counts = {}
    for g in GAINS:
        group = {}
        for bt in sorted({b * tt for b, tt in product(WIDTHS, SECONDS)}):
            mixed = decay(t - visits[:, 1, None], bt, g)
            z = h + mixed * (local - h)
            energy = (np.sqrt(w) + mixed * (np.sqrt(ink) - np.sqrt(w))) ** 2
            span = span_bound(h, visits, bt, g)
            assert (np.ptp(z, axis=1) >= span - 1e-10).all()
            hits = []
            for b in [128, 256, 384]:
                r = classify(carrier(z, energy, b), guide)
                ok = (
                    r["ok"]
                    & (r["region"] == [0, 1, 2, 3, 4, 5, 5])
                    & (np.ptp(z, axis=1) < 1 - 1e-10)
                )
                hits.append([int(ok[:5].sum()), int(ok[5]), int(ok[6])])
            group[str(bt)] = dict(span=span, hits=hits)
        counts[str(g)] = group
    return counts


def main():
    s = inputs()
    y = guides(s)["studio"]
    oscillators = check_oscillator()
    pb = durations()
    airway = dvtd()
    print("VCV", pb["all"]["ms"], "VVTF", airway["measured"]["wide"]["all"]["radii"])
    trials = {}
    for n, bins in RESOLUTIONS:
        rows = []
        height, area, _ = source(s, n)
        for i, trial in enumerate(s["results"]):
            rows.append(
                products(trial, height[i], area[i], n, bins, y, min(i, 5), True)
            )
        trials[f"{n}/{bins}"] = rows
        print(n, bins, "all seven spellings by gain, prefix, suffix")
        for k, x in enumerate(rows[0]["bounds"]):
            print(
                x["gain"],
                x["prefix"],
                x["suffix"],
                [row["bounds"][k]["product"] for row in rows],
            )
    check = variants(s)
    result = dict(
        widths=HSW,
        seconds=SECONDS,
        decay=oscillators,
        pb=pb,
        dvtd=airway,
        thresholds=trials,
        local=check,
        span=span_thresholds(s),
        inverse=inverse_gain(s),
    )
    dump("memory.json", result)


if __name__ == "__main__":
    main()
