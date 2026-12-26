"""Frequency-domain branched airway with two passages, three sinuses and adjustable coupling.
Approximates the geometry in Pruthi & Espy-Wilson (2006), Fig. 1.
"""

import numpy as np
from scipy.signal import find_peaks
from scoring import CACHE, dump
from bench import SPEED
from reduced import response

F = np.arange(80.0, 3501.0, 2)
LIMIT = {
    "a": 17.1,
    "i": 16.3,
    "u": 17.9,
    "m": 16.3,
    "n": 13.55,
    "left": 18.3,
    "right": 18.3,
    "sphenoid": 3.55,
    "leftSinus": 4.0,
    "rightSinus": 4.0,
}


def series(f, l, a, loss):
    k = f * 2 * np.pi / SPEED
    perimeter = 2 * np.sqrt(np.pi * a)
    q = np.sqrt(k * k - 1j * k * perimeter / (500 * a)) if loss else k
    z = k / (a * q)
    c = np.cos(l * q)
    b = 1j * np.sin(l * q)
    return c, b * z, b / z


def terminal(f, lip, load):
    # Unit flow, normalized pressure p/(rho c).
    z = 2 * np.pi * f / SPEED * np.sqrt(lip / (2 * np.pi))
    p = (
        (z * z / (1 + z * z) + 1j * z / (1 + z)) / lip
        if load
        else np.zeros_like(z, dtype=complex)
    )
    return p, np.ones_like(p)


def upstream(f, state, edges, areas, loss, shunts=None, store=False):
    """Pressure continuous at junctions. Conserve volume velocity at every branch.
    All values use SI internally, the input drawing uses cm and cm².
    """
    p, u = state
    paths = []
    taps = {} if shunts is None else shunts
    for i in range(len(areas) - 1, -1, -1):
        l = (edges[i + 1] - edges[i]) * 0.01
        c, b, d = series(f, l, areas[i] * 1e-4, loss)
        a, flow = c * p + b * u, d * p + c * u
        if store:
            paths.append((a + p) / 2)
        if i in taps:
            flow += a * taps[i]
        p, u = a, flow
    return p, u, np.array(paths[::-1])


def pressure_flow(f, rigid, lip, load):
    if rigid:
        return np.ones_like(f, dtype=complex), np.zeros_like(f, dtype=complex)
    return terminal(f, lip * 1e-4, load)


class Tract:
    def __init__(
        self, curves, step=0.10, loss=True, load=True, sinuses=True, neck=1.0, f=F
    ):
        self.curves = curves
        self.step = step
        self.f = np.array(f)
        self.loss = loss
        self.load = load
        self.stop = {}
        for key in ("leftSinus", "rightSinus", "sphenoid"):
            edge, x = self.profile(key, 0)
            area = x.copy()
            # Sensitivity to the first 4 mm of the side cavity, near the ostium.
            area[edge[:-1] < 0.4] *= neck
            p, u, _ = upstream(f, pressure_flow(f, True, 0, load), edge, area, loss)
            self.stop[key] = u / p if sinuses else np.zeros_like(u)
        self.branches = []
        for key, port in [("left", 13.55), ("right", 12.60)]:
            edge, a = self.profile(key, 10)
            shunts = {np.argmin(abs(edge - port)): self.stop[key + "Sinus"]}
            term = pressure_flow(f, False, a[-1], load)
            p, u, path = upstream(f, term, edge, a, loss, shunts, store=True)
            self.branches.append((u / p, 1 / p, path / p))

    def profile(self, key, start, end=None):
        z = self.curves[key]
        end = LIMIT[key] if end is None else end
        e = np.linspace(start, end, max(1, int(np.rint((end - start) / self.step))) + 1)
        a = np.interp((e[:-1] + e[1:]) / 2, z[:, 0], z[:, 1])
        return e, a

    def nasal(self, coupling):
        # The source paper linearly interpolates from the velar opening to the split.
        # Use the pre-bifurcation area indicated by the dashed nasopharynx curve.
        edge, meas = self.profile("nasopharynx", 8, 10)
        a = np.linspace(coupling, meas[-1], len(meas))
        tap = np.argmin(abs(edge - 9.95))
        y = sum(x[0] for x in self.branches)
        shunts = {tap: self.stop["sphenoid"]}
        if tap == len(edge) - 1:
            y = y + self.stop["sphenoid"]
            shunts = {}
        p, u, post = upstream(
            self.f, (np.ones_like(y), y), edge, a, self.loss, shunts, store=True
        )
        total = sum(x[1] for x in self.branches) / p
        passage = np.concatenate([x[2] for x in self.branches]) / p
        return u / p, total, passage, post / p

    def geometries(self, key, coupling):
        ep, ph = self.profile(key, 0, 8)
        eo, oral = self.profile(key, 8)
        oral = oral - coupling * np.maximum(0, 1 - (eo[:-1] - 8) / 2)
        geo = [(ep, ph), (eo, np.maximum(0.01, oral))]
        if coupling:
            e, n = self.profile("nasopharynx", 8, 10)
            geo.extend(
                [
                    (e, np.linspace(coupling, n[-1], len(n))),
                    self.profile("left", 10),
                    self.profile("right", 10),
                ]
            )
        return geo, int((oral <= 0.01).sum())

    def solve(self, key, coupling=0):
        f = self.f
        rigid = key in ("m", "n")
        if rigid and coupling <= 0:
            raise ValueError("A nasal consonant needs nasal flow")
        geo, clipped = self.geometries(key, coupling)
        (ep, ph), (eo, oral) = geo[:2]
        po, uo, mouth = upstream(
            f,
            pressure_flow(f, rigid, oral[-1], self.load),
            eo,
            oral,
            self.loss,
            store=True,
        )
        exit_mouth = 0 * po if rigid else 1 / po
        if coupling:
            yn, exit_nose, passage, post = self.nasal(coupling)
        else:
            yn = exit_nose = np.zeros_like(po)
            passage = post = np.zeros((1, len(po)), dtype=complex)
        pg, ug, rear = upstream(
            f, (np.ones_like(po), uo / po + yn), ep, ph, self.loss, store=True
        )
        scale = 1 / ug
        output = scale * (exit_mouth + exit_nose)
        return dict(
            flow=output,
            mouthFlow=scale * exit_mouth,
            noseFlow=scale * exit_nose,
            mouth=mouth / po * scale,
            pharynx=rear * scale,
            nose=passage * scale,
            port=post * scale,
            entrance=pg / ug,
            oralAdmittance=uo / po,
            geometry=geo,
            clipped=clipped,
        )


