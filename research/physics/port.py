"""Nasal entry length, convergence and external checks for nasalance.py.

No geometry, impedance, source or nasalance calculation uses a target region.
See PORT.md for source provenance and the assumptions that remain.
"""

import numpy as np
from scipy.special import jve

from bench import SPEED
from nasal import LIMIT, Tract, series, terminal, upstream
from nasalance import FILTERS, PLACE, PORTS, positions, sources, validation
from scoring import CACHE, carrier, classify, dump, guides, inputs, regions


# Conservative external check from the paper's text. Above-range values
# denote right censoring. All entries are areas in cm², ordered A, I, U.
CROSSING = np.array([[np.inf, 0.03, 0.0375], [0.0475, 0.0175, 0.03]])
SMALL = PORTS[PORTS <= 0.05]
ENDS = (0.01, 0.025, 0.05)
WIDTHS = (0.05, 0.1, 0.2, 0.34, 0.396825, 0.68, 1.0)


def story2008():
    """Story (2008) Table I, measured 2002 shapes. Columns ɑ, i and u.

    https://pmc.ncbi.nlm.nih.gov/articles/PMC2377017/
    Lengths in cm use the reported individual section increments. The
    printed total lengths differ very slightly from 44 times these steps.
    """
    areas = {
        "a": [
            0.56,
            0.62,
            0.66,
            0.78,
            0.97,
            1.16,
            1.12,
            0.82,
            0.55,
            0.45,
            0.37,
            0.29,
            0.21,
            0.15,
            0.16,
            0.25,
            0.34,
            0.43,
            0.54,
            0.61,
            0.67,
            0.98,
            1.76,
            2.75,
            3.52,
            4.08,
            4.74,
            5.61,
            6.60,
            7.61,
            8.48,
            9.06,
            9.29,
            9.26,
            9.06,
            8.64,
            7.91,
            6.98,
            6.02,
            5.13,
            4.55,
            4.52,
            4.71,
            4.72,
        ],
        "i": [
            0.51,
            0.59,
            0.62,
            0.72,
            1.24,
            2.30,
            3.30,
            3.59,
            3.22,
            2.86,
            3.00,
            3.61,
            4.39,
            4.95,
            5.17,
            5.16,
            5.18,
            5.26,
            5.20,
            5.02,
            4.71,
            4.13,
            3.43,
            2.83,
            2.32,
            1.83,
            1.46,
            1.23,
            1.08,
            0.94,
            0.80,
            0.67,
            0.55,
            0.46,
            0.40,
            0.36,
            0.35,
            0.35,
            0.38,
            0.51,
            0.74,
            0.92,
            0.96,
            0.91,
        ],
        "u": [
            0.54,
            0.61,
            0.66,
            0.75,
            1.13,
            1.99,
            2.83,
            2.90,
            2.52,
            2.40,
            2.83,
            3.56,
            3.99,
            3.89,
            3.50,
            3.04,
            2.64,
            2.44,
            2.31,
            2.07,
            1.80,
            1.52,
            1.14,
            0.74,
            0.42,
            0.22,
            0.14,
            0.20,
            0.47,
            0.89,
            1.15,
            1.42,
            2.17,
            3.04,
            3.69,
            4.70,
            5.74,
            5.41,
            3.82,
            2.34,
            1.35,
            0.65,
            0.29,
            0.16,
        ],
    }
    step = dict(a=0.388, i=0.384, u=0.445)
    assert all(len(v) == 44 for v in areas.values())
    np.testing.assert_allclose([sum(v) for v in areas.values()], [147.69, 98.21, 90.07])
    return {
        k: np.column_stack(((np.arange(44) + 0.5) * step[k], v))
        for k, v in areas.items()
    }


