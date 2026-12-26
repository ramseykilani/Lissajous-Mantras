"""Transfer blind acoustic axes to new groups and a new reader. See MANIFOLD.md."""

from itertools import product
import numpy as np
from scipy.linalg import eigh
from scipy.optimize import linprog
from scipy.spatial.distance import cdist, pdist
from acoustic_path import cepstral, energy
from isolated import records, sample
from scoring import CACHE, classify, dump, guides, inputs

# Test class names enter only sample selection and scoring.
LOW = list("लवरयह")
UPPER = ["श", "ष", "क्ष"]
PROBES = LOW + UPPER
OM = "ओ"
CONTROLS = list("तदकगसनम")
ROMAN = dict(
    zip(PROBES + CONTROLS, list("lvryhśṣ") + ["kṣ"] + list("tdkgsnm"), strict=True)
)
BASIC = "shape/full/raw"
PRIMARY = BASIC + "/pc1/quantiles"
DIRECTIONS = [
    "pc1",
    "pc2",
    "pc3",
    "diffusion0.25",
    "diffusion1",
    "diffusion4",
    "slow",
    "stable",
    "fast",
]
EPS = 1e-12


def read(slots):
    blocks = []
    for i in slots:
        with np.load(CACHE / "speech-axis-v1" / f"{i}.npz") as z:
            blocks.append(dict(z))
    return {k: np.concatenate([v[k] for v in blocks]) for k in blocks[0]}


def dataset(s, mask, r):
    """Reduce the connected speech data to eligible frames."""
    out = {k: s[k][mask] for k in ("group", "phone")}
    out.update({k: s[k][mask, 1:-1].astype(float) for k in ("shape", "centered")})
    out.update(
        {k: s[k][r] for k in ("ref_group", "ref_phone", "ref_shape", "ref_centered")}
    )
    out["level"] = s["metrics"][mask, 1:-1, 0].astype(float)
    return out


def exercises():
    raw = records()[0]["aruna"]
    labels = []
    axes = []
    levels = []
    for c in [*PROBES, OM, *CONTROLS]:
        spelling = "oṃ" if c == OM else ROMAN[c] + "aṃ"
        for x in raw.get(spelling, []):
            v = sample(x, 40, -30)
            labels.append(c)
            axes.append(v["logMel"])
            levels.append(v["level"])
    refs = []
    anchor = []
    for k in ("a", "u", "ma", "i"):
        for x in raw[k]:
            v = sample(x, 40, -30)
            seg = slice(1, 5) if k == "ma" else slice(4, 13)
            refs.append(v["logMel"][seg].mean(axis=0))
            anchor.append(k[0])
    assert labels.count(OM) == 1
    return dict(
        phone=np.asarray(labels),
        group=np.arange(len(labels)),
        shape=np.stack(axes),
        level=np.stack(levels),
        ref_group=np.arange(len(refs)),
        ref_phone=np.asarray(anchor),
        ref_shape=np.stack(refs),
    )


def split():
    a = read(range(5))
    w = read([5])
    # Reserve entire text groups even when the final nasal fails the agreement check.
    wild = np.union1d(w["group"], w["ref_group"])
    test = np.unique(a["group"][np.isin(a["phone"], PROBES + ["उ", "ऊ", OM])])
    train = ~np.isin(a["ref_group"], np.union1d(a["group"], wild))
    eligible = lambda d: (d["ending"] == "ं") & d["agree"]
    unresolved = np.union1d(test, wild)
    controls = eligible(a) & ~np.isin(a["group"], unresolved)
    main = dataset(
        a, eligible(a) & np.isin(a["phone"], PROBES), np.isin(a["ref_group"], test)
    )
    other = dataset(
        w, eligible(w) & np.isin(w["phone"], PROBES), np.ones(len(w["ref_group"]), bool)
    )
    ref = dataset(a, controls, train)
    sets = [np.unique(ref["ref_group"]), np.unique(ref["group"]), test, wild]
    for i, groups in enumerate(sets):
        for rest in sets[:i]:
            assert not len(np.intersect1d(groups, rest))
    assert not np.isin(ref["phone"], PROBES).any()
    assert np.isin(main["group"], test).all()
    assert np.isin(other["group"], wild).all()
    return ref, {"scholar": main, "wild": other, "reader": exercises()}


