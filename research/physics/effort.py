"""Magnitude of oral gestures, aggregate spectra and bounds on common quadratic costs.

Uses the externally cached USC VCV apertures from aperture.py. See EFFORT.md.
No fitted scoring metric enters a prediction. No raw measurements are written.
"""

from collections import defaultdict
from itertools import permutations
import time
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import linprog
from scipy.stats import spearmanr
from aperture import RATE
from wall_stats import data, calibrate, NAMES
from scoring import inputs, guides, carrier, classify, dump

U = np.linspace(0, 1, 17)
T = np.linspace(0, 1, 1025)
FEATURES = [
    "DA",
    "DA2",
    "DM",
    "fraction",
    "narrowing",
    "sum",
    "min",
    "speed",
    "speed2",
    "length",
    "dissipation",
]
SUMMARY = ["duration", "peakSpeed", "distance", "pathLength", "activity", "cost"]
METRICS = ["disp2", "deviation2", "meanSpeed2", "integralSpeed2"]
CONTEXT = ["AA", "all", "IY", "UW"]
TRAP = np.r_[0.5, np.ones(len(U) - 2), 0.5] / (len(U) - 1)


def norm(x):
    return np.linalg.norm(x, axis=-1)


def quadratic(x, y, weights):
    return np.einsum("...ji,...jk,...j->...ik", x, y, weights)


def costs(x, v, dur, a, full=False):
    # Native physical seconds for each half. Average by its actual duration.
    start, end = (0 if full else 1), 1
    dp = x[..., end, -1, :] - x[..., start, 0, :]
    speed = norm(v)
    total = dur[..., start:].sum(axis=-1)
    energy = np.zeros((*dp.shape, dp.shape[-1]))
    deviation = np.zeros_like(energy)
    distance = np.zeros_like(total)
    for i in range(start, 2):
        w = dur[..., i, None] * TRAP
        vel = v[..., i, :, :]
        d = x[..., i, :, :] - a
        energy += quadratic(vel, vel, w)
        deviation += quadratic(d, d, w)
        distance += np.sum(speed[..., i, :] * w, axis=-1)
    avg = total[..., None, None]
    matrix = np.stack(
        [dp[..., :, None] * dp[..., None, :], deviation / avg, energy / avg, energy],
        axis=-3,
    )
    work = np.trace(energy, axis1=-2, axis2=-1)
    summary = np.stack(
        [
            total,
            speed[..., start:, :].max(axis=(-2, -1)),
            norm(dp),
            distance,
            work / total,
            work,
        ],
        axis=-1,
    )
    return summary, matrix


def read(rows, lags, sigma, clock, view):
    # Raw track smoothing before time resampling. Linear interpolation between frames.
    all_tokens = []
    skipped = defaultdict(int)
    for r in rows:
        lag = 0.0
        if clock == "calibrated":
            if (r["speaker"], r["repeat"]) not in lags:
                skipped["lag"] += len(r["times"])
                continue
            lag = lags[r["speaker"], r["repeat"]]
        boundaries = r["times"] + lag
        mid = (boundaries[:, 1:] + boundaries[:, :-1]) / 2
        dur = np.diff(mid, axis=1)
        offset = (r["frames"][0] - 1) / RATE
        ok = (
            (mid[:, 0] >= offset)
            & (mid[:, 2] <= (r["frames"][-1] - 1) / RATE)
            & (np.min(dur, axis=1) > 0)
        )
        assert np.all(np.diff(r["frames"]) == 1)
        skipped["clipped"] += int((~ok).sum())
        z = r["data"][:, 0].astype(float)
        if view == "three":
            z = np.stack([z[:, 0], z[:, 2], z[:, 3:5].min(axis=1)], axis=1)
        p = gaussian_filter1d(z, sigma, axis=0)
        g = np.gradient(p, 1 / RATE, axis=0)
        tf = (mid[ok, :2, None] - offset + dur[ok, :, None] * U) * RATE
        lo = np.clip(tf.astype(int), 0, len(p) - 2)
        alpha = (tf - lo)[..., None]

        def at(y):
            return y[lo] + alpha * (y[lo + 1] - y[lo])

        x = at(p)
        v = at(g)
        w = at(r["data"][:, 3, :1].astype(float))[:, :, [0, -1], 0]
        for i, k in enumerate(np.flatnonzero(ok)):
            all_tokens.append(
                (
                    r["speaker"],
                    r["repeat"],
                    r["vowels"][k],
                    r["sounds"][k],
                    dur[k],
                    x[i],
                    v[i],
                    w[i],
                )
            )
    d = dict(
        zip(
            ["speaker", "rep", "vowel", "phone", "dur", "x", "v", "wall"],
            map(np.array, zip(*all_tokens)),
        )
    )
    return d, dict(skipped)


