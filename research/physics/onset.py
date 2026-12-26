"""Is there an acoustic time for the M split? See ONSET.md. Read existing cache only."""

from collections import defaultdict
import io
import zipfile
import numpy as np
import soundfile as sf
from scipy.stats import rankdata
from acoustic import RATE
from carry import VOWELS as FRENCH
from direct import evaluate, occupied
from rulers import ENDINGS, VOWELS, SYL, TYPES, READERS, edges, features, records
from scoring import CACHE, guides, inputs, dump, thresholds

VIEWS = TYPES
PROBES = SYL[:-1]
METHODS = ["break", "final-m", "ma"]
WINDOWS = [40, 25, 60]
COUNTS = [64, 32, 128]
GATES = [
    (g, mode)
    for g in [-30, -20, -40, 0]
    for mode in (["active", "strongest"] if g else ["active"])
]
CONTROL = [k[:-1] for k in ENDINGS]
FRENCH_END = ["m", "b", "n", "d"]


def frames(x, ms, span, n):
    l, h = np.asarray(span, dtype=float)
    assert h > l
    half = (h - l) / (2 * n)
    return features(x, ms, [l + half, h - half], n)


def split(z):
    """One unknown break at 2..n-2. Ratio of between to total sum of squares."""
    n = len(z)
    t = np.arange(2, n - 1)
    centered = z - z.mean(axis=0)
    before = np.cumsum(centered, axis=0)[t - 1]
    gains = np.sum(before**2, axis=1) * (1 / t + 1 / (n - t))
    i = gains.argmax()
    return int(t[i]), float(gains[i] / max(np.sum(centered**2), 1e-24))


def assigned(z, refs):
    """Negative distance margin = oral. Compare a variable vowel with a common m."""
    vowels, m = refs
    oral = np.min([np.sum((z - v) ** 2, axis=1) for v in vowels], axis=0)
    nasal = np.sum((z - m) ** 2, axis=1)
    # The loss of an all-nasal path plus its prefix correction at each k.
    margin = oral - nasal
    delta = np.r_[0, margin.cumsum()]
    k = int(delta.argmin())
    # Fractional reduction from choosing a transition vs the better constant fit.
    base = min(nasal.sum(), oral.sum())
    gain = (min(delta[0], delta[-1]) - delta[k]) / max(base, 1e-24)
    return k, float(gain)


def check():
    rng = np.random.default_rng(89312)
    for n in COUNTS:
        for k in range(n + 1):
            z = (np.arange(n) >= k).astype(float)[:, None]
            assert assigned(z, ([np.array([0.0])], np.array([1.0])))[0] == k
            if 2 <= k <= n - 2:
                pos, gain = split(z)
                assert pos == k and abs(gain - 1) < 1e-12
        x = rng.normal(size=(n, 4))
        refs = (rng.normal(size=(3, 4)), rng.normal(size=4))
        a, b = assigned(x, refs)
        loss = [
            sum(min(np.linalg.norm(z - v) ** 2 for v in refs[0]) for z in x[:k])
            + sum(np.linalg.norm(z - refs[1]) ** 2 for z in x[k:])
            for k in range(n + 1)
        ]
        assert a == np.argmin(loss)
        np.testing.assert_allclose(
            b, 1 - min(loss) / min(loss[0], loss[-1]), atol=1e-12
        )
        a, b = split(x)

        def sse(u):
            return np.sum((u - u.mean(axis=0)) ** 2)

        loss = [sse(x[:k]) + sse(x[k:]) for k in range(2, n - 1)]
        assert a == 2 + np.argmin(loss)
        np.testing.assert_allclose(b, 1 - min(loss) / sse(x), atol=1e-12)