def weights(groups):
    _, idx, n = np.unique(groups, return_inverse=True, return_counts=True)
    return 1 / (n[idx] * len(n))


def units(v, g):
    _, inv, n = np.unique(g, return_inverse=True, return_counts=True)
    sums = np.zeros((len(n), *v.shape[1:]))
    np.add.at(sums, inv, v)
    return sums / n.reshape((len(n),) + (1,) * (v.ndim - 1))


def summary(d):
    def stats(k, g):
        return {
            str(c): [int((k == c).sum()), len(np.unique(g[k == c]))]
            for c in np.unique(k)
        }

    return dict(
        events=stats(d["phone"], d["group"]),
        ref=stats(d["ref_phone"], d["ref_group"]),
        groups=len(np.unique(d["group"])),
        n=len(d["group"]),
        refGroups=len(np.unique(d["ref_group"])),
        refN=len(d["ref_group"]),
    )


def diffusion(x, factor):
    """Right eigenfunction for K_ij / row_sum(K)_i via symmetric similarity."""
    width = np.median(pdist(x, "sqeuclidean")) * factor
    if width <= 0:
        raise ValueError("No variation in the training spectra")
    K = np.exp(-cdist(x, x, "sqeuclidean") / width)
    d = np.sqrt(K.sum(axis=1))
    vals, vecs = eigh(
        K / d[:, None] / d[None, :], subset_by_index=[len(x) - 3, len(x) - 1]
    )
    assert np.isclose(vals[-1], 1) and vals[-2] > EPS
    phi = vecs[:, -2] / d
    phi /= phi.std()

    def push(rows):
        output = []
        for k in range(0, len(rows), 512):
            logp = -cdist(rows[k : k + 512], x, "sqeuclidean") / width
            p = np.exp(logp - logp.max(axis=1, keepdims=True))
            output.append((p @ phi) / (p.sum(axis=1) * vals[-2]))
        return np.concatenate(output)

    err = float(abs(push(x) - phi).max())
    assert err < 1e-7
    return push, dict(eigenvalue=vals[-2], gap=vals[-2] - vals[-3], residual=err)


def directions(x, seq, groups):
    center = x.mean(axis=0)
    vals, vecs = eigh(np.cov(x, rowvar=False))
    for j in range(1, 4):
        yield (
            "pc" + str(j),
            lambda z, w=vecs[:, -j]: (z - center) @ w,
            {"fraction": vals[-j] / vals.sum()},
        )
    rng = np.random.default_rng(20261226)
    # One random landmark per training text. Its reference label is unavailable.
    ix = np.array([rng.choice(np.flatnonzero(groups == g)) for g in np.unique(groups)])
    for f in [0.25, 1, 4]:
        yield "diffusion" + str(f), *diffusion(x[ix], f)

    def moment(z):
        u = z.reshape(-1, x.shape[1])
        return (u.T @ u) / len(u)

    mean = seq.mean(axis=(0, 1))
    V = moment(seq - mean)
    # Stay inside the supported subspace. Level removal leaves a null vector.
    vals, vecs = eigh(V)
    keep = vals > 1e-8 * vals[-1]
    unit = vecs[:, keep] / np.sqrt(vals[keep])
    assert np.allclose(unit.T @ V @ unit, np.eye(keep.sum()), atol=1e-7)
    for k, q, j in [
        ("slow", np.diff(seq, axis=1), 0),
        ("stable", seq - seq.mean(axis=1, keepdims=True), 0),
        ("fast", np.diff(seq, axis=1), -1),
    ]:
        metric = moment(q)
        vals, vecs = eigh(unit.T @ metric @ unit)
        w = unit @ vecs[:, j]
        assert np.isclose(w @ V @ w, 1) and np.isclose(w @ metric @ w, vals[j])
        yield (
            k,
            lambda z, v=w: (z - mean) @ v,
            dict(criterion=vals[j], dimensions=len(vals)),
        )