def refs(d, take):
    # Keep both flanks of non-probe tokens with a non-M center and the M center itself.
    p = d["phone"]
    clean = take & ~np.isin(p, NAMES)
    a = clean & (d["vowel"] == "AA") & (p != "M")
    u = clean & (d["vowel"] == "UW") & (p != "M")
    m = clean & (p == "M")
    am = m & (d["vowel"] == "AA")
    return a, u, m, am


def points(x, groups):
    return [np.concatenate([x[r, 0, 0], x[r, 1, -1]], axis=0) for r in groups[:2]] + [
        x[groups[2], 0, -1]
    ]


def instantaneous(x, v, a, m):
    da = norm(x - a)
    dm = norm(x - m)
    s = norm(v)
    return np.stack(
        [
            da,
            da**2,
            dm,
            da / (dm + da),
            norm(np.maximum(a - x, 0)),
            x.sum(axis=-1),
            x.min(axis=-1),
            s,
            s**2,
        ],
        axis=-1,
    )


def integrate(v, dur):
    rate = norm(v)
    power = np.stack([rate, rate**2], axis=-1)
    steps = (
        (power[..., 1:, :] + power[..., :-1, :])
        * 0.5
        * dur[..., None, None]
        / (len(U) - 1)
    )
    return np.concatenate(
        [np.zeros_like(steps[..., :1, :]), steps.cumsum(axis=-2)], axis=-2
    )


def reference(q, train):
    return np.array([np.median(row, axis=0) for row in points(q, train)])


def project(f, ab):
    lo, hi = ab[0], ab[-1]
    den = hi - lo
    if np.any(abs(den) < 1e-14):
        raise ValueError("Degenerate A–M normalization")
    return (f - lo) / den


def scale(x):
    return 0.025 + 0.95 * np.clip(x, 0, 1)


def rankify(raw, controls, sign):
    # Give each nonprobe token 33 positions, with the middle point counted once.
    ctrl = np.concatenate([raw[controls, 0], raw[controls, 1, 1:]], axis=1)
    result = np.empty_like(raw)
    for i in range(raw.shape[-1]):
        s = np.sort(ctrl[..., i].ravel())
        q = raw[..., i]
        u = (np.searchsorted(s, q, "left") + np.searchsorted(s, q, "right")) / (
            2 * len(s)
        )
        result[..., i] = u if sign[i] > 0 else 1 - u
    return result


