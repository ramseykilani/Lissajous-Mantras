"""Independent acoustic energy observable for the branched tract in nasal.py.

The transfer solver and digitized geometry are shared. Reconstruct pressure
and volume flow from stored pressures, check conservation at every junction,
and integrate the linear acoustic energy of air. No body labels enter here.
"""

from itertools import product

import numpy as np

from bench import SPEED
from nasal import Tract, series, terminal, upstream
from scoring import CACHE, dump

# All swept fundamentals are multiples of 5 Hz. Evaluate harmonics exactly.
HZ = np.arange(80.0, 3501.0, 5)
SLOPES = (0, 6, 12, 18)
OPENINGS = [
    (a, u, m)
    for a, u in [(0, 0), (0.4, 0.4), (0, 0.4), (0.4, 1.0), (1.0, 1.0)]
    for m in (0.4, 1.0)
]
OBSERVABLES = ("pressureLine", "potential", "kinetic", "total")


def sources():
    rows = []
    for slope in SLOPES:
        for f0 in range(80, 301, 5):
            harmonics = np.arange(f0, 3501, f0)
            idx = np.searchsorted(HZ, harmonics)
            np.testing.assert_array_equal(HZ[idx], harmonics)
            power = np.zeros_like(HZ)
            power[idx] = 10 ** (-slope * np.log2(harmonics / f0) / 10)
            rows.append(power / power.sum())
    return np.stack(rows)


def geometry_state(f, geom, loss, start, means):
    """p is pressure/(rho*c), u is volume flow. Edge jumps can include branches.

    Reconstruct boundary pressures by continuity and each stored arithmetic
    mean. Use the half-section transfer matrix to get the midpoint state.
    """
    edges, areas = geom
    dx = np.diff(edges)[:, None] * 0.01
    area = areas[:, None] * 1.0e-4
    p = np.empty((len(edges), len(f)), complex)
    p[0] = start
    for i, mean in enumerate(means):
        p[i + 1] = 2 * mean - p[i]
    c, b, d = series(f[None, :], dx / 2, area, loss)
    mid_p = means / c
    mid_u = (p[:-1] - p[1:]) / (2 * b)
    left = c * mid_u + d * mid_p
    right = c * mid_u - d * mid_p
    return p, mid_p, mid_u, left, right


def moments(f, geom, loss, state, nodes=2):
    """Zeroth and first spatial integrals at each frequency, before source weighting.

    Integrate with one, two or four Gauss-Legendre points per uniform cell.
    The omitted rho/4 prefactor is common to all sites at all frequencies.
    """
    edges, areas = geom
    _, mid_p, mid_u, _, _ = state
    dx = np.diff(edges)[:, None] * 0.01
    area = areas[:, None] * 1.0e-4
    result = np.zeros((2, len(OBSERVABLES), len(f)))
    points, weights = np.polynomial.legendre.leggauss(nodes)
    for r, weight in zip(points, weights):
        x_cm = edges[:-1, None] + dx * 50 * (1 + r)
        c, b, d = series(f[None, :], -r * dx / 2, area, loss)
        p = c * mid_p + b * mid_u
        u = c * mid_u + d * mid_p
        line = np.abs(p) ** 2 * dx * (weight / 2)
        potential = line * area
        kinetic = np.abs(u / area) ** 2 * area * dx * (weight / 2)
        for i, component in enumerate((line, potential, kinetic)):
            result[0, i] += component.sum(axis=0)
            result[1, i] += (x_cm * component).sum(axis=0)
    result[:, 3] = result[:, 1] + result[:, 2]
    return result


def residual(a, b):
    scale = np.maximum(1.0, np.maximum(abs(a), abs(b)))
    return float(np.max(abs(a - b) / scale))