def axis(train, labels):
    """Set the sign using A and M, but never place their centers by hand."""
    delta = np.median(train[labels == "m"]) - np.median(train[labels == "a"])
    if abs(delta) < EPS:
        raise ValueError("Indeterminate sign")
    sign = np.sign(delta)
    z = np.sort(train * sign)
    a, b = np.quantile(z, [0.025, 0.975])

    def pct(data):
        return 0.025 + 0.95 * np.clip((sign * data - a) / (b - a), 0, 1)

    def rank(data):
        left = np.searchsorted(z, sign * data)
        right = np.searchsorted(z, sign * data, side="right")
        return 0.025 + 0.95 * (left + right) / (2 * len(z))

    return dict(quantiles=pct, cdf=rank), abs(delta) / (b - a)


def evaluate(y, d, h, ref):
    """Only this stage sees the guide or class order."""
    med = {
        k: np.median(
            units(ref[d["ref_phone"] == k], d["ref_group"][d["ref_phone"] == k])
        )
        for k in "auim"
    }
    out = dict(
        anchors=med,
        rising=med["a"] < med["u"] < med["m"],
        iInside=med["a"] < med["i"] < med["m"],
        ends=med["a"] < med["m"],
    )
    names = [k for k in [*PROBES, OM, *CONTROLS] if k in d["phone"]]
    assert names[:5] == LOW
    presence = [np.flatnonzero(d["phone"] == k) for k in names]
    scale = [weights(d["group"][m]) for m in presence]

    def balanced(vals):
        return np.stack([w @ vals[m] for m, w in zip(presence, scale)])

    span = np.array(
        [np.median(units(np.ptp(h[m], axis=1), d["group"][m])) for m in presence]
    )
    means = balanced(h)
    out.update(
        names=names,
        span=span,
        mean=means.mean(axis=1),
        ordered=np.all(np.diff(means.mean(axis=1)[:5]) > 0),
        onsetOrder=np.all(np.diff(means[:5, 0]) > 0),
        frameOrder=np.flatnonzero(np.all(np.diff(means[:5], axis=0) > 0, axis=0)),
        saturated=balanced(((h <= 0.025 + EPS) | (h >= 0.975 - EPS)).mean(axis=1)),
    )
    tested = [k for k in names if k in PROBES]
    targets = np.array([min(i, 5) for i in range(len(tested))])
    idx = np.arange(len(targets))
    extent = 1
    if OM in names:
        j = names.index(OM)
        extent = span[j]
        out.update(
            omDelta=means[j, -1] - means[j, 0],
            omWidth=extent,
            narrower=np.all(span[:5] < extent - EPS),
            narrowerControls=np.all(
                [span[names.index(k)] < extent - EPS for k in CONTROLS]
            ),
        )
    for key in ["unit", "level"]:
        p = np.concatenate(
            [
                energy(
                    h[i : i + 128], None if key == "unit" else d["level"][i : i + 128]
                )
                for i in range(0, len(h), 128)
            ]
        )
        p = balanced(p)
        assert np.allclose(p.sum(axis=1), 1)
        score = classify(p, y)
        share = score["share"][idx, targets]
        unique = (~score["tied"][idx]) & (score["region"][idx] == targets)
        hits = unique & (share > 0.5)
        assert np.array_equal(hits, score["ok"][idx] & unique)
        joint = hits & (span[idx] < extent - EPS)
        out[key] = dict(
            peak=score["top"][idx],
            targetShare=share,
            unique=unique,
            success=hits,
            joint=joint,
            countFive=hits[:5].sum(),
            jointFive=joint[:5].sum(),
            orderedPeaks=np.all(np.diff(score["top"][:5]) > 0),
        )
        if OM in names:
            out[key]["omShare"] = score["share"][names.index(OM)]
    return out


def transform(z, dct):
    return cepstral(z.astype(float)) if dct else z.astype(float)