def neutral(centers):
    # Independent dense construction. Solve D vec(G)=0, trace G=1 and G positive
    # definite by alternating projections. Then perturb AT MOST half of λmin.
    d = np.diff(centers, axis=0).reshape(5, -1)
    h = np.vstack([d, np.eye(6).ravel()])
    h /= np.linalg.norm(h, axis=1)[:, None]
    assert np.linalg.matrix_rank(h) == 6
    rhs = np.r_[np.zeros(5), 1 / np.sqrt(6)]
    pinv = np.linalg.pinv(h)
    g = np.eye(6) / 6
    target = 0.001
    for t in range(5000):
        g += (pinv @ (rhs - h @ g.ravel())).reshape(6, 6)
        g = (g + g.T) / 2
        ev, vec = np.linalg.eigh(g)
        if ev[0] > target / 2:
            break
        g = (vec * np.maximum(ev, target)) @ vec.T
    bound = ev[0]
    assert bound > 1e-5
    error = np.max(abs(h @ g.ravel() - rhs))
    assert error < 1e-9
    # Ranks here express the ascending order assigned to the original labels.
    order = np.array(list(permutations(range(6))))
    differences = np.diff(order, axis=1)
    targets = np.column_stack(
        [differences / np.linalg.norm(d, axis=1), np.zeros(len(order))]
    )
    dg = (targets @ pinv.T).reshape(-1, 6, 6)
    dg = (dg + dg.transpose(0, 2, 1)) / 2
    gain = bound / (2 * np.linalg.norm(dg.reshape(-1, 36), axis=1).max())
    metrics = g + gain * dg
    np.testing.assert_allclose(np.trace(metrics, axis1=1, axis2=2), 1)
    eig = np.linalg.eigvalsh(metrics).min()
    assert eig >= 0.49 * bound
    scores = np.einsum("pij,kij->pk", metrics, centers)
    np.testing.assert_array_equal(np.argsort(scores, axis=1), np.argsort(order, axis=1))
    residual = np.max(abs(np.diff(scores, axis=1) - gain * differences))
    assert residual < 1e-6 * gain
    return dict(
        permutations=len(order),
        rank=int(np.linalg.matrix_rank(h)),
        steps=t + 1,
        equalError=error,
        minimumEigenvalue=eig,
        spacing=gain,
        spacingError=residual,
    )


def robustness(mats, bounds, main):
    out = {}
    n = len(mats)
    for i, window in enumerate(["release", "vcv"]):
        for j, name in enumerate(METRICS):
            key = window + "-" + name
            x = mats[:, :, i, j]
            scores = x.mean(axis=0)
            r = dict(yhUpper=np.linalg.eigvalsh(scores[4] - scores[3])[-1])
            if main:
                diff = np.diff(scores[:5], axis=0)
                r["singleUpper"] = np.linalg.eigvalsh(diff)[:, -1]
                r["diagonalUpper"] = np.diagonal(diff, axis1=1, axis2=2).max(axis=1)
                if bounds["6"][key]["full"]["pooled"]["status"] == "possible":
                    r["neutral"] = neutral(scores)
            # Keep outlier sensitivity separate from the pre-specified checks.
            if main:
                ledger = defaultdict(list)
                for leftout in range(n):
                    y = np.delete(x, leftout, axis=0)
                    d = np.diff(y[:, :5], axis=1)
                    ledger["yhUpper"].append(
                        np.linalg.eigvalsh(d[:, 3].mean(axis=0))[-1]
                    )
                    for metric, diag in [("full", False), ("diagonal", True)]:
                        for mode, t in [
                            ("average", d.mean(axis=0)),
                            ("all", d.reshape(-1, 6, 6)),
                        ]:
                            v = optimal(t, diag)
                            ledger[metric + "-" + mode].append(v)
                r["omission"] = {
                    k: dict(
                        possible=sum(t["status"] == "possible" for t in a),
                        excluded=sum(t["status"] == "excluded" for t in a),
                        maxUpper=max(t["upper"] for t in a),
                    )
                    for k, a in ledger.items()
                    if k != "yhUpper"
                }
                r["omission"]["yhUpper"] = max(ledger["yhUpper"])
            out[key] = r
    return out


