"""All terminal masks of the unchanged Om, with independent frequency integrals."""

from functools import lru_cache
from itertools import product

import numpy as np
from scipy.signal import fftconvolve
from scipy.integrate import trapezoid

from scoring import inputs, guides, thresholds, regions, classify, carrier, dump
from direct import evaluate

N = 1024
D = np.arange(1, N + 1) / N
BINS = [256, 128, 384]


def reverse_voice(a, b, bins, step=1, analytic=False):
    """Remove the common integer carrier offset and count from the tail."""
    n = step * N
    t = np.arange(n - 1, -1, -1) / n
    u = np.sin(np.pi * t)
    # The trapezoidal progression for a cosine has a closed partial sum.
    k = 1 if analytic else np.pi / (2 * n * np.tan(np.pi / (2 * n)))
    phi = bins * (np.pi * (a + b) * t - (b - a) * u * k)
    return np.sqrt(u) * np.exp(1j * phi)


@lru_cache(maxsize=2)
def basis(n, bins):
    # Index i is the contribution of j=n-1-i counting backward from t=1.
    return np.exp((2j * np.pi / n) * np.outer(np.arange(1, n + 1), np.arange(bins + 1)))


def native(z, bins, guide):
    step = len(z) // N
    p = np.multiply(basis(len(z), bins), z[:, None])
    np.cumsum(p, axis=0, out=p)
    power = (abs(p[step - 1 :: step]) / len(z)) ** 2
    info = classify(power, guide)
    return info["share"][:, 5], info["ok"] & (info["region"] == 5)


def integrated(z, lo, hi):
    """Band power for every suffix, integrated in cycles per pass."""
    n = len(z)
    step = n // N
    lag = np.arange(n) / n
    kernel = (hi - lo) * np.sinc((hi - lo) * lag) * np.exp(1j * np.pi * (hi + lo) * lag)
    kernel[0] *= 0.5
    cross = fftconvolve(z.conj(), kernel)[:n]
    return (2 / n**2) * np.cumsum((z * cross).real)[step - 1 :: step]


def continuous(z, bins, guide):
    left, right = bins * thresholds(guide)[4:6]
    band = integrated(z, left, right)
    total = integrated(z, 0, bins)
    assert (total > 0).all() and (band > 0).all() and (band < total).all()
    # A one-sample mask is a flat spectrum.
    if len(z) == N:
        np.testing.assert_allclose(
            band[0] / total[0], (right - left) / bins, atol=1e-9, rtol=0
        )
    return band / total


def integration_check(a, b, bins, guide):
    # Explicit trigonometric integration combining pairs term by term for
    # short masks, and 64x and 128x dense trapezoid quadrature for long ones.
    z = reverse_voice(a, b, bins)
    lo, hi = thresholds(guide)[4:6] * bins
    scores = integrated(z, lo, hi)
    lags = np.subtract.outer(np.arange(23), np.arange(23)) / N
    ir = (hi - lo) * np.exp(1j * np.pi * (lo + hi) * lags) * np.sinc((hi - lo) * lags)
    pair_sum = z[:23] @ ir @ z[:23].conj() / N**2
    np.testing.assert_allclose(scores[22], pair_sum, atol=2e-15, rtol=0)
    maxerr = 0.0
    for size in (1, 23, 341, 400, 891, 1024):

        def quad(k):
            # Start the equally spaced grid at lo. Change spacing so hi
            # falls exactly on the last grid point for the given band.
            nfft = N * k
            dx = N / nfft
            count = int(np.floor((hi - lo) / dx))
            f = lo + np.arange(count + 1) * dx
            t = np.arange(size) / N
            power = (
                abs(
                    np.fft.fft(z[:size][::-1] * np.exp(-2j * np.pi * lo * t), n=nfft)[
                        : count + 1
                    ]
                    / N
                )
                ** 2
            )
            end = abs(z[:size][::-1] @ np.exp(-2j * np.pi * hi * t) / N) ** 2
            return trapezoid(np.r_[power, end], np.r_[f, hi])

        exact = scores[size - 1]
        e1, e2 = quad(64) - exact, quad(128) - exact
        assert abs(e2) < 0.3 * abs(e1) + 5e-10
        maxerr = max(maxerr, abs(e2))
    assert maxerr < 2e-6
    return maxerr


def fft_check(a, b, bins, guide, share, peak, step, all_masks=False):
    n = N * step
    t = np.arange(n + 1) / n
    h = a + (b - a) * (0.5 - 0.5 * np.cos(np.pi * t))
    w = np.sin(np.pi * t)
    w[[0, -1]] = 0
    which = (
        np.arange(N)
        if all_masks
        else np.array([0, 1, 15, 97, 250, 290, 340, 360, 399, 431, 565, 848, 1023])
    )
    err = 0.0
    for j in range(0, len(which), 64):
        k = which[j : j + 64]
        p = carrier(
            np.broadcast_to(h, (len(k), n + 1)), w * (t >= 1 - D[k, None]), bins=bins
        )
        c = classify(p, guide)
        err = max(err, float(np.max(abs(share[k] - c["share"][:, 5]))))
        np.testing.assert_array_equal(peak[k], c["ok"] & (c["region"] == 5))
    assert err < 2e-11
    return err