def fit(ref, groups, guide):
    result = {k: {} for k in groups}
    axes = {}
    for kind, dct, std in product(["shape", "centered"], [False, True], [False, True]):
        label = "/".join(
            [kind, "cepstral" if dct else "full", "scaled" if std else "raw"]
        )
        x = transform(ref["ref_" + kind], dct)
        scale = np.maximum(x.std(axis=0), 1e-8) if std else 1
        controls = transform(ref[kind], dct) / scale
        values = {}
        for k, g in groups.items():
            if kind not in g:
                continue
            anchors = g["ref_" + kind]
            samples = g[kind].reshape(-1, g[kind].shape[-1])
            values[k] = transform(np.concatenate([anchors, samples]), dct) / scale
        for method, push, quality in directions(x / scale, controls, ref["ref_group"]):
            key = label + "/" + method
            clocks, gap = axis(push(x / scale), ref["ref_phone"])
            axes[key] = dict(**quality, orientationGap=gap)
            for name, z in values.items():
                s = push(z)
                d = groups[name]
                n = len(d["ref_phone"])
                for rule, warp in clocks.items():
                    r = warp(s)
                    assert r.min() >= 0.025 - EPS and r.max() <= 0.975 + EPS
                    result[name][key + "/" + rule] = evaluate(
                        guide, d, r[n:].reshape(-1, 17), r[:n]
                    )
        print("Evaluated", label, flush=True)
    return result, axes


def cap(D):
    """A convex combination bounds minimum cosine separation over every axis.

    If a weighted sum lies within eps of zero, then for every unit direction
    the minimum projection cannot exceed eps. Bound from the *returned*
    normalized weights, not the optimizer's own value.
    """
    norm = np.linalg.norm(D, axis=1)
    if norm.min() <= 1e-14:
        return dict(n=len(D), upper=0.0, lower=0.0, support=1)
    w = D / norm[:, None]
    n, m = w.shape
    A = np.column_stack([np.vstack([w.T, -w.T]), -np.ones(2 * m)])
    lp = linprog(
        np.r_[np.zeros(n), 1.0],
        A_ub=A,
        b_ub=np.zeros(2 * m),
        A_eq=np.r_[np.ones(n), 0.0][None],
        b_eq=[1],
        bounds=(0, None),
        method="highs",
        options={
            "dual_feasibility_tolerance": 1e-9,
            "primal_feasibility_tolerance": 1e-9,
        },
    )
    if not lp.success:
        raise ValueError(lp.message)
    p = np.maximum(0, lp.x[:-1])
    p /= p.sum()
    residual = np.linalg.norm(p @ w)
    # A feasible direction recovered from the signed dual on coordinates.
    v = lp.ineqlin.marginals[:m] - lp.ineqlin.marginals[m:]
    if np.linalg.norm(v) > 1e-10:
        v /= np.linalg.norm(v)
        witness = max((w @ v).min(), (-w @ v).min())
    else:
        witness = 0.0
    assert witness <= residual + 1e-8
    return dict(
        n=n,
        upper=residual,
        lower=float(max(witness, 0)),
        support=np.count_nonzero(p > EPS),
    )


def mean_constraints(groups):
    def differences(d, space, segment, n):
        rows = []
        for fold in range(n):
            select = (d["group"] % n) == fold
            means = []
            for k in LOW:
                m = select & (d["phone"] == k)
                if not m.any():
                    means.append(None)
                    continue
                z = d[space][m, segment].mean(axis=1)
                q = weights(d["group"][m]) @ z
                if space == "shape":
                    q -= q.mean()
                means.append(q)
            for i, j in zip(means, means[1:]):
                if i is not None and j is not None:
                    rows.append(j - i)
        return np.array(rows)

    result = {}
    for kind in ("shape", "centered"):
        for label, seg in [
            ("all", slice(None)),
            ("first4", slice(4)),
            ("last4", slice(-4, None)),
        ]:
            aux = [
                differences(g, kind, seg, 1)
                for name, g in groups.items()
                if name != "scholar" and kind in g
            ]
            results = result[kind + "/" + label] = {}
            for n in [1, 5, 10, 20]:
                sch = differences(groups["scholar"], kind, seg, n)
                results[n] = dict(scholar=cap(sch), joint=cap(np.vstack([sch, *aux])))
    return result