def port_matrix(f, length, area):
    """Zwikker-Kosten circular duct with viscous and thermal boundary layers.

    Use scaled Bessel functions for a stable quotient. Room-air constants
    are held fixed, as in the current acoustic simulations.
    """
    s = 2j * np.pi * f
    argument = np.sqrt(-s * area / (np.pi * 1.5e-5))

    def ratio(x):
        return 2 * jve(1, x) / (x * jve(0, x))

    density = 1 / (1 - ratio(argument))
    compressibility = 1 + 0.4 * ratio(np.sqrt(0.71) * argument)
    phase = s * length / SPEED * np.sqrt(density * compressibility)
    z = np.sqrt(density / compressibility) / area
    off = np.sinh(phase)
    return np.cosh(phase), off * z, off / z


def coefficients(f, length, area, loss, nasal):
    """From downstream state to upstream. SI, normalized acoustic pressure."""
    if isinstance(loss, bool):
        return series(f, length, area, loss)
    if loss not in ("yielding", "nasal"):
        raise ValueError("Unknown wall model")
    # Story and Bunton (2017), Appendix A, equations A4-A8.
    # Sondhi and Schroeter (1987), Table II, nasal q as a sensitivity.
    s = 2j * np.pi * f
    r = 408.0
    q = 72.0 if nasal and loss == "nasal" else 4.0
    beta = s * (2 * np.pi * 200) ** 2 / ((s + r) * s + (2 * np.pi * 15) ** 2) + np.sqrt(
        s * q
    )
    gamma = np.sqrt((r + s) / (beta + s))
    phase = gamma * (beta + s) * length / SPEED
    off = np.sinh(phase)
    return np.cosh(phase), off * gamma / area, off * area / gamma


def reverse(f, state, e, a, loss, nasal=False, taps=None):
    """Transfer through a chain of tubes with optional shunts."""
    p, u = state
    taps = {} if taps is None else taps
    for i in reversed(range(len(a))):
        c, b, d = coefficients(f, (e[i + 1] - e[i]) * 0.01, a[i] * 1.0e-4, loss, nasal)
        p, u = c * p + b * u, d * p + c * u
        if i in taps:
            u = u + p * taps[i]
    return p, u


class Passage:
    """Fixed length, variable area inlet followed by the MRI-based passages.

    Inputs use cm and cm². The return values follow Tract.nasal()[:2].
    The first element is volume flow into the port per unit junction p.
    The second is the coherent sum of emitted flows per unit junction p.
    Here p is acoustic pressure divided by density and sound speed.
    """

    def __init__(
        self,
        data,
        f,
        step=0.1,
        gap=0.34,
        sinuses=True,
        loss=True,
        load=True,
        neck=1.0,
        length=8.25,
        narrow=False,
        correction=0.0,
    ):
        if not (0 < gap < 1.95 and step > 0):
            raise ValueError("The entry must end before the sphenoid junction")
        self.narrow, self.correction = narrow, correction
        self.gap = gap
        self.length = length
        self.curves, self.step, self.loss, self.f = data, step, loss, np.array(f)
        self.stop, self.branches = {}, []
        one = np.ones_like(self.f, complex)
        zero = np.zeros_like(one)
        for key in ("leftSinus", "rightSinus", "sphenoid"):
            e, a = self.profile(key, 0.0)
            a[e[:-1] < 0.4] *= neck
            p, u = reverse(self.f, (one, zero), e, a, loss, True)
            self.stop[key] = u / p if sinuses else zero
        for key, tap in (("left", 13.55), ("right", 12.60)):
            e, a = self.profile(key, 10.0)
            shunt = {np.argmin(abs(e - tap)): self.stop[key + "Sinus"]}
            state = terminal(self.f, a[-1] * 1.0e-4, load)
            p, u = reverse(self.f, state, e, a, loss, True, shunt)
            self.branches.append((u / p, 1 / p))
        # Coordinates in the source drawing, not the axial position of the
        # oral attachment. Preserve 2.00 cm to bifurcation as gap varies.
        e, a = self.profile("nasopharynx", 8 + gap, 10.0)
        tap = np.argmin(abs(e - 9.95))
        y = sum(x[0] for x in self.branches)
        p, u = reverse(self.f, (one, y), e, a, loss, True, {tap: self.stop["sphenoid"]})
        self.after = u / p
        self.exit = sum(x[1] for x in self.branches) / p
        self.throat = (e, a)

    def profile(self, key, start, end=None):
        # Resolve shunts exactly so a mesh change cannot move their locations.
        end = (
            10 + self.length
            if key in ("left", "right")
            else LIMIT[key]
            if end is None
            else end
        )
        e = np.linspace(start, end, max(1, int(np.rint((end - start) / self.step))) + 1)
        tap = dict(left=13.55, right=12.60, nasopharynx=9.95).get(key)
        if tap is not None and start < tap < end:
            e = np.unique(np.round(np.r_[e, tap], 12))
        z = self.curves[key]
        return e, np.interp((e[:-1] + e[1:]) / 2, z[:, 0], z[:, 1])

    def response(self, coupling):
        if coupling == 0:
            return np.zeros_like(self.after), np.zeros_like(self.exit)
        if coupling < 0:
            raise ValueError("Negative port area")
        area = coupling * 1.0e-4
        length = 0.01 * self.gap + self.correction * np.sqrt(area / np.pi)
        if self.narrow:
            c, b, d = port_matrix(self.f, length, area)
        else:
            c, b, d = coefficients(self.f, length, area, self.loss, True)
        pressure = c + b * self.after
        return (d + c * self.after) / pressure, self.exit / pressure


