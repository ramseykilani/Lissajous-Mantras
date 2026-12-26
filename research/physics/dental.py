"""Physical scale and contact checks on the dental-coordinate hypothesis.

Run after aperture.py for the MRI check, or --geometry without external data.
See DENTAL.md. No change to the application, body guide or pronunciation model.
"""

import argparse
import math
import numpy as np
from scoring import inputs, guides, regions, carrier, classify, dump, verify, thresholds

N = 1024
BINS = (128, 256, 384)
EPS = 0.025
SCALE = 1 - 2 * EPS
# Vorperian et al., JASA, PMC3135757, Table I. Columns are lip thickness,
# midline tract length and horizontal tract length. Unit is centimetres.
SCALES = {
    "I/M": (1.12, 10.74, 7.48),
    "I/F": (1.10, 10.65, 7.53),
    "II/M": (1.21, 12.69, 8.55),
    "II/F": (1.24, 12.49, 8.20),
    "III/M": (1.29, 13.92, 9.08),
    "III/F": (1.30, 13.92, 9.10),
    "IV/M": (1.47, 17.04, 9.96),
    "IV/F": (1.31, 15.14, 9.44),
}
# Dixit, ICPhS 2003 p.1880 Table 1. Columns are anterior location, length
# calculated from row count, and mean contact count, in mm, mm, and sensors.
EPG = {
    "a": [(7, 4, 40.00), (7, 2, 23.10)],
    "i": [(5, 6, 37.70), (7, 2, 18.20)],
    "u": [(11, 2, 43.10), (7, 2, 25.10)],
}


def interval(q, fraction=0.5, L=False):
    """Assume no additional distance in (0,q). V must be a distinct interior point.
    If V is at an endpoint this formula computes its one-sided limit only."""
    q = np.asarray(q)
    low = 0.5 * q * fraction
    high = low + 0.5 * q
    if L:
        low, high = 0 * low, low
    return EPS + SCALE * low, EPS + SCALE * high


def local(lo, hi, n=N):
    t = np.arange(n + 1) / n
    r = np.sin(np.pi * t)
    r[[0, -1]] = 0
    H = 0.5 - 0.5 * np.cos(np.pi * t)
    h = np.asarray(lo)[..., None] + np.asarray(hi - lo)[..., None] * H
    return h, 2 * r**2 * np.sqrt(h * (1 - h))


def metrics(lo, hi, b, target=1, n=N):
    h, w = local(lo, hi, n)
    power = carrier(h, w, b)
    result = classify(power, GUIDE)
    zone = regions(h, GUIDE) == target
    return dict(
        peak=result["top"],
        share=result["share"][..., target],
        hit=result["ok"] & (result["region"] == target),
        time=(zone[..., 1:] * 1.0 + zone[..., :-1]).mean(-1) / 2,
        area=np.sum(w * zone, axis=-1) / np.sum(w, axis=-1),
    )