def summarize(table):
    out = {}
    for name, series in table.items():

        def report(e):
            rows = list(e)

            def num(k):
                return sum(bool(r[k]) for r in rows)

            def peaks(k):
                a = [r[k] for r in rows]
                return dict(
                    five=np.bincount([y["countFive"] for y in a], minlength=6),
                    withWidth=np.bincount([y["jointFive"] for y in a], minlength=6),
                    orderedPeaks=sum(bool(y["orderedPeaks"]) for y in a),
                    fiveUnique=sum(bool(np.all(y["unique"][:5])) for y in a),
                    bestWorstShare=max(min(y["targetShare"][:5]) for y in a),
                    mostSimultaneous=max(int(y["countFive"]) for y in a),
                    anyBrow={
                        key: sum(
                            bool(y["success"][rows[0]["names"].index(key)]) for y in a
                        )
                        for key in UPPER
                        if key in rows[0]["names"]
                    },
                )

            r = dict(
                n=len(rows),
                ends=num("ends"),
                rising=num("rising"),
                iInside=num("iInside"),
                ordered=num("ordered"),
                onsetOrder=num("onsetOrder"),
                anyOrderedFrames=sum(bool(len(q["frameOrder"])) for q in rows),
                medianExtent=np.median([q["span"][:5] for q in rows]),
                unit=peaks("unit"),
                level=peaks("level"),
            )
            if "narrower" in rows[0]:
                r.update(
                    narrower=num("narrower"),
                    narrowerControls=num("narrowerControls"),
                    omSpan=np.median([v["omWidth"] for v in rows]),
                    upper=[
                        sum(float(q["unit"]["omShare"][i]) > 0.5 for q in rows)
                        for i in [5, 6]
                    ],
                )
            return r

        out[name] = dict(
            all=report(series.values()),
            byAxis={
                k: report(v for key, v in series.items() if key.split("/")[-2] == k)
                for k in DIRECTIONS
            },
        )
    return out


def adaptive_projector(ref, dct, band, method, kind="shape"):
    from acoustic import FREQ, W

    keep = (FREQ @ W) <= band

    def raw(z):
        x = z[..., keep].astype(float)
        if band < 7500:
            x -= x.mean(axis=-1, keepdims=True)
        return transform(x, dct)

    x = raw(ref["ref_" + kind])
    if method == "pc1":
        _, v = eigh(np.cov(x, rowvar=False))
        w = v[:, -1]
    else:
        controls = raw(ref[kind])
        u = controls.reshape(-1, controls.shape[-1])
        vals, v = eigh(np.cov(u, rowvar=False, bias=True))
        active = vals > 1e-8 * vals[-1]
        basis = v[:, active] / np.sqrt(vals[active])
        diff = (controls - controls.mean(axis=1, keepdims=True)) @ basis
        _, v = eigh(np.cov(diff.reshape(-1, basis.shape[1]), rowvar=False, bias=True))
        w = basis @ v[:, 0]

    def feature(values):
        return raw(values) @ w

    values = feature(ref["ref_" + kind])
    scale, _ = axis(values, ref["ref_phone"])
    old = np.sign(
        np.median(values[ref["ref_phone"] == "m"])
        - np.median(values[ref["ref_phone"] == "a"])
    )
    return feature, scale, old


def calibrations(a, m, transforms, old):
    if abs(m - a) < 1e-10:
        raise ArithmeticError("Indeterminate A and M order")
    swap = old * (m - a) < 0

    def sign(f):
        return (lambda z: 1 - f(z)) if swap else f

    out = {k: sign(v) for k, v in transforms.items()}
    out["anchor"] = lambda z: 0.025 + 0.95 * np.clip((z - a) / (m - a), 0, 1)
    return out, bool(swap)


