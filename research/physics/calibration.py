"""Blind distribution scaling and optimistic bounds for one-dimensional recalibration.
Methods and limits in CALIBRATION.md. Temporary arrays contain no audio.
"""

import itertools
import numpy as np
from scipy.optimize import linprog
from scoring import dump, inputs, guides, classify, thresholds
from acoustic_path import energy
from manifold import split, read, adaptive_projector, LOW, UPPER, PROBES, OM
from limits import capacity


def balanced(keys):
    unique, inverse, n = np.unique(keys, return_inverse=True, return_counts=True)
    return 1 / (n[inverse] * len(unique))


def auxiliary(ref, groups):
    wild = read([5])
    cand = np.isin(wild["phone"], PROBES + ["उ", "ऊ", OM])
    c = (
        (~np.isin(wild["group"], wild["group"][cand]))
        & (wild["ending"] == "ं")
        & wild["agree"]
    )
    assert not np.isin(wild["group"][c], groups["wild"]["group"]).any()
    x = groups["reader"]
    mask = ~np.isin(x["phone"], PROBES + [OM])
    return {
        "reader": (x["shape"][mask], x["phone"][mask]),
        "scholar": (ref["shape"], ref["group"]),
        "wild": (wild["shape"][c, 1:-1].astype(float), wild["group"][c]),
    }


def midrank(ref, w, x):
    assert ref.ndim == 1 and abs(w.sum() - 1) < 1e-10
    idx = np.argsort(ref)
    a = ref[idx]
    s = np.r_[0, np.cumsum(w[idx])]
    l, r = [np.searchsorted(a, x, side=t) for t in ("left", "right")]
    return 0.025 + 0.475 * (s[l] + s[r])


def maps(z, reference, tags, unit, c, groups):
    # Same map for every point, including Oṃ. Only references and unrelated
    # consonants enter estimation. No target order or class frequencies.
    a, u, m = [np.median(reference[tags == x]) for x in "aum"]
    if m <= a:
        raise ValueError("Indeterminate orientation")
    weights = balanced(groups)
    invariant = balanced(unit)
    flat = lambda x: x.reshape(-1)
    common = c.mean(axis=-1)
    whole = np.broadcast_to(weights[:, None] / z.shape[1], c.shape)
    q = {
        "line": 0.025 + 0.95 * np.clip((z - a) / (m - a), 0, 1),
        "references": midrank(reference, invariant, z),
        "controls": midrank(flat(c), flat(whole), z),
        "centers": midrank(common, weights, z),
        "phase": np.stack([midrank(r, weights, x) for r, x in zip(c.T, z.T)], axis=-1),
    }
    return bool(a < u < m), q


def table(names, tags, group):
    w = np.zeros((len(names), len(tags)))
    for i, k in enumerate(names):
        mask = tags == k
        w[i, mask] = balanced(group[mask])
    return w


def scores(z, sounds, source, y, include_om):
    classes = table(sounds, source["phone"], source["group"])
    # Frequencies and movements are both calculated before averaging by class.
    power = classes @ energy(z)
    check = classify(power, y)
    average = classes @ z
    mids = average.mean(axis=-1)
    widths = []
    for c in classes:
        keep = c > 0
        tokens = source["group"][keep]
        ex = np.ptp(z[keep], axis=-1)
        widths.append(
            np.median([np.median(ex[tokens == t]) for t in np.unique(tokens)])
        )
    geo = np.asarray(widths)
    expected = np.minimum(np.arange(len(sounds)), 5)
    hits = (check["region"] == expected) & check["ok"]
    portion = check["share"][np.arange(len(sounds)), expected]
    out = dict(
        height=mids, width=geo, top=check["top"], share=portion, hits=hits, groups={}
    )
    if include_om:
        om = z[source["phone"] == OM][0]
        rise = om[-1] - om[0]
        q = om[-4:].mean() - om[:4].mean()
        out.update(
            omSpan=np.ptp(om),
            omDelta=rise,
            quarterChange=q,
            omRises=bool(rise > 0 and q > 0),
        )
    for k in [None, *UPPER]:
        if k is not None and k not in sounds:
            continue
        index = list(range(5)) + ([] if k is None else [sounds.index(k)])
        fits = hits[index]
        info = dict(
            n=int(fits.sum()), ordered=bool(np.all(np.diff(mids[index]) > 1e-10))
        )
        if include_om:
            info["shorter"] = bool(np.all(geo[index] < out["omSpan"] - 1e-10))
            info["all"] = bool(fits.all() and info["shorter"] and out["omRises"])
        out["groups"][k or "five"] = info
    return out


