"""Uniform axial-wave tests. See MECHANICS.md for assumptions and scope.

No recordings, online calls, pitch synthesis or fitting to landmark heights.
Physical frequencies are in hertz. Positions are fractions of seated length.
"""

from fractions import Fraction
from itertools import product

import numpy as np

from scoring import CACHE, dump, guides, inputs, regions, thresholds
from torso import PITCH_PAIRS


# National Research Council, Civilian Body Dimensions, ages 20-60.
# Rows F then M, 5th, 50th and 95th percentiles within each.
HEIGHT = np.array([78.6, 85.0, 90.7, 84.2, 90.6, 96.7]) / 100
SHOULDER = np.array([49.2, 55.7, 61.7, 52.7, 59.4, 65.8]) / 100
# Zhang et al., PMC5743597 Table 2, representative healthy lung case.
SURFACE = {
    100: [1.98, 1.83, 2.01, 2.07, 2.09, 1.95],
    150: [2.63, 2.65, 2.56, 2.61, 2.68, 2.52],
    200: [3.18, 3.28, 3.14, 2.98, 3.03, 3.10],
}
# Keijzer et al., 2017, fresh breast tissue, pulse-echo ultrasound, m/s.
BULK = np.array([1456, 1559, 1564, 1574])
# Effective trachea-to-chest transit speed, PMID 6662777, m/s.
LUNG = 30.0
# Matsumoto & Griffin, 2000. Stress test equating this resonance to mode 1.
BASE_HZ = np.array([5, 5.5, 6])


def span(a):
    return [float(np.min(a)), float(np.max(a))]


def mode(lower, upper, n, quantity):
    """Positive-frequency normal modes. Skip free/free rigid translation."""
    h = n if lower == upper else n - 0.5  # number of half wavelengths
    sign = 1 if lower == "free" else -1
    if quantity == "strain":
        sign *= -1
    points = (np.arange(n + 1) + (1 - sign) / 4) / h
    return h, sign, points[points <= 1]


def mass(h, sign, boundaries):
    """Integral of squared motion, normalized to unit integral over [0,1]."""
    return np.diff(
        boundaries + sign * np.sin(2 * np.pi * h * boundaries) / (2 * np.pi * h)
    )


def rank_peaks(points, guide):
    return len(points) == len(guide) and np.array_equal(
        regions(points, guide), np.arange(len(guide))
    )


def modes(maps):
    """Enumerate before scoring. Test each derivative relation and integral."""
    records = []
    count = 0
    means = np.array(list(PITCH_PAIRS.values())).ravel()
    for lower, upper, n in product(("free", "fixed"), ("free", "fixed"), range(1, 25)):
        for quantity in ("displacement", "strain"):
            h, sign, p = mode(lower, upper, n, quantity)
            count += 1
            assert np.allclose(sign * np.cos(2 * np.pi * h * p), 1)
            b = np.r_[0, thresholds(maps["studio"]), 1]
            share = mass(h, sign, b)
            assert np.isclose(share.sum(), 1) and np.all(share > 0)
            # kinetic plus elastic energy, each weighted equally over a cycle
            assert np.allclose((share + mass(h, -sign, b)) / 2, np.diff(b))
            # Possible selection of a harmonic is examined *after* prediction.
            if len(p) == 7:
                h1 = mode(lower, upper, 1, quantity)[0]
                c = 2 * HEIGHT[:, None] * means[None, :] / h
                records.append(
                    {
                        "ends": f"{lower}/{upper}",
                        "quantity": quantity,
                        "index": n,
                        "halfWaves": h,
                        "antinodes": p,
                        "studioMass": share,
                        "onePerRegion": {k: rank_peaks(p, v) for k, v in maps.items()},
                        "baseProbeHz": span(BASE_HZ * h / h1),
                        "lungProbeHz": span(h * LUNG / (2 * HEIGHT)),
                        "bulkProbeHz": span(h * BULK[:, None] / (2 * HEIGHT)),
                        "requiredSpeedMS": span(c),
                    }
                )
    return dict(tested=count, seven=records)


def scale():
    """Use effective speeds in separate hypothetical uniform lines only."""
    means = np.array(list(PITCH_PAIRS.values())).ravel()
    distance_pitch = 2 * HEIGHT[:, None] * means
    return {
        "heightM": HEIGHT,
        "shoulderRatios": SHOULDER / HEIGHT,
        "pitchesHz": means,
        "bulkHalfWaves": span(distance_pitch[..., None] / BULK),
        "lungHalfWaves": span(distance_pitch / LUNG),
        "lungTransitMs": span(1000 * HEIGHT / LUNG),
        "surface": {
            f: {
                "halfWaves": span((2 * f * HEIGHT[:, None]) / speeds),
                "wavelengthMM": span(1000 * np.array(speeds) / f),
            }
            for f, speeds in SURFACE.items()
        },
        "seatedFrequencyRatio": span(means[:, None] / BASE_HZ),
    }


def lower_sinc(z):
    """Taylor lower bound for sin(z)/z, 0 <= z <= 3."""
    y = z * z
    return 1 - y / 6 + y**2 / 120 - y**3 / 5040 + y**4 / 362880 - y**5 / 39916800