def learning_checks(ref, groups, base, guide):
    from isolated import CONDITIONS

    people = records()[0]
    frames = people["aruna"]
    eligible = [*PROBES[:7], OM, *CONTROLS]
    rowlabels = {k: (ROMAN[k] + "aṃ" if k != OM else "oṃ") for k in eligible}
    combinations = [
        (k, i) for k, key in rowlabels.items() for i in range(len(frames[key]))
    ]
    endings = ["kam", "tam", "dam", "gam", "sam"]
    openKeys = [ROMAN[k] + "a" for k in LOW]
    labels = np.array([k for k, i in combinations])
    assert np.array_equal(labels, groups["reader"]["phone"])
    seen = {}
    connected = {}
    details = {}
    for method, dct in product(["stable", "pc1"], [False, True]):
        feature, scale, old = adaptive_projector(ref, dct, 7500, method)
        k = "/".join(["shape", "cepstral" if dct else "full", "raw", method])
        for source in ["scholar", "wild"]:
            d = groups[source]
            z = feature(d["ref_shape"])
            other = ~np.isin(d["ref_group"], d["group"])

            def chars(c):
                m = other & (d["ref_phone"] == c)
                return np.median(units(z[m], d["ref_group"][m]))

            fns, flip = calibrations(chars("a"), chars("m"), scale, old)
            # Calibration and control anchors must not use the same texts.
            test = {k: v[~other] if k.startswith("ref_") else v for k, v in d.items()}
            for rule, f in fns.items():
                r = evaluate(guide, test, f(feature(d["shape"])), f(z[~other]))
                connected[source + "/" + k + "/" + rule] = dict(swap=flip, **r)
                if rule != "anchor":
                    assert np.allclose(
                        r["span"], base[source][k + "/" + rule]["span"], atol=1e-7
                    )
    windows = CONDITIONS
    for win, gate in windows:
        clips = {
            k: [sample(x, win, gate)["logMel"] for x in xs] for k, xs in frames.items()
        }
        test = np.stack([clips[rowlabels[k]][j] for k, j in combinations])
        dutta = sample(people["dutta"]["oṃ"][0], win, gate)["logMel"]
        idx = [np.flatnonzero(labels == c) for c in eligible]
        openData = [np.stack(clips[k]) for k in openKeys]
        bands = [7500, 3500, 1000] if (win, gate) == (40, -30) else [7500]
        for method, dct, band in product(["stable", "pc1"], [False, True], bands):
            feature, scale, old = adaptive_projector(ref, dct, band, method)
            key = "/".join(["shape", "cepstral" if dct else "full", "raw", method])
            raw = feature(test)
            extra = feature(dutta)
            controls = [feature(q) for q in openData]

            def point(keys, sel):
                return np.median(
                    [feature(v[sel].mean(axis=0)) for k in keys for v in clips[k]]
                )

            A = {"a": point(["a"], slice(4, 13)), "ā": point(["ā"], slice(4, 13))}
            M = {
                "initial": point(["ma"], slice(1, 5)),
                "final": point(endings, slice(12, 16)),
            }
            U = point(["u"], slice(4, 13))
            for a, m in product(A, M):
                functions, swap = calibrations(A[a], M[m], scale, old)
                for rule, f in functions.items():
                    h = f(raw)
                    p = energy(h)
                    span = np.array([np.median(np.ptp(h[i], axis=1)) for i in idx])
                    means = np.array([h[i].mean() for i in idx])
                    opened = np.array([f(c).mean() for c in controls])
                    scores = classify(np.stack([p[i].mean(axis=0) for i in idx]), guide)
                    tgt = np.array([0, 1, 2, 3, 4, 5, 5])
                    cnt = scores["ok"][:7] & (scores["region"][:7] == tgt)
                    matches = cnt & (span[:7] < span[7] - EPS)
                    lower = np.all(span[:5] < span[7] - EPS)
                    refTriple = f(np.array([A[a], U, M[m]]))
                    independent = np.ptp(f(extra))
                    q = dict(
                        lower=lower,
                        other=np.all(span[8:] < span[7] - EPS),
                        lowerSecond=np.all(span[:5] < independent - EPS),
                        swap=swap,
                        ordered=np.all(np.diff(means[:5]) > 0),
                        openOrdered=np.all(np.diff(opened) > 0),
                        omRise=h[idx[7], -1].mean() - h[idx[7], 0].mean(),
                        inside=np.all(np.diff(refTriple) > 0),
                        peakOrdered=np.all(np.diff(scores["top"][:5]) > 0),
                        count=matches[:5].sum(),
                        spectral=cnt[:5].sum(),
                        brow=matches[5],
                        retroflex=matches[6],
                        omCrown=scores["share"][7, 6],
                        omBrow=scores["share"][7, 5],
                    )
                    # The endpoints may be quieter than the middle. Check alternative
                    # definitions of a rising recorded reference without reversing it.
                    curve = h[idx[7][0]]
                    q["quarterRise"] = curve[-4:].mean() - curve[:4].mean()
                    q["slope"] = np.polyfit(np.linspace(0, 1, len(curve)), curve, 1)[0]
                    q["innerRise"] = curve[-5] - curve[4]
                    q["positiveSteps"] = np.sum(np.diff(curve) > EPS)
                    # Full six-sweep rank diagnostic. Both sixth spellings are held out.
                    for c, name in [(5, "sha"), (6, "ssa")]:
                        take = np.r_[np.arange(5), c]
                        y = means[take]
                        q[name] = dict(
                            meanOrder=np.all(np.diff(y) > EPS),
                            width=np.all(span[take] < span[7] - EPS),
                            peakOrder=np.all(np.diff(scores["top"][take]) > EPS),
                            regionCount=matches[take].sum(),
                            groupedRank=np.argsort(y)
                            if np.all(np.diff(np.sort(y)) > EPS)
                            else [],
                            share=scores["share"][c, 5],
                        )
                    q["jointOrder"] = (
                        q["ordered"]
                        and q["lower"]
                        and q["inside"]
                        and q["omRise"] > EPS
                    )
                    q["extraOrder"] = q["jointOrder"] and q["openOrdered"]
                    key2 = "/".join(
                        map(
                            str,
                            [
                                method,
                                band,
                                win,
                                gate,
                                "cepstral" if dct else "full",
                                a,
                                m,
                                rule,
                            ],
                        )
                    )
                    seen[key2] = q
                    if (win, gate) == (40, -30) and a == "a" and m == "initial":
                        details[key2] = dict(
                            span=span,
                            means=means,
                            openMeans=opened,
                            anchors=refTriple,
                            peak=scores["top"][:7],
                            portion=scores["share"][np.arange(7), tgt],
                        )
                        rng = np.random.default_rng(20261226)
                        meansRep = []
                        spansRep = []
                        for ins in idx[:5]:
                            ids = rng.choice(ins, size=(10000, len(ins)))
                            meansRep.append(
                                h[ins]
                                .mean(axis=1)[np.searchsorted(ins, ids)]
                                .mean(axis=1)
                            )
                            spansRep.append(
                                np.median(
                                    np.ptp(h[ins], axis=1)[np.searchsorted(ins, ids)],
                                    axis=1,
                                )
                            )
                        correct = np.all(np.diff(meansRep, axis=0) > 0, axis=0)
                        narrow = np.max(spansRep, axis=0) < span[7] - EPS
                        details[key2].update(
                            bootstrapOrder=correct.mean(),
                            bootstrapWidths=narrow.mean(),
                            bootstrapBoth=np.mean(correct & narrow),
                        )
                        for c, nm in [(5, "sha"), (6, "ssa")]:
                            both = (
                                correct
                                & narrow
                                & (meansRep[-1] < means[c])
                                & (span[c] < span[7] - EPS)
                            )
                            details[key2][nm + "Bootstrap"] = both.mean()
                        if band == 7500 and rule != "anchor":
                            r = base["reader"][key + "/" + rule]
                            assert np.allclose(span, r["span"], atol=1e-8)
                            assert np.allclose(
                                means,
                                1 - np.asarray(r["mean"]) if swap else r["mean"],
                                atol=1e-8,
                            )
    return dict(connected=connected, reader=seen, detail=details)