def oral_ducts(data, key, step=0.1, junction=9.1, story=False):
    """Cut the oral tube without interpolating across its junction."""
    z = data[key]
    if story:
        if z.shape != (44, 2):
            raise ValueError("Expected 44 cell midpoints and areas")
        dx = z[0, 0] * 2
        e = np.arange(45) * dx
        np.testing.assert_allclose((e[:-1] + e[1:]) / 2, z[:, 0], atol=1.0e-6)
        if not np.isclose(junction, e).any():
            i = np.searchsorted(e, junction)
            e = np.insert(e, i, junction)
            a = np.insert(z[:, 1], i, z[i - 1, 1])
        else:
            a = z[:, 1]
    else:

        def part(left, right):
            return np.linspace(left, right, int(np.rint((right - left) / step)) + 1)

        e = np.r_[part(0.0, junction), part(junction, LIMIT[key])[1:]]
        a = np.interp((e[:-1] + e[1:]) / 2, z[:, 0], z[:, 1])
    i = np.argmin(abs(e - junction))
    if np.any(a <= 0) or not 0 < i < len(e) - 1:
        raise ValueError("Check the oral profile and junction")
    return (e[: i + 1], a[:i]), (e[i:], a[i:])


def oral_matrix(f, tubes, loss=True, load=True):
    """Return C,D of the pharynx and oral branch inlet and outlet ratios."""
    (ep, ph), (eo, oral) = tubes
    one = np.ones_like(f, complex)
    zero = np.zeros_like(one)
    _, c = reverse(f, (one, zero), ep, ph, loss)
    _, d = reverse(f, (zero, one), ep, ph, loss)
    p, u = reverse(f, terminal(f, oral[-1] * 1.0e-4, load), eo, oral, loss)
    return c, d, u / p, 1 / p


def outlets(oral, nasal):
    c, d, y_oral, mouth = oral
    y_nose, nose = nasal
    # Unit glottal flow, continuous pressure and a sum of branch flows.
    p = 1 / (c + d * (y_oral + y_nose))
    return mouth * p, nose * p


def estimate(w, matrices, branch, ports=PORTS):
    yn, gn = np.asarray([branch.response(a) for a in ports]).transpose(1, 0, 2)
    values = []
    for oral in matrices:
        mouth, nose = outlets(oral, (yn, gn))
        m = np.sqrt(w @ (abs(mouth) ** 2).T)
        n = np.sqrt(w @ (abs(nose) ** 2).T)
        values.append(n / (m + n))
    values = np.asarray(values)
    assert np.isfinite(values).all() and np.all((0 <= values) & (values <= 1))
    if ports[0] == 0:
        assert np.all(values[..., 0] == 0)
    return values


def crossing(y):
    """First point on a discrete grid to hit 32%, or index 21 if censored."""
    hit = y >= 0.32
    return np.where(hit.any(axis=-1), hit.argmax(axis=-1), len(SMALL))