def histogram(src, tags, group, names, om, weights):
    keep = np.isin(tags, names)
    a = src[keep]
    xs = np.unique(np.r_[a.ravel(), om])
    counts = table(names, tags[keep], group[keep])
    p = []
    idx = np.searchsorted(xs, a).ravel()
    for c in counts:
        v = np.bincount(idx, weights=(c[:, None] * weights).ravel(), minlength=len(xs))
        np.testing.assert_allclose(v.sum(), 1, atol=1e-10)
        p.append(v)
    d = np.zeros(len(xs))
    if len(om):
        starts, ends = [
            np.bincount(np.searchsorted(xs, t), minlength=len(xs)) / len(t)
            for t in (om[:4], om[-4:])
        ]
        d = ends - starts
    return np.stack(p), d


def step(x):
    return np.concatenate(
        [np.cumsum(x[..., ::-1], axis=-1)[..., ::-1], np.zeros((*x.shape[:-1], 1))],
        axis=-1,
    )


def minimax(p, lo, hi, change=None):
    """Minimize the worst violation. Negative values certify interior slack.
    Recheck primal and dual certificates without the LP engine.
    """
    S = step(p)
    A = np.r_[S, -S]
    b = np.r_[hi, -lo]
    eta = np.ones(len(b))
    if change is not None:
        delta = step(change)
        # Require a measurable strictly positive rise (one part in 100,000).
        if delta.max() < 1e-5:
            return None
        A = np.vstack([A, -delta])
        b = np.r_[b, -1e-5]
        eta = np.r_[eta, 0]
    n = S.shape[1]
    r = linprog(
        np.r_[np.zeros(n), 1],
        A_ub=np.column_stack([A, -eta]),
        b_ub=b,
        A_eq=np.r_[np.ones(n), 0][None],
        b_eq=[1],
        bounds=[(0, None)] * n + [(None, None)],
        method="highs-ds",
        options={
            "primal_feasibility_tolerance": 1e-9,
            "dual_feasibility_tolerance": 1e-9,
        },
    )
    if not r.success:
        raise ArithmeticError(r.message)
    u = r.x[:-1]
    assert abs(u.sum() - 1) < 1e-8 and min(u) > -1e-8
    if change is not None:
        assert delta @ u > 9.98e-6
    y = np.maximum(-r.ineqlin.marginals, 0)
    y = y / (eta @ y)
    pred = S @ u
    upper = max(np.max(pred - hi), np.max(lo - pred))
    lower = (y @ A).min() - b @ y
    if abs(lower - upper) > 2e-7:
        raise AssertionError((lower, upper))
    # Do not export fitted scales. Only the bounds leave memory.
    return dict(minViolation=float(upper), dualLower=float(lower))


def bounds(z, source, group, y, ink=False):
    tags = source["phone"]
    om = z[tags == OM].ravel()
    weights = np.ones(z.shape[1])
    if ink:
        weights = np.sin(np.linspace(0, np.pi, len(weights))) ** 2
    weights /= weights.sum()
    edges = np.r_[0, thresholds(y), 1]
    res = {}
    for k in [None, *UPPER]:
        if k is not None and k not in tags:
            continue
        names = LOW + ([] if k is None else [k])
        n = len(names)
        p, d = histogram(z, tags, group, names, om, weights)
        result = dict(orderedMass=capacity(p)["maxWorstMass"])
        # Variables are the nonnegative jumps of the monotone scalar function.
        if not ink:
            result["region"] = minimax(p, edges[:n], edges[1 : n + 1])
            result["target"] = minimax(p, y[:n], y[:n])
            if len(om):
                result["withRise"] = minimax(p, edges[:n], edges[1 : n + 1], d)
                result["risePossible"] = bool(om[-1] > om[0])
        res[k or "five"] = result
    return res