def arbitrary_order(d):
    """Offer every possible target ordering the same favorable affine fit."""
    from itertools import permutations

    def means(g, n, least):
        Y = g["shape"].mean(axis=1)
        rows = []
        for j in range(n):
            row = []
            for c in LOW:
                mask = (g["phone"] == c) & (g["group"] % n == j)
                if len(np.unique(g["group"][mask])) < least:
                    row.append(np.full(Y.shape[1], np.nan))
                    continue
                z = weights(g["group"][mask]) @ Y[mask]
                row.append(z - z.mean())
            rows.append(row)
        return np.array(rows)

    result = {}
    for n, least in product([1, 5, 10, 20], [1, 3]):
        classes = [
            means(d["scholar"], n, least),
            means(d["wild"], 1, least),
            means(d["reader"], 1, least),
        ]
        # Singleton exercise classes are absent under the three-text minimum.
        stacked = np.concatenate(classes)
        witnesses = []
        ceilings = []
        constraints = []
        for perm in permutations(range(5)):
            a = np.diff(stacked[:, perm], axis=1).reshape(-1, stacked.shape[-1])
            v = cap(a[np.isfinite(a).all(axis=1)])
            witnesses.append(v["lower"])
            ceilings.append(v["upper"])
            constraints.append(v["n"])
        result[f"{n}/{least}"] = dict(
            orders=len(witnesses),
            strict=sum(q > 1e-8 for q in witnesses),
            nearZero=sum(q < 1e-8 for q in ceilings),
            testedLower=witnesses[0],
            testedUpper=ceilings[0],
            atLeast=sum(v >= witnesses[0] - 1e-8 for v in witnesses),
            constraints=[min(constraints), constraints[0], max(constraints)],
        )
    return result