def compare(y, reference=None):
    """Six checks never used to determine any acoustic parameter.

    Keep the two possible interpretations of the filter separate. This
    counts matches up to one published aperture step and exact censoring.
    """
    target = np.searchsorted(SMALL, CROSSING)
    levels = crossing(y.transpose(2, 1, 0, 3))
    result = []
    for j in (1, 2):
        x = levels[:, [0, j], :]
        delta = abs(x - target)
        matches = np.where(
            (x == len(SMALL)) | (target == len(SMALL)), x == target, delta <= 1
        )
        count = matches.sum(axis=(1, 2))
        row = dict(
            withinOne=matches.sum(axis=0),
            maxSimultaneous=count.max(),
            allSix=(count == 6).sum(),
            matchHistogram=np.bincount(count, minlength=7),
        )
        if reference is not None:
            error = y[:, [0, j]] - reference.transpose(1, 0, 2)[:, :, None, :]
            rmse = np.sqrt((error**2).mean(axis=(0, 1, 3)))
            row["curveRmse"] = np.percentile(rmse, [0, 50, 100])
        result.append(row)
    return result


def projection(table, grid, guide, ends=ENDS):
    """Existing Studio readout for U, opening from zero, no fitted constants."""
    n = table.shape[1]
    t = np.linspace(0.0, 1.0, 1025)
    opened = 0.5 - 0.5 * np.cos(t * np.pi)
    accepted = []
    shares = []
    for end in ends:
        x = np.stack(
            [np.interp(end * opened, grid, r) for r in table.reshape((-1, len(grid)))]
        )
        h = np.clip((PLACE["u"] + x) / 2, 0.025, 0.975)
        a = 2 * np.sin(t * np.pi) ** 2 * np.sqrt(h * (1 - h))
        a[:, [0, -1]] = 0.0
        score = classify(carrier(h, a), guide)
        accepted.append(
            (
                (np.ptp(h, axis=1) > 1.0e-10) & score["ok"] & (score["region"] == 5)
            ).reshape(-1, n)
        )
        shares.append(score["share"][:, 5].reshape(-1, n))
    return np.stack(accepted, axis=-1), np.stack(shares, axis=-1)


def evaluate(table, grid, probe, scan, guide, reference=None):
    i = np.searchsorted(grid, SMALL)
    np.testing.assert_allclose(grid[i], SMALL, atol=1.0e-12)
    fine = table[..., i]
    # Reuse nasalance.validation's small-area portion without extrapolation.
    z = np.pad(fine, [(0, 0)] * 3 + [(0, len(PORTS) - len(SMALL))])
    v = validation(z, probe)
    y = fine[:, :, probe, :]
    checks = compare(y, reference)
    v["medianCrossingIndex"] = crossing(v["medianNbyOpening"])
    hits, share = projection(table[2][:, scan, :], grid, guide)
    return dict(
        validation=v,
        compared=checks,
        browByFilterEnd=hits.sum(axis=1),
        medianShare=np.median(share, axis=1),
        browTotal=hits.sum(),
    ), hits