def certificate(width=Fraction(3, 20), cells=60):
    """Analytic upper bound by rational interval arithmetic.

    On x in [0,width] use orthogonal functions cos(q r), sin(q r)/q
    with r = 1/2 - x. Sum upper bounds on integral of leverage over x
    for each q interval. All quantities inside the bound are fractions.
    """
    if not (isinstance(width, Fraction) and 0 < width < Fraction(1, 2) and cells > 0):
        raise ValueError("Need rational width below one half and a positive grid")
    best_small = Fraction(0)
    width_step = width / cells
    for i in range(cells):
        a, b = Fraction(3 * i, cells), Fraction(3 * (i + 1), cells)
        s = b * b
        # Squared L2 norm bounds on the full interval, attained or bounded at b.
        first = (1 + lower_sinc(b)) / 2
        second = Fraction(1, 12) - s / 240 + s**2 / 10080 - s**3 / 725760
        assert first > 0 and second > 0
        total = Fraction(0)
        for j in range(cells):
            # r decreases with x. At fixed r both functions decrease with q.
            high = Fraction(1, 2) - width_step * j
            low = high - width_step
            y, z = (a * low) ** 2, (a * high) ** 2
            c = 1 - y / 2 + y**2 / 24
            s_over_q = high * (1 - z / 6 + z**2 / 120)
            total += (c**2 / first + s_over_q**2 / second) * width_step
        best_small = max(best_small, total)
    # For q >= 3, |sinc q| <= 1/3 and the two unscaled squares sum to one.
    return max(best_small, 3 * width)


def integral(x, q, loss, reflection):
    """Mean-square field integral on [0, x] for a lossy unit segment.

    The unimportant incident amplitude at x=0 is set to one.
    q is accumulated phase in radians, loss is amplitude loss in nepers.
    """
    r2 = abs(reflection) ** 2
    y = 2 * loss * x
    # Integrate exp(+/-2*loss*x), and the cross-term including coherent phase.
    up = np.divide(np.expm1(y), y, out=np.ones_like(y), where=y != 0)
    down = np.divide(-np.expm1(-y), y, out=np.ones_like(y), where=y != 0)
    cross = (
        2 * np.real(np.conj(reflection) * np.exp(1j * q * x)) * np.sinc(q * x / np.pi)
    )
    return x * (up + r2 * down + cross)


def quadrature(x, q, loss, reflection):
    nodes, weights = np.polynomial.legendre.leggauss(128)
    z = (loss[:, None] + 1j * q[:, None]) * x * ((1 + nodes) / 2)
    field = np.exp(z) + reflection[:, None] * np.exp(-z)
    return (abs(field) ** 2) @ (weights * x / 2)


def control(w):
    """A long-wavelength standing field, a node two thirds up the segment."""
    q = np.array([0.25])
    reflection = -np.exp(2j * q * 2 / 3)
    z = np.zeros_like(q)
    return float((integral(w, q, z, reflection) / integral(1, q, z, reflection))[0])


def test_certificate(maps):
    # The width and source assumptions precede the application to Studio.
    width = Fraction(3, 20)
    cap = certificate(width)
    assert cap < Fraction(1, 2)
    root = thresholds(maps["studio"])[0]
    segment = 0.60
    assert np.isclose(root, 0.09) and np.isclose(root / segment, float(width))
    assert np.min(SHOULDER / HEIGHT) > segment
    rng = np.random.default_rng(26012026)
    # Traveling, partial and fully reflected cases at every combination.
    q0 = rng.uniform(0.001, 60, size=256)
    theta = rng.uniform(-np.pi, np.pi, size=256)
    cases = np.array(list(product([0, 0.01, 0.1, 1, 5], [0, 0.5, 1])))
    loss, modulus = np.repeat(cases, len(q0), axis=0).T
    q = np.tile(q0, len(cases))
    reflection = modulus * np.exp(1j * np.tile(theta, len(cases)))
    err = []
    values = []
    for x in [float(width), 1]:
        exact = integral(x, q, loss, reflection)
        check = quadrature(x, q, loss, reflection)
        assert np.all(exact > 0)
        values.append(exact)
        err.append(float(np.max(abs(exact - check) / np.maximum(exact, 1))))
    assert max(err) < 1e-11
    ratio = values[0] / values[1]
    assert np.all(ratio < float(cap))
    w_equal = thresholds(maps["bands"])[0] / segment
    checks = dict(
        root=control(root / segment),
        lowerDrive=control(root / 0.4),
        equalBands=control(w_equal),
    )
    assert (
        checks["root"] < float(cap)
        and min(checks["equalBands"], checks["lowerDrive"]) > 0.5
    )
    # Upward-rounded decimal upper bound from an exact rational.
    ceiling = -(-cap.numerator * 1000000 // cap.denominator) / 1000000
    return dict(
        segment=segment,
        width=float(width),
        ceiling=ceiling,
        controls=checks,
        comparisons=len(q),
        maxScaledIntegrationError=max(err),
        exampleMax=float(np.max(ratio)),
    )


def main():
    maps = guides(inputs())
    report = dict(scale=scale(), modes=modes(maps), lower=test_certificate(maps))
    CACHE.mkdir(parents=True, exist_ok=True)
    dump("mechanics.json", report)
    print(report["scale"])
    print(report["lower"])
    for rec in report["modes"]["seven"]:
        print(
            rec["ends"],
            rec["quantity"],
            rec["index"],
            rec["onePerRegion"],
            rec["studioMass"].round(5),
            rec["baseProbeHz"],
            rec["lungProbeHz"],
            rec["bulkProbeHz"],
            rec["requiredSpeedMS"],
        )


if __name__ == "__main__":
    main()