def second_stage(ref, groups, table, guide):
    result = learning_checks(ref, groups, table, guide)
    print("Reader", len(result["reader"]), flush=True)
    result["orders"] = arbitrary_order(groups)
    return result


def checks():
    # Numerical and positive controls on known rank-one input.
    q = np.linspace(-1, 1, 65)
    x = np.column_stack([q, 2 * q, 0 * q])
    label = np.where(q < 0, "a", "m")
    seed = np.random.default_rng(812).normal(size=(14, 17, 3))
    seed[:, :, 2] = 0.0
    first = next(directions(x, seed, np.arange(len(q))))
    z = first[1](x)
    assert np.isclose(first[2]["fraction"], 1)
    flips = axis(-z, label)[0]
    for key, f in axis(z, label)[0].items():
        assert np.allclose(f(z), flips[key](-z)) and np.all(np.diff(f(z)) >= 0)
    f, check = diffusion(x, 1)
    assert np.all(np.diff(axis(f(x), label)[0]["cdf"](f(x))) > 0)
    assert cap(np.array([[1.0, 0], [-1, 0], [0, 1]]))["upper"] < EPS
    assert cap(np.eye(3))["lower"] > 0.57
    assert np.allclose(weights(np.array([1, 2, 1])), [0.25, 0.5, 0.25])
    assert np.allclose(units(np.array([1, 2, 5]), np.array([1, 2, 1])), [3, 2])
    return check


def run():
    check = checks()
    ref, groups = split()
    guide = guides(inputs())["studio"]
    counts = {k: summary(d) for k, d in dict(reference=ref, **groups).items()}
    print(
        "Counts",
        [
            (k, v["n"], v["groups"], v["refN"], v["refGroups"])
            for k, v in counts.items()
        ],
    )
    table, stats = fit(ref, groups, guide)
    values = summarize(table)
    for k, v in values.items():
        print(k, v["all"])
    ceiling = mean_constraints(groups)
    print("Certificate", ceiling["shape/all"])
    extra = second_stage(ref, groups, table, guide)
    dump(
        "manifold.json",
        dict(
            counts=counts,
            primary=PRIMARY,
            axes=stats,
            results=table,
            summary=values,
            extra=extra,
            means=ceiling,
            control=check,
        ),
    )
    return table


if __name__ == "__main__":
    run()