def check(data):
    """Independent baseline and algebraic checks. No study targets needed."""
    f = np.array([80.0, 117.0, 350.0, 500.0, 650.0, 2000.0, 3500.0])
    rng = np.random.default_rng(58943)
    t = Tract(data, step=0.1, f=f)
    for key in PLACE:
        for area in (0.0, 0.0025, 0.05):
            a, _ = t.geometries(key, area)
            oral = oral_matrix(f, a[:2])
            y = t.nasal(area)[:2] if area else (0.0, 0.0)
            mouth, nose = outlets(oral, y)
            original = t.solve(key, area)
            np.testing.assert_allclose(mouth, original["mouthFlow"], rtol=1.0e-10)
            np.testing.assert_allclose(nose, original["noseFlow"], rtol=1.0e-10)
    # Check a complete branch against explicit traversal of the original
    # matrices with a subdivided, constant-area first section.
    for gap in (0.05, 0.34, 0.396825):
        p = Passage(data, f, gap=gap)
        e, a = p.throat
        y = sum(x[0] for x in p.branches)
        post = sum(x[1] for x in p.branches)
        for area in (0.0001, 0.0025, 0.05, 1.0):
            grid = np.r_[np.linspace(8.0, 8.0 + gap, 16)[:-1], e]
            areas = np.r_[np.full(15, area), a]
            shunts = {np.argmin(abs(grid - 9.95)): p.stop["sphenoid"]}
            pressure, flow, _ = upstream(
                f, (np.ones_like(y), y), grid, areas, True, shunts
            )
            np.testing.assert_allclose(
                p.response(area),
                (flow / pressure, post / pressure),
                rtol=1.0e-10,
                atol=1.0e-13,
            )
    # Determinant one, nonnegative dissipated power and half-length composition.
    for area in (2.5e-7, 5.0e-6, 4.0e-4):
        for model in (True, False, "yielding", "nasal", "narrow"):

            def tube(length):
                if model == "narrow":
                    return port_matrix(f, length, area)
                return coefficients(f, length, area, model, True)

            c, b, d = tube(0.0034)
            v, r, g = tube(0.0017)
            np.testing.assert_allclose(c * c - b * d, 1.0, atol=1.0e-12)
            np.testing.assert_allclose(
                (c, b, d), (v * v + r * g, 2 * v * r, 2 * v * g), rtol=1.0e-11
            )
            for _ in range(10):
                p, u = rng.normal(size=(2, len(f))) + 1j * rng.normal(size=(2, len(f)))
                p = p / area
                before = area * np.real((c * p + b * u) * np.conj(d * p + c * u))
                after = area * np.real(p * np.conj(u))
                assert np.min(before - after) > -1.0e-10
    # Vanishing area in the fixed-length model should close the branch.
    for mode in (True, "yielding", "nasal"):
        p = Passage(data, f, loss=mode)
        for value in (1.0e-8, 1.0e-7):
            assert np.max(abs(p.response(value)[1])) < 1.0e-7


def legacy(data, f, w, scan, guide, step):
    """Reproduce the changing-mesh model and isolate the oral subtraction."""
    t = Tract(data, step=step, f=f)
    with_change, fixed = [], []
    w = w[:, scan]
    original = oral_matrix(f, t.geometries("u", 0.0)[0][:2])
    for area in SMALL:
        nasal = t.nasal(area)[:2] if area else (np.zeros_like(f), np.zeros_like(f))
        changed = oral_matrix(f, t.geometries("u", area)[0][:2])
        for o, values in ((changed, with_change), (original, fixed)):
            m, n = outlets(o, nasal)
            a = np.sqrt(w @ abs(m) ** 2)
            b = np.sqrt(w @ abs(n) ** 2)
            values.append(b / (a + b))
    result = {}
    for name, x in (("original", with_change), ("oralFixed", fixed)):
        y = np.asarray(x).transpose(1, 2, 0)
        hits, score = projection(y, SMALL, guide)
        result[name] = dict(browTotal=hits.sum(), browByFilterEnd=hits.sum(axis=1))
        if name == "original" and step == 0.1:
            # Cross-check the readout against the original positions function.
            full = np.pad(y[0], [(0, 0), (0, len(PORTS) - len(SMALL))])
            h, a = positions("u", full, 0.0, 0.05)
            s = classify(carrier(h, a), guide)
            np.testing.assert_allclose(s["share"][:, 5], score[0, :, 2], atol=2.0e-12)
    return result


def variations(story):
    yield "reference", {}
    for gap in WIDTHS:
        if gap != 0.34:
            yield f"gap{gap:g}", dict(gap=gap)
    for step in (0.2, 0.05, 0.025, 0.0125):
        yield f"step{step:g}", dict(step=step)
    yield "noSinuses", dict(sinuses=False)
    yield "neck08", dict(neck=0.8)
    yield "neck12", dict(neck=1.2)
    yield "length83", dict(length=8.3)
    yield "noWallLoss", dict(loss=False)
    yield "noRadiationLoad", dict(load=False)
    yield "yielding", dict(loss="yielding")
    yield "nasal", dict(loss="nasal")
    yield "narrow", dict(narrow=True)
    yield "yieldingNarrow", dict(loss="yielding", narrow=True)
    yield "nasalNarrow", dict(loss="nasal", narrow=True)
    yield "nasalNarrowWider", dict(loss="nasal", narrow=True, gap=0.396825)
    yield "nasalNarrowEnd", dict(loss="nasal", narrow=True, correction=0.85)
    yield "sourceJunction", dict(junction=8.0)
    yield "phraseJunction", dict(junction=8.8)
    if story:
        yield "cellJunction", dict(junction=23 * 0.396825)