def prepare(d, skipped, ranked=False):
    fields = []
    reference_check = []
    controls = []
    target = np.isin(d["phone"], NAMES)
    for sid in np.unique(d["speaker"]):
        who = d["speaker"] == sid
        for rep in [1, 2]:
            train = who & (d["rep"] != rep)
            test = who & (d["rep"] == rep)
            probe = test & target
            ref = refs(d, train)
            hold = refs(d, test)
            if not all(r.any() for r in [*ref, *hold]):
                skipped["noAM"] = skipped.get("noAM", 0) + int(probe.sum())
                continue
            unit = np.median(d["wall"][train & ~target])
            ix = who
            x, v, t = d["x"][ix] / unit, d["v"][ix] / unit, d["dur"][ix]
            ref = [r[ix] for r in ref]
            hold = [r[ix] for r in hold]
            a, _, m = reference(x, ref)
            raw = instantaneous(x, v, a, m)
            origin = reference(raw, ref)
            y = (
                rankify(raw, (train & ~target)[ix], origin[2] - origin[0])
                if ranked
                else project(raw, origin)
            )
            c = integrate(v, t)
            unit_cost = np.median(c[ref[3], 0, -1], axis=0)
            c /= unit_cost
            reference_check.append(
                (
                    sid,
                    rep,
                    reference(y, hold),
                    origin[2] - origin[0],
                    np.median(c[hold[3], 0, -1], axis=0),
                )
            )
            measure = [costs(x, v, t, a, full) for full in [False, True]]
            vals = np.stack([q[0] for q in measure], axis=1)
            mats = np.stack([q[1] for q in measure], axis=1)
            phone = d["phone"][ix]
            vowel = d["vowel"][ix]
            trial = test[ix]
            # Independent BDG check. Greater net displacement along one release
            # than between two matching vowels in the *same* VCV?
            for i in np.flatnonzero(trial & np.isin(phone, list("BDG"))):
                controls.append((sid, vals[i, 0], vals[i, 1]))
            for i in np.flatnonzero(probe[ix]):
                nasal = trial & (vowel == vowel[i]) & (phone == "M")
                if not nasal.any():
                    skipped["noJoin"] = skipped.get("noJoin", 0) + 1
                    continue
                # There can be multiple matching VMV entries. Average the values and
                # duration of the second piece before joining, independent of probes.
                onset = np.concatenate([y[i, 1], c[i, 1]], axis=-1)
                vm = np.concatenate(
                    [y[nasal, 0].mean(axis=0), c[nasal, 0].mean(axis=0) + c[i, 1, -1]],
                    axis=-1,
                )
                j = np.vstack([onset[:-1], 0.5 * (onset[-1] + vm[0]), vm[1:]])
                dt = t[nasal, 0].mean()
                times = np.r_[U * t[i, 1], t[i, 1] + dt * U[1:]] / (t[i, 1] + dt)
                fields.append(
                    (sid, rep, vowel[i], phone[i], onset, j, times, vals[i], mats[i])
                )
    z = dict(
        zip(
            [
                "speaker",
                "rep",
                "vowel",
                "phone",
                "release",
                "joined",
                "times",
                "raw",
                "matrices",
            ],
            map(np.array, zip(*fields)),
        )
    )
    assert len(fields) + sum(skipped.get(k, 0) for k in ["noAM", "noJoin"]) == int(
        target.sum()
    )
    return z, controls, reference_check


def ci(x):
    rng = np.random.default_rng(84125)
    n = len(x)
    ix = rng.integers(0, n, size=(5000, n))
    return np.quantile(x[ix].mean(axis=1), [0.025, 0.975], axis=0)


def group_speakers(sid, y):
    return np.array([y[sid == k].mean(axis=0) for k in np.unique(sid)])


def instrument(ctl, reference_check):
    sid, r, full = map(np.array, zip(*ctl))
    # Same metric and windows for all BDG controls.
    more = group_speakers(sid, r[:, 2] - full[:, 2])
    corr = np.array(
        [spearmanr(*r[sid == k][:, [1, 2]].T).statistic for k in np.unique(sid)]
    )
    assert np.isfinite(corr).all()
    ids, rep, obs, diff, slope = map(np.array, zip(*reference_check))
    held = group_speakers(ids, obs)
    return dict(
        verification=dict(
            n=len(more),
            tokens=len(r),
            difference=more.mean(),
            positive=(more > 0).sum(),
            ci=ci(more),
            peakVsDistance=corr.mean(),
            corrCI=ci(corr),
            corrPositive=(corr > 0).sum(),
        ),
        anchors=dict(
            n=len(held),
            splits=len(obs),
            center=held.mean(axis=0),
            clippedCenters=scale(obs).mean(axis=0),
            rising=(np.diff(held, axis=1) > 0).all(axis=1).sum(axis=0),
            bothRepeats=np.array(
                [
                    ((np.diff(obs[ids == s], axis=1) > 0).all(axis=1)).all(axis=0)
                    for s in np.unique(ids)
                    if (ids == s).sum() == 2
                ]
            ).sum(axis=0),
            nBoth=sum((ids == s).sum() == 2 for s in np.unique(ids)),
            positiveTraining=(diff > 0).sum(axis=0),
            amRange=np.quantile(slope, [0.25, 0.5, 0.75], axis=0),
        ),
    )