def references(data, n, view, skip=None):
    def proto(names, start, end):
        return np.median(
            np.stack(
                [
                    vals[view][start * n // 16 : end * n // 16].mean(0)
                    for name in names
                    for vals in data[name]
                ]
            ),
            axis=0,
        )

    oral = [proto([k], 4, 12) for k in VOWELS]
    return [
        (oral, proto([k for k in ENDINGS if k[0] != skip], 11, 15)),
        (oral, proto(["ma"], 1, 5)),
    ]


def fits(z, refs):
    return [split(z), *(assigned(z, r) for r in refs)]


def summarize(u, n):
    val = np.asarray(u)
    k, g = val.T
    mask = (k >= 2) & (k <= n - 2)
    return dict(
        n=len(val),
        usable=mask.sum(),
        allAfter=np.sum(k == 0),
        allBefore=np.sum(k == n),
        last=np.median(1 - k[mask] / n) if mask.any() else None,
        gain=np.median(g),
    )


def controls(test, n):
    """Report spelling contrasts. For the open group a split is a false alarm."""
    pos = np.array([v for k in ENDINGS for v in test[k]])
    neg = np.array([v for k in CONTROL for v in test[k]])
    sign = np.array([v for k in CONTROL for v in test[k + "ṃ"]])
    out = {}
    for name, g in [("m", pos), ("open", neg), ("sign", sign)]:
        out[name] = summarize(g, n)

    def auc(g):
        ranks = rankdata(np.r_[g[:, 1], neg[:, 1]])
        return (ranks[: len(g)].mean() - (len(g) + 1) / 2) / len(neg)

    out["auc"] = [auc(pos), auc(sign)]
    out["balanced"] = [
        (out[k]["usable"] / out[k]["n"] + 1 - out["open"]["usable"] / len(neg)) / 2
        for k in ("m", "sign")
    ]
    return out


def exercises():
    people, _ = records()
    names = [*VOWELS, *ENDINGS, *CONTROL, *(k + "ṃ" for k in CONTROL), "ma", *SYL]
    clips = {k: people["aruna"][k] for k in names}
    clips["dutta"] = people["dutta"]["oṃ"]
    assert len(clips["oṃ"]) == len(clips["dutta"]) == 1
    crossfit = [*ENDINGS, *CONTROL, *(k + "ṃ" for k in CONTROL)]
    checks = [*crossfit, *PROBES, "oṃ", "dutta"]
    rows = []
    french_refs = {}
    for ms in WINDOWS:
        for gate, mode in GATES:
            spans = {
                key: [edges(x, ms, gate)[mode] for x in signals]
                for key, signals in clips.items()
            }
            for n in COUNTS:
                data = {
                    k: [frames(x, ms, s, n) for x, s in zip(clips[k], ss)]
                    for k, ss in spans.items()
                }
                for view in VIEWS:
                    ref = {
                        k: references(data, n, view, k)
                        for k in [None, *[name[0] for name in ENDINGS]]
                    }
                    if (gate, mode) == (-30, "active"):
                        french_refs[ms, n, view] = ref[None]
                    fits_by_key = {
                        k: [
                            fits(z[view], ref[k[0]] if k in crossfit else ref[None])
                            for z in data[k]
                        ]
                        for k in checks
                    }
                    for j, method in enumerate(METHODS):
                        test = {
                            k: [f[j] for f in vals] for k, vals in fits_by_key.items()
                        }
                        om = {}
                        for source, key in zip(READERS, ["oṃ", "dutta"]):
                            pos, gain = test[key][0]
                            span = spans[key][0] * 1000 / RATE
                            om[source] = dict(
                                steps=pos,
                                span=span,
                                time=span[0] + pos / n * np.ptp(span),
                                gain=gain,
                            )
                        rows.append(
                            dict(
                                ms=ms,
                                gate=gate,
                                mode=mode,
                                n=n,
                                view=view,
                                method=method,
                                om=om,
                                control=controls(test, n),
                                short=[summarize(test[name], n) for name in PROBES],
                            )
                        )
    return rows, french_refs


def french_segments():
    """Use the supplied boundaries for extraction only. The inner label is scored later."""
    with zipfile.ZipFile(CACHE / "PB2007.zip") as archive:
        for idx, name in enumerate(sorted(archive.namelist())):
            if not name.endswith(".lab"):
                continue
            labels = [
                (int(a) * 1e-7, int(b) * 1e-7, p)
                for a, b, p in (
                    line.split()
                    for line in archive.read(name).decode().splitlines()
                    if line.strip()
                )
            ]
            wanted = []
            for (a, b, v), (d, e, m) in zip(labels, labels[1:]):
                if v in FRENCH and m in FRENCH_END:
                    assert b == d and a < b < e
                    wanted.append((a, b, e, v, m))
            if not wanted:
                continue
            path = name.replace("_lab/", "_wav16/").replace(".lab", ".wav")
            x, sr = sf.read(io.BytesIO(archive.read(path)), always_2d=True)
            assert sr == RATE
            x = x.mean(axis=1)
            path = name.replace("_lab/", "_seq/").replace(".lab", ".seq")
            llx, ulx, llz, ulz = np.loadtxt(
                io.BytesIO(archive.read(path)),
                skiprows=1,
                usecols=[5, 6, 11, 12],
                comments=None,
            ).T
            raw = np.hypot(llx - ulx, llz - ulz)
            times = np.arange(len(raw)) / 100
            for a, b, e, v, m in wanted:
                assert a >= 0 and e <= len(x) / RATE
                # Samples falling off the EMA trace get no movement estimate.
                sensor = (times, raw) if e <= times[-1] else None
                yield idx, v, m, x, np.array([a, e]), (b - a) / (e - a), sensor


def timing(rows, bootstrap=False):
    a = np.asarray(rows)
    record, _, span, cut, pred, gain, direction = a.T
    ok = np.isfinite(pred)
    base = np.abs(cut - 0.5) * span
    out = dict(
        n=len(a),
        files=len(np.unique(record)),
        spanMs=np.median(span),
        usable=ok.sum(),
        midpointAll=np.median(base),
        closure=np.sum(direction[ok] > 0) if np.isfinite(direction[ok]).any() else None,
        gain=np.median(gain[ok]) if ok.any() else None,
    )
    if not ok.any():
        return out
    err = (pred[ok] - cut[ok]) * span[ok]
    improvement = base[ok] - np.abs(err)
    out.update(
        medianBiasMs=np.median(err),
        medianAbsMs=np.median(np.abs(err)),
        medianAbsFraction=np.median(np.abs(pred[ok] - cut[ok])),
        within20ms=np.sum(np.abs(err) <= 20),
        midpointMatched=np.median(base[ok]),
        improvementMs=improvement.mean(),
    )
    if bootstrap:
        uu, j = np.unique(record[ok], return_inverse=True)
        num = np.bincount(j, weights=improvement)
        den = np.bincount(j)
        ids = np.random.default_rng(60007).integers(0, len(uu), size=(10000, len(uu)))
        simulated = num[ids].sum(axis=1) / den[ids].sum(axis=1)
        out["interval95"] = np.quantile(simulated, [0.025, 0.975])
    return out


def french(refs):
    comparisons = defaultdict(list)
    for idx, v, m, x, span, truth, sensor in french_segments():
        for n in COUNTS:
            common = [idx, int(v in {"o", "o^"}), np.ptp(span) * 1000, truth]

            def record(key, pos, gain, direction=np.nan):
                pred = pos / n if 2 <= pos <= n - 2 else np.nan
                comparisons[key].append([*common, pred, gain, direction])

            key = (m, None, n, None, "lips")
            if sensor is not None:
                u = np.interp(
                    span[0] + np.ptp(span) * (np.arange(n) + 0.5) / n, *sensor
                )
                pos, gain = split(u[:, None])
                record(key, pos, gain, u[:pos].mean() - u[pos:].mean())
            else:
                record(key, 0, 0)
            for ms in WINDOWS:
                z = frames(x, ms, span * RATE, n)
                for view in VIEWS:
                    for method, (pos, gain) in zip(
                        METHODS, fits(z[view], refs[ms, n, view])
                    ):
                        record((m, ms, n, view, method), pos, gain)
    out = []
    for (m, ms, n, view, method), rows in comparisons.items():
        main = n == 64 and ms in (None, 40) and view in (None, "logMel")
        out.append(
            dict(
                phone=m,
                ms=ms,
                n=n,
                view=view,
                method=method,
                all=timing(rows, main),
                o=timing([r for r in rows if r[1]], main),
            )
        )
    return out


def consequences(rows):
    """Evaluate only after fitting all splits. No Studio reference controls the fit."""
    guide = guides(inputs())["studio"]
    full = np.array([[0.0, 1.0]])
    left, right = thresholds(guide)[-2:]
    bounds = np.arccos(1 - 4 * np.array([1 - right, right - left])) / np.pi
    tab = {}
    for row in rows:
        n = row["n"]
        for sound in row["om"].values():
            k = sound["steps"]
            if not 2 <= k <= n - 2:
                continue
            t = k / n
            if t not in tab:
                area = occupied(full, t, guide)[0, -2:]
                assert (area[0] > 0.5) == (bounds[0] < 1 - t < bounds[1])
                power, major, hit, _, top = evaluate(full, t, "step", guide)
                tab[t] = dict(
                    last=1 - t,
                    area=area,
                    power=power[0],
                    major=major[0],
                    distinct=hit[0],
                    peak=top[0],
                )
            sound.update(tab[t])
    return bounds


def sensitivity(rows):
    out = []
    for method in METHODS:
        for source in READERS:
            sel = [r for r in rows if r["method"] == method]
            selected = [r["om"][source] for r in sel]
            ok = [z for z in selected if "last" in z]

            def extent(key):
                if ok:
                    s = np.stack([z[key] for z in ok])
                    return np.stack([s.min(0), np.median(s, axis=0), s.max(0)])

            out.append(
                dict(
                    method=method,
                    source=source,
                    n=len(sel),
                    usable=len(ok),
                    allAfter=sum(z["steps"] == 0 for z in selected),
                    allBefore=sum(r["n"] == z["steps"] for r, z in zip(sel, selected)),
                    last=extent("last"),
                    time=extent("time"),
                    power=extent("power"),
                    majorArea=sum(z["area"][0] > 0.5 for z in ok),
                    majorPower=sum((z["major"] for z in ok), np.zeros(2, int)),
                    distinct=sum((z["distinct"] for z in ok), np.zeros(2, int)),
                )
            )
    return out


def unit(z):
    size = np.linalg.norm(z, axis=-1, keepdims=True)
    assert np.all(size > 1e-12)
    return z / size


def movement(z):
    k, gain = split(z)
    return unit(z[k:].mean(axis=0) - z[:k].mean(axis=0)), k, gain


def transfer():
    """Signed changes in log spectra cancel a constant additive channel response."""
    ids = []
    labels = []
    changes = []
    for idx, _, phone, x, span, _, _ in french_segments():
        z = frames(x, 40, span * RATE, 64)["logMel"]
        delta, _, _ = movement(z)
        ids.append(idx)
        labels.append(FRENCH_END.index(phone))
        changes.append(delta)
    ids, labels, changes = map(np.asarray, [ids, labels, changes])

    def ref(skip=-1):
        return unit(
            np.stack([changes[(ids != skip) & (labels == j)].mean(0) for j in range(4)])
        )

    score = np.stack([ref(idx) @ d for idx, d in zip(ids, changes)])
    assert np.isfinite(score).all()
    matrix = np.zeros((4, 4), int)
    np.add.at(matrix, (labels, score.argmax(1)), 1)
    return ref(), dict(
        classes=FRENCH_END,
        confusion=matrix,
        medianScores=np.stack(
            [np.median(score[labels == j], axis=0) for j in range(4)]
        ),
    )


def periodic(x):
    """Window-corrected normalized autocorrelation. This only selects voiced spans."""
    grid = np.arange(0, len(x), RATE // 200)
    n = RATE // 25
    w = np.hanning(n)
    frames = np.pad(x, n // 2)[grid[:, None] + np.arange(n)]
    level = np.abs(frames).max(axis=1) / np.abs(x).max()

    def ac(u):
        p = np.abs(np.fft.rfft(u, 2 * n)) ** 2
        a = np.fft.irfft(p, n=2 * n)
        return a / np.maximum(a[..., 0:1], 1e-24)

    y = w * (frames - frames.mean(1, keepdims=True))
    p = np.sum(y * y, axis=1)
    lags = np.arange(int(np.ceil(RATE / 600)), int(np.floor(RATE / 75)) + 1)
    confidence = np.max(ac(y)[:, lags] / ac(w)[lags], axis=1)
    return grid, level, confidence, p


def strongest(raw, amp, threshold):
    grid, level, confidence, p = raw
    active = (confidence >= threshold) & (level >= amp)
    marks = np.flatnonzero(np.diff(np.r_[False, active, False]))
    runs = [(i, j) for i, j in marks.reshape(-1, 2) if j - i >= 2]
    if not runs:
        return None
    a, b = max(runs, key=lambda t: p[t[0] : t[1]].sum())
    return grid[[a, b - 1]]


def endpoint_bounds(rows):
    """Brow area bounds and timing robustness. Only scores depend on the guide."""
    guide = guides(inputs())["studio"]
    l, r = thresholds(guide)[-2:]
    first = thresholds(guide)[0]
    center = guide[5]
    pairs = np.array([(i, j) for i in range(96) for j in range(i + 5, 101)]) / 100
    a, b = pairs.T
    masks = {
        "all": np.ones_like(a, dtype=bool),
        "wide": (a <= 1 / 3) & (b >= 2 / 3),
        "root": a < first,
        "seven": (a < first) & (b > r),
    }
    limit = np.arccos(1 - 4 * (r - l) / (r - first)) / np.pi

    def observed(subset):
        return {obs["last"] for row in subset for obs in row["om"].values()}

    voice = [row for row in rows if not isinstance(row["gate"], int)]
    assert len(voice) == 9
    default = [
        row
        for row in voice
        if row["gate"] == (0.03, 0.45) or row["gate"] == [0.03, 0.45]
    ]
    assert len(default) == 1
    all_voice = observed(voice)
    sets = {
        "active": observed([row for row in rows if row["gate"] == -30]),
        "voice": observed(default),
        "allVoice": all_voice,
        "oneStep": {d + shift / 64 for d in all_voice for shift in (-1, 0, 1)},
        "withProtocols": all_voice | {1 / 3, 5 / 11, 1 / 2, 2 / 3},
    }
    durations = sorted(set.union(observed(rows), *sets.values()))
    table = []
    res = {}
    for d in durations:
        x = 0.5 - 0.5 * np.cos(np.pi * d)
        lower = r - 2 * (r - l) / x
        exact = 1 - 2 * (1 - center) / x
        area = occupied(pairs, 1 - d, guide)[:, 5]
        # Independent geometric check using only the length of the intersection.
        length = x * (b - a)
        overlap = np.maximum(0, np.minimum(r, b) - np.maximum(l, b - length))
        np.testing.assert_allclose(area, overlap / length, atol=2e-13, rtol=0)
        # Some rational durations land directly on a half-share.
        area[np.abs(area - 0.5) <= 2e-13] = 0.5
        inside = (length > 2 * np.maximum(0, b - r) + 1e-14) & (
            length < 2 * (np.minimum(r, b) - l) - 1e-14
        )
        assert np.array_equal(inside, area > 0.5)
        assert np.all(a[inside] > lower)
        # Endpoint b=1 realizes the smallest a for a specified exact mean.
        np.testing.assert_allclose(1 - (1 - exact) * x / 2, center, rtol=0, atol=1e-13)
        if d >= limit:
            assert not np.any((a <= first) & inside)
        # Tight bound whenever lower is nonnegative. A small positive perturbation
        # at end height r puts a strict majority in Brow, a negative one fails.
        if lower > 1e-5:
            val = occupied(
                np.array([[lower - 1e-5, r], [lower + 1e-5, r]]), 1 - d, guide
            )[:, 5]
            assert val[0] < 0.5 < val[1]
        by_grid = []
        for bins in [128, 256, 384]:
            power, major, distinct, _, _ = evaluate(
                pairs, 1 - d, "step", guide, bins=bins
            )
            assert np.array_equal(major[:, 0], power[:, 0] > 0.5)
            by_grid.append((power[:, 0], distinct[:, 0]))
        entry = dict(last=d, startMustExceed=lower, minimumForExact=exact)
        power, hit = by_grid[1]
        for name, mask in masks.items():
            entry[name] = dict(
                n=mask.sum(),
                areaMajor=inside[mask].sum(),
                powerMajor=(power[mask] > 0.5).sum(),
                distinct=hit[mask].sum(),
                maxArea=area[mask].max(),
                maxPower=power[mask].max(),
            )
        res[d] = dict(
            area=area,
            power=power,
            hit=hit,
            minPower=np.minimum.reduce([p for p, _ in by_grid]),
            stable=np.logical_and.reduce([s for _, s in by_grid]),
        )
        table.append(entry)
    joint = {}
    for name, group in sets.items():
        sample = [res[d] for d in sorted(group)]
        worst = {k: np.minimum.reduce([v[k] for v in sample]) for k in sample[0]}
        entry = dict(timings=sorted(group))
        for key, mask in masks.items():
            entry[key] = dict(
                n=mask.sum(),
                areaMajor=(worst["area"][mask] > 0.5).sum(),
                powerMajor=(worst["power"][mask] > 0.5).sum(),
                distinct=worst["hit"][mask].sum(),
                powerStable=(worst["minPower"][mask] > 0.5).sum(),
                distinctStable=worst["stable"][mask].sum(),
                bestMinArea=worst["area"][mask].max(),
                bestMinPower=worst["power"][mask].max(),
                bestMinPowerStable=worst["minPower"][mask].max(),
            )
            if 0 < entry[key]["distinctStable"] <= 10:
                entry[key]["stablePairs"] = pairs[mask & worst["stable"]]
            assert (
                entry[key]["distinctStable"]
                <= entry[key]["powerStable"]
                <= entry[key]["powerMajor"]
            )
            assert (
                entry[key]["distinctStable"]
                <= entry[key]["distinct"]
                <= entry[key]["powerMajor"]
            )
        joint[name] = entry
    return dict(rootDurationCeiling=limit, rows=table, joint=joint)


def follow():
    ref, results = transfer()
    people, _ = records()
    labels = [*ENDINGS, *CONTROL, *(k + "ṃ" for k in CONTROL), "oṃ"]
    clips = {k: people["aruna"][k] for k in labels}
    clips["dutta"] = people["dutta"]["oṃ"]
    prepared = {k: [periodic(x) for x in clips[k]] for k in clips}
    gates = [-30, -20, 0] + [
        (amp, th) for amp in [0.03, 0.01, 0.1] for th in [0.45, 0.35, 0.55]
    ]
    comparisons = []
    for gate in gates:
        vals = defaultdict(list)
        for k, signals in clips.items():
            for x, obs in zip(signals, prepared[k]):
                loc = (
                    edges(x, 40, gate)["active"]
                    if isinstance(gate, int)
                    else strongest(obs, *gate)
                )
                if loc is None:
                    continue
                grid, _, _, p = obs
                frac = p[(grid >= loc[0]) & (grid <= loc[1])].sum() / p.sum()
                z = frames(x, 40, loc, 64)["logMel"]
                diff, pos, gain = movement(z)
                scores = ref @ diff
                span = loc / RATE * 1000
                vals[k].append(
                    dict(
                        steps=pos,
                        span=span,
                        time=span[0] + pos / 64 * np.ptp(span),
                        gain=gain,
                        captured=frac,
                        scores=scores,
                    )
                )

        def group(keys):
            data = [v for k in keys for v in vals[k]]
            scores = np.stack([v["scores"] for v in data])
            a = dict(
                n=len(data),
                last=np.median([1 - v["steps"] / 64 for v in data]),
                captured=np.median([v["captured"] for v in data]),
                predicted=np.bincount(scores.argmax(axis=1), minlength=4),
                medianScores=np.median(scores, axis=0),
            )
            return a, scores[:, 0]

        m, d1 = group(ENDINGS)
        opened, d0 = group(CONTROL)
        sign, d2 = group([k + "ṃ" for k in CONTROL])

        def auc(d):
            score = d[:, None] - d0
            return ((score > 0) + 0.5 * (score == 0)).mean()

        assert vals["oṃ"] and vals["dutta"]
        comparisons.append(
            dict(
                gate=gate,
                n=64,
                m=m,
                open=opened,
                sign=sign,
                auc=[auc(d1), auc(d2)],
                om=dict(aruna=vals["oṃ"][0], dutta=vals["dutta"][0]),
            )
        )
    consequences(comparisons)
    return dict(
        french=results, exercise=comparisons, endpoints=endpoint_bounds(comparisons)
    )


def main():
    check()
    rows, refs = exercises()
    print(f"Measured {len(rows)} exercise settings. Checking PB2007.")
    trial = french(refs)
    bounds = consequences(rows)
    summary = sensitivity(rows)
    dump(
        "onset.json",
        dict(
            plan="ONSET.md",
            bounds=bounds,
            spellings=PROBES,
            summary=summary,
            exercises=rows,
            french=trial,
            followup=follow(),
        ),
    )
    for s in summary:
        print(
            s["source"],
            s["method"],
            s["usable"],
            s["last"],
            s["majorArea"],
            s["majorPower"],
            s["distinct"],
        )
    print(f"{len(rows)} exercise settings, {len(trial)} external comparisons")


if __name__ == "__main__":
    main()