def spectral_bound(area, guide, limit=0.05, level=0.32, n=1024, bins=256, offset=32):
    """Uniform exclusion for monotone N(a) at or below level through area.

    No airway, filter, source or response curve enters this check. All
    maximum apertures up to limit use the same early interval. See PORT.md.
    """
    t = np.arange(n) / n
    e = (limit * (0.5 - 0.5 * np.cos(np.pi * t))) <= area
    j = int(e.sum())
    sine = np.sin(np.pi * t)
    left = np.sum(sine[:j] ** 2)
    right = np.sum(sine[j:] ** 2)
    if left < right:
        return dict(cut=j, status="past scope")
    labels = regions(np.arange(bins + 1) / bins, guide)
    target = offset + np.flatnonzero(labels == 5)
    low, start = offset, target[0]
    fmin = offset + bins / 2
    fmax = fmin + level * bins / 2
    if not (low < fmin <= fmax < start < n / 2):
        return dict(cut=j, status="overlapping frequencies")

    # Monotone phase differences. Shift negative detunings by one period.
    k = np.arange(n)
    outside = (k < low) | (k > offset + bins)
    x = np.where(k < fmin, k + n, k)
    phi = np.pi * (x - fmax) / n
    psi = np.pi * (x - fmin) / n
    away = (k < fmin) | (k > fmax)
    # (csc u + cot u)/2 = cot(u/2)/2 and csc v - cot v = tan(v/2).
    bound = np.zeros(n)
    bound[away] = 0.5 * (1 / np.tan(0.5 * phi[away]) + np.tan(0.5 * psi[away]))
    leak = bound**2 / n
    B, O = leak[target].sum(), leak[outside].sum()
    margin = 0.5 * np.sqrt(1 - level**2) * (left - right)
    simple = B + O + 2 * np.sqrt(B * right) - margin

    # Smooth lower mask of retained frequencies below the target. Taper
    # over three quarters of the guard on each side of the early carrier.
    l1 = fmin - 0.25 * (fmin - low)
    l2 = fmax + 0.25 * (start - fmax)
    u = np.minimum((k - low + 1) / (l1 - low + 1), (start - k) / (start - l2))
    window = 0.5 - 0.5 * np.cos(np.pi * np.clip(u, 0.0, 1.0))
    assert np.all(window[~away] == 1.0) and window[k >= start].max() == 0.0
    assert window[k < low].max() == 0.0
    deficit = (1 - window) @ leak
    kernel = np.abs(np.fft.ifft(window))
    # For lag d>0 sum sin(pi i/N) sin(pi (i+d)/N) over early i, late i+d.
    count = np.correlate(sine * (~e), sine * e, mode="full")[n:]
    cross = kernel[1:] @ count
    smooth = deficit + 2 * cross - margin
    # Retain the positive quadratic term on the late samples. The diagonal
    # shift only controls the conservatism of this second estimate.
    schur = residual = None
    if j < n and n <= 1024:
        from scipy.linalg import toeplitz

        K = toeplitz(np.fft.ifft(window))
        H, X = K[j:, j:], K[j:, :j]
        d = 0.0001 + 0.25 * (abs(X) @ sine[:j])
        H = H + np.diag(d)
        np.linalg.cholesky(H)
        y = np.linalg.solve(H, X)
        residual = np.linalg.norm(H @ y - X)
        allowance = np.linalg.norm(X) * residual * left / d.min()
        if not np.isfinite(allowance) or allowance > 1.0e-5:
            raise ArithmeticError("Check the matrix solve")
        penalty = sine[:j] @ abs(X.conj().T @ y) @ sine[:j] + d @ (sine[j:] ** 2)
        schur = deficit + penalty + allowance - margin
    gap = min(simple, smooth, schur if schur is not None else np.inf) + 1.0e-8
    # Retained power cannot exceed the full tapered energy.
    upper = 0.5 + gap / (left + right) if gap < 0 else None
    return dict(
        cut=j,
        earlyMinimumMargin=margin,
        targetLeak=B,
        outsideLeak=O,
        simpleGap=simple,
        deficit=deficit,
        cross=cross,
        smoothGap=smooth,
        matrixGap=schur,
        residual=residual,
        ceiling=upper,
        excludes=gap < 0,
    )


