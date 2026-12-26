"""Continuous limit for the Local model. See DENSITY.md."""

import numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq

from body import MEAN, ruler
from dental import local
from duration import integrated
from mouth import WALL
from prefix import waveform
from rescale import PERCENT, above
from scoring import guides, inputs, classify, carrier, thresholds, dump
from sweeps import geometry, reference_index

RES = 65536
EPS = 1e-11


def intervals(places, inset=0.025):
    x = np.asarray(places)
    assert x[0] == 0 and x[-1] == 1 and np.all(np.diff(x) > 0)
    # Inventory distances to teeth, with a midpoint for the labiodental.
    distance = abs(x[3] - np.r_[x, (x[3] + x[4]) / 2])
    sorted_d = np.sort(distance)
    sites = sorted_d[np.r_[True, np.diff(sorted_d) > 1e-10]]
    idx = np.argmin(abs(distance[:, None] - sites), axis=1)
    boundaries = np.r_[
        0,
        (sites[1:] + sites[:-1]) / 2,
        min(1, sites[-1] + 0.5 * (sites[-1] - sites[-2])),
    ]
    cells = np.stack([boundaries[idx], boundaries[idx + 1]], axis=1)
    return inset + (1 - 2 * inset) * cells[[3, 5, 2, 1, 0]]


def choices(s):
    q, hard, soft, end, _ = WALL["recorded"]
    ordinal = np.linspace(0, 1, 5)
    sites = [0, 1 - (soft + end) / 2, 1 - (q + hard) / 2, 1 - q, 1]
    measured = intervals(sites)
    presets = dict(
        ordinal=intervals(ordinal),
        noMargin=intervals(ordinal, 0),
        wall=measured,
        wallNoMargin=intervals(sites, 0),
        closure=intervals(np.r_[np.linspace(0, 1 - q, 4), 1]),
    )
    # Reuse the original two independent readings of the supplied figure.
    cfg = s["places"][reference_index(s)]["config"]
    for key in ("ordinal", "arc", "horizontal"):
        choice = next(
            i
            for i, v in enumerate(s["places"])
            if v["config"] == dict(cfg, spacing=key)
        )
        base = geometry(s)[choice, :5]
        if key == "ordinal":
            np.testing.assert_allclose(presets[key], base, atol=1e-15, rtol=0)
        presets[key] = base
    return presets


class Distribution:
    def __init__(self, l, u, res=RES):
        self.lo = l
        self.span = u - l
        self.n = res

        def f(x):
            return np.sqrt(np.maximum((x - l) * (u - x) * x * (1 - x), 0))

        def derivative(x):
            return (u + l - 2 * x) * x * (1 - x) + (x - l) * (u - x) * (1 - 2 * x)

        mode = brentq(derivative, l + (u - l) * 1e-10, u - (u - l) * 1e-10, xtol=1e-15)
        self.mode = mode

        def eq(x):
            return f(x) - 0.99 * f(mode)

        self.low = brentq(eq, l, mode, xtol=1e-15)
        self.high = brentq(eq, mode, u, xtol=1e-15)
        v = f(np.linspace(l, u, res + 1))
        left = np.minimum(v[:-1], v[1:])
        right = np.maximum(v[:-1], v[1:])
        right[int(res * (mode - l) / (u - l))] = f(mode)
        self.lower = np.r_[0, np.cumsum(left)] / right.sum()
        self.upper = np.minimum(1.0, np.r_[0, np.cumsum(right)] / left.sum())
        # Independent integration at real positions along the support.
        total = quad(f, l, u, epsabs=1e-14, epsrel=1e-11)[0]
        for z in np.linspace(l, u, 9):
            lo, hi = self.cdf(z)
            exact = quad(f, l, z, epsabs=1e-14, epsrel=1e-11)[0] / total
            assert lo - 1e-10 <= exact <= hi + 1e-10

    def cdf(self, z):
        y = np.clip((z - self.lo) / self.span, 0, 1) * self.n
        # Include endpoint probabilities exactly where the evaluated
        # threshold is safely outside the entire support.
        lo = self.lower[np.floor(y).astype(int)]
        hi = self.upper[np.ceil(y).astype(int)]
        return np.where(z > self.lo + self.span + EPS, 1, lo), np.where(
            z < self.lo - EPS, 0, hi
        )

    def limits(self, lo, hi, a, b):
        cdf0, cf0 = self.cdf((lo - a) / (b - a))
        cdf1, cf1 = self.cdf((hi - a) / (b - a))
        return cdf0, cf0, cdf1, cf1


def assess(model, edges, duration, box, peak):
    left, right, bottom, top = box.T
    x = 0.5 - 0.5 * np.cos(np.pi * duration)
    l, r = edges[4:6]
    # The endpoint passes into Crown. A Brow majority in the uniform
    # final interval already implies that its median is inside Brow.
    certain = (x * (top - left) < 2 * (r - l) - EPS) & (
        2 * top - x * (top - right) < 2 * r - EPS
    )
    maybe = (x * (bottom - right) < 2 * (r - l) + EPS) & (
        2 * bottom - x * (bottom - left) < 2 * r + EPS
    )
    for i, m in enumerate(model):
        if not maybe.any():
            break
        lo = edges[i - 1] if i else -1.0
        hi = edges[i]
        if peak:
            certain &= (left + (bottom - left) * m.low > lo + EPS) & (
                right + (top - right) * m.high < hi - EPS
            )
            maybe &= (right + (top - right) * m.low > lo - EPS) & (
                left + (bottom - left) * m.high < hi + EPS
            )
        # CDF at every threshold is non-increasing in both endpoints.
        _, cl, _, ch = m.limits(lo, hi, left, bottom)
        dl, _, dh, _ = m.limits(lo, hi, right, top)
        certain &= dh - cl > 0.5 + EPS
        maybe &= ch - dl > 0.5 - EPS
    assert not (certain & ~maybe).any()
    return certain, maybe


