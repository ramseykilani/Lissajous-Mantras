"""Bounds on whole-pass target power when only the initial signal may change.

See PREFIX.md for the proof and limits. We use a unitary discrete transform.
The ratios agree with scoring.carrier(), which divides its coefficients by N.
"""

from itertools import product

import numpy as np
from scipy.linalg import solve_toeplitz
from scipy.optimize import brentq, minimize

from scoring import carrier, dump, guides, inputs, regions


def waveform(height, area, bins, offset=32):
    """The first n samples enter the DFT. The end sample is used for neither sum."""
    n = len(height) - 1
    f = offset + bins * np.clip(height[:-1], 0, 1)
    phase = np.cumsum((np.pi / n) * (f[1:] + f[:-1]))
    return np.sqrt(np.maximum(0, area[:-1])) * np.exp(1j * np.r_[0.0, phase])


def forward(z):
    return np.fft.fft(z, norm="ortho")


def inverse(z):
    return np.fft.ifft(z, norm="ortho")


def masks(n, bins, guide, target, offset=32):
    band = np.zeros(n)
    selected = np.zeros(n)
    if not 0 <= offset < offset + bins < n / 2:
        raise ValueError("Use the published positive-frequency range")
    band[offset : offset + bins + 1] = 1
    selected[offset : offset + bins + 1] = (
        regions(np.linspace(0, 1, bins + 1), guide) == target
    )
    if not selected.any():
        raise ValueError("Empty target")
    return selected, band


def split(z, j):
    """Preserve samples at and after j. A common phase rotation has no effect."""
    if not 0 < j < len(z):
        raise ValueError("Need nonempty prefix and tail")
    tail = z.copy()
    tail[:j] = 0
    return forward(tail), float(np.vdot(z[:j], z[:j]).real)


def terms(tail_fft, j, symbol):
    q = tail_fft * symbol
    return np.vdot(tail_fft, q).real, inverse(q)[:j]


def simple(tail_fft, j, E, selected, band):
    """Arbitrary earlier complex samples, subject only to the total energy cap E."""

    def bound(fraction):
        c, v = terms(tail_fft, j, selected - fraction * band)
        return c + (1 - fraction) * E + 2 * np.sqrt(E) * np.linalg.norm(v)

    # Any fraction whose bound is nonpositive certifies a ceiling. If the
    # 100% test is inconclusive we keep the trivial fraction bound of 1.
    upper = 1.0
    if bound(1.0) < 0:
        upper = min(1.0, brentq(bound, 0.0, 1.0) + 1.0e-10)
        if upper < 1 and bound(upper) > 1.0e-9:
            raise ArithmeticError("Check share bound")
    c, v = terms(tail_fft, j, selected - 0.5 * band)
    b = 2 * np.linalg.norm(v)
    # The necessary energy floor at 50% solves x²/2 + b*x + c = 0, x=sqrt(E).
    floor = (np.sqrt(b * b - 2 * c) - b) ** 2 if c < 0 else 0.0
    return dict(
        shareCeiling=upper,
        halfGapBound=bound(0.5),
        requiredEnergy=floor,
        requiredMeanArea=floor / j,
        requiredMultiplier=floor / E if E > 0 else None,
    )


def radius_cap(trial, h, w, j):
    """Recover initial radius from the published pre-vowel samples.

    On the first half of release Studio interpolates from the initial
    consonant radius to 1 by the half cosine. Invert that operation and
    check the other samples. Omit any initial fade in the upper envelope.
    """
    c, a, _ = trial["times"]
    t = np.arange(j) / (len(h) - 1)
    u = np.clip((t - c) / (a - c), 0, 1)
    H = 0.5 - 0.5 * np.cos(np.pi * u)
    full = 2 * np.sqrt(np.maximum(h[:j] * (1 - h[:j]), 0))
    use = (u > 0) & (u <= 0.5) & (full > 1.0e-6)
    r = np.sqrt(w[:j][use] / full[use])
    start = (r - H[use]) / (1 - H[use])
    if not len(start) or np.ptp(start) > 1.0e-8:
        raise ValueError("The published release law changed")
    initial = float(np.median(start))
    # Round outwards to relax the radius bound by a tiny numerical margin.
    cap = initial + (1 - initial) * H + 1.0e-9
    if not np.all(w[:j] <= cap**2 * full + 1.0e-10):
        raise ValueError("Invalid radius envelope")
    return initial, cap