def proof_checks(guide):
    """Test sharp monotone steps and random interpolations independently."""
    rng = np.random.default_rng(91591)
    out = {}
    for bins in (128, 256, 384):
        for threshold in (0.0275, 0.03, 0.035, 0.0375):
            row = spectral_bound(threshold, guide, bins=bins)
            assert row["excludes"]
            n, j = 1024, row["cut"]
            t = np.arange(n + 1) / n
            lo = rng.uniform(0, 0.32, (50, 32))
            hi = rng.uniform(0.32, 1.0, (50, 32))
            z = np.column_stack((np.sort(lo), np.sort(hi)))
            u = np.r_[np.linspace(0, 31, j), np.linspace(32, 63, n + 1 - j)]
            z = np.stack([np.interp(u, np.arange(64), r) for r in z])
            tests = [
                np.where(t < j / n, p, r)
                for p in (0.0, 0.32)
                for r in np.linspace(0.32, 1.0, 33)
            ]
            z = np.vstack((z, tests))
            h = np.minimum(0.975, 0.5 + 0.5 * z)
            a = 2 * np.sin(np.pi * t) ** 2 * np.sqrt(h * (1 - h))
            p = carrier(h, a, bins)
            s = classify(p, guide)["share"][:, 5]
            assert s.max() <= row["ceiling"]
            a[:, j:] = 0.0
            early = carrier(h, a, bins) * n
            bins_in = regions(np.arange(bins + 1) / bins, guide) == 5
            assert early[:, bins_in].sum(axis=1).max() <= row["targetLeak"] + 1.0e-7
            assert (a.sum(axis=1) - early.sum(axis=1)).max() <= row[
                "outsideLeak"
            ] + 1.0e-7
            row.update(stressN=len(s), maxStressShare=s.max())
            out[f"{bins}/{threshold}"] = row
    out["looser"] = spectral_bound(0.0275, guide, level=0.4)
    out["short"] = spectral_bound(0.0275, guide, limit=0.025)
    return out


def wider(w, matrices, p, guide, probe, scan):
    """Compare 24 larger apertures studied by Bunton (2015)."""
    large = np.round(np.arange(2, 26) * 0.02, 8)
    grid = np.unique(np.r_[SMALL, large])
    table = estimate(w, matrices, p, grid)
    y = table[:, :, probe][:, :, :, np.searchsorted(grid, large)]
    mean = y.mean(axis=-1)
    rank = (mean[1] > mean[2]) & (mean[2] > mean[0])
    ordered = (y[1] > y[2]) & (y[2] > y[0])
    slopes = []
    for k, pivot in enumerate((0.2, 0.18, 0.18)):

        def rate(keep):
            x = large[keep]
            return y[:, k][:, :, keep] @ (x - x.mean()) / np.sum((x - x.mean()) ** 2)

        early, late = rate(large <= pivot), rate(large >= pivot)
        slopes.append(
            dict(
                early=np.median(early, axis=1),
                late=np.median(late, axis=1),
                slows=((early > 0) & (abs(late) < early)).sum(axis=1),
            )
        )
    meets, _ = projection(table[2][:, scan], grid, guide, ends=large)
    return dict(
        large=large,
        medianByVowel=np.median(y, axis=2),
        meanOrder=rank.sum(axis=1),
        allOrder=ordered.all(axis=-1).sum(axis=1),
        orderedByOpening=ordered.sum(axis=1),
        slopes=slopes,
        browByFilterEnd=meets.sum(axis=1),
        browTotal=meets.sum(),
    )