def check(data):
    # Same unbranched solution as the independently tested Dresden tube solver.
    t = Tract(data, step=0.2)
    for key in ["a", "i", "u"]:
        edge, x = t.profile(key, 0, 8)
        extra, y = t.profile(key, 8)
        length = np.r_[np.diff(edge), np.diff(extra)] * 0.01
        a = np.r_[x, y] * 1e-4
        wall = 2 * np.sqrt(np.pi * a) * length
        pred = response(length, a, wall, a[-1], f=F)
        alt = t.solve(key)
        np.testing.assert_allclose(abs(alt["flow"]), pred, rtol=5e-11)
        assert abs(alt["noseFlow"]).max() == 0
    for key in ["m", "n"]:
        m = t.solve(key, 0.4)
        assert abs(m["mouthFlow"]).max() == 0
        np.testing.assert_allclose(m["noseFlow"], m["flow"])
    # Lossless matrix must preserve normalized power flux for complex loads.
    f = np.linspace(100, 3500, 230)
    c, b, d = series(f, 0.02, 0.0001, False)
    np.testing.assert_allclose(c * c - b * d, 1, atol=2e-12)
    p, u = terminal(f, 0.0001, True)
    np.testing.assert_allclose(
        np.real((c * p + b * u) * np.conj(d * p + c * u)),
        np.real(p * np.conj(u)),
        rtol=1e-11,
    )


def peaks(a, sign=1, prom=None):
    curve = 20 * np.log10(np.maximum(1e-12, np.abs(a)))
    return F[find_peaks(sign * curve, prominence=prom)[0]].astype(int)


def harmonic_map():
    # Given slopes of the glottal volume-velocity source in dB/octave,
    # average *squared* responses over the corresponding harmonics.
    w = []
    grid = []
    for slope in [0, 6, 12, 18]:
        for f0 in range(80, 301, 5):
            h = np.arange(f0, 3501, f0)
            v = np.zeros(len(F))
            z = 10 ** (-slope * np.log2(h / f0) / 10)
            lower = (h - 80) // 2
            rest = (h - 80) % 2 / 2
            v[lower] += z * (1 - rest)
            v[np.minimum(lower + 1, len(F) - 1)] += z * rest
            w.append(v / v.sum())
            grid.append([f0, slope])
    return np.stack(w), np.array(grid)