def field(tract, symbol, coupling, weights, neck, nodes=2, source_check=False):
    sol = tract.solve(symbol, coupling)
    f = tract.f
    integrals = np.zeros((2, len(OBSERVABLES), len(f)))
    cavities = np.zeros_like(integrals)
    residuals = []
    if sol["clipped"]:
        raise ValueError("Check the velum area before using clipped oral cells")

    def branch(geom, start, means, tap=None, key=None):
        state = geometry_state(f, geom, tract.loss, start, means)
        p, _, _, left, right = state
        integrals[:] += moments(f, geom, tract.loss, state, nodes)
        jumps = left.copy()
        if key is not None:
            # Shunt flows at the upstream edge of the designated cell. The
            # sphenoid junction can also coincide with the distal endpoint.
            shunt = p[tap] * tract.stop[key]
            if tap < len(jumps):
                jumps[tap] += shunt
            else:
                right[-1] -= shunt
            if neck is not None:
                # Independent reconstruction of each blind side branch checks
                # both the junction flow and the rigid end. Count its energy
                # only in the separate sensitivity observable.
                e, a = tract.profile(key, 0)
                a[e[:-1] < 0.4] *= neck
                end = np.ones_like(f, complex), np.zeros_like(f, complex)
                inlet, _, y = upstream(f, end, e, a, tract.loss, store=True)
                side = geometry_state(
                    f, (e, a), tract.loss, p[tap], y * (p[tap] / inlet)
                )
                residuals.extend(
                    [
                        residual(side[3][0], shunt),
                        residual(side[4][-1], 0),
                        residual(side[3][1:], side[4][:-1]),
                    ]
                )
                extra = moments(f, (e, a), tract.loss, side, nodes)
                # Project each side cavity to its actual opening on the main
                # axis. Its distance within the blind branch is a different axis.
                extra[1] = extra[0] * geom[0][tap]
                cavities[:] += extra
        residuals.append(residual(jumps[1:], right[:-1]))
        return p[-1], jumps[0], right[-1]

    geo = sol["geometry"]
    split, driving, pharynx = branch(geo[0], sol["entrance"], sol["pharynx"])
    lip, mouth, mouth_out = branch(geo[1], split, sol["mouth"])
    residuals.extend([residual(driving, 1), residual(mouth_out, sol["mouthFlow"])])
    if symbol in ("m", "n"):
        residuals.append(residual(mouth_out, 0))
    else:
        load, _ = terminal(f, geo[1][1][-1] * 1.0e-4, tract.load)
        residuals.append(residual(lip, load * mouth_out))
    if coupling:
        tap = np.argmin(abs(geo[2][0] - 9.95))
        end, port, outflow = branch(geo[2], split, sol["port"], tap, "sphenoid")
        residuals.append(residual(pharynx, mouth + port))
        branches = np.split(sol["nose"], [len(geo[3][1])])
        branch_in = branch_out = 0
        for g, means, loc, key in zip(
            geo[3:], branches, (13.55, 12.60), ("leftSinus", "rightSinus")
        ):
            tap = np.argmin(abs(g[0] - loc))
            p, u, v = branch(g, end, means, tap, key)
            branch_in += u
            branch_out += v
            load, _ = terminal(f, g[1][-1] * 1.0e-4, tract.load)
            residuals.append(residual(p, load * v))
        residuals.extend(
            [residual(outflow, branch_in), residual(branch_out, sol["noseFlow"])]
        )
    else:
        residuals.append(residual(pharynx, mouth))
    if not np.isfinite(residuals).all() or max(residuals) > 1.0e-4:
        raise AssertionError(("inconsistent junctions or loads", max(residuals)))
    if source_check:
        # The transfer functions have unit inlet volume flow at every frequency.
        # A series source pressure instead gives flow proportional to 1/(Zin+Rs).
        # Here Zin and Rs are divided by rho*c, hence have units 1/m².
        zin = sol["entrance"]
        resistance = 1 / (geo[0][1][0] * 1.0e-4)
        weights = np.vstack(
            (weights, weights / abs(zin) ** 2, weights / abs(zin + resistance) ** 2)
        )
    zero, first = integrals @ weights.T
    extra, extra_first = cavities @ weights.T
    if not np.isfinite(zero).all() or zero.min() <= 0:
        raise ArithmeticError("Invalid energy denominator")
    centroids = dict(zip(OBSERVABLES, first / zero))
    centroids["totalWithSinuses"] = (first[3] + extra_first[3]) / (zero[3] + extra[3])
    return centroids, extra[3] / (zero[3] + extra[3]), max(residuals)


