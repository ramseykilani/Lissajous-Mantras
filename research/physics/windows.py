"""Test common time selection on every seed. See WINDOWS.md.

Run after research/export.mjs. Uses no recordings, no network and no fitted
intervals. The timing search reports capacity and never feeds Studio.
An explicitly adversarial control fits a gate and discards it after scoring.
"""

import argparse
import json
from itertools import combinations
import math
import numpy as np
from scipy.optimize import linprog, minimize
from scipy.special import softmax, logsumexp
from scoring import carrier, classify, dump, guides, inputs, regions
from sweeps import conditions
from transfer import curve, FOLDER
from om import coordinates
from prefix import waveform

N = 1024
BINS = (256, 128, 384)
GUIDES = ("studio", "bands", "even")
PROBES = ("live", "old", "cubic", "fading", "reference")
GROUPS = {
    "lower": [0, 1, 2, 3, 4],
    "palatal": [0, 1, 2, 3, 4, 5],
    "retroflex": [0, 1, 2, 3, 4, 6],
}
LABELS = ["Laṃ", "Vaṃ", "Raṃ", "Yaṃ", "Haṃ", "Śaṃ", "Ṣaṃ"]
TARGET = np.array([0, 1, 2, 3, 4, 5, 5])
ANCHORS = {
    "whole": (0, 1),
    "firstHalf": (0, 0.5),
    "lastHalf": (0.5, 1),
    "firstThird": (0, 1 / 3),
    "middleThird": (1 / 3, 2 / 3),
    "lastThird": (2 / 3, 1),
    "firstTwoThirds": (0, 2 / 3),
}
TOL = 1e-9


def validate_source(s):
    expected = ["लं", "वं", "रं", "यं", "हं", "शं", "षं"]
    if s["n"] != 4 * N or [entry["text"] for entry in s["results"]] != expected:
        raise ValueError(
            "Expected the seven short-a probes at 4096 intervals, in source order"
        )


def signals(s):
    """Use exported paths plus the fixed lab profile estimated from PB2007."""
    validate_source(s)
    cases = conditions(s)
    out = {
        name: tuple(
            np.stack([q[key][::4] for q in cases[name]]) for key in ("height", "area")
        )
        for name in PROBES
        if name != "fading"
    }
    coeff = json.loads((FOLDER / "carry-profile.json").read_text(encoding="utf8"))
    t = np.arange(N + 1) / N
    h, w = out["live"]
    beta = np.array([curve(coeff, t, p["times"]) for p in s["results"]])
    out["fading"] = (h + (out["reference"][0] - h) * beta, w)
    for h, w in out.values():
        assert h.shape == w.shape == (7, N + 1) and (w[:, 1:-1] > 0).all()
        assert not w[:, [0, -1]].any()
    return out