def weights(d, context, rep=None):
    keep = np.ones(len(d["phone"]), bool)
    if context != "all":
        keep &= d["vowel"] == context
    if rep:
        keep &= d["rep"] == rep
    ws = []
    ids = []
    for sid in np.unique(d["speaker"]):
        batch = []
        for label in NAMES:
            ok = keep & (d["speaker"] == sid) & (d["phone"] == label)
            if not ok.any():
                break
            # Average repeated entries within a cell before taking equal means.
            _, idx, cnt = np.unique(
                np.stack([d["rep"][ok], d["vowel"][ok]], axis=1),
                axis=0,
                return_inverse=True,
                return_counts=True,
            )
            w = np.zeros(len(ok))
            w[ok] = 1 / cnt[idx.reshape(-1)] / len(cnt)
            batch.append(w)
        if len(batch) == len(NAMES):
            ws.append(batch)
            ids.append(sid)
    out = np.array(ws)
    if len(ws):
        np.testing.assert_allclose(out.sum(axis=-1), 1)
    return out, ids


def samples(w, x):
    return np.tensordot(w, x, axes=(2, 0))


def interpolation(times):
    # Same smooth interpolation as the rest of the lab. Precompute indices once.
    t = T[None, :]
    left = np.array([np.searchsorted(knots, T, side="right") - 1 for knots in times])
    i = np.clip(left, 0, times.shape[1] - 2)
    rows = np.arange(len(i))[:, None]
    assert np.all(np.diff(times, axis=1) > 0)
    f = (t - times[rows, i]) / (times[rows, i + 1] - times[rows, i])
    assert f.min() > -1e-10 and f.max() < 1 + 1e-10
    shift = 0.5 - 0.5 * np.cos(np.pi * f)

    def interpolate(h):
        return h[rows, i] + shift * (h[rows, i + 1] - h[rows, i])

    return interpolate


def ordered(y, k):
    return (np.diff(y[..., :k], axis=-1) > 1e-12).all(axis=-1)


def hit(power, guide):
    c = classify(power, guide)
    return c["ok"] & (c["region"] == np.arange(6))


def evaluate(probes, x, f, guide):
    h = f(scale(x))
    span = np.ptp(h, axis=1)
    area = 2 * np.sqrt(h * (1 - h)) * np.sin(np.pi * T) ** 2
    p = carrier(h, area)
    p /= p.sum(axis=1, keepdims=True)
    info = np.stack(
        [
            h[:, :-1].mean(axis=1),
            span,
            (span < 0.02).astype(float),
            ((x <= 0) | (x >= 1)).mean(axis=1),
        ],
        axis=1,
    )
    out = {}
    for key, (w, ids, boot) in probes.items():
        if not len(ids):
            out[key] = dict(n=0)
            continue
        ps = samples(w, p)
        z = samples(w, info)
        q = ps.mean(axis=0)
        a = z.mean(axis=0)
        c = classify(q, guide)
        mass = np.diagonal(c["share"])
        individual = hit(ps, guide)
        ok = hit(q, guide)
        # Keep the ordinary peak+majority check separate from motion.
        moving = z[:, :, 1] > 0.02
        row = dict(
            n=len(ids),
            mean=a[:, 0],
            span=a[:, 1],
            static=a[:, 2],
            clipped=a[:, 3],
            peak=c["top"],
            share=mass,
            hits=ok,
            individual=individual.sum(axis=0),
            histogram=np.bincount(individual.sum(axis=1), minlength=7),
            individualFive=individual[:, :5].all(axis=1).sum(),
            movingFive=(individual[:, :5] & moving[:, :5]).all(axis=1).sum(),
            individualSix=individual.all(axis=1).sum(),
            ordered=[ordered(a[:, 0], k) for k in (5, 6)],
            nOrdered=[ordered(z[:, :, 0], k).sum() for k in (5, 6)],
        )
        if boot:
            rng = np.random.default_rng(22667)
            draws = rng.multinomial(
                len(ids), np.ones(len(ids)) / len(ids), size=5000
            ) / len(ids)
            bootmeans = draws @ z[:, :, 0]
            masses = np.diagonal(classify(ps, guide)["share"], axis1=1, axis2=2)
            bh = np.concatenate(
                [
                    hit(np.tensordot(chunk, ps, axes=1), guide)
                    for chunk in np.split(draws, 25)
                ]
            )
            row.update(
                meanCI=ci(z[:, :, 0]),
                shareCI=ci(masses),
                differenceCI=ci(np.diff(z[:, :, 0], axis=1)),
                positive=(np.diff(z[:, :, 0], axis=1) > 0).sum(axis=0),
                bootFive=bh[:, :5].all(axis=1).sum(),
                bootSix=bh.all(axis=1).sum(),
                bootHitRate=bh.mean(axis=0),
                bootOrder=[ordered(bootmeans, k).sum() for k in (5, 6)],
            )
            np.testing.assert_allclose(masses.mean(axis=0), mass)
        out[key] = row
    return out