def check():
    # Neumann end, uniform tube. p = cos(k(L-x)), u/A = i sin(k(L-x)).
    # Over a quarter wave, the total energy is spatially uniform. Analytical
    # pressure and velocity centroids differ by 4L/pi² and sum to L.
    length = 15.0
    f = np.array([SPEED / (4 * length * 0.01)])
    e = np.linspace(0, length, 7)
    area = np.linspace(0.4, 3.0, 4)
    for a in area:
        g = (e, np.full(len(e) - 1, a))
        wave = np.pi / 2 * (1 - e / length)
        p = np.cos(wave)
        state = geometry_state(f, g, False, p[0], ((p[1:] + p[:-1]) / 2)[:, None])
        u = 1j * a * 1.0e-4 * np.sin(wave)
        np.testing.assert_allclose(state[3][:, 0], u[:-1], atol=1.0e-14)
        np.testing.assert_allclose(state[4][:, 0], u[1:], atol=1.0e-14)
        zero, first = moments(f, g, False, state, 4)
        np.testing.assert_allclose(zero[3], length * 0.01 * a * 1.0e-4, rtol=1.0e-12)
        np.testing.assert_allclose(
            (first / zero)[1:, 0],
            length * np.array([0.5 + 2 / np.pi**2, 0.5 - 2 / np.pi**2, 0.5]),
            rtol=2.0e-11,
        )
    w = sources()
    assert w.shape == (180, len(HZ))
    np.testing.assert_allclose(w.sum(axis=1), 1)
    assert np.all(w >= 0)


def stats(x):
    # Rows correspond to source conditions, columns to distinct shapes.
    a, u, m = x.T
    order = (a < u) & (u < m)
    return dict(
        medianCm=np.median(x, axis=0),
        ordered=int(order.sum()),
        uGtA=int((u > a).sum()),
        mGtU=int((m > u).sum()),
        mGtA=int((m > a).sum()),
        bySlope=order.reshape(len(SLOPES), -1).sum(axis=1),
    )


def run_geometry(data, w, step, loss, load, neck, nodes=2):
    t = Tract(
        data,
        step=step,
        loss=loss,
        load=load,
        sinuses=neck is not None,
        neck=neck or 1.0,
        f=HZ,
    )
    rows = {}
    side = {}
    residuals = []
    for key in "aum":
        for coupling in [0, 0.4, 1.0] if key != "m" else [0.4, 1.0]:
            z, c, error = field(t, key, coupling, w, neck, nodes)
            rows[key, coupling] = z
            residuals.append(error)
            side[key + str(coupling)] = np.percentile(c, [0, 50, 100])
    scenarios = {}
    arrays = {}
    for ca, cu, cm in OPENINGS:
        label = f"{ca:g}-{cu:g}-{cm:g}"
        v = [rows["a", ca], rows["u", cu], rows["m", cm]]
        arrays[label] = {k: np.column_stack([r[k] for r in v]) for k in v[0]}
        scenarios[label] = {k: stats(x) for k, x in arrays[label].items()}
    result = dict(
        maxResidual=max(residuals), conditions=scenarios, sinusEnergyFraction=side
    )
    return result, arrays


def openings(rows, g, m):
    """A coupled vowel can move over a small interval without landing near M."""
    a = rows["a", 0]
    u = rows["u", 0]
    end = rows["m", m]
    reference_span = np.ptp(np.column_stack([a, u, end]), axis=1)
    metrics = {}
    for key in "aui":
        x = np.column_stack([rows[key, v] for v in g])
        change = x - x[:, :1]
        width = np.ptp(x, axis=1)
        metrics[key] = dict(
            medianCm=np.median(x, axis=0),
            medianShiftCm=np.median(change, axis=0),
            aboveOral=(change > 0).sum(axis=0),
            betweenAandM=((a[:, None] < x) & (x < end[:, None])).sum(axis=0),
            betweenUandM=((u[:, None] < x) & (x < end[:, None])).sum(axis=0),
            allRising=np.all(np.diff(x, axis=1) > 0, axis=1).sum(),
            medianSpanCm=np.median(width),
            shorter=(width < reference_span).sum(),
            inside=((a <= x.min(axis=1)) & (x.max(axis=1) <= end)).sum(),
        )
    return dict(
        medianMcm=np.median(end),
        medianAumSpanCm=np.median(reference_span),
        vowels=metrics,
    )