def checks():
    x = np.array([0, 0, 3, 4])
    np.testing.assert_allclose(
        midrank(x, np.full(4, 0.25), np.array([-2, 0, 1, 3, 5])),
        0.025 + 0.95 * np.array([0, 0.25, 0.5, 0.625, 1]),
    )
    # Direct target translations and mutually indistinguishable classes.
    y = np.linspace(0, 1, 5)
    p = np.eye(5)
    assert abs(minimax(p, y, y)["minViolation"]) < 1e-8
    assert abs(minimax(p[::-1], y, y)["minViolation"] - 0.5) < 1e-8
    assert abs(minimax(np.ones((5, 3)) / 3, y, y)["minViolation"] - 0.5) < 1e-8
    assert minimax(p, y, y, np.array([1, 0, 0, 0, -1])) is None
    # Compare jump-form LP to explicit monotone height variables.
    rng = np.random.default_rng(8123)
    for _ in range(20):
        h = rng.random((5, 16))
        h /= h.sum(axis=1, keepdims=True)
        dual = minimax(h, y, y)
        D = -np.diff(np.eye(16), axis=0)
        M = np.column_stack([np.vstack([h, -h, D]), np.r_[-np.ones(10), np.zeros(15)]])
        naive = linprog(
            np.r_[np.zeros(16), 1],
            A_ub=M,
            b_ub=np.r_[y, -y, np.zeros(15)],
            bounds=(0, 1),
        )
        assert naive.success and abs(naive.fun - dual["minViolation"]) < 1e-7


def run():
    checks()
    guide = guides(inputs())["studio"]
    ref, groups = split()
    control = auxiliary(ref, groups)
    out = {"tests": {}, "calibration": {}, "upper": {}, "diagnostic": {}}
    for key, (x, tags) in control.items():
        out["calibration"][key] = dict(
            otherTokens=len(x), otherUnits=len(np.unique(tags))
        )
    for method, dct, band in itertools.product(
        ["stable", "pc1"], [False, True], [7500, 3500, 1000]
    ):
        feature, _, trainSign = adaptive_projector(ref, dct, band, method)
        tag = f"{method}/{'dct' if dct else 'bands'}/{band}"
        out["upper"][tag] = {}
        for origin, d in groups.items():
            names = [k for k in PROBES if k in d["phone"]]
            coords = feature(d["ref_shape"])
            r = d["ref_phone"]
            a, u, m = [np.median(coords[r == c]) for c in "aum"]
            sign = np.sign(m - a)
            z = sign * feature(d["shape"])
            ctrl, units = control[origin]
            order, transforms = maps(
                z, sign * coords, r, d["ref_group"], sign * feature(ctrl), units
            )
            out["upper"][tag][origin] = dict(
                sameSign=bool(sign == trainSign),
                Ubetween=order,
                rawUPosition=(u - a) / (m - a),
                time=bounds(z, d, d["group"], guide),
                radius=bounds(z, d, d["group"], guide, True),
            )
            for label, v in transforms.items():
                trial = out["tests"].setdefault(tag + "/" + label, {})
                tr = scores(v, names, d, guide, origin == "reader")
                tr["Ubetween"] = order
                trial[origin] = tr
        print(tag, "verified", flush=True)
    for origin in groups:
        trials = [t[origin] for t in out["tests"].values()]
        checksBySound = {}
        for sub in trials[0]["groups"]:
            seq = [t["groups"][sub] for t in trials]
            entry = dict(
                maxHits=max(q["n"] for q in seq),
                ordered=sum(q["ordered"] for q in seq),
                Ubetween=sum(t["Ubetween"] for t in trials),
            )
            if origin == "reader":
                entry.update(
                    shorter=sum(t["shorter"] for t in seq),
                    rise=sum(t["omRises"] for t in trials),
                    orderedShort=sum(t["ordered"] and t["shorter"] for t in seq),
                    allConditions=sum(t["all"] for t in seq),
                )
            checksBySound[sub] = entry
        bounds5 = [v[origin]["time"]["five"] for v in out["upper"].values()]
        out["diagnostic"][origin] = dict(
            n=len(trials),
            groups=checksBySound,
            bestMeanViolation=min(b["region"]["minViolation"] for b in bounds5),
            bestMeanError=min(b["target"]["minViolation"] for b in bounds5),
            mostOccupancy=max(b["orderedMass"] for b in bounds5),
        )
    out["diagnostic"]["commonOrder"] = sum(
        all(v["groups"]["five"]["ordered"] for v in t.values())
        for t in out["tests"].values()
    )
    print(out["diagnostic"])
    dump("calibration.json", out)


if __name__ == "__main__":
    run()