def lag_budget(cap, n, bins, offset, lag):
    """Quadratic budget implied by the Studio area law and trapezoidal phase.

    The lagged first difference is centered at the frequency for h=.5.
    Include both boundaries of the zero-padded prefix in its energy.
    """
    if not (0 < lag < len(cap) and len(cap) + lag <= n):
        raise ValueError("Check lag relative to both pieces")
    if np.any(cap <= 0) or np.any(np.diff(cap) < 0):
        raise ValueError("Expected positive nondecreasing upper radii")
    ratio = (cap[lag:] / cap[:-lag]).max()
    alpha = np.pi * bins / n
    kappa = 4 + 2 * lag**2 * alpha**2 * ratio
    edges = (cap[:lag] ** 2).sum() + (cap[-lag:] ** 2).sum()
    smooth = 2 * ((cap[lag:] - cap[:-lag]) ** 2).sum()
    d = 4 * np.sin(np.pi * lag * (np.arange(n) - (offset + bins / 2)) / n) ** 2
    return 1 + d / kappa, (cap**2).sum() + (edges + smooth) / kappa


def quadratic(tail_fft, j, selected, band, penalty, budget, slack):
    """Complete the square on a prefix subject to a positive quadratic budget.

    The shifted matrix is a principal block of a positive circulant. Its
    smallest eigenvalue is at least the smallest circulant eigenvalue. The
    linear solve can therefore be checked independently via its residual.
    """
    q = selected - 0.5 * band
    c, v = terms(tail_fft, j, q)
    mu = (q / penalty).max() + slack
    eig = mu * penalty - q
    if eig.min() <= 0:
        raise ArithmeticError("Nonpositive shift")
    col = np.fft.ifft(eig)[:j]
    col[0] = col[0].real
    x = solve_toeplitz((col, col.conj()), v)
    fill = np.zeros_like(tail_fft)
    fill[:j] = x
    res = inverse(eig * forward(fill))[:j] - v
    error = np.linalg.norm(res)
    # The residual term bounds the error in Re(v* x). The final small guard
    # loosens the bound. This is floating-point verification, not interval arithmetic.
    margin = np.linalg.norm(v) * error / eig.min() + 1.0e-8
    upper = c + mu * budget + np.vdot(v, x).real + margin
    if not np.isfinite(upper) or error > 1.0e-7:
        raise ArithmeticError(("Unstable linear solve", error))
    return dict(
        halfGapBound=upper,
        excludesMajority=upper < 0,
        residual=error,
        mu=mu,
        budget=budget,
        numericalAllowance=margin,
    )


def tolerance(gap, tail_energy, prefix_cap):
    """Certified relative L2 size of a perturbation in the complex tail."""
    if gap >= 0:
        return None
    total = tail_energy + prefix_cap
    return (np.sqrt(total - 2 * gap) - np.sqrt(total)) / np.sqrt(tail_energy)