def area_bounds(model, edges, duration=1 / 3, depth=11, peak=True):
    # Return fractions of the rectangle of ascending, seven-crossing limits.
    box = np.array([[0, edges[0], edges[-1], 1.0]])
    fixed = 0.0
    for level in range(depth + 1):
        yes, possible = assess(model, edges, duration, box, peak)
        fixed += np.sum(yes) * 0.25**level
        part = box[possible & ~yes]
        if not len(part) or level == depth:
            return [fixed, fixed + len(part) * 0.25**level]
        a, c, b, d = part.T
        m = (a + c) / 2
        n = (b + d) / 2
        box = np.vstack(
            [
                np.column_stack(t)
                for t in [(a, m, b, n), (m, c, b, n), (a, m, n, d), (m, c, n, d)]
            ]
        )


def exact_check(model, edges, pairs, points=32768):
    # Area integrated over elapsed time, with analytic threshold times.
    a, b = pairs.T
    q = np.repeat(pairs, 2, axis=1)
    lower, upper = assess(model, edges, 1 / 3, q, True)
    test = (b - 0.125 * (b - a) < edges[5]) & (
        0.25 * (b - a) < 2 * (edges[5] - edges[4])
    )
    for i, m in enumerate(model):
        tl, tr = edges[i - 1] if i else -1, edges[i]

        def angle(x):
            return np.arccos(
                1 - 2 * np.clip(((x - a) / (b - a) - m.lo) / m.span, 0.0, 1.0)
            )

        def area(x):
            z = m.lo + 0.5 * m.span * (1 - np.cos(x))
            return 2 * np.sin(x) ** 2 * np.sqrt(z * (1 - z))

        at, bt = angle(tl), angle(tr)
        total = quad(area, 0, np.pi, epsabs=1e-14)[0]
        p = np.array(
            [
                quad(area, x, y, epsabs=1e-14)[0] / total
                for x, y in zip(at, bt, strict=True)
            ]
        )
        low, high, ll, hh = m.limits(tl, tr, a, b)
        assert np.all((p >= ll - high - 1e-10) & (p <= hh - low + 1e-10))
        zz = m.lo + m.span * np.arange(1, points) / points
        f = np.sqrt((zz - m.lo) * (m.lo + m.span - zz) * zz * (1 - zz))
        assert abs(zz[np.argmax(f)] - m.mode) < m.span / points
        test &= (p > 0.5) & (a + (b - a) * m.low >= tl) & (a + (b - a) * m.high < tr)
    assert np.all(~lower | test) and np.all(~test | upper)
    return np.rint(100 * pairs[test]).astype(int)


def convergence(cells, guide, a, b):
    out = {}
    edges = thresholds(guide)
    model = [Distribution(*z) for z in cells]
    for bins in [128, 256, 384, 1024, 4096, 16384]:
        n = 1024 if bins <= 384 else 4 * bins
        z, area = local(*cells.T, n)
        h = a + (b - a) * z
        raw = classify(carrier(h, area, bins=bins), guide)
        continuous = []
        for i in range(len(h)):
            # integrated() uses baseband frequencies, as in duration.reverse_voice.
            f = waveform(h[i], area[i], bins, offset=0)[::-1]
            left = (edges[i - 1] if i else 0) * bins
            right = edges[i] * bins
            v = integrated(f, left, right)[-1] / integrated(f, 0, bins)[-1]
            continuous.append(v)
        out[bins] = dict(
            peaks=raw["top"],
            shares=raw["share"][np.arange(5), np.arange(5)],
            integral=continuous,
        )
    expected = []
    for i, m in enumerate(model):
        lo = edges[i - 1] if i else 0.0
        x, y, mn, mx = m.limits(lo, edges[i], a, b)
        expected.append(0.5 * (mn + mx - x - y))
    out["asymptotic"] = dict(
        peaks=[a + (b - a) * m.mode for m in model], shares=expected
    )
    # This is a limit check on interior modes for the specified examples.
    print(
        "limit differences",
        np.max(abs(np.array(expected) - out[16384]["integral"])),
        np.max(abs(out[16384]["peaks"] - out["asymptotic"]["peaks"])),
    )
    return out


def main():
    s = inputs()
    rulers = {
        "studio": guides(s)["studio"],
        **{name: ruler(v)[0] for name, v in MEAN.items()},
    }
    result = {}
    for name, cells in choices(s).items():
        model = [Distribution(*z) for z in cells]
        cases = {}
        for key, guide in rulers.items():
            edges = thresholds(guide)
            pairs = PERCENT[above(guide)] / 100
            area = area_bounds(model, edges)
            points = exact_check(model, edges, pairs)
            other = {
                label: area_bounds(model, edges, t)
                for label, t in [("aruna", 25 / 64), ("dutta", 27 / 64)]
            }
            cases[key] = dict(
                ratio=area,
                also=other,
                mass=area_bounds(model, edges, peak=False),
                n=len(pairs),
                k=len(points),
                pairs=points,
            )
            print(
                name,
                key,
                "ratio",
                np.round(area, 6),
                "n",
                len(points),
                "also",
                np.round(list(other.values()), 6).tolist(),
                flush=True,
            )
        result[name] = dict(
            cells=cells,
            modes=[x.mode for x in model],
            near=[[x.low, x.high] for x in model],
            guides=cases,
        )
        if name in ("ordinal", "wall", "arc"):
            for label, (a, b) in [("full", (0, 1)), ("inset", (0.05, 0.95))]:
                result[name][label] = convergence(cells, rulers["studio"], a, b)
    dump("density.json", result)


if __name__ == "__main__":
    main()