def specificity(data, w):
    """Change source loading, substitute shapes, and pass through nasalized vowels."""
    t = Tract(data, f=HZ)
    values = {}
    ports = [0, 0.1, 0.2, 0.4, 0.6, 0.8, 1.0]
    for symbol in "aiumn":
        for coupling in ports if symbol in "aiu" else [0.4, 1.0]:
            z, _, _ = field(t, symbol, coupling, w, 1.0, source_check=True)
            values[symbol, coupling] = {k: v.reshape(3, len(w)) for k, v in z.items()}
    results = {}
    checks = dict(openingCm2=ports, comparisons={})
    for d, drive in enumerate(("flow", "pressure", "resistive")):
        rows = {}
        valid = {}
        for seq in ("aum", "aim", "aun", "ain"):
            x = np.column_stack(
                [values[c, 1.0 if c in "mn" else 0]["total"][d] for c in seq]
            )
            order = np.all(np.diff(x, axis=1) > 0, axis=1)
            valid[seq] = order
            rows[seq] = dict(
                medianCm=np.median(x, axis=0),
                ordered=order.sum(),
                lastAboveFirst=(x[:, 2] > x[:, 0]).sum(),
                alsoOrderedWithAum=(order & valid["aum"]).sum(),
                bySlope=order.reshape(len(SLOPES), -1).sum(axis=1),
            )
        results[drive] = rows
        for obs in ("pressureLine", "total", "totalWithSinuses"):
            points = {k: v[obs][d] for k, v in values.items()}
            for m in (0.4, 1.0):
                checks["comparisons"][f"{drive}-{obs}-m{m:g}"] = openings(
                    points, ports, m
                )
    return results, checks


def comparison(a, b):
    delta = np.concatenate(
        [abs(v["total"] - b[k]["total"]).ravel() for k, v in a.items()]
    )
    mismatch = []

    def order(x):
        return np.all(np.diff(x, axis=1) > 0, axis=1)

    for k, v in a.items():
        mismatch.append(order(v["total"]) != order(b[k]["total"]))
    return dict(
        absoluteCm=np.percentile(delta, [0, 50, 95, 100]),
        orderDisagreements=int(np.count_nonzero(mismatch)),
    )


def run():
    check()
    data = dict(np.load(CACHE / "areas.npz"))
    w = sources()
    grid = {}
    reference = {}
    for step, loss, load, neck in product(
        (0.05, 0.1, 0.2), (True, False), (True, False), (0.8, 1.0, 1.2, None)
    ):
        label = f"dx{step:g}-loss{int(loss)}-load{int(load)}-neck{neck}"
        row, arrays = run_geometry(data, w, step, loss, load, neck)
        grid[label] = row
        if loss and load and neck == 1.0:
            reference[step] = arrays
            print(label, row["conditions"]["0-0-1"]["total"], flush=True)
    _, fine = run_geometry(data, w, 0.025, True, True, 1.0)
    _, mid = run_geometry(data, w, 0.1, True, True, 1.0, 1)
    _, high = run_geometry(data, w, 0.1, True, True, 1.0, 4)
    accuracy = dict(
        midpointVsFour=comparison(mid, high),
        twoVsFour=comparison(reference[0.1], high),
        discretization={str(k): comparison(v, fine) for k, v in reference.items()},
    )
    aggregate = {}
    for obs in OBSERVABLES + ("totalWithSinuses",):
        items = [v[obs] for g in grid.values() for v in g["conditions"].values()]
        aggregate[obs] = {
            k: np.percentile([v[k] for v in items], [0, 25, 50, 75, 100])
            for k in ("ordered", "uGtA", "mGtU", "mGtA")
        }
    control, nasalized = specificity(data, w)
    out = dict(
        sourceCount=len(w),
        slopeDbPerOctave=SLOPES,
        f0Hz=[80, 300, 5],
        cases=len(grid) * len(OPENINGS) * len(w),
        maxResidual=max(v["maxResidual"] for v in grid.values()),
        convergence=accuracy,
        aggregate=aggregate,
        controls=control,
        nasalized=nasalized,
        rows=grid,
    )
    reference_aum = grid["dx0.1-loss1-load1-neck1.0"]["conditions"]["0-0-1"]["total"]
    control_aum = out["controls"]["flow"]["aum"]
    np.testing.assert_allclose(reference_aum["medianCm"], control_aum["medianCm"])
    assert reference_aum["ordered"] == control_aum["ordered"]
    dump("energy.json", out)
    print(out["cases"], "joint source and geometry conditions")
    print("Nominal", grid["dx0.1-loss1-load1-neck1.0"]["conditions"]["0-0-1"])
    print("Range", aggregate["total"], "convergence", accuracy)


if __name__ == "__main__":
    run()