def raw(summary, main):
    # speaker, label, interval, statistic
    r = summary.mean(axis=0)
    y = summary.transpose(0, 2, 3, 1)
    a = y.mean(axis=0)
    row = dict(
        average=r,
        order=[ordered(a, k) for k in (5, 6)],
        individualOrder=[ordered(y, k).sum(axis=0) for k in (5, 6)],
    )
    if main:
        row.update(
            averageCI=ci(summary),
            adjacentCI=ci(np.diff(summary, axis=1)),
            positive=(np.diff(summary, axis=1) > 0).sum(axis=0),
        )
    return row


def conditions(rows, lags, sigma, clock, view, guide, ranked=False):
    d, skip = read(rows, lags, sigma, clock, view)
    z, ctl, checks = prepare(d, skip, ranked)
    base = sigma == 2 and clock == "recorded" and view == "six"
    result = dict(
        info=dict(n=len(z["speaker"]), eligible=len(d["speaker"]), skips=skip),
        **instrument(ctl, checks),
    )
    probes = {key: (*weights(z, key), base and key == "AA") for key in CONTEXT}
    for rep in (1, 2):
        probes["AA-" + str(rep)] = (*weights(z, "AA", rep), False)
    result["raw"] = {
        k: raw(samples(w, z["raw"]), boot)
        for k, (w, ids, boot) in probes.items()
        if len(ids)
    }
    motions = {}
    for timing in ["release", "joined"]:
        times = z["times"] if timing == "joined" else np.tile(U, (len(z["times"]), 1))
        f = interpolation(times)
        motions[timing] = {}
        for j, name in enumerate(FEATURES[:9] if ranked else FEATURES):
            tab = evaluate(probes, z[timing][:, :, j], f, guide)
            motions[timing][name] = tab
    result["motions"] = motions
    return result, z, probes


def atoms(k, diagonal):
    # PSD trace-one atoms. The first k span the full diagonal problem.
    e = np.eye(k)
    if diagonal:
        return e
    return np.vstack(
        [
            e,
            *[
                (e[i] + s * e[j]) / np.sqrt(2)
                for i in range(k)
                for j in range(i)
                for s in (-1, 1)
            ],
        ]
    )