def benchmark(data, oral, ref, source, guide, story, label):
    f, w, _, probe, scan = source
    rows = {}
    mesh = {}
    for name, options in variations(story):
        opts = options.copy()
        attach = opts.pop("junction", 9.1)
        if label == "female2018":
            attach *= 0.353 / 0.4
        step = opts.get("step", 0.1)
        loss = opts.get("loss", True)
        load = opts.get("load", True)
        p = Passage(data, f, **opts)
        ducts = [oral_ducts(oral, k, step, attach, story) for k in PLACE]
        matrices = [oral_matrix(f, z, loss, load) for z in ducts]
        table = estimate(w, matrices, p, SMALL)
        row, hits = evaluate(table, SMALL, probe, scan, guide, ref)
        if name == "reference":
            base = hits
            refined = {}
            for factor in (2, 4):
                grid = np.round(np.linspace(0, 0.05, 20 * factor + 1), 10)
                extra = estimate(w, matrices[2:], p, grid)[0][:, scan, :]
                np.testing.assert_allclose(
                    extra[..., ::factor], table[2][:, scan], atol=1.0e-11
                )
                more, _ = projection(extra, grid, guide)
                refined[str(factor)] = dict(
                    browTotal=more.sum(), changed=(more != base).sum()
                )
            row["finerApertureGrid"] = refined
        if name in ("reference", "nasalNarrow") and label == "measured2008":
            row["extended"] = wider(w, matrices, p, guide, probe, scan)
        row["junctionCm"] = attach
        row["options"] = options
        row["changed"] = (base != hits).sum()
        rows[name] = row
        if name == "reference" or name.startswith("step"):
            mesh[step] = (table, hits)
        print(
            label,
            name,
            row["browTotal"],
            row["validation"]["medianCrossingIndex"].ravel(),
            [x["maxSimultaneous"] for x in row["compared"]],
            flush=True,
        )
    finest, best_hits = mesh[min(mesh)]
    convergence = {}
    for step, (table, hits) in mesh.items():
        convergence[str(step)] = dict(
            browTotal=hits.sum(),
            changed=(hits != best_hits).sum(),
            absoluteChange=np.percentile(abs(table - finest), [50, 95, 100]),
        )
    return dict(variants=rows, mesh=convergence)


def run():
    data = dict(np.load(CACHE / "areas.npz"))
    check(data)
    source = sources()
    f, w, cases, probe, scan = source
    guide = guides(inputs())["studio"]
    ref = None
    if (CACHE / "figure3.npz").exists():
        with np.load(CACHE / "figure3.npz") as raw:
            ref = np.stack([raw[k] for k in ("wide", "limited")]).astype(float)
        if ref.max() > 1:
            ref /= 100.0
        assert ref.shape == (2, 3, 21) and ref.min() >= -0.01 and ref.max() <= 1.0
    out = dict(
        probes=int(probe.sum()),
        scan=int(scan.sum()),
        vowels=list(PLACE),
        filters=FILTERS,
        grid=SMALL,
        maxima=ENDS,
        lengths=WIDTHS,
        targetIndices=np.searchsorted(SMALL, CROSSING),
        figureAvailable=ref is not None,
        slopes=np.unique(cases[:, 1]),
    )
    out["proof"] = proof_checks(guide)
    out["legacy"] = {
        str(step): legacy(data, f, w, scan, guide, step) for step in (0.05, 0.1, 0.2)
    }
    out["story2008"] = benchmark(
        data, story2008(), ref, source, guide, True, "measured2008"
    )
    out["digitized"] = benchmark(data, data, ref, source, guide, False, "digitized")
    for key, label in (("story", "male2018"), ("story_f", "female2018")):
        if (CACHE / (key + ".npz")).exists():
            oral = dict(np.load(CACHE / (key + ".npz")))
            out[label] = benchmark(data, oral, ref, source, guide, True, label)
    dump("port.json", out)


if __name__ == "__main__":
    run()
