"""Auditory excitation, spectral transport and positive transfer limits.

See PERCEPTION.md for the plan and data credits. No sound is generated.
Inputs are held in the research cache. Outputs are aggregate results only.
"""

import itertools as it
import time
import numpy as np
from scipy.optimize import linprog

from acoustic import FREQ, FFT, MEL, W
from acoustic_path import energy, smooth_frames
from isolated import CONDITIONS, records, sample
from manifold import LOW, UPPER, PROBES, CONTROLS, OM, ROMAN, split, weights
from scoring import inputs, guides, classify, dump, carrier, regions

SECOND = "second"
F = FREQ[(FREQ >= 80) & (FREQ <= 7500)]
BARK = 6 * np.arcsinh(F / 600)
Z = np.arange(1, 20, dtype=float)
D = BARK[:, None] - Z
BANK = 10 ** np.minimum(0, np.minimum(D + 0.5, -2.5 * (D - 0.5)))
X = (600 * np.sinh(Z / 6)) ** 2
EQUAL = (X / (X + 160000)) ** 2 * (X + 1440000) / (X + 9610000)
SHARP = Z * (0.85 + 0.15 * np.exp(0.42 * np.maximum(Z - 15.8, 0)))
# Each Mel band holds an area-normalized moving mean power, up to gain.
# Use linear interpolation of those means over frequency, failing closed at zero.
INTERP = np.stack([np.interp(F, MEL[1:-1], v) for v in np.eye(40)])
FRONTS = {
    "plp": (True, 1 / 3),
    "noWeight": (False, 1 / 3),
    "noCompression": (True, 1),
    "linear": (False, 1),
}
SLOPES = [0, -3, 3]
AXES = ["transport", "centroid", "sharp", "linear"]
SOURCES = ["reader", "scholar", "wild"]
BINS = ["whole", "first", "middle", "last"]


def unit(q):
    den = q.sum(axis=-1, keepdims=True)
    if not (np.isfinite(den).all() and (den > 0).all() and (q >= 0).all()):
        raise ArithmeticError("Undefined profile")
    return q / den


def tilt(slope):
    return 10 ** ((slope / 10) * np.log2(F / 1000))


def excitation(p, front):
    eq, alpha = FRONTS[front]
    return unit((p * (EQUAL if eq else 1)) ** alpha)


def from_mel(mel):
    return 10 ** ((mel.astype(float) - mel.max(axis=-1, keepdims=True)) / 10)