def source(measure, w):
    # Pressure squared (potential component only) in the main airway.
    # Accumulate along each of the paths, excluding the 3 blind sinuses.
    geo = measure["geometry"]
    distances = np.concatenate([0.5 * (e[:-1] + e[1:]) for e, a in geo])
    length = np.concatenate([np.diff(e) for e, a in geo])
    area = np.concatenate([a for e, a in geo])
    arrays = [measure["pharynx"], measure["mouth"]]
    if len(geo) > 2:
        arrays.extend([measure["port"], measure["nose"]])
    p2 = np.abs(np.concatenate(arrays, axis=0)) ** 2
    out = {}
    for name, weights in [
        ("line", length),
        ("volume", length * area),
        ("wall", length * np.sqrt(area)),
    ]:
        moment = w @ ((weights * distances) @ p2)
        total = w @ (weights @ p2)
        out[name + "Cm"] = moment / total
    rear = w @ (abs(measure["pharynx"]) ** 2).mean(axis=0)
    for label in ["mouth", "nose", "port"]:
        level = w @ (abs(measure[label]) ** 2).mean(axis=0)
        out[label + "Power"] = level
        out[label + "Ratio"] = level / rear
    front = (distances >= 8) * length
    out["frontDb"] = 10 * np.log10((w @ (front @ p2)) / (front.sum() * rear))
    out["oralDb"] = 10 * np.log10(out["mouthRatio"])
    nasal = length * area
    nasal[: len(geo[0][1]) + len(geo[1][1])] = 0
    out["noseFraction"] = (w @ (nasal @ p2)) / (w @ ((length * area) @ p2))
    p = abs(measure["flow"]) ** 2
    out["outletCentroidHz"] = (w @ (p * F)) / (w @ p)
    return out


def summarize(values, grid):
    rows = {}
    for key in [
        "lineCm",
        "volumeCm",
        "wallCm",
        "frontDb",
        "oralDb",
        "noseFraction",
        "outletCentroidHz",
    ]:
        x = np.stack([v[key] for v in values], axis=1)
        ordered = (np.diff(x, axis=1) > 0).all(axis=1)
        rows[key] = dict(
            median=np.median(x, axis=0),
            fractionOrdered=ordered.mean(),
            nOrdered=ordered.sum(),
            n=len(ordered),
            uGtA=np.mean(x[:, 1] > x[:, 0]),
            mGtU=np.mean(x[:, 2] > x[:, 1]),
            mGtA=np.mean(x[:, 2] > x[:, 0]),
            bySlope=[np.mean(ordered[grid[:, 1] == v]) for v in [0, 6, 12, 18]],
        )
    return rows


def characteristic(x):
    return dict(
        maxima=peaks(x["flow"]),
        minima=peaks(x["flow"], -1),
        oralBranch=peaks(x["oralAdmittance"]),
        clipped=x["clipped"],
    )


def survey(t, w, grid, full=False):
    side = {key: peaks(val)[:1] for key, val in t.stop.items()}
    zero = peaks(t.nasal(0.4)[1], -1)
    rows = {}
    frames = {}
    for key in "auimn":
        for a in [0.4, 1.0] if key in "mn" else [0, 0.4, 1.0]:
            x = t.solve(key, a)
            rows[key + str(a)] = characteristic(x)
            if key in "aum":
                frames[key, a] = source(x, w)
    scenarios = {}
    for ca, cu in [(0, 0), (0.4, 0.4), (0, 0.4), (0.4, 1.0), (1.0, 1.0)]:
        for cm in [0.4, 1.0]:
            name = f"{ca:g}-{cu:g}-{cm:g}"
            scenarios[name] = summarize(
                [frames["a", ca], frames["u", cu], frames["m", cm]], grid
            )
    result = dict(
        sideBranchHz=side, noseTransmissionMinimaHz=zero, conditions=scenarios
    )
    if full:
        result.update(tracts=rows)
    return result


def study():
    data = dict(np.load(CACHE / "areas.npz"))
    check(data)
    w, grid = harmonic_map()
    out = {}
    import itertools

    for step, (loss, load), neck in itertools.product(
        [0.05, 0.1, 0.2],
        [(False, False), (False, True), (True, False), (True, True)],
        [0.8, 1.0, 1.2, None],
    ):
        s = f"dx{step:g}-loss{int(loss)}-load{int(load)}-neck{neck}"
        t = Tract(
            data,
            step=step,
            loss=loss,
            load=load,
            sinuses=neck is not None,
            neck=neck or 1.0,
        )
        row = survey(t, w, grid, full=step == 0.1 and neck in (1.0, None))
        print(
            s,
            [list(map(int, vs)) for vs in row["sideBranchHz"].values()],
            row["noseTransmissionMinimaHz"][:5],
            row["conditions"]["0-0-1"]["volumeCm"]["nOrdered"],
            flush=True,
        )
        out[s] = row
    for key in [
        "lineCm",
        "volumeCm",
        "wallCm",
        "frontDb",
        "oralDb",
        "noseFraction",
        "outletCentroidHz",
    ]:
        scores = [
            q[key]["fractionOrdered"]
            for v in out.values()
            for q in v["conditions"].values()
        ]
        print(key, np.round(np.percentile(scores, [0, 25, 50, 75, 100]), 3))
    dump("nasal.json", dict(grid=grid, rows=out))


if __name__ == "__main__":
    study()