def evaluate(trial, target, guide, bins, n, offset=32):
    raw = trial["live"]
    m = len(raw["height"]) - 1
    if m % n:
        raise ValueError("Choose a divisor of the Studio sample count")
    step = m // n
    h, w = [np.asarray(raw[k])[::step] for k in ("height", "area")]
    z = waveform(h, w, bins, offset)
    selected, band = masks(n, bins, guide, target, offset)
    power = abs(forward(z)) ** 2
    np.testing.assert_allclose(
        power[band > 0] / n, carrier(h, w, bins, offset), atol=2.0e-12
    )
    t = trial["times"][1]
    j = int(np.ceil(t * n))
    tail, energy = split(z, j)
    r, cap = radius_cap(trial, h, w, j)
    # Fixed physical delay of 1/512 of a pass, two samples at the Studio default.
    lag = n // 512
    penalty, budget = lag_budget(cap, n, bins, offset, lag)
    free = simple(tail, j, energy, selected, band)
    size = quadratic(tail, j, selected, band, np.ones(n), (cap**2).sum(), 0.005)
    shape = quadratic(tail, j, selected, band, penalty, budget, 0.001)
    tail_energy = power.sum() - energy
    for row, prefix_cap in (
        (free, energy),
        (size, size["budget"]),
        (shape, size["budget"]),
    ):
        row["tailTolerance"] = tolerance(row["halfGapBound"], tail_energy, prefix_cap)
    # Check actual examples against the proposed domain, including incoming
    # phase changes. The historical calibrated waveform changed the tail.
    controls = {}
    for key in ("live", "distance", "cubic"):
        y, a = [np.asarray(trial[key][k])[::step] for k in ("height", "area")]
        np.testing.assert_allclose(y[j:], h[j:], atol=2.0e-12, rtol=0)
        np.testing.assert_allclose(a[j:], w[j:], atol=2.0e-12, rtol=0)
        full = 2 * np.sqrt(np.maximum(y[:j] * (1 - y[:j]), 0))
        assert np.all(a[:j] <= cap**2 * full + 1.0e-10)
        other = waveform(y, a, bins, offset)
        p = abs(forward(other)) ** 2
        gap = p @ (selected - 0.5 * band)
        other[j:] = 0
        weighted = abs(forward(other)) ** 2 @ penalty
        assert weighted <= budget + 1.0e-8
        assert gap <= min(shape["halfGapBound"], size["halfGapBound"]) + 1.0e-8
        controls[key] = dict(
            share=(p @ selected) / (p @ band),
            prefixEnergy=(a[:j]).sum(),
            weightedBudgetUsed=weighted,
        )
    assert controls["live"]["share"] <= free["shareCeiling"] + 1.0e-10
    return dict(
        text=trial["text"],
        target=target,
        vowelTime=t,
        cut=j,
        lag=lag,
        initialRadius=r,
        prefixEnergy=energy,
        suffixFraction=1 - energy / power.sum(),
        simple=free,
        circle=size,
        ellipse=shape,
        controls=controls,
    )


def stress_lag():
    """Exhaust all four-sample prefixes on a small adversarial state grid.

    Include vanishing area with different phase increments, rapid reversals,
    a near-step in radius, the tight case at a constant circle, and every
    possible interior lag. Form the lagged difference directly in time.
    """
    n, j, offset = 16, 4, 1
    levels = [0.0, 0.025, 0.25, 0.49, 0.5, 0.51, 0.75, 0.975, 1.0, 0.5]
    choices = np.array(list(product(range(len(levels)), repeat=j)))
    h = np.array(levels)[choices]
    shape = np.sqrt(2 * np.sqrt(h * (1 - h)))
    shape[choices == len(levels) - 1] = 0.0
    caps = [np.ones(j), np.linspace(0.25, 1.0, j), np.array([0.001, 0.001, 0.999, 1.0])]
    for bins in (1, 6):
        f = offset + bins * h
        angle = np.zeros_like(f)
        angle[:, 1:] = np.cumsum(np.pi * (f[:, 1:] + f[:, :-1]) / n, axis=1)
        raw = shape * np.exp(1j * angle)
        for cap in caps:
            e = np.pad(raw * cap, ((0, 0), (0, n - j)))
            power = abs(forward(e)) ** 2
            time = (abs(e) ** 2).sum(axis=1)
            for lag in range(1, j):
                penalty, budget = lag_budget(cap, n, bins, offset, lag)
                rotation = np.exp(2j * np.pi * lag * (offset + bins / 2) / n)
                difference = e - np.roll(e, lag, axis=1) * rotation
                # Infer 1/kappa independently from the positive Fourier multiplier.
                peak = np.argmax(penalty)
                multiplier = (
                    abs(1 - rotation * np.exp(-2j * np.pi * lag * peak / n)) ** 2
                )
                scale = (penalty[peak] - 1) / multiplier
                direct = time + scale * (abs(difference) ** 2).sum(axis=1)
                np.testing.assert_allclose(
                    power @ penalty, direct, rtol=1.0e-12, atol=1.0e-12
                )
                assert direct.max() <= budget + 1.0e-11
                if np.all(cap == 1):
                    np.testing.assert_allclose(
                        direct.max(), budget, atol=1.0e-11, rtol=0
                    )
    return len(choices) * len(caps) * 2 * (j - 1)