def ranges(x):
    """Inclusive endpoints, indexed by number of terminal samples at N."""
    assert x.shape == (N,)
    changes = np.flatnonzero(np.diff(np.r_[False, x, False]))
    return (changes.reshape(-1, 2) + [1, 0]).tolist()


def record(x):
    count = np.sum(x, axis=0)
    return dict(
        full=ranges(x[0]),
        every=ranges(x.all(0)),
        any=ranges(x.any(0)),
        maxEndpoints=int(count.max()),
        howManyAt341=int(count[N // 3 - 1]),
    )


def compare(guide, pairs):
    a, b = (pairs / 100).T
    mn, mx = thresholds(guide)[4:6]
    q = b[:, None] - (b - a)[:, None] * (0.5 - 0.5 * np.cos(np.pi * D))
    area = np.maximum(0, np.minimum(b[:, None], mx) - np.maximum(q, mn)) / (
        b[:, None] - q
    )
    center = regions((q + b[:, None]) / 2, guide) == 5
    eligible = (area > 0.5) & center
    assert len(pairs) == 1 or len(pairs) == 63

    def candidate_max(x):
        return float(np.max(abs(x)[eligible])) if eligible.any() else None

    group = {}
    worst = 0.0
    quadrature = 0.0
    robust = eligible.copy()
    strict = eligible.copy()
    continuous_only = eligible.copy()
    all_power = eligible.copy()
    for bins in BINS:
        quadrature = max(quadrature, integration_check(0, 1, bins, guide))
        primary = np.zeros_like(q)
        crest = np.zeros_like(q, dtype=bool)
        finer = np.zeros_like(q, dtype=bool)
        integral = np.zeros((4, *q.shape))
        for idx, (lo, hi) in enumerate(zip(a, b, strict=True)):
            z = reverse_voice(lo, hi, bins)
            p, u = native(z, bins, guide)
            primary[idx] = p
            crest[idx] = u
            worst = max(
                worst, fft_check(lo, hi, bins, guide, p, u, 1, idx == 0 and bins == 256)
            )
            integral[0, idx] = continuous(z, bins, guide)
            z = reverse_voice(lo, hi, bins, 2)
            pp, uu = native(z, bins, guide)
            worst = max(worst, fft_check(lo, hi, bins, guide, pp, uu, 2))
            finer[idx] = uu
            for j, step in enumerate([2, 4, 8], 1):
                integral[j, idx] = continuous(
                    reverse_voice(lo, hi, bins, step, True), bins, guide
                )

        # Equal thirds is not a grid fraction. The same 341 samples apply.
        p, _, peak, _, _ = evaluate(pairs / 100, 2 / 3, "step", guide, bins)
        np.testing.assert_allclose(primary[:, N // 3 - 1], p[:, 0], atol=2e-12, rtol=0)
        np.testing.assert_array_equal(crest[:, N // 3 - 1], peak[:, 0])
        joint = eligible & (primary > 0.5)
        exact = eligible & (integral > 0.5).all(axis=0)
        all_power &= joint
        continuous_only &= exact
        robust &= joint & exact
        strict &= joint & crest & finer & exact
        group[str(bins)] = dict(
            majority=record(joint),
            peak=record(eligible & crest),
            integrated=record(exact),
            deltaFrequency=float(np.max(abs(primary - integral[0]))),
            deltaOnCandidates=candidate_max(primary - integral[0]),
            deltaTimeOnCandidates=[candidate_max(d) for d in np.diff(integral, axis=0)],
            onFull={
                str(k): [primary[0, k - 1], *integral[:, 0, k - 1]]
                for k in (N // 3, 400, 432)
            },
        )

    return dict(
        n=len(pairs),
        area=record(eligible),
        each=group,
        native=record(all_power),
        integrals=record(continuous_only),
        combined=record(robust),
        peak=record(strict),
        maxDifference=worst,
        quadratureError=quadrature,
    )


def main():
    result = {}
    for guide, marks in guides(inputs()).items():
        pairs = np.array([[0, 100]])
        if guide == "studio":
            pairs = np.array(list(product(range(9), range(100, 93, -1))))
        values = compare(marks, pairs)
        print(
            guide,
            "native",
            values["native"],
            "combined",
            values["combined"],
            "strict",
            values["peak"],
            flush=True,
        )
        result[guide] = values
    dump("duration.json", result)


if __name__ == "__main__":
    main()