def optimal(diffs, diagonal=False):
    """A strict feasibility witness OR a strict obstruction, with independent checks."""
    d = np.array(diffs)
    assert d.ndim == 3 and d.shape[1] == d.shape[2] and np.isfinite(d).all()
    # Scaling each difference does not change a strict sign test.
    scale = np.linalg.norm(d, axis=(1, 2))
    if scale.min() < 1e-14:
        return dict(status="tied", upper=0.0, lower=0.0, steps=0)
    d = d / scale[:, None, None]
    np.testing.assert_allclose(d, np.swapaxes(d, 1, 2), atol=1e-12)
    n, k, _ = d.shape
    V = atoms(k, diagonal)
    for it in range(64):
        reward = np.einsum("ik,nkj,ij->ni", V, d, V)
        res = linprog(
            np.r_[np.zeros(len(V)), -1.0],
            A_ub=np.column_stack([-reward, np.ones(n)]),
            b_ub=np.zeros(n),
            A_eq=np.r_[np.ones(len(V)), 0.0][None, :],
            b_eq=[1.0],
            bounds=[(0.0, None)] * len(V) + [(None, None)],
            method="highs-ds",
            options={
                "dual_feasibility_tolerance": 1e-9,
                "primal_feasibility_tolerance": 1e-9,
            },
        )
        if not res.success:
            raise ValueError(res.message)
        coeff = np.maximum(res.x[:-1], 0)
        mix = np.maximum(-res.ineqlin.marginals, 0)
        coeff /= coeff.sum()
        mix /= mix.sum()
        G = (V.T * coeff) @ V
        assert abs(np.trace(G) - 1.0) < 1e-10 and np.linalg.eigvalsh(G).min() > -1e-10
        lower = np.sum(G * d, axis=(1, 2)).min()
        D = np.tensordot(mix, d, axes=1)
        val, vec = np.linalg.eigh(D)
        upper = val[-1] if not diagonal else np.diag(D).max()
        assert lower <= upper + 1e-9
        assert abs(lower + res.fun) < 1e-6
        if upper < -1e-7 or lower > 1e-7 or diagonal or upper - lower < 1e-7:
            break
        # A maximizing rank-one density gives a new strategy.
        V = np.vstack([V, vec[:, -1]])
    status = (
        "possible" if lower > 1e-7 else "excluded" if upper < -1e-7 else "unresolved"
    )
    return dict(status=status, upper=upper, lower=lower, steps=it + 1)


def search(mats, perms):
    # matrices are speaker by sound by interval by quantity by 6 by 6.
    out = {}
    for k in (5, 6):
        out[str(k)] = {}
        for i, window in enumerate(["release", "vcv"]):
            for j, name in enumerate(METRICS):
                table = {}
                centers = mats[:, :k, i, j].mean(axis=0)
                delta = np.diff(centers, axis=0)
                diffs = np.diff(mats[:, :k, i, j], axis=1)
                for diagonal in [True, False]:
                    case = "diagonal" if diagonal else "full"
                    pooled = optimal(delta, diagonal)
                    all_person = optimal(diffs.reshape(-1, 6, 6), diagonal)
                    table[case] = dict(pooled=pooled, everyPerson=all_person)
                    if perms and pooled["status"] == "possible":
                        counts = defaultdict(int)
                        for order in permutations(range(k)):
                            result = optimal(
                                np.diff(centers[list(order)], axis=0), diagonal
                            )
                            counts[result["status"]] += 1
                        table[case]["permutations"] = dict(counts)
                out[str(k)][window + "-" + name] = table
    return out


def same_repeats(z, probes):
    # Require one metric to order both repeated sets of **means**.
    a, b = [probes["AA-" + str(rep)] for rep in (1, 2)]
    common = set(a[1]) & set(b[1])
    if not common:
        return dict(n=0)
    repeats = np.stack(
        [
            samples(w[np.isin(ids, list(common))], z["matrices"]).mean(axis=0)
            for w, ids, _ in (a, b)
        ]
    )
    return dict(n=len(common), both=search(repeats, False))