def outside(q, b, n=N):
    """Bound power in all bins other than the first quarter of the band.
    A Lips binding at q forces the whole cell of any strictly nearer site
    below h0. The amplitude of the local rule has connected superlevel sets.
    """
    h0 = EPS + SCALE * q
    assert h0 < 0.25 and b % 4 == 0 and n > 2 * (32 + b)
    # Unwrap exactly the frequencies preceding the low in-band edge.
    k = np.arange(32 + b // 4, 32 + n) - n
    a = np.pi * (32 + b * EPS - k) / n
    c = np.pi * (32 + b * h0 - k) / n
    assert min(a) > 0 and max(c) < np.pi
    upper = (1 / np.tan(a * 0.5) + np.tan(c * 0.5)) / (2 * n)
    ratio = 2 * np.sqrt(h0 * (1 - h0) / (EPS * (1 - EPS)))
    return ratio * np.sum(upper**2)


def compare_boxes(q, fraction, b, n=N):
    """Center margins and upper bounds on their possible reduction.
    q and fraction are rows of lower/upper limits for lip fraction and interpolation.
    At the endpoints fraction=0,1 this tests the continuous one-sided limits.
    """
    center = q.mean(axis=1)
    z = fraction.mean(axis=1)
    middle = EPS + 0.5 * SCALE * center * (z + 0.5)
    width = SCALE * center * 0.25
    h, area = local(middle - width, middle + width, n)
    power = carrier(h, area, b)
    spec = regions(np.arange(b + 1) / b, GUIDE)
    margin = (
        np.sqrt(power[:, spec != 1].sum(1)) - np.sqrt(power[:, spec == 1].sum(1))
    ) / np.sqrt(area[:, :n].mean(1))
    # m and w are both monotone on the box.
    dm = np.max(abs(EPS + 0.5 * SCALE * q * (fraction + 0.5) - middle[:, None]), axis=1)
    dw = SCALE * 0.125 * (q[:, 1] - q[:, 0])
    # Relative amplitude limit from the logarithmic derivative.
    amp = np.expm1(10 * (dm + dw))
    # Trapezoidal phase relative to the midpoint. All phases share a common
    # rotation there, which cannot affect spectral power.
    c = 1 / (2 * n * np.tan(np.pi / (2 * n)))
    t = np.arange(n + 1) / n
    ph = (
        2
        * np.pi
        * b
        * (dm[:, None] * np.abs(t - 0.5) + c * dw[:, None] * (1 - np.sin(np.pi * t)))
    )
    rms = np.sqrt(np.sum(ph**2 * area, axis=1) / np.sum(area, axis=1))
    bound = np.sqrt(2) * (amp + rms)
    return margin, bound


def exclude(Q, b, mid=True, n=N):
    """Finite cover with a positive residual in every leaf. Bounds hold
    independently of how the grid was chosen or how the boxes are subdivided.
    """
    assert 0 < Q < 0.21
    initial = [0, Q, 0.5, 0.5] if mid else [0, Q, 0.0, 1.0]
    todo = np.array([initial], float)
    leaves = 0
    worst = math.inf
    tested = 0
    for depth in range(50):
        if not len(todo):
            return dict(
                n=n,
                maxQ=Q,
                midpoint=mid,
                span=b,
                leaves=leaves,
                nodes=tested,
                depth=depth,
                minResidual=worst,
                otherLimit=outside(Q, b, n),
            )
        fresh = []
        for i in range(0, len(todo), 128):
            stack = todo[i : i + 128]
            q, fraction = stack[:, :2], stack[:, 2:]
            gap, bound = compare_boxes(q, fraction, b, n)
            tested += len(gap)
            if np.min(gap) <= 0:
                raise ValueError(
                    (b, Q, mid, "Counterexample", stack[gap.argmin()], np.min(gap))
                )
            ok = (gap - bound) > 1e-7
            if np.any(ok):
                worst = min(worst, np.min((gap - bound)[ok]))
                leaves += int(ok.sum())
            if ok.all():
                continue
            choose_q = (q[:, 1] - q[:, 0]) * (1 + fraction[:, 1]) >= (
                fraction[:, 1] - fraction[:, 0]
            ) * q[:, 1]
            idx = np.where(choose_q[~ok], 0, 2)
            a = stack[~ok].copy()
            d = a.copy()
            k = np.arange(len(a))
            val = (a[k, idx] + a[k, idx + 1]) * 0.5
            a[k, idx + 1] = val
            d[k, idx] = val
            fresh.extend([a, d])
        todo = np.vstack(fresh) if fresh else np.zeros((0, 4))
    raise ValueError("Insufficient precision")


# Fig 5, Maeda and Laprie (2013), zero-based row numbers in the PDF's
# 309 x 283 figure. VT mean, lip mean, lowest VT, highest lip. See DENTAL.md.
PLOT = {
    "i": (53, 128.5, 69, 123),
    "e": (58.5, 131, 67.5, 126),
    "a": (60, 131, 71, 125.5),
    "o": (48, 124.5, 60, 121),
    "u": (32, 119, 46, 115),
    "y": (45, 125, 56.5, 118),
    "all": (53, 128, 71, 115),
}


def digitized():
    def VT(pos):
        return 19 - (pos - 10.5) * 4 / (76 - 10.5)

    def lip(pos):
        return 3 - (pos - 101) * 4 / (166.5 - 101)

    # An error of +/- 1.5 rows allowed separately for every read-off including
    # the scale anchors. Max value when both anchors shift down, point up.
    def range_q(v, lipline):
        return [lip(lipline + 3) / VT(v - 3), lip(lipline - 3) / VT(v + 3)]

    result = {}
    for key, (v, lipline, v_max, l_min) in PLOT.items():
        q = lip(lipline) / VT(v)
        result[key] = dict(
            vt=VT(v),
            lip=lip(lipline),
            q=q,
            qRange=range_q(v, lipline),
            upperSeparateExtrema=range_q(v_max, l_min)[1],
            bounds=forward(q),
        )
    assert abs(result["all"]["vt"] - 16.4) < 0.02
    return result


def cells(q, f=0.5):
    """Extend the ordinal model only by changing its anterior scale.
    Keep three equal posterior steps as a sensitivity. Coincidences merge.
    """
    step = (1 - q) / 3
    sites = np.array([0.0, f * q, step, 2 * step, 1 - q, 2 * step, step])
    x = np.unique(np.r_[sites, q])
    centers = x[np.r_[True, np.diff(x) > 1e-10]]
    i = np.argmin(abs(centers - sites[:, None]), axis=1)
    left = np.r_[
        centers[0] - 0.5 * (centers[1] - centers[0]), 0.5 * (centers[1:] + centers[:-1])
    ]
    right = np.r_[left[1:], centers[-1] + 0.5 * (centers[-1] - centers[-2])]
    return EPS + SCALE * np.clip(np.array([left[i], right[i]]), 0, 1)


TARGETS = np.array([0, 1, 2, 3, 4, 5, 5])


def control(q, f, b):
    lo, hi = cells(q, f)
    h, a = local(lo, hi)
    result = classify(carrier(h, a, b), GUIDE)
    assert np.array_equal(result["share"][[2, 3]], result["share"][[6, 5]])
    hit = (result["region"] == TARGETS) & result["ok"]
    return dict(
        q=q,
        labialFraction=f,
        span=b,
        hit=hit,
        lowerFive=hit[:5].all(),
        shares=result["share"][np.arange(len(TARGETS)), TARGETS],
        peaks=result["top"],
        regions=result["region"],
        edges=[lo, hi],
    )


def forward(q):
    return [
        dict(
            span=b,
            L=metrics(*interval(q, L=True), b, 0),
            V=metrics(*interval(q), b),
            endpointChecks=[control(q, f, b) for f in [0, 0.5, 1]],
        )
        for b in BINS
    ]


def crossing(b, f):
    """Bracket a local 50% crossing. No assertion of monotonicity."""
    lo, hi = (0.13, 0.16) if f == 0.5 else (0.088, 0.12)

    def mass(q):
        return metrics(*interval(q, f), b)["share"]

    assert mass(lo) < 0.5 < mass(hi)
    for _ in range(26):
        center = 0.5 * (lo + hi)
        if mass(center) > 0.5:
            hi = center
        else:
            lo = center
    return dict(span=b, fraction=f, bracket=[lo, hi], share=[mass(lo), mass(hi)])


def anatomy():
    out = {}
    for group, (lip, vt, horizontal) in SCALES.items():
        q = lip / vt
        out[group] = dict(
            lip=lip,
            vt=vt,
            vtH=horizontal,
            q=q,
            extraMMto13=10 * (0.13 * vt - lip),
            qShort=lip / horizontal,
            whole=forward(q),
            short=forward(lip / horizontal),
        )
    return out


def contact():
    out = {}
    for label, pair in EPG.items():
        x, length, count = np.array(pair).T
        center = x + 0.5 * (length - 2)
        out[label] = dict(
            anterior=x, midpoint=center, posterior=x + length - 2, count=count
        )
    assert all(
        out["a"][k][0] >= out["a"][k][1] for k in ("anterior", "midpoint", "posterior")
    )
    return out


# Calhoun et al. (1992), Table II, upper/lower lip and midpalate.
# All age groups and the youngest group as a sensitivity. Independent grating
# test (PMID 7991127) uses tongue in place of the midpalate.
SENSORY = {
    "unit": 1.0,
    "upperPooled": 4.3 / 2.9,
    "lowerPooled": 4.3 / 3.6,
    "upper20to34": 3.6 / 2.1,
    "lower20to34": 3.6 / 2.8,
    "grating": 0.58 / 0.51,
}


def sensory(physical_q):
    # Exploratory rescaling. No body target enters the forward path.
    out = {}
    for label, q in physical_q.items():
        values = {}
        for scale, factor in SENSORY.items():
            equivalent = q * factor / (1 - q + q * factor)
            attempts = [control(equivalent, 0.5, b) for b in BINS]
            values[scale] = dict(
                equivalent=equivalent,
                factor=factor,
                five=[a["lowerFive"] for a in attempts],
                hits=[a["hit"] for a in attempts],
                vShare=[a["shares"][1] for a in attempts],
            )
        out[label] = dict(
            q=q, to13=(0.13 / 0.87) * (1 - q) / q, to25=(1 - q) / (3 * q), scales=values
        )
    return out


def verify_rules(source):
    """Check the exact Local transform against the TypeScript instrument."""
    assert np.isclose(thresholds(GUIDE)[:2], [0.09, 0.25], atol=1e-14, rtol=0).all()
    assert source["dynamics"][0] == {"mode": "local", "clock": "cosine", "common": 0}
    lo, hi = cells(0.25)
    power = carrier(*local(lo, hi), 256)
    errors = [verify(p, z[2]) for p, z in zip(power, source["checks"], strict=True)]
    for b in BINS:
        assert control(0.25, 0.5, b)["lowerFive"]
        assert outside(0.20, b) < 0.5
        for u in [0.073, 0.087, 0.139, 0.25]:
            for f in [0.2, 0.5, 0.9]:
                x = cells(u, f)
                assert np.allclose(x[:, :2].T, [interval(u, f, True), interval(u, f)])
    return np.max(errors, axis=0)


def numerical_checks():
    # Direct DFT against the closed form of the phase sum for h=m-w*cos(pi*t).
    # Also verify the norm bound in relatively small parameter boxes.
    rng = np.random.default_rng(4273)
    NTEST = 72
    t = np.arange(N) / N
    U = rng.uniform(0, 0.199, (NTEST, 1))
    V = rng.uniform(0, 0.999, (NTEST, 1))
    q = np.column_stack([U, U + 0.001])
    f = np.column_stack([V, V + 0.001])
    result = []
    for b in BINS:
        mid, bound = compare_boxes(q, f, b)
        low = []
        for i in [0, 1]:
            for j in [0, 1]:
                lo, hi = interval(q[:, i], f[:, j])
                h, area = local(lo, hi)
                Z = carrier(h, area, b)
                spec = regions(np.arange(b + 1) / b, GUIDE)
                diff = np.sqrt(Z[:, spec != 1].sum(1)) - np.sqrt(Z[:, spec == 1].sum(1))
                x = local(*interval(q.mean(1), f.mean(1)))[1][:, :N].mean(axis=1)
                low.append(diff / np.sqrt(x) - mid + bound)
        worst = np.min(low)
        assert worst > 0
        m = (hi + lo) * 0.5
        w = (hi - lo) * 0.5
        c = 1 / (2 * N * np.tan(np.pi / (2 * N)))
        phase = 2 * np.pi * b * (m[:, None] * t - w[:, None] * c * np.sin(np.pi * t))
        basis = np.exp(-2j * np.pi * t[:, None] * np.arange(b + 1)[None, :])
        raw = np.sqrt(area[:, :N]) * np.exp(1j * phase)
        error = np.max(abs(abs(raw @ basis / N) ** 2 - Z))
        assert error < 1e-10
        result.append(dict(span=b, smallestGap=worst, DFTerror=error))
    return result


def merger_check(q, retroflex=0.28, palatal=0.35):
    """Adversarial counterexample to extending the interior exclusion to the
    exact bilabial merger. Positions chosen AFTER seeing the desired output.
    """
    x = np.array([0, q, retroflex, palatal, 1 - q])
    assert (np.diff(x) > 0).all()
    e = (
        EPS
        + SCALE
        * np.r_[0, 0.5 * (x[1:] + x[:-1]), min(1, x[-1] + 0.5 * (x[-1] - x[-2]))]
    )
    h, area = local(e[:-1], e[1:])
    rows = [classify(carrier(h, area, b), GUIDE) for b in BINS]
    passes = [np.all(z["ok"] & (z["region"] == np.arange(5))) for z in rows]
    assert all(passes)
    return dict(
        sites=x,
        adversarial=True,
        edges=e,
        five=passes,
        shares=[np.diag(z["share"]) for z in rows],
    )


def cohort(observations, people, lip_drop, rng):
    def median(x):
        return np.array([np.median(x[people == p]) for p in np.unique(people)])

    q = median(observations)
    bootstrap = rng.choice(q, (5000, len(q))).mean(axis=1)
    m = np.mean(q)
    result = dict(
        n=len(q),
        trials=len(observations),
        mean=m,
        min=q.min(),
        max=q.max(),
        smallestDrop=median(lip_drop).min(),
        fractionClosing=np.mean(lip_drop > 0),
        interval95=np.quantile(bootstrap, [0.025, 0.975]),
        over13=np.sum(q > 0.13),
        tokensOver13=np.sum(observations > 0.13),
    )
    for b in BINS:
        v = metrics(*interval(q), b)
        dental = metrics(*interval(q, L=True), b, 0)
        result[str(b)] = dict(
            vPass=v["hit"].sum(),
            lPass=dental["hit"].sum(),
            meanV=v["share"].mean(),
            maxV=v["share"].max(),
            meanL=dental["share"].mean(),
            minL=dental["share"].min(),
            meanDwellV=v["area"].mean(),
            sharesAtMeanQ=metrics(*interval(m), b),
        )
    return result


def dynamic():
    from wall_stats import data, calibrate, reslice

    rows = [r for r in data() if len(r["times"])]
    lags = calibrate(rows)[0]
    body = {}
    rng = np.random.default_rng(38557)
    for key in ["recorded", "calibrated"]:
        d = reslice(rows, lags, key)
        x = d["x"].astype(float)
        assert np.isfinite(x).all()
        target = np.isin(d["phone"], ["B", "P", "M"])
        lips = x[:, :, 0, 0]
        diff = lips[:, [0, 8]].mean(axis=1) - lips[:, 3]
        observed = x[:, 3, 1, 1]
        closure = x[np.arange(len(x)), lips[:, 1:6].argmin(axis=1) + 1, 1, 1]
        variants = {
            "bilabials": (target, observed),
            "minimumGap": (target, closure),
            "flanking": (target, x[:, [0, 8], 1, 1].mean(axis=1)),
        }
        for phone in ["P", "B", "M", "F", "V"]:
            variants[phone] = (d["phone"] == phone, observed)
        for k in ["vowel", "repeat"]:
            for v in np.unique(d[k][target]):
                variants[f"{k}{v}"] = (target & (d[k] == v), observed)
        body[key] = {
            k: cohort(obs[mask], d["speaker"][mask], diff[mask], rng)
            for k, (mask, obs) in variants.items()
        }
    return dict(usableRuns=len(rows), clocks=body)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--geometry", action="store_true", help="omit the MRI controls")
    opts = p.parse_args()
    source = inputs()
    global GUIDE
    GUIDE = guides(source)["studio"]
    out = dict(
        typeScriptError=verify_rules(source),
        numerics=numerical_checks(),
        contact=contact(),
        scales=anatomy(),
        figure=digitized(),
        control=forward(0.25),
        outside20=[outside(0.20, b) for b in BINS],
        crossings=[crossing(b, f) for b in BINS for f in [0.5, 1]],
        covers=[
            exclude(q, b, mid, n)
            for n in [N, 4096]
            for q, mid in [(0.13, True), (0.088, False)]
            for b in BINS
        ],
    )
    assert all(e["otherLimit"] < 0.5 and e["minResidual"] > 1e-7 for e in out["covers"])
    print("TS normalized, energy errors", out["typeScriptError"])
    for e in out["covers"]:
        print(e["n"], e["maxQ"], e["span"], e["leaves"], e["minResidual"])
    factors = {
        group + label: out["scales"][group][label]
        for group in ["IV/M", "IV/F"]
        for label in ["q", "qShort"]
    }
    factors.update({"French/" + k: v["q"] for k, v in out["figure"].items()})
    out["adversarialMerger"] = merger_check(factors["IV/Mq"])
    filename = "dental_geometry.json"
    if not opts.geometry:
        out["dynamic"] = dynamic()
        for key, val in out["dynamic"]["clocks"].items():
            p = val["bilabials"]
            factors[key] = p["mean"]
            print(key, p["n"], p["trials"], p["mean"], p["min"], p["max"])
        filename = "dental.json"
    out["sensitivity"] = sensory(factors)
    dump(filename, out)
    print("Saved", filename)


if __name__ == "__main__":
    main()