def frame_power(x, ms, gate):
    v = sample(x, ms, gate)
    width = 16 * ms
    pos = np.rint(np.linspace(*v["active"] * 16, 17)).astype(int)
    y = np.pad(x, width // 2)[pos[:, None] + np.arange(width)]
    p = (
        np.abs(
            np.fft.rfft(
                (y - y.mean(axis=1, keepdims=True)) * np.hanning(width), n=FFT, axis=1
            )
        )
        ** 2
    )
    assert np.allclose(unit(p @ W), unit(from_mel(v["logMel"])), atol=1e-12)
    return p[:, (FREQ >= 80) & (FREQ <= 7500)], from_mel(v["logMel"]), v["level"]


def exercises(raw, ms, gate):
    xs = []
    rs = []
    for label in [*PROBES, OM, *CONTROLS, SECOND]:
        source = "dutta" if label == SECOND else "aruna"
        key = "oṃ" if label in (OM, SECOND) else ROMAN[label] + "aṃ"
        for x in raw[source].get(key, []):
            xs.append((label, *frame_power(x, ms, gate)))
    for tag, keys, cut in [
        ("a", ["a"], slice(4, 13)),
        ("m", ["ma"], slice(1, 5)),
        ("z", ["kam", "tam", "dam", "gam", "sam"], slice(12, 16)),
        ("u", ["u"], slice(4, 13)),
        ("i", ["i"], slice(4, 13)),
    ]:
        for k in keys:
            for x in raw["aruna"][k]:
                p, m, _ = frame_power(x, ms, gate)
                n = len(rs)
                rs.append((tag, n, p[cut], m[cut]))
    p, m, db = [np.stack(v) for v in list(zip(*xs))[1:]]
    return dict(
        phone=np.array([v[0] for v in xs]),
        group=np.arange(len(xs)),
        level=db,
        direct=p,
        mel=m,
        ref_direct=np.concatenate([v[2] for v in rs]),
        ref_mel=np.concatenate([v[3] for v in rs]),
        ref_phone=np.repeat([v[0] for v in rs], [len(v[2]) for v in rs]),
        ref_group=np.repeat([v[1] for v in rs], [len(v[2]) for v in rs]),
    )


def profile_data(data, mode, slope, train=False):
    out = {k: data[k] for k in ("phone", "group", "ref_phone", "ref_group", "level")}
    gain = tilt(slope)
    for prefix in ["ref_"] if train else ["", "ref_"]:
        if mode == "direct":
            powers = data[prefix + "direct"] * gain
            summed = powers @ BANK
        else:
            mel = data.get(prefix + "mel")
            if mel is None:
                mel = from_mel(data[prefix + "shape"])
            summed = mel @ ((INTERP * gain) @ BANK)
        out[prefix + "band"] = summed
    return out


def auditory(data, front):
    return {
        **data,
        **{
            k.replace("band", "q"): excitation(data[k], front)
            for k in ("band", "ref_band")
            if k in data
        },
    }


def label_weights(d, c, ref=False):
    p = "ref_" if ref else ""
    use = d[p + "phone"] == c
    assert use.any()
    return use, weights(d[p + "group"][use])


def references(d, c):
    use, w = label_weights(d, c, True)
    return d["ref_q"][use], w


def cuts(q):
    return np.minimum(1, np.cumsum(q, axis=-1)[..., :-1])


def transport(a, wa, m, wm):
    """Exactly integrate discrete quantile steps over unit probability.

    Let D be the quantile function of the M barycenter minus that of A.
    A step function changes by the anchor's weight at each CDF knot.
    For a test distribution on channels 1..J, Q(u)=J-#(knots>=u) a.e.
    Integrate QD using prefix integrals of D. No samples on a probability grid.
    """
    knots = np.concatenate([cuts(a), cuts(m)]).ravel()
    jumps = np.repeat(np.r_[-wa, wm], a.shape[-1] - 1)
    idx = knots.argsort(kind="stable")
    v = np.r_[0, knots[idx], 1]
    d = np.r_[0, np.cumsum(jumps[idx])]
    integral = np.r_[0, np.cumsum(np.diff(v) * d)]
    norm = np.diff(v) @ (d * d)

    def dot(x):
        return x.shape[-1] * integral[-1] - np.interp(cuts(x), v, integral).sum(axis=-1)

    base = wa @ dot(a)
    if norm < 1e-15:
        raise ValueError("A and M are indistinguishable on this scale")
    assert abs(wm @ dot(m) - base - norm) < 1e-10
    return lambda x: (dot(x) - base) / norm, np.sqrt(norm)


def axis(ref, mode, ending="m"):
    a, wa = references(ref, "a")
    m, wm = references(ref, ending)
    if mode == "transport":
        return transport(a, wa, m, wm)
    A = wa @ a
    M = wm @ m
    delta = M - A
    if mode == "linear":
        direction = delta / (delta @ delta)
        signed = np.linalg.norm(delta)
    else:
        w = Z if mode == "centroid" else SHARP
        signed = delta @ w
        direction = w / signed
    assert abs(signed) > 1e-12 and abs(delta @ direction - 1) < 1e-10
    return lambda x: (x @ direction) - (A @ direction), signed


def mapped(x):
    return 0.025 + 0.95 * np.clip(x, 0, 1)


def summarize(x):
    return dict(
        size=x.size,
        mean=np.mean(x),
        median=np.median(x),
        min=np.min(x),
        max=np.max(x),
        q05=np.quantile(x, 0.05),
        q95=np.quantile(x, 0.95),
    )


def reference_scores(d, push, ending):
    out = {}
    for c in ("a", "u", "i", ending):
        obs, w = references(d, c)
        u = push(obs)
        out[c] = dict(line=w @ u, height=w @ mapped(u))
    for c in ("u", "i"):
        out[c]["inside"] = out["a"]["height"] < out[c]["height"] < out[ending]["height"]
    return out


def integrated(h):
    # The mean over each half-cosine-interpolated segment equals the endpoint average.
    return 0.5 * (h[..., 1:] + h[..., :-1])


def quarters(x):
    return integrated(x).reshape(*x.shape[:-1], 4, 4).mean(-1)


def om_detail(x, db, guide, full):
    a = quarters(x)
    # Retain oscillator phase on the full pass, changing only the analysis mask.
    h = smooth_frames(x)
    t = np.arange(1025) / 1024
    w = 2 * np.sin(np.pi * t) ** 2 * np.sqrt(h * (1 - h))
    if db is not None:
        w *= 10 ** (smooth_frames(db - db.max()) / 10)
    w[[0, -1]] = 0
    only = classify(carrier(h, w * (t >= 2 / 3)), guide)
    crown = regions(a[-1], guide) == 6
    broad = bool(a[0] <= 1 / 3 and a[-1] >= 2 / 3 and np.all(np.diff(a) > 0))
    return dict(
        span=np.ptp(x),
        q=a,
        rise=a[-1] > a[0],
        broad=broad,
        endedCrown=regions(x[-1], guide) == 6,
        lastQuarterCrown=crown,
        wholeUpper=full[5:],
        lastThirdUpper=only["share"][5:],
        browMajority=only["share"][5] > 0.5,
        browPeak=only["ok"] and only["region"] == 5,
    )


def token_average(d, x):
    labels = [c for c in PROBES + [OM, SECOND] + CONTROLS if c in d["phone"]]
    result = []
    for c in labels:
        use, w = label_weights(d, c)
        result.append(np.tensordot(w, x[use], axes=(0, 0)))
    return labels, np.stack(result)


def spectra(x, level):
    return np.concatenate(
        [
            energy(x[i : i + 100], level[i : i + 100] if level is not None else None)
            for i in range(0, len(x), 100)
        ]
    )


def measure(d, push, guide, level, detail):
    x = mapped(push(d["q"]))
    db = d["level"] if level else None
    p = spectra(x, db)
    labels, spec = token_average(d, p)
    _, heights = token_average(d, x)
    scored = classify(spec, guide)
    goals = np.array([min(PROBES.index(c), 5) if c in PROBES else -1 for c in labels])
    spans = []
    for c in labels:
        use = d["phone"] == c
        rows = d["group"][use]
        lengths = np.ptp(x[use], axis=1)
        spans.append(
            np.median([np.median(lengths[rows == t]) for t in np.unique(rows)])
        )
    spans = np.array(spans)
    match = scored["ok"] & (scored["region"] == goals)
    peak = (~scored["tied"]) & (scored["region"] == goals)
    shares = scored["share"][np.arange(len(goals)), goals]
    u = integrated(heights).mean(-1)
    six = {
        c: bool(np.all(np.diff(np.r_[u[:5], u[labels.index(c)]]) > 0))
        for c in UPPER
        if c in labels
    }
    out = dict(
        orderFive=np.all(np.diff(u[:5]) > 0),
        orderSix=six,
        peakFive=peak[:5].sum(),
        matchedFive=match[:5].sum(),
        matchedUpper=[c for c, v in zip(labels, match) if v and c in UPPER],
        meanFive=shares[:5].mean(),
        minFive=shares[:5].min(),
        massFive=(shares[:5] > 0.5).sum(),
        clippedFraction=np.mean((x <= 0.025) | (x >= 0.975)),
    )
    if OM in labels:
        for tag in [OM, SECOND]:
            i = labels.index(tag)
            j = np.flatnonzero(d["phone"] == tag)
            assert len(j) == 1
            q = om_detail(
                x[j[0]], db[j[0]] if level else None, guide, scored["share"][i]
            )
            short = spans < spans[i] - 1e-10
            q.update(
                shorterAll=short[:5].all(),
                jointFive=(short[:5] & match[:5]).sum(),
                smallerControls=short[-len(CONTROLS) :].sum(),
                jointUpper=[
                    c for c, v in zip(labels, short & match) if v and c in UPPER
                ],
            )
            out[tag] = q
    if detail:
        out.update(
            labels=labels,
            peak=scored["top"],
            medianSpan=spans,
            height=u,
            allShares=scored["share"],
            quarterHeights=quarters(heights),
        )
    return out


def comparisons(d, ref, guide, ending="m", detail=False):
    out = {}
    for name in AXES:
        fn, size = axis(ref, name, ending)
        check = reference_scores(d, fn, ending)
        for level in [False, True]:
            key = name + ("/observed" if level else "/unit")
            out[key] = dict(
                reference=check, distance=size, **measure(d, fn, guide, level, detail)
            )
    return out


def witnesses(batch, iterations=90, tol=2e-9):
    """Two directly checkable bounds for a completely arbitrary positive map.

    Each row i is a class profile q_i. Each column j is one channel. Evaluate
    the posterior ceiling at positive weights, then construct an attainable
    matrix with one channel per output. Neither claim requires convergence.
    """
    if batch.ndim != 3 or not ((batch > 0).all() and np.isfinite(batch).all()):
        raise ValueError("Positive profiles required")
    b, n, k = batch.shape
    lam = np.full((b, n), 1 / n)
    best = np.ones(b) * 2
    best_lam = lam.copy()
    best_ids = np.zeros((b, n), int)
    rows = np.arange(b)[:, None]
    cols = np.arange(n)[None, :]
    for _ in range(iterations):
        colsum = np.einsum("bi,bij->bj", lam, batch)
        ratios = batch / colsum[:, None, :]
        indices = ratios.argmax(axis=-1)
        high = ratios[rows, cols, indices]
        peaks = high * lam
        value = peaks.max(axis=-1)
        active = value < best
        best_lam[active] = lam[active]
        best_ids[active] = indices[active]
        best = np.minimum(best, value)
        if np.ptp(peaks, axis=-1).max() < tol:
            break
        lam = unit(1 / high)
    # Re-evaluate the ceiling using a different summation order.
    v = batch * best_lam[:, :, None]
    upper = (v / v.sum(axis=1, keepdims=True)).max(axis=(1, 2))
    assert np.allclose(upper, best, atol=1e-12, rtol=1e-12)
    # K[best_ids[i],i]=gain_i, zero otherwise. Search for positive gains
    # using the positive matrix of cross-responses. Evaluate actual ratios.
    samples = batch[
        np.arange(b)[:, None, None], np.arange(n)[None, :, None], best_ids[:, None, :]
    ]
    self_response = np.diagonal(samples, axis1=1, axis2=2)
    norm = samples / self_response[:, :, None]
    gain = np.full((b, n), 1 / n)
    for _ in range(500):
        m = (norm @ gain[..., None])[..., 0]
        lower = np.min(gain / m, axis=1)
        if (upper - lower).max() < tol:
            break
        gain = unit(m)
    all_powers = samples * gain[:, None, :]
    low = (self_response * gain / all_powers.sum(axis=2)).min(axis=1)
    assert (low <= upper + 1e-12).all()
    return low, upper, best_lam, best_ids, gain


def lp(q, beta):
    """Independent primal feasibility check, normalized by total gain."""
    n, k = q.shape
    # Collapse unused channels only if their contribution is exactly zero.
    powers = q[:, None, :] * (np.eye(n)[:, :, None] - beta)
    a = np.column_stack([-powers.reshape(n, -1), np.ones(n)])
    size = k * n
    ans = linprog(
        np.r_[np.zeros(size), -1],
        A_ub=a,
        b_ub=np.zeros(n),
        A_eq=np.array([np.r_[np.ones(size), 0]]),
        b_eq=[1],
        bounds=[(0, None)] * size + [(None, None)],
        options={
            "dual_feasibility_tolerance": 1e-9,
            "primal_feasibility_tolerance": 1e-9,
        },
    )
    if not ans.success:
        raise ArithmeticError(ans.message)
    return ans.x[-1]


def bound(q, verify=False):
    q = unit(q)
    lo, hi, prior, col, gain = witnesses(q[None, :, :], iterations=500, tol=1e-12)
    equal = q.max(axis=0).sum() / len(q)
    value = dict(
        upper=hi[0], lower=lo[0], lambdaWeight=prior[0], equalGainMeanLimit=equal
    )
    # Verify an explicit transfer, including any repeated chosen channels.
    K = np.zeros((q.shape[1], len(q)))
    K[col[0], np.arange(len(q))] = gain[0]
    P = q @ K
    assert abs((np.diag(P) / P.sum(axis=-1)).min() - lo[0]) < 1e-10
    if verify:
        v = lp(q, 0.5)
        if abs(v) > 1e-8:
            assert (v > 0) == (hi[0] > 0.5) and (v > 0) == (lo[0] > 0.5)
        value["lpSlack"] = v
    return value


def tuples(q, d):
    """One observation of each kind at a time. No labels leave the cache."""
    combinations = np.array(
        list(it.product(*[np.flatnonzero(d["phone"] == c) for c in LOW]))
    )
    assert len(combinations) == 1620
    # Bound memory when time and frequency are both available to the map.
    size = max(1, min(len(combinations), 1_000_000 // (5 * q.shape[1])))
    lo = []
    hi = []
    for start in range(0, len(combinations), size):
        part = combinations[start : start + size]
        batch = q[part]
        # Most are well resolved even after a few posterior updates.
        left, right, *_ = witnesses(batch, iterations=36, tol=1e-6)
        close = (right >= 0.5 - 1e-6) & (left <= 0.5 + 1e-6)
        if close.any():
            left[close], right[close], *_ = witnesses(
                batch[close], iterations=300, tol=1e-10
            )
        lo.extend(left)
        hi.extend(right)
    lo, hi = np.array(lo), np.array(hi)
    return dict(
        n=len(hi),
        canSelect=(lo > 0.5 + 1e-9).sum(),
        excluded=(hi < 0.5 - 1e-9).sum(),
        bestLower=lo.max(),
        bestUpper=hi.max(),
        medianUpper=np.median(hi),
        worstGap=(hi - lo).max(),
    )


def profiles(d, weight, time_resolved, exact=False):
    q = d["q"]
    if weight == "equal":
        level = np.ones_like(d["level"])
    elif weight == "observed":
        level = d["direct"].sum(axis=-1) if exact else 10 ** (d["level"] / 10)
    else:
        raise ValueError
    out = q * unit(level)[:, :, None]
    return out.reshape(len(out), -1) if time_resolved else out.sum(axis=1)


def limits(d, reader, full, raw=False):
    report = {}
    for w, tr in it.product(["equal", "observed"], [False, True]):
        key = w + ("/resolved" if tr else "/pooled")
        x = profiles(d, w, tr, raw)
        labels, q = token_average(d, x)
        row = dict(five=bound(q[:5], verify=not tr and not raw))
        if full:
            for extra in UPPER:
                if extra in labels:
                    row[extra] = bound(q[[0, 1, 2, 3, 4, labels.index(extra)]])
            if reader:
                row["controls"] = bound(q[-len(CONTROLS) :])
                if not (raw and tr):
                    row["tuples"] = tuples(x, d)
            # Channel overlap also tests sensitivity to early versus late observations.
        report[key] = row
    return report


def differences(d, sign, perm, control, index=None):
    x = d["q"]
    use = {
        "whole": slice(None),
        "first": slice(0, 4),
        "middle": slice(4, 13),
        "last": slice(-4, None),
    }[index]
    _, q = token_average(d, x[:, use].mean(axis=1))
    diffs = np.diff(q[list(perm)], axis=0)
    if control:
        anchors = []
        for c in ("a", "u", "m"):
            z, w = references(d, c)
            anchors.append(w @ z)
        diffs = np.vstack([diffs, np.diff(anchors, axis=0)])
    # Expectation of each ascending step 1[channel > j] = 1-CDF(j).
    return -sign * np.cumsum(diffs, axis=1)[:, :-1]


def margin(D):
    # max_w min(Dw) over w>=0,sum w=1 and a corresponding dual bound
    n, k = D.shape
    result = linprog(
        np.r_[np.zeros(k), -1],
        A_ub=np.c_[-D, np.ones(n)],
        b_ub=np.zeros(n),
        A_eq=[np.r_[np.ones(k), 0]],
        b_eq=[1],
        bounds=[(0, None)] * k + [(None, None)],
        options={
            "dual_feasibility_tolerance": 1e-10,
            "primal_feasibility_tolerance": 1e-10,
        },
    )
    if not result.success:
        raise RuntimeError(result.message)
    w = unit(np.maximum(result.x[:-1], 0))
    lam = unit(np.maximum(-result.ineqlin.marginals, 0))
    low = (D @ w).min()
    high = (lam @ D).max()
    if not low <= high + 1e-12 or high - low > 1e-7:
        raise ArithmeticError((low, high))
    return low, high


def monotone(ds, perm=tuple(range(5)), checks=False, period="whole"):
    rows = [differences(ds[k], 1, perm, checks, period) for k in SOURCES]
    bounds = np.array(
        [
            margin(np.vstack([q * sign for q, sign in zip(rows, signs)]))
            for signs in it.product([1, -1], repeat=3)
        ]
    )
    return dict(
        bestLower=bounds[:, 0].max(),
        bestUpper=bounds[:, 1].max(),
        commonLower=bounds[[0, 7], 0].max(),
        commonUpper=bounds[[0, 7], 1].max(),
        positiveSigns=(bounds[:, 0] > 1e-9).sum(),
    )


def monotone_control(ds):
    summaries = [monotone(ds, p) for p in it.permutations(range(5))]
    return dict(
        possible=sum(v["bestLower"] > 1e-9 for v in summaries),
        common=sum(v["commonLower"] > 1e-9 for v in summaries),
        excluded=sum(v["bestUpper"] < -1e-9 for v in summaries),
    )


def verify():
    # Positive, uninformative and directed tests of the posterior and LP.
    examples = {}
    for n in (2, 5, 7):
        z = np.full((n, n), 1 / n)
        for alpha in (0, 0.2, 0.8):
            q = alpha * np.eye(n) + (1 - alpha) * z
            b = bound(q, True)
            expected = alpha + (1 - alpha) / n
            assert (
                abs(b["lower"] - expected) < 1e-10
                and abs(b["upper"] - expected) < 1e-10
            )
        examples[n] = expected
    rng = np.random.default_rng(2273898)
    errs = []
    for n in (3, 5, 8):
        q = unit(rng.exponential(size=(n, 25)))
        b = bound(q, True)
        errs.append(b["upper"] - b["lower"])
    assert max(errs) < 1e-7
    # Compare quantile prefix integrals to direct interval-by-interval quadrature.
    z = unit(rng.random((16, 19)))
    wa = unit(rng.random(4))
    wm = unit(rng.random(3))
    fn, size = transport(z[:4], wa, z[4:7], wm)
    knots = np.unique(np.r_[0, cuts(z).ravel(), 1])
    mids = 0.5 * (knots[:-1] + knots[1:])
    quantile = 1 + np.stack([np.searchsorted(c, mids) for c in cuts(z)])
    a = wa @ quantile[:4]
    m = wm @ quantile[4:7]
    w = np.diff(knots)
    expected = ((quantile - a) @ (w * (m - a))) / (w @ ((m - a) ** 2))
    err = np.max(np.abs(expected - fn(z)))
    assert err < 1e-11
    assert np.allclose(margin(np.eye(4)), 0.25)
    assert np.allclose(margin(-np.eye(4)), -0.25)
    assert np.allclose(BANK.max(axis=0), 1)
    h = np.exp(
        -(((F[None, :] - np.array([200, 700, 1500, 3000, 6500])[:, None]) / 75) ** 2)
    )
    for front in FRONTS:
        q = excitation(h @ BANK, front)
        assert np.allclose(q, excitation((h * 1e-4) @ BANK, front))
        assert (np.diff(q @ SHARP) > 0).all() and (np.diff(q @ Z) > 0).all()
    return dict(lpGap=max(errs), transportError=err, informative=examples)


def report(rows):
    def count(k):
        return sum(bool(v[k]) for v in rows)

    def signal(tag):
        v = [r[tag] for r in rows]
        return dict(
            rises=sum(z["rise"] for z in v),
            broad=sum(z["broad"] for z in v),
            browMajority=sum(z["browMajority"] for z in v),
            both=sum(z["broad"] and z["browMajority"] and z["endedCrown"] for z in v),
            smaller=sum(z["shorterAll"] for z in v),
            maxJoint=max(z["jointFive"] for z in v),
            hist=np.bincount([z["jointFive"] for z in v], minlength=6),
        )

    out = dict(
        n=len(rows),
        ordered=count("orderFive"),
        maxPeak=max(r["peakFive"] for r in rows),
        maxMass=max(r["massFive"] for r in rows),
        maxHits=max(r["matchedFive"] for r in rows),
        bestLow=max(r["minFive"] for r in rows),
        ordersWithUpper={
            k: sum(r["orderSix"].get(k, False) for r in rows) for k in UPPER
        },
        middle={k: sum(r["reference"][k]["inside"] for r in rows) for k in ("u", "i")},
        hist=np.bincount([z["matchedFive"] for z in rows], minlength=6),
    )
    if OM in rows[0]:
        out.update(reader=signal(OM), second=signal(SECOND))
    return out


def reconstruct(a, b):
    # Compare per-frame q and projected coordinates including calibration effects.
    out = dict(channelVariation=summarize(np.abs(a["q"] - b["q"]).sum(axis=-1) / 2))
    for key in AXES:
        x = mapped(axis(a, key)[0](a["q"]))
        y = mapped(axis(b, key)[0](b["q"]))
        out[key] = summarize(np.abs(x - y))
    return out


def pooled(q, codes):
    return np.stack(
        [np.mean(q[codes == k], axis=0) for k in range(1 + int(max(codes)))]
    )


def matrix_ratio(q, codes, K):
    p = q @ K
    ok = p.sum(axis=-1) > 0
    assert ok.all()
    return unit(p)[np.arange(len(q)), codes]


def adversary(q, codes, beta=0.5):
    """A two-sided positivity check when labels have multiple examples.

    Allocate any nonnegative transfer K from every input j to every site c.
    A target >= beta for observation i is equivalent to nonnegative
    sum over c,j of q_ij K_jc (1[c=label_i]-beta). Normalize by pooled
    channel energy, certify with positive observation and gain weights.
    """
    q = unit(q)
    n, p = q.shape
    k = int(codes.max()) + 1
    denominator = q.sum(axis=0)
    if not (denominator > 0).all():
        raise ValueError("zero channel")
    scale = q / denominator
    t = np.eye(k)[codes] - beta
    A = (t[:, :, None] * scale[:, None, :]).reshape(n, -1)
    r = linprog(
        np.r_[np.zeros(n), 1],
        A_ub=np.c_[A.T, -np.ones(k * p)],
        b_ub=np.zeros(k * p),
        A_eq=[np.r_[np.ones(n), 0]],
        b_eq=[1],
        bounds=[(0, None)] * n + [(None, None)],
        options={
            "primal_feasibility_tolerance": 1e-9,
            "dual_feasibility_tolerance": 1e-9,
        },
    )
    if not r.success:
        raise RuntimeError(r.message)
    lam = unit(np.maximum(r.x[:-1], 0))
    v = unit(np.maximum(-r.ineqlin.marginals, 0))
    lower_slack = np.min(A @ v)
    upper_slack = np.max(lam @ A)
    assert upper_slack >= lower_slack - 1e-9 and upper_slack - lower_slack < 1e-6
    K = v.reshape(k, p).T / denominator[:, None]
    K /= K.max()
    rr = matrix_ratio(q, codes, K)
    obs = (np.eye(k)[codes].T * lam) @ q
    upper = (obs / obs.sum(axis=0)).max()
    lower = rr.min()
    assert lower <= upper + 1e-11
    if lower_slack > 1e-8:
        assert lower > beta
    if upper_slack < -1e-8:
        assert upper < beta
    return (
        dict(
            lower=lower,
            upper=upper,
            positive=lower > beta + 1e-9,
            excluded=upper < beta - 1e-9,
            slack=[lower_slack, upper_slack],
        ),
        lam,
        K,
    )


def roex(scale):
    if not scale:
        return np.eye(len(F))
    bw = 24.7 * (1 + 0.00437 * F) * scale
    d = 4 * np.abs(F[:, None] - F) / bw
    return (1 + d) * np.exp(-d)


def spectra_series(raw, ms, gate, names=LOW):
    """Real autocorrelation for the sum of 17 frame powers of each clip."""
    out = []
    coding = []
    nfft = 1600
    n = 16 * ms
    for k, label in enumerate(names):
        for x in raw["aruna"][ROMAN[label] + "aṃ"]:
            v = sample(x, ms, gate)
            pos = np.rint(np.linspace(*v["active"] * 16, 17)).astype(int)
            y = np.pad(x, n // 2)[pos[:, None] + np.arange(n)]
            w = (y - y.mean(axis=1, keepdims=True)) * np.hanning(n)
            corr = np.fft.irfft(np.abs(np.fft.rfft(w, 2 * n)) ** 2, 2 * n).sum(axis=0)[
                :n
            ]
            corr[1:] *= 2
            q = np.fft.rfft(corr, nfft).real[8:751]
            raw_p = np.sum(np.abs(np.fft.rfft(w, nfft)) ** 2, axis=0)[8:751]
            assert np.allclose(raw_p, q, atol=1e-10, rtol=1e-10) and np.all(q > 0)
            out.append(corr / q.sum())
            coding.append(k)
    return np.array(out), np.array(coding)


def values(series, nfft):
    i0, i1 = np.rint(np.array([80, 7500]) * nfft / 16000).astype(int)
    return np.fft.rfft(series, n=nfft).real[:, i0 : i1 + 1]


def lower_polynomial(row, nfft, order=8):
    """Bound min over a passband from Taylor expansions about dense grid points.

    For a power cosine sum sum a_k cos(k theta), variation on either side of
    a knot by at most pi/N is bounded term-by-term and by Taylor's remainder.
    """
    start, stop = np.rint([80 * nfft / 16000, 7500 * nfft / 16000]).astype(int)
    idx = slice(start, stop + 1)
    lo = values(row, nfft)
    coeff = row.astype(complex)
    dtheta = -1j * np.pi * np.arange(row.shape[-1]) / nfft
    for j in range(1, order):
        coeff *= dtheta / j
        lo -= abs(np.fft.fft(coeff, nfft).real[:, idx])
    remainder = abs(coeff * dtheta / order).sum(axis=-1)
    return (lo.min(axis=-1) - remainder).min(), remainder.max()


def universal(series, codes, knot_spacing=1):
    """Try to certify continuous failure, or exhibit a feasible grid matrix."""
    nfft = int(16000 / knot_spacing)
    # Start with the usual ten-hertz grid. Refine only where the witness fails.
    f = np.arange(80, 7500.1, 10)
    grid = np.arange(80, 7500 + 0.5 * knot_spacing, knot_spacing)
    select = np.searchsorted(grid, f)
    initial = values(series, 1600)
    nclasses = int(codes.max()) + 1
    assert nfft % 1600 == 0
    q = initial
    for j in range(12):
        proof, prior, K = adversary(q, codes)
        if proof["positive"]:
            return dict(iterations=j + 1, grid=len(select), proof=proof)
        weighted = (np.eye(nclasses)[codes].T * unit(prior / q.sum(axis=1))) @ series
        obs = values(weighted, nfft)
        assert obs.min() > 0
        ratio = obs / obs.sum(axis=0)
        peak = ratio.max()
        assert np.allclose(ratio[:, select].max(), proof["upper"], atol=1e-8)
        if peak < 0.5 - 1e-8:
            beta = 0.25 + 0.5 * peak
            row = beta * weighted.sum(axis=0) - weighted
            for size in [nfft, 2 * nfft, 4 * nfft, 8 * nfft, 16 * nfft]:
                margin, rem = lower_polynomial(row, size)
                if margin > 1e-12 * max(1, np.abs(row).sum()):
                    return dict(
                        iterations=j + 1,
                        grid=len(select),
                        proof=proof,
                        upper=beta,
                        samples=size,
                        gridPeak=peak,
                        worstSlack=margin,
                        remainder=rem,
                    )
        vals = ratio.max(axis=0)
        near = (vals >= np.r_[-np.inf, vals[:-1]]) & (vals >= np.r_[vals[1:], -np.inf])
        add = np.flatnonzero(near & (vals > (0.5 + proof["upper"]) / 2))
        add = np.setdiff1d(add, select)
        if not len(add):
            break
        extra = np.empty((len(series), len(add)))
        for s in range(0, len(series), 32):
            extra[s : s + 32] = values(series[s : s + 32], nfft)[:, add]
        q = np.column_stack([q, extra])
        select = np.r_[select, add]
    return dict(
        iterations=j + 1, grid=len(select), gridPeak=peak, proof=proof, uncertain=True
    )


def continuous_erb(series, codes, prior, width, step):
    """Integrate the nonnegative spectral polynomials on adjacent cells exactly.

    By monotonicity of the roex weight in f and c on either side of f=c,
    endpoint bounds control each cell pair over the whole continuous rectangle.
    """
    nfft = int(16000 / step)
    spec = (np.eye(codes.max() + 1)[codes].T * prior) @ series
    # Midpoint of every source cell and exact sinc integral of each cosine.
    k = np.arange(series.shape[1]) / nfft
    mid = np.exp(-1j * np.pi * k) * np.sinc(k)
    start, stop = np.rint([80 / step, 7500 / step]).astype(int)
    mass = step * np.fft.fft(mid * spec, nfft).real[:, start:stop]
    assert mass.min() > 0
    # Independent comparison of summed masses with one integral on the full band.
    f0, f1 = 80, 7500
    test = np.pi * (f0 + f1) * np.arange(len(k)) / 16000
    factor = np.sinc((f1 - f0) * np.arange(len(k)) / 16000)
    total = (f1 - f0) * spec @ (np.cos(test) * factor)
    assert np.allclose(mass.sum(axis=1), total, atol=1e-11, rtol=1e-11)
    f = np.arange(start, stop + 1) * step
    rest = mass.sum(axis=0) - mass
    best = 0.0
    # For f in [f_lo,f_hi], c in [c_lo,c_hi] the two far corners
    # (f_lo,c_hi) and (f_hi,c_lo) bound the largest normalized distance.
    # They also include the near corner unless both intervals coincide.
    for i in range(0, len(f) - 1, 128):
        left = f[i : i + 128, None]
        right = f[i + 1 : i + 129, None]
        left = left[: len(right)]
        u = 4 * np.abs(f[:-1] - right) / (width * 24.7 * (1 + 0.00437 * right))
        v = 4 * np.abs(f[1:] - left) / (width * 24.7 * (1 + 0.00437 * left))
        near = np.minimum(u, v)
        near[np.arange(len(right)), i + np.arange(len(right))] = 0
        far = np.maximum(u, v)
        high = mass @ ((1 + near) * np.exp(-near)).T
        low = rest @ ((1 + far) * np.exp(-far)).T
        best = max(best, np.max(high / (high + low)))
    return dict(
        step=step,
        upper=best,
        integralResidual=np.max(abs(total - mass.sum(axis=1))),
        minCell=mass.min(),
    )


def test_transfer(models, targets):
    out = {}
    labels = np.arange(len(targets))
    for k, train in models.items():
        use = train[targets]
        # A deliberately label-dependent separation bound, never a predictor.
        lo, hi, _, selected, gain = witnesses(use[None], iterations=300, tol=1e-11)
        K = np.zeros((use.shape[1], len(labels)))
        K[selected[0], labels] = gain[0]
        all_rr = {
            b: matrix_ratio(test[targets], labels, K) for b, test in models.items()
        }
        assert abs(all_rr[k].min() - lo[0]) < 1e-9
        out[k] = dict(
            own=lo[0],
            bound=hi[0],
            dB=10 * np.log10(gain.max() / gain.min()),
            away={
                b: dict(worst=r.min(), mean=r.mean(), hits=(r > 0.5).sum())
                for b, r in all_rr.items()
            },
        )
    return out


def xcheck(panel):
    result = {}
    for f in FRONTS:
        ds = {k: auditory(v, f) for k, v in panel.items()}
        for kind in ["equal", "observed"]:
            for track in [False, True]:
                q = {}
                for k, d in ds.items():
                    _, q[k] = token_average(d, profiles(d, kind, track))
                key = f + "/" + kind + ("/resolved" if track else "/pooled")
                models = {"five": test_transfer(q, list(range(5)))}
                pair = {k: v for k, v in q.items() if k != "wild"}
                for j, c in enumerate(UPPER[:2]):
                    models[c] = test_transfer(pair, [*range(5), 5 + j])
                result[key] = models
    return result


def follow(raw):
    # The tool carries no input-to-site weights into the production app.
    series = []
    tests = {}
    merged = {}
    spread = {}
    fit = {}
    direct = None
    for ms, gate in CONDITIONS:
        k = f"{ms}/{gate}"
        s, c = spectra_series(raw, ms, gate)
        series.append((np.pad(s, ((0, 0), (0, 960 - s.shape[1]))), c))
        q = unit(values(s, 1600))
        proof, _, K = adversary(q, c)
        tests[k] = dict(fine=proof, pooled=bound(pooled(q, c)))
        fit[k] = pooled(q, c)
        if k == "40/-30":
            direct = K
        rr = matrix_ratio(q, c, direct)
        tests[k].update(transferMin=rr.min(), transferHits=(rr > 0.5).sum())
        if k == "40/-30":
            width_scan = {}
            for factor in [0.25, 0.5, 1, 2]:
                # Only one overall gain per channel after this bank.
                x = values(s, 1600) @ roex(factor)
                value, lam, _ = adversary(x, c)
                block = dict(all=value, pooled=bound(pooled(unit(x), c)))
                if factor in [0.5, 1, 2]:
                    block["tuples"] = tuples(unit(x), dict(phone=np.array(LOW)[c]))
                if factor in [1, 2]:
                    rawprior = unit(lam / x.sum(axis=1))
                    block["continuous"] = continuous_erb(
                        s, c, rawprior, factor, 1 if factor == 1 else 2
                    )
                width_scan[str(factor)] = block
            spread.update(width_scan)
    for label, idx in {
        "narrow": [0, 4, 3, 7],
        "twoWindows": range(8),
        "all": range(12),
    }.items():
        p, y = map(np.concatenate, zip(*[series[i] for i in idx]))
        merged[label] = universal(p, y, 0.5)
    for label, classes in [
        ("Ś", LOW + ["श"]),
        ("Ṣ", LOW + ["ष"]),
        ("controls", CONTROLS),
    ]:
        p, y = spectra_series(raw, 40, -30, classes)
        x = unit(values(p, 1600))
        spread[label] = dict(all=adversary(x, y)[0], pooled=bound(pooled(x, y)))
    return dict(
        separate=tests,
        common=merged,
        bandwidth=spread,
        change=test_transfer(fit, list(range(5))),
    )


def run():
    start = time.perf_counter()
    guide = guides(inputs())["studio"]
    out = dict(
        checks=verify(),
        tests={},
        bounds={},
        reconstruction={},
        orders={},
        primary={},
        summary={},
    )
    raw = records()[0]
    train, data = split()
    main = exercises(raw, 40, -30)
    assert np.allclose(
        unit(main["mel"][:-1][0]), unit(from_mel(data["reader"]["shape"][0]))
    )
    # For the common-input comparison, every source passes through the same
    # Mel interpolation even when the isolated full spectra are available.
    for slope in SLOPES:
        v = profile_data(train, "mel", slope, True)
        panels = {k: profile_data(data[k], "mel", slope) for k in ("scholar", "wild")}
        panels["reader"] = profile_data(main, "mel", slope)
        if not slope:
            out["xcheck"] = xcheck(panels)
        for front in FRONTS:
            name = f"{front}/{slope}"
            ref = auditory(v, front)
            sets = {k: auditory(a, front) for k, a in panels.items()}
            primary = slope == 0 and front == "plp"
            for k, d in sets.items():
                settings = comparisons(d, ref, guide, detail=primary)
                out["tests"][f"{k}/{name}"] = settings
                if primary:
                    out["primary"][k] = settings["transport/unit"]
                if not slope:
                    value = limits(d, False, True)
                    out["bounds"][f"{k}/{front}"] = value
            out["orders"][name] = {
                period + ("/anchors" if checks else "/plain"): monotone(
                    sets, checks=checks, period=period
                )
                for period, checks in it.product(BINS, [False, True])
            }
            if primary:
                out["permutations"] = monotone_control(sets)
            print("transfer", name, round(time.perf_counter() - start, 2), flush=True)
    direct = profile_data(main, "direct", 0)
    for front in [*FRONTS, "physical"]:
        d = (
            auditory(direct, front)
            if front != "physical"
            else {**main, "q": unit(main["direct"])}
        )
        values = limits(d, True, True, raw=front == "physical")
        out["bounds"][f"direct/{front}"] = values
        print(
            "limit",
            front,
            [
                (k, round(v["five"]["upper"], 4), v.get("tuples", {}).get("excluded"))
                for k, v in values.items()
            ],
            flush=True,
        )
    out["isolated"] = {}
    out["edgeBounds"] = {}
    for ms, gate in CONDITIONS:
        panel = main if (ms, gate) == (40, -30) else exercises(raw, ms, gate)
        vals = {}
        for slope in SLOPES:
            for mode in ["direct", "mel"]:
                d = profile_data(panel, mode, slope)
                for front in FRONTS:
                    s = auditory(d, front)
                    if not slope:
                        vals[(front, mode)] = s
                    for ending in ("m", "z"):
                        name = f"{ms}/{gate}/{mode}/{front}/{slope}/{ending}"
                        keep = (ms, gate) == (40, -30) and not slope
                        settings = comparisons(s, s, guide, ending, keep)
                        out["isolated"][name] = settings
                        if name == "40/-30/direct/plp/0/m":
                            out["primary"]["isolated"] = settings["transport/unit"]
        for front in FRONTS:
            a, b = [vals[(front, k)] for k in ("direct", "mel")]
            key = f"{ms}/{gate}/{front}"
            out["reconstruction"][key] = reconstruct(a, b)
            # Every duration and edge on the primary, pooled transfer family.
            if front == "plp":
                out["edgeBounds"][key] = {
                    w: tuples(profiles(a, w, False), a) for w in ("equal", "observed")
                }
        print("exercises", ms, gate, round(time.perf_counter() - start, 2), flush=True)
    groups = {
        k: [
            v
            for key, block in out["tests"].items()
            if key.startswith(k + "/")
            for v in block.values()
        ]
        for k in SOURCES
    }
    for k, tests in groups.items():
        out["summary"][k] = report(tests)
    for mode in ["direct", "mel"]:
        tests = [
            v
            for key, block in out["isolated"].items()
            if key.split("/")[2] == mode
            for v in block.values()
        ]
        out["summary"][mode] = report(tests)
    out["summary"]["allOrdered"] = sum(
        all(v["orderFive"] for v in z) for z in zip(*groups.values(), strict=True)
    )
    out["summary"]["bothLower"] = sum(
        all(v["orderFive"] for v in z)
        for z in zip(groups["wild"], groups["scholar"], strict=True)
    )
    out["follow"] = follow(raw)
    dump("perception.json", out)
    print(out["summary"])
    print("seconds", round(time.perf_counter() - start, 2))


if __name__ == "__main__":
    run()