def check():
    v = np.zeros((1, 2, 17, 6))
    v[..., 0] = 2
    v[..., 1] = 1
    dur = np.array([[0.5, 1.0]])
    x = np.zeros_like(v)
    x[0, 0] = v[0, 0] * U[:, None] * 0.5
    x[0, 1] = x[0, 0, -1] + v[0, 1] * U[:, None]
    a = np.zeros(6)
    s1, c1 = costs(x, v, dur, a)
    s2, c2 = costs(x, v, dur, a, True)
    np.testing.assert_allclose(s1[0], [1, np.sqrt(5), np.sqrt(5), np.sqrt(5), 5, 5])
    np.testing.assert_allclose(
        s2[0], [1.5, np.sqrt(5), 1.5 * np.sqrt(5), 1.5 * np.sqrt(5), 5, 7.5]
    )
    np.testing.assert_allclose(np.trace(c2[0, 3]), 7.5)
    np.testing.assert_allclose(integrate(v, dur)[0, 0, -1], [0.5 * np.sqrt(5), 2.5])
    s0, c0 = costs(x * 0, v * 0, dur, a)
    np.testing.assert_allclose(s0[0, 1:], 0)
    np.testing.assert_allclose(c0, 0)
    np.testing.assert_allclose(interpolation(U[None, :])(U[None, :])[0, ::64], U)
    v = np.array([1, 2, 3, 0, 0, 0]) / np.sqrt(14.0)
    test = np.stack([np.outer(v, v) - 0.95 * np.eye(6), np.eye(6)])
    assert optimal(test)["status"] == "possible"
    assert optimal(test, True)["status"] == "excluded"
    test = np.array([np.diag([1, -2]), np.diag([-2, 1])])
    assert optimal(test)["status"] == "excluded"
    # Strictly increasing means, deliberately centered in the tested regions.
    guide = guides(inputs())["studio"]
    h = np.repeat(np.clip(guide[:6, None], 0.025, 0.975), len(T), axis=1)
    area = 2 * np.sqrt(h * (1 - h)) * np.sin(np.pi * T) ** 2
    assert hit(carrier(h, area), guide).all()


def run():
    tic = time.perf_counter()
    check()
    rows = [r for r in data() if len(r["times"])]
    lags, _ = calibrate(rows)
    guide = guides(inputs())["studio"]
    out = dict(
        sounds=NAMES,
        features=FEATURES,
        summary=SUMMARY,
        models={},
        metrics={},
        repeatability={},
        robustness={},
        ranks={},
    )
    counts = np.zeros(7, int)
    for sigma in [2, 1, 3]:
        for clock in ["recorded", "calibrated"]:
            for view in ["six", "three"]:
                key = f"{sigma}-{clock}-{view}"
                r, z, probes = conditions(rows, lags, sigma, clock, view, guide)
                out["models"][key] = r
                ranked, _, _ = conditions(rows, lags, sigma, clock, view, guide, True)
                out["ranks"][key] = dict(
                    anchors=ranked["anchors"], motions=ranked["motions"]
                )
                k = [
                    sum(n["hits"])
                    for v in r["motions"].values()
                    for s in v.values()
                    for a, n in s.items()
                    if a in CONTEXT and n["n"]
                ]
                counts += np.bincount(k, minlength=7)
                print(
                    key,
                    round(time.perf_counter() - tic, 2),
                    "s",
                    r["info"],
                    "max",
                    max(k),
                    flush=True,
                )
                if view == "six":
                    w, ids, _ = probes["AA"]
                    if len(ids):
                        out["metrics"][key] = dict(
                            n=len(ids),
                            bounds=search(
                                samples(w, z["matrices"]), key == "2-recorded-six"
                            ),
                        )
                        out["robustness"][key] = robustness(
                            samples(w, z["matrices"]),
                            out["metrics"][key]["bounds"],
                            key == "2-recorded-six",
                        )
                    out["repeatability"][key] = same_repeats(z, probes)
    out["histogram"] = counts
    out["rankHistogram"] = np.bincount(
        [
            sum(a["hits"])
            for rr in out["ranks"].values()
            for f in rr["motions"].values()
            for tab in f.values()
            for k, a in tab.items()
            if k in CONTEXT and a["n"]
        ],
        minlength=7,
    )
    print("Rank hits", out["rankHistogram"])
    print("Joint hits", counts, "Elapsed", time.perf_counter() - tic, flush=True)
    dump("effort.json", out)
    return out


if __name__ == "__main__":
    run()