def layout(step):
    # Lexicographic half-open cut positions. [0,1) at unit step is silence.
    a, b = np.triu_indices(N // step + 1, k=1)
    i, j = a * step, b * step
    keep = j > 1
    i, j = i[keep], j[keep]
    if not (np.all(i >= 0) and np.all(i < j) and np.all(j <= N)):
        raise ValueError(f"Invalid window grid for step {step}")
    i.flags.writeable = j.flags.writeable = False
    return i, j


def change_point(h, w):
    """First discrete sample from which the four semivowels coincide exactly."""
    differing = (np.ptp(h[:4], axis=0) > 0) | (np.ptp(w[:4], axis=0) > 0)
    if not differing.any():
        return 0
    return int(np.flatnonzero(differing)[-1] + 1)


def elapsed_bound(v):
    """Best possible minimum under any shared nonnegative time distribution.

    A dual combination of unweighted indicator columns yields an upper bound.
    For elapsed time identical indicator tuples can be merged before solving.
    """
    table = np.unique(v.T.astype(float), axis=0)
    n, d = table.shape
    A = np.column_stack([table, -np.ones(n)])
    sol = linprog(
        np.r_[np.zeros(d), 1.0],
        A_ub=A,
        b_ub=np.zeros(n),
        A_eq=[np.r_[np.ones(d), 0]],
        b_eq=[1.0],
        bounds=[(0, None)] * d + [(None, None)],
    )
    if not sol.success:
        raise ArithmeticError(sol.message)
    weight = np.maximum(0, sol.x[:d])
    weight /= weight.sum()
    bound = (table @ weight).max()
    # Explicit primal witness independent of the solver's claimed optimum.
    assign = np.maximum(0, -sol.ineqlin.marginals)
    assign /= assign.sum()
    achieved = (assign @ table).min()
    assert bound + 1e-10 >= achieved >= bound - 1e-7
    return dict(unique=n, upper=bound, lower=achieved, dual=weight)


def area_bound(v, w):
    """Each positive area column may differ. Minimize an upper bound.

    Fix a nonnegative vector u over the probes. For every possible common
    weighting, its minimum individual fraction cannot exceed the maximum
    across instants of ((area * hit) @ u) / (area @ u). Find a good u by
    bisection and independently evaluate the resulting certificate.
    """
    assert (w > 0).all()
    r = w.T / w.max(axis=0)[:, None]
    y = r * v.T
    # If an instant has every target, a point mass there realizes 1.
    n, d = r.shape
    if v.all(axis=0).any():
        return dict(upper=1.0, lower=1.0, dual=np.ones(d) / d)
    low, high = 0.0, 1.0
    best = np.ones(d) / d
    for _ in range(24):
        t = (low + high) / 2
        A = np.column_stack([y - t * r, -np.ones(n)])
        sol = linprog(
            np.r_[np.zeros(d), 1.0],
            A_ub=A,
            b_ub=np.zeros(n),
            A_eq=[np.r_[np.ones(d), 0]],
            b_eq=[1.0],
            bounds=[(0, None)] * d + [(None, None)],
            options={
                "primal_feasibility_tolerance": 1e-9,
                "dual_feasibility_tolerance": 1e-9,
            },
        )
        if not sol.success:
            raise ArithmeticError(sol.message)
        u = np.maximum(0, sol.x[:d])
        u /= u.sum()
        upper = ((y @ u) / (r @ u)).max()
        if upper < high:
            best = u
            high = upper
        p = np.maximum(-sol.ineqlin.marginals, 0)
        lower = ((p @ y) / (p @ r)).min()
        low = max(low, lower)
        if high < low - 1e-9:
            raise AssertionError((low, high))
        if high - low < 1e-8:
            break
    assert abs(high - ((y @ best) / (r @ best)).max()) < 1e-8
    return dict(upper=high, lower=low, dual=best)


def bound(h, w, guide):
    who = regions(h[:, 1:-1], guide)
    v = who == TARGET[:, None]
    result = {}
    for k, ids in GROUPS.items():
        cover = v[ids]
        result[k] = dict(
            elapsed=elapsed_bound(cover),
            area=area_bound(cover, w[ids, 1:-1]),
            simultaneous=cover.sum(axis=0).max(),
            disjoint=[
                [a, b] for a, b in combinations(ids, 2) if not np.any(v[a] & v[b])
            ],
        )
    return result


def interval_span(h, step):
    # Include both endpoints as limits of the retained continuous motion.
    # Also keep intermediate extrema when using a sparse time grid.
    out = np.empty(len(layout(step)[0]), dtype=float)
    p = 0
    for j in range(0, N, step):
        m = np.minimum.accumulate(h[j:])
        z = np.maximum.accumulate(h[j:])
        k = max(step, 2 - j)
        sl = (z - m)[k::step]
        out[p : p + len(sl)] = sl
        p += len(sl)
    assert p == len(out)
    return out


def cuts(taper, i, j):
    x = (np.arange(N) - i[:, None]) / (j - i)[:, None]
    if taper == "box":
        return ((x >= 0) & (x < 1)).astype(float)
    if taper == "hann":
        return np.where((x > 0) & (x < 1), np.sin(np.pi * x) ** 2, 0.0)
    if taper == "attack":
        return 0.5 - 0.5 * np.cos(np.pi * np.clip(np.minimum(x, 1 - x) / 0.05, 0, 1))
    raise ValueError(taper)


def phasors(z, bins):
    freq = np.arange(32, 33 + bins)
    atoms = np.exp((-2j * np.pi / N) * (np.arange(N)[:, None] * freq))
    return np.vstack(
        [np.zeros(len(freq), dtype=complex), np.cumsum(z[:, None] * atoms, axis=0)]
    )


def partition(bins, guide, k):
    where = np.flatnonzero(regions(np.arange(bins + 1) / bins, guide) == k)
    return int(where[0]), int(where[-1] + 1)


def lane(h, w, bins, rulers, targets, step, taper):
    """All intervals for one voice, retaining small statistics only."""
    i, j = layout(step)
    n = len(i)
    z = waveform(h, w, bins)
    info = {}
    for ruler, k in targets:
        a, b = partition(bins, rulers[ruler], k)
        info[ruler, k] = dict(
            cut=(a, b), mass=np.empty(n), peak=np.empty(n, dtype=bool)
        )
    box = taper == "box"
    if box:
        cs = phasors(z, bins)
        area = np.r_[0.0, w[:-1].cumsum()]
        energy = area[j] - area[i]
    else:
        energy = np.empty(n)
    retained = np.empty(n)
    gain = np.empty(n)
    error = 0.0
    group = 1024 if box else 192
    for t in range(0, n, group):
        sl = slice(t, t + group)
        a, b = i[sl], j[sl]
        if box:
            if np.any(a < 0) or np.any(a >= b) or np.any(b >= len(cs)):
                raise ValueError(
                    f"Bad interval in batch {t}, step={step}, bins={bins}, "
                    f"start={a.min()}..{a.max()}, end={b.min()}..{b.max()}"
                )
            q = cs[b] - cs[a]
        else:
            amp = cuts(taper, a, b)
            q = np.fft.fft(amp * z, axis=-1)[:, 32 : 33 + bins]
            energy[sl] = (amp**2) @ w[:-1]
        p = q.real**2 + q.imag**2
        totals = p.sum(axis=1)
        maximum = p.max(axis=1)
        assert (totals > 0).all() and (energy[sl] > 0).all()
        retained[sl] = totals / (N * energy[sl])
        gain[sl] = energy[sl] / w[:-1].sum()
        for key, values in info.items():
            left, right = values["cut"]
            values["mass"][sl] = p[:, left:right].sum(axis=1) / totals
            outside = np.zeros(len(p))
            if left:
                outside = p[:, :left].max(axis=1)
            if right < p.shape[1]:
                outside = np.maximum(outside, p[:, right:].max(axis=1))
            values["peak"][sl] = outside < 0.99 * maximum
        if t == 0 or t + group >= n:
            # Direct verification of the first/last and several internal windows.
            for u in np.unique(np.linspace(0, len(a) - 1, 5, dtype=int)):
                amplitude = cuts(taper, a[u : u + 1], b[u : u + 1])[0]
                check = carrier(h, w * np.r_[amplitude**2, 0], bins)
                e = np.max(abs(check / check.sum() - p[u] / totals[u]))
                error = max(error, float(e))
    assert error < 1e-8 and retained.max() <= 1 + 1e-7 and gain.max() <= 1 + 1e-12
    return dict(scores=info, capture=gain, inBand=retained, error=error)


def gate_case(h, w, ab, guide, bins=256, taper="box", pad=1):
    i, j = ab
    t = cuts(taper, np.array([i]), np.array([j]))[0]
    gated = w * np.r_[t * t, 0]
    p = carrier(h, gated, bins, zero_pad=pad)
    q = classify(p, guide)
    cols = np.arange(len(h))
    target = TARGET[: len(h)]
    share = q["share"][cols, target]
    m = regions(h, guide) == target[:, None]
    lo = h[:, i : j + 1].min(axis=1)
    hi = h[:, i : j + 1].max(axis=1)
    return dict(
        samples=[int(i), int(j)],
        portion=(j - i) / N,
        lo=lo,
        hi=hi,
        energy=gated.sum(axis=1) / w.sum(axis=1),
        inBand=p.sum(axis=1) * N / (pad * gated.sum(axis=1)),
        area=(gated * m).sum(axis=1) / gated.sum(axis=1),
        share=share,
        peak=q["top"],
        peakHit=(~q["tied"]) & (q["region"] == target),
        joint=q["ok"] & (q["region"] == target) & (hi - lo < 1 - 1e-10),
    )


def pick(mask, k, gain, i, j):
    """Summarize the best achievable result with one common window."""
    if not np.any(mask):
        return None
    idx = np.flatnonzero(mask)
    winner = idx[k[idx].argmax()]
    return dict(
        value=k[winner],
        samples=[i[winner], j[winner]],
        minEnergy=gain[winner],
        length=(j[winner] - i[winner]) / N,
    )


def summarize(voices, om, ruler, spans, i, j, name):
    ids = GROUPS[name]
    mass = np.stack([voices[k]["scores"][ruler, TARGET[k]]["mass"] for k in ids])
    peak = np.stack([voices[k]["scores"][ruler, TARGET[k]]["peak"] for k in ids])
    gain = np.stack([voices[k]["capture"] for k in ids]).min(axis=0)
    retained = np.stack([voices[k]["inBand"] for k in ids]).min(axis=0)
    path = spans[ids].max(axis=0)
    enough = mass > 0.5 + 1e-12
    joint = peak & enough & (spans[ids] < 1 - 1e-10)
    success = joint.all(axis=0)
    conservative = (peak & (mass > 0.5 + TOL) & (spans[ids] < 1 - 1e-10)).all(axis=0)
    assert (success == conservative).all()
    worst = mass.min(axis=0)
    count = joint.sum(axis=0)
    n = len(i)
    tally = dict(
        n=n,
        joint=success.sum(),
        peak=peak.all(axis=0).sum(),
        majority=enough.all(axis=0).sum(),
        anySpan=(peak & enough).all(axis=0).sum(),
        mostHits=count.max(),
        histogram=np.bincount(count, minlength=len(ids) + 1),
        first=success[i == 0].sum(),
        last=success[j == N].sum(),
        best=pick(np.ones(n, bool), worst, gain, i, j),
        retention=pick(success, gain, gain, i, j),
        noLoss=pick(success & (retained >= 0.95), gain, gain, i, j),
        peakRetention=pick(peak.all(axis=0), gain, gain, i, j),
    )
    for key, mask in [("prefix", i == 0), ("suffix", j == N)]:
        tally[key] = dict(
            maxMin=worst[mask].max(), maxEnergy=gain[success & mask].max(initial=0.0)
        )
    tally["byEnergy"] = {}
    for q in (0.0, 0.25, 0.5, 0.75, 0.90):
        subset = gain >= q
        valid = subset & success
        tally["byEnergy"][q] = dict(
            n=subset.sum(),
            hits=valid.sum(),
            best=worst[subset].max(initial=0.0),
            most=count[subset].max(initial=0),
            alsoInBand=(valid & (retained >= 0.95)).sum(),
            underQuarterSpan=(valid & (path <= 0.25)).sum(),
        )
    for k in (5, 6):
        other = om["scores"][ruler, k]
        good = other["peak"] & (other["mass"] > 0.5 + 1e-12)
        tally["withOm" + ("Brow" if k == 5 else "Crown")] = dict(
            n=(success & good).sum(),
            energy=pick(success & good, np.minimum(om["capture"], gain), gain, i, j),
        )
    return tally, success, gain


def finer(h, w, mask, energy, step, taper, guide):
    if not mask.any():
        return None
    i, j = layout(step)
    # Include the greatest retained energy by construction. The other
    # samples are evenly spaced in lexicographic order among valid intervals.
    ids = np.flatnonzero(mask)
    sample = np.unique(
        np.r_[
            ids[np.linspace(0, len(ids) - 1, min(33, len(ids)), dtype=int)],
            ids[energy[ids].argmax()],
        ]
    )
    all_hits = np.ones(len(sample), bool)
    counts = {}
    for b in BINS:
        hits = []
        for v in sample:
            r = gate_case(h, w, (i[v], j[v]), guide, b, taper, 16)
            hits.append(bool(np.all(r["joint"][:5])))
        counts[b] = sum(hits)
        all_hits &= hits
    return dict(
        n=len(sample),
        byBins=counts,
        all=all_hits.sum(),
        maxEnergy=energy[sample][all_hits].max(initial=0.0),
    )


def run_set(s, rulers, paths, taper, step, bins_choices):
    i, j = layout(step)
    assert len(i) == (N // step) * (N // step + 1) // 2 - int(step == 1)
    out = {}
    keep = {}
    err = 0.0
    rules = GUIDES if taper == "box" else ("studio",)
    for bins in bins_choices:
        om = lane(
            *coordinates(0, 1, N),
            bins,
            rulers,
            [(r, k) for r in rules for k in (5, 6)],
            step,
            taper,
        )
        err = max(err, om["error"])
        for mode in PROBES:
            h, w = paths[mode]
            voices = [
                lane(a, b, bins, rulers, [(r, k) for r in rules], step, taper)
                for a, b, k in zip(h, w, TARGET, strict=True)
            ]
            spans = np.array([interval_span(v, step) for v in h])
            err = max(err, max(v["error"] for v in voices))
            entry = out.setdefault(mode, {})
            for rule in rules:
                result = entry.setdefault(rule, {})
                stats = result[bins] = {}
                for k in GROUPS:
                    tally, ok, gain = summarize(voices, om, rule, spans, i, j, k)
                    stats[k] = tally
                    if rule == "studio" and k == "lower":
                        if bins == 256:
                            keep[mode] = ok.copy()
                            result["firstPins"] = dict()
                            for name, (a, b) in ANCHORS.items():
                                x, y = math.ceil(a * N), math.ceil(b * N)
                                d = gate_case(h, w, (x, y), rulers[rule], bins, taper)
                                result["firstPins"][name] = d
                                if x % step == y % step == 0:
                                    index = np.flatnonzero((i == x) & (j == y))[0]
                                    assert bool(ok[index]) == bool(d["joint"][:5].all())
                                    np.testing.assert_allclose(
                                        d["share"],
                                        [
                                            v["scores"][rule, k]["mass"][index]
                                            for v, k in zip(voices, TARGET)
                                        ],
                                        atol=1e-10,
                                        rtol=0,
                                    )
                            for what in ["best", "retention", "peakRetention"]:
                                v = tally[what]
                                if v is not None:
                                    result[what] = gate_case(
                                        h, w, v["samples"], rulers[rule], bins, taper
                                    )
                        else:
                            keep[mode] &= ok
                        if bins == bins_choices[-1]:
                            all_valid = keep[mode]
                            best = pick(all_valid, gain, gain, i, j)
                            result["stable"] = dict(
                                n=all_valid.sum(),
                                maxEnergy=best,
                                fine=finer(
                                    h, w, all_valid, gain, step, taper, rulers[rule]
                                ),
                            )
                            if best is not None:
                                result["stable"]["witness"] = gate_case(
                                    h, w, best["samples"], rulers[rule], 256, taper
                                )
                        print(
                            taper,
                            bins,
                            mode,
                            "hits",
                            ok.sum(),
                            "mass",
                            tally["majority"],
                            "peak",
                            tally["peak"],
                            "max hits",
                            tally["mostHits"],
                            "best",
                            round(float(tally["best"]["value"]), 4),
                            "energy",
                            tally["retention"],
                            flush=True,
                        )
            del voices
    return dict(rows=out, maxResidual=err, step=step, windowCount=len(i))


def kernels(guide, bins, pad, count):
    """Unitary DFT projections and optionally the integrated continuous carrier.
    Return all lags for N samples. When pad=0, integrate spectral power
    analytically over the exact frequency intervals using the sinc kernel.
    """
    d = np.arange(1 - N, N)
    if pad:
        size = int(pad * N)
        span = np.arange(bins * pad + 1)
        zone = regions(span / (bins * pad), guide)
        masks = np.zeros((count + 1, size))
        masks[:count, 32 * pad + span] = zone[None, :] == np.arange(count)[:, None]
        masks[count, 32 * pad + span] = 1
        return np.fft.ifft(masks, axis=1)[:, d % size]
    edges = np.r_[0, (guide[1:] + guide[:-1]) / 2, 1]
    L = 32 + bins * np.r_[edges[:count], 0]
    R = 32 + bins * np.r_[edges[1 : count + 1], 1]
    span = (R - L)[:, None] / N
    mid = ((L + R) / (2 * N))[:, None]
    return span * np.sinc(span * d) * np.exp((2j * np.pi) * mid * d)


def forms(z, weights, guide, bins, pad, use_unweighted_scale=False):
    # t=0 has zero area. Normalize separately so that scale cannot determine
    # the test, then remove the near-zero outer energy from the conditioning.
    size = N - 1
    w = np.array(weights, dtype=float)
    assert len(z) == len(weights) and not z[:, 0].any() and (w > 0).all()
    u = z[:, 1:] / np.linalg.norm(z[:, 1:], axis=1, keepdims=True)
    g0 = np.linalg.norm(u, axis=0) if use_unweighted_scale else None
    u *= np.sqrt(w)[:, None]
    g = g0 if use_unweighted_scale else np.linalg.norm(u, axis=0)
    assert (g > 0).all()
    u /= g
    k = kernels(guide, bins, pad, len(w))
    lag = (N - 1) + np.arange(size)[:, None] - np.arange(size)[None, :]
    target = np.zeros((size, size))
    band = np.zeros_like(target)
    for v, a in zip(u, k[:-1], strict=True):
        cross = v[:, None].conj() * v[None, :]
        target += (cross * a[lag]).real
        band += (cross * k[-1, lag]).real
    return target, band, u, g


def correction(bins, lags=None):
    """Entrywise nonnegative witness, independent of the gate."""
    i = np.arange(N - 1)
    if lags is not None:
        entries = np.zeros(N - 1)
        entries[1 : 1 + len(lags)] = lags
        return entries[np.abs(i[:, None] - i[None, :])]
    if bins == 384:
        d = abs(i[:, None] - i[None, :])
        return 0.0075 * (d == 1) + 0.00375 * (d == 2)
    return 0.00002 * (1 - np.eye(N - 1))


def integrals(y, lo, hi):
    """Independent check by integrating the Fourier series of |Y(f)|²."""
    d = np.arange(1, len(y))
    c = 2j * np.pi * d
    lag = np.correlate(y, y, mode="full")[len(y) - 1 :]
    return (hi - lo) * lag[0].real + 2 * np.real(
        lag[1:] @ ((np.exp(-c * lo) - np.exp(-c * hi)) / c)
    )


def direct(y, guide, bins, pad):
    if pad:
        spec = np.fft.fft(y, n=pad * N, axis=1, norm="ortho")
        power = np.abs(spec[:, 32 * pad : (32 + bins) * pad + 1]) ** 2
        ratios = classify(power, guide)["share"]
        total = power.sum(axis=1)
        return np.diag(ratios) @ total, total.sum()
    edges = (32 + bins * np.r_[0, (guide[1:] + guide[:-1]) / 2, 1]) / N
    return (
        sum(integrals(a, edges[k], edges[k + 1]) for k, a in enumerate(y)),
        sum(integrals(a, edges[0], edges[-1]) for a in y),
    )


def certificate(z, weights, guide, bins, pad, limit, lags=None):
    """Certify an upper bound on the worst target power for arbitrary gates."""
    P, B, u, g = forms(z, weights, guide, bins, pad, lags is not None)
    witness = correction(bins, lags)
    assert witness.min() >= 0 and (g > 0).all()
    margin = 1.0e-8
    D = limit * B - P - witness - margin * np.eye(N - 1)
    L = np.linalg.cholesky((D + D.T) / 2)
    # For symmetric errors the spectral norm is at most the maximum
    # absolute row sum. Include asymmetry from floating point roundoff.
    error = np.abs(D - L @ L.T).sum(axis=1).max()
    if not error < 1.0e-10:
        raise ArithmeticError(error)
    # Check the orientation, masks and normalization with separate transforms.
    rng = np.random.default_rng(69761)
    direct_error = 0.0
    for x in (g, rng.random(N - 1) * g, rng.normal(size=N - 1)):
        x = x / np.linalg.norm(x)
        a, b = direct(u * x, guide, bins, pad)
        direct_error = max(direct_error, abs(a - x @ P @ x), abs(b - x @ B @ x))
    if not direct_error < 1.0e-10:
        raise ArithmeticError(direct_error)
    return dict(
        weights=weights,
        limit=limit,
        bins=bins,
        pad=pad,
        margin=margin,
        residual=error,
        directResidual=direct_error,
    )


# These are coefficients of a matrix inequality checked *after* transforming
# all signals. None of them enter an equation for height, frequency or area.
# The first list is in hundred-thousandths and the second in millionths.
# Its entries index the absolute time lag starting at one (unlisted lags zero).
CUBIC_PROOF = {
    (128, 5): (
        [49519, 1, 81159, 208323, 22290, 238709],
        [5359, 5093, 4679, 4112, 3470, 2633, 1602, 570],
    ),
    (128, 6): (
        [62747, 37990, 235901, 1, 47897, 215464],
        [1247, 1227, 1140, 989, 770, 515, 290, 116],
    ),
    (256, 5): (
        [115472, 1, 8398, 228839, 24412, 222878],
        [5284, 4339, 3071, 1819, 857, 291, 55],
    ),
    (256, 6): (
        [78506, 190028, 105088, 1, 23164, 203214],
        [593, 482, 342, 215, 107, 28],
    ),
    (384, 5): (
        [104529, 1, 1, 249839, 3365, 242267],
        [8028, 11419, 10353, 4502, 0, 0, 1124, 682],
    ),
    (384, 6): (
        [112627, 201050, 77902, 1, 14604, 193817],
        [342, 290, 139, 0, 0, 68, 72, 26],
    ),
}


def extensions(s):
    out = []
    paths = signals(s)
    guide = guides(s)["studio"]
    for name in ("cubic", "fading"):
        h, w = paths[name]
        for b in BINS:
            z = np.stack([waveform(a, v, b) for a, v in zip(h, w, strict=True)])
            for reading in ("palatal", "retroflex"):
                ids = GROUPS[reading]
                p = [1] * 6
                lag = None
                if name == "cubic":
                    pp, ll = CUBIC_PROOF[b, ids[-1]]
                    p = [v / 100000 for v in pp]
                    lag = [v / 1000000 for v in ll]
                for pad in (1, 16, 0):
                    entry = certificate(z[ids], p, guide, b, pad, 0.5, lag)
                    out.append(dict(model=name, reading=reading, lags=lag, **entry))
    return out


def certificates(s):
    """Quick checks using only the Studio export. No recording or gate search."""
    out = []
    validate_source(s)
    cases = conditions(s)
    rulers = guides(s)

    def carriers(name, bins):
        return np.stack(
            [waveform(v["height"][::4], v["area"][::4], bins) for v in cases[name][:5]]
        )

    limits = {128: 0.453, 256: 0.463, 384: 0.485}
    for b in BINS:
        z = carriers("live", b)
        for pad in (1, 16, 0):
            for ruler in GUIDES:
                entry = certificate(z, [1] * 5, rulers[ruler], b, pad, 0.5)
                out.append(dict(guide=ruler, **entry))
            entry = certificate(
                z, [1, 1, 1.25, 1.5, 1], rulers["studio"], b, pad, limits[b]
            )
            out.append(dict(guide="studio", **entry))
    # Positive control. All five uncut local sweeps clear the threshold.
    # Their weighted quadratic form must have the contrary sign at x=g.
    z = carriers("reference", 256)
    P, B, _, g = forms(z, [1] * 5, rulers["studio"], 256, 1)
    ratios = classify(abs(np.fft.fft(z, axis=1)[:, 32:289]) ** 2, rulers["studio"])[
        "share"
    ]
    control = np.diag(ratios).min()
    if not (control > 0.5 and g @ (0.5 * B - P) @ g < 0):
        raise ArithmeticError(control)
    return dict(live=out, localControl=control)


def retention_bounds(s):
    """Upper bounds for all nonnegative gates scaled to peak gain one.

    A nonnegative mixing of the majority inequalities yields Q >= 0.
    The lesser of the retained fractions cannot exceed their weighted mean.
    See WINDOWS.md for the quadratic relaxation and tangent inequality.
    """
    paths = signals(s)
    guide = guides(s)["studio"]
    tests = [
        ("old", "lower", [1] * 5, 0.76, 0.07, 1.68),
        ("cubic", "lower", [1] * 5, 1.0, 0.07, 1.47),
        ("fading", "lower", [1] * 5, 0.1, 0.005, 15.0),
        (
            "old",
            "palatal",
            [2.8475, 0.465, 0.542, 0.00001, 0.2088, 1.9365],
            0.09,
            0.055,
            12.0,
        ),
        ("old", "retroflex", [1.75, 0.99, 0.19, 0.61, 0.43, 2.04], 0.01, 0.02, 50.0),
    ]
    out = []
    for name, group, p, start, base, multiplier in tests:
        h, w = paths[name]
        for b in BINS:
            z = np.stack([waveform(h[i], w[i], b) for i in GROUPS[group]])
            P, B, _, g = forms(z, p, guide, b, 1)
            d = base + np.interp(np.arange(1, N) / N, [0.22, 0.27], [start, 0])
            R = np.diag(d) - (2 * P - B)
            test = R - 1.0e-8 * np.eye(N - 1)
            L = np.linalg.cholesky((test + test.T) / 2)
            error = np.abs(test - L @ L.T).sum(axis=1).max()
            if not error < 1.0e-10:
                raise ArithmeticError(error)
            e = g * g / (g @ g)
            C = multiplier * R * np.sqrt(e)[:, None] * np.sqrt(e)[None, :]
            m = e * (1 + multiplier * d)

            def tangent(x):
                v = C @ x
                return (v - m) @ x, 2 * v - m

            opt = minimize(
                tangent,
                0.6 * np.ones_like(e),
                jac=True,
                bounds=[(0, 1)] * (N - 1),
                method="L-BFGS-B",
                options={"maxiter": 100, "gtol": 1.0e-8},
            )
            # Any point gives a valid bound even if the optimizer stops early.
            x = opt.x
            value = x @ (C @ x) + np.maximum(0, m - 2 * (C @ x)).sum()
            if not (np.isfinite(value) and 0 <= value <= 1):
                raise ArithmeticError(value)
            out.append(
                dict(model=name, group=group, bins=b, upper=value, residual=error)
            )
    return out


def overfit(s):
    """Adversarial counterexample only. This uses the answers deliberately.

    Fit a shared gate to Historical at 384 and freeze it. Never save the gate,
    use it to infer timing, or include it among the physically motivated trials.
    """
    h, w = signals(s)["old"]
    h, w = h[:6], w[:6]
    guide = guides(s)["studio"]
    bins = 384
    z = np.stack([waveform(a, v, bins) for a, v in zip(h, w, strict=True)])[:, 1:]
    z /= np.linalg.norm(z, axis=1, keepdims=True)
    scale = np.linalg.norm(z, axis=0)
    u = z / scale
    freq = np.arange(32, 33 + bins)
    ids = np.arange(6)
    target = regions(np.arange(bins + 1) / bins, guide) == ids[:, None]
    signed = 2 * target - 1
    x = np.random.default_rng(12).random(N - 1) * scale

    # First fit the six majority inequalities. Then include outside-peak
    # contrasts against each best in-region bin from the first fit.
    def loss(x, temperature, pins):
        y = np.fft.fft(u * x, n=N, norm="ortho")
        power = abs(y[:, freq]) ** 2
        margin = (power * signed).sum(axis=1)
        if pins is not None:
            gap = 0.989 * power[ids, pins, None] - power
            margin = np.r_[margin, gap[~target]]
        norm = x @ x
        margin = margin / norm
        alpha = softmax(-temperature * margin)
        mask = alpha[:6, None] * signed
        if pins is not None:
            mask[~target] -= alpha[6:]
            extra = np.zeros_like(power)
            extra[~target] = alpha[6:]
            mask[ids, pins] += 0.989 * extra.sum(axis=1)
        grad = np.zeros_like(y)
        grad[:, freq] = y[:, freq] * mask
        derivative = np.real(u.conj() * np.fft.ifft(grad, norm="ortho")[:, :-1]).sum(
            axis=0
        )
        return logsumexp(-temperature * margin) / temperature, 2 * (
            (alpha @ margin) * x - derivative
        ) / norm

    pins = None
    ceilings = np.full(N - 1, np.inf)
    for temps, niter in [((100, 500, 3000, 20000), 130), ((10000, 50000, 200000), 300)]:
        if pins is not None:
            # Discourage a solution that spends all gain on nearly silent samples.
            ceilings = scale / np.sqrt(6 * 0.001)
            x = np.minimum(x, ceilings)
        for t in temps:
            sol = minimize(
                loss,
                x,
                args=(t, pins),
                jac=True,
                method="L-BFGS-B",
                bounds=list(zip(np.zeros(N - 1), ceilings, strict=True)),
                options={
                    "maxiter": niter,
                    "gtol": 1.0e-8 if pins is not None else 1.0e-7,
                    "ftol": 1.0e-12,
                },
            )
            x = np.minimum(sol.x / np.linalg.norm(sol.x), ceilings)
        pins = np.argmax(
            abs(np.fft.fft(u * x, n=N, norm="ortho")[:, freq]) ** 2 * target, axis=1
        )
    a = x / scale
    amp = np.r_[0, a / a.max(), 0]

    # Score with the independent original carrier including the silent sample.
    def replay(a, b, pad):
        power = carrier(h, w * a**2, b, zero_pad=pad)
        q = classify(power, guide)
        return dict(
            hits=int((q["ok"] & (q["region"] == ids)).sum()),
            share=np.diag(q["share"]).tolist(),
        )

    return dict(
        native={str(b): replay(amp, b, 1) for b in BINS},
        fine=replay(amp, bins, 16),
        smooth=replay(np.convolve(amp, np.ones(3) / 3, mode="same"), bins, 1),
        runs=int(np.sum((amp[:-1] == 0) & (amp[1:] > 0))),
        span=np.ptp(h[:, amp > 0], axis=1).tolist(),
        energy=((w * amp**2).sum(axis=1) / w.sum(axis=1)).tolist(),
    )


def run():
    s = inputs()
    rulers = guides(s)
    paths = signals(s)
    result = dict(associations=LABELS, indices=TARGET, groups=GROUPS)
    check = {}
    for name, (h, w) in paths.items():
        where = change_point(h, w)
        occ = bound(h, w, rulers["studio"])
        check[name] = dict(firstCommon=where, occupancy=occ)
        print(
            name,
            "common",
            where,
            "lower: time / area",
            [
                round(float(occ["lower"][mode]["upper"]), 6)
                for mode in ["elapsed", "area"]
            ],
            flush=True,
        )
        if name in ["live", "old", "cubic"]:
            assert where <= 361
        if name == "reference":
            for a, b in [(3, 5), (2, 6)]:
                assert np.array_equal(h[a], h[b]) and np.array_equal(w[a], w[b])
    result["checks"] = check
    result["proof"] = certificates(s)
    result["extensions"] = extensions(s)
    result["retention"] = retention_bounds(s)
    result["overfit"] = overfit(s)
    for taper in ("box", "attack", "hann"):
        result[taper] = run_set(
            s, rulers, paths, taper, 1 if taper == "box" else 8, BINS
        )
    dump("windows.json", result)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--certificate",
        action="store_true",
        help="Check unrestricted Studio gates without enumerating cuts",
    )
    parser.add_argument(
        "--extensions",
        action="store_true",
        help="Check the six-seed, retention and adversarial controls without enumerating cuts",
    )
    args = parser.parse_args()
    if args.certificate or args.extensions:
        s = inputs()
        data = certificates(s) if args.certificate else {}
        if args.extensions:
            data["extensions"] = extensions(s)
            data["retention"] = retention_bounds(s)
            data["overfit"] = overfit(s)
        print(json.dumps(data, allow_nan=False, indent=2))
    else:
        run()