def attack_lag():
    """Attempt to violate the budget by continuous local optimization.

    These searches are numerical falsification attempts, never the proof.
    Seed and grids are independent of guide locations and sound labels.
    """
    rng = np.random.default_rng(2289)
    count = 0
    for n, j in [(16, 5), (32, 9), (64, 16)]:
        caps = [
            np.ones(j),
            np.linspace(0.1, 1.0, j),
            np.where(np.arange(j) < j // 2, 0.1, 1.0),
        ]
        for lag, bins, cap in product((1, j // 2, j - 1), (1, n // 2 - 2), caps):
            penalty, budget = lag_budget(cap, n, bins, 1, lag)

            def slack(x):
                # h=(1-cos(theta))/2, so the area factor equals sin(theta).
                theta = x[:j]
                area = (cap * x[j:]) ** 2 * np.maximum(0, np.sin(theta))
                freq = 1 + bins * (0.5 - 0.5 * np.cos(theta))
                phase = np.r_[0.0, np.cumsum(np.pi * (freq[1:] + freq[:-1]) / n)]
                sig = np.zeros(n, complex)
                sig[:j] = np.sqrt(area) * np.exp(1j * phase)
                return budget - abs(forward(sig)) ** 2 @ penalty

            start = rng.random(2 * j)
            start[:j] *= np.pi
            bounds = [(0.0, np.pi)] * j + [(0.0, 1.0)] * j
            result = minimize(
                slack,
                start,
                method="L-BFGS-B",
                bounds=bounds,
                options=dict(maxiter=120, ftol=1.0e-12),
            )
            assert result.fun >= -1.0e-9
            count += 1
    return count


def negative_controls():
    """Show why phase continuity and the area law matter, using no targets."""
    n, j, bins, lag = 1024, 361, 128, 2
    penalty, budget = lag_budget(np.ones(j), n, bins, 32, lag)
    x = np.zeros(n, complex)
    t = np.arange(j)
    x[:j] = np.exp(2j * np.pi * (32 + 0.5 * bins) * t / n)
    assert abs(abs(forward(x)) ** 2 @ penalty - budget) < 1.0e-10
    x[j // 2] = 0.0
    x[j // 2 + 1 :] *= -1.0  # forbidden phase reset after an empty sample
    phase_excess = abs(forward(x)) ** 2 @ penalty - budget
    x[:j] = np.exp(2j * np.pi * (32 + 0.1 * bins) * t / n)  # full area at h=.1
    shape_excess = abs(forward(x)) ** 2 @ penalty - budget
    assert phase_excess > 0.1 and shape_excess > 1.0
    return dict(phaseReset=phase_excess, independentArea=shape_excess)


def dense_check(tail, j, selected, band, penalty, cert):
    """Check the Toeplitz result with an explicit complex Fourier matrix."""
    n = len(tail)
    partial = np.exp(-2j * np.pi * np.outer(np.arange(n), np.arange(j)) / n) / np.sqrt(
        n
    )
    q = selected - 0.5 * band
    block = partial.conj().T @ ((cert["mu"] * penalty - q)[:, None] * partial)
    v = partial.conj().T @ (q * tail)
    # Cholesky is also a separate positive-definiteness check.
    np.linalg.cholesky(block)
    solution = np.linalg.solve(block, v)
    direct = (
        abs(tail) ** 2 @ q + cert["mu"] * cert["budget"] + np.vdot(v, solution).real
    )
    np.testing.assert_allclose(
        direct,
        cert["halfGapBound"] - cert["numericalAllowance"],
        atol=2.0e-9,
        rtol=1.0e-10,
    )


def check():
    """Independent tests with artificial envelopes and arbitrary prefix phases."""
    rng = np.random.default_rng(72891)
    worst = 0.0
    count = stress_lag()
    assert count == 180000
    attacks = attack_lag()
    assert attacks == 54
    excess = negative_controls()
    n, j, offset = 128, 63, 5
    guide = np.linspace(0, 1, 7)
    for bins, lag, target in product((13, 27, 49), (1, 2, 4), range(7)):
        selected, band = masks(n, bins, guide, target, offset)
        z = rng.normal(size=n) + 1j * rng.normal(size=n)
        tail, _ = split(z, j)
        cap = np.sort(rng.uniform(0.25, 1.0, size=j))
        penalty, budget = lag_budget(cap, n, bins, offset, lag)
        cert = quadratic(tail, j, selected, band, penalty, budget, 0.001)
        dense_check(tail, j, selected, band, penalty, cert)
        worst = max(worst, cert["residual"])
        for k in range(5):
            h = rng.uniform(size=j + 1)
            if k == 0:
                h[:] = 0.5
            if k == 1:
                h[:] = rng.integers(0, 2, len(h))
            r = cap if k < 3 else cap * rng.uniform(size=j)
            a = np.r_[r**2, 0.0] * 2 * np.sqrt(h * (1 - h))
            early = np.zeros(n, complex)
            # waveform() needs a full frame to use the intended clock.
            p = np.pad(h, (0, n - j))
            w = np.pad(a, (0, n - j))
            early[:j] = waveform(p, w, bins, offset)[:j] * np.exp(
                1j * rng.uniform(-4, 4)
            )
            assert abs(forward(early)) ** 2 @ penalty <= budget + 1.0e-9
            y = abs(forward(early) + tail) ** 2
            assert y @ (selected - 0.5 * band) <= cert["halfGapBound"] + 1.0e-9
            # Remove the phase / radius constraints entirely for the simple test.
            early[:j] = (rng.normal(size=j) + 1j * rng.normal(size=j)) * (
                0.01 if k == 0 else 1.0
            )
            energy = np.vdot(early, early).real
            relaxed = simple(tail, j, energy, selected, band)
            y = abs(forward(early) + tail) ** 2
            assert y @ selected <= relaxed["shareCeiling"] * (y @ band) + 1.0e-9
            tol = tolerance(relaxed["halfGapBound"], np.vdot(tail, tail).real, energy)
            if tol is not None:
                delta = rng.normal(size=n) + 1j * rng.normal(size=n)
                delta[:j] = 0
                delta *= tol * np.linalg.norm(tail) / np.linalg.norm(delta)
                perturbed = abs(forward(early + delta) + tail) ** 2
                assert perturbed @ (selected - 0.5 * band) <= 1.0e-9
    return dict(
        syntheticResidual=worst,
        gridChecks=count,
        localSearches=attacks,
        negativeControlExcess=excess,
    )


def run():
    checks = check()
    s = inputs()
    results = {}
    for guide, coordinates in guides(s).items():
        for n in [1024, 2048, 4096] if guide == "studio" else [1024]:
            for bins in (128, 256, 384):
                rows = [
                    evaluate(trial, min(i, 5), coordinates, bins, n)
                    for i, trial in enumerate(s["results"])
                ]
                results[f"{guide}/{n}/{bins}"] = rows
                print(
                    guide,
                    n,
                    bins,
                    "simple ceilings",
                    np.round([r["simple"]["shareCeiling"] for r in rows], 3),
                    "ellipse gaps",
                    np.round([r["ellipse"]["halfGapBound"] for r in rows], 2),
                    flush=True,
                )
    r = max(
        row[k]["residual"]
        for rows in results.values()
        for row in rows
        for k in ("circle", "ellipse")
    )
    dump("prefix.json", dict(maxResidual=r, **checks, rows=results))


if __name__ == "__main__":
    run()
