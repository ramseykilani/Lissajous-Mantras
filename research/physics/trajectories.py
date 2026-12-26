"""Recover and test time order on the *existing* VibraVox feature cache.

See TRAJECTORIES.md. Only aggregate numbers are exported. All displacements
of a center are integer samples (16 kHz) or explicitly named in milliseconds.
"""

import io
import json
import zipfile
from collections import Counter, defaultdict

import numpy as np
import soundfile as sf

from contacts import SHARDS, WINDOWS, BANDS, measure
from pairs import concatenate
from phones import Mic, FRAME
from replica_stats import combine, VALIDATION
from scoring import CACHE, dump
from timing import CODE


SEQS = "am ma au um mu om mo im an ab ad ap ak al av aj aʁ aʃ".split()
FALL = {"ma", "mu", "mo"}
FRAME_MS = int(round(FRAME * 1000))
assert FRAME_MS == 20
EPS = 1e-4  # dB tolerance for centered float32 data
RATE = 16000


def offsets(timing):
    """Sample shifts relative to the pooled PB2007 correction."""
    pooled = round(timing["correction"] * RATE)
    return {p: round(t * RATE) - pooled for p, t in timing["perCorrection"].items()}


def uncenter(y, shifts, utterances, required):
    """Align differently centered columns to the last, phone-specific column.

    If S_j = X_j - c_j and S_* = X_* - c_* at a coincident window, then
    S_* - S_j = c_j - c_*. Adding that difference to all rows of S_j
    leaves the desired X_j - c_*. There can be many equal-window links.
    Columns must be ordered as the required offsets, then phone-specific.
    """
    z = y.astype(np.float64, copy=True)
    valid = np.zeros(len(shifts), dtype=bool)
    residual = 0
    links = 0
    redundant = np.zeros(len(shifts), dtype=bool)
    assert len(z) == len(shifts) == len(utterances) and z.shape[1] == len(required) + 1
    cuts = np.flatnonzero(np.r_[True, np.diff(utterances) != 0, True])
    assert len(np.unique(utterances)) == len(cuts) - 1
    for a, b in zip(cuts, cuts[1:]):
        sizes = []
        for j, milliseconds in enumerate(required):
            ix = a + np.flatnonzero(shifts[a:b] == milliseconds * 16)
            sizes.append(len(ix))
            if not len(ix):
                continue
            corrections = z[ix, -1] - z[ix, j]
            diff = np.median(corrections, axis=0)
            links += len(ix) - 1
            residual = max(residual, np.max(np.abs(corrections - corrections[0])))
            z[a:b, j] += diff
        valid[a:b] = min(sizes) >= 1
        redundant[a:b] = min(sizes) >= 2
    assert residual < EPS
    z[~valid] = np.nan
    return (
        z,
        valid,
        redundant,
        dict(
            sentences=len(cuts) - 1,
            linked=int(valid[cuts[:-1]].sum()),
            redundant=int(redundant[cuts[:-1]].sum()),
            duplicateChecks=links,
            largestResidualDB=residual,
        ),
    )


def gap_class(trace):
    """Classify 20 or 40 ms gaps from coincident windows, else ≥60 ms.

    trace has shapes (events, early/pooled/late, independent channels...).
    Repeated identical levels in a long silent run could mimic a duplicate.
    Exclude either kind of possible 20 ms collision, even if ambiguous.
    """

    def same(a, b):
        return (np.abs(a - b).reshape(len(a), -1) < EPS).all(axis=1)

    early, pooled, late = trace[:, 0], trace[:, 1], trace[:, 2]
    a = same(pooled[:-1], early[1:])
    b = same(late[:-1], pooled[1:])
    c = same(late[:-1], early[1:])
    return np.select([(a != b) | (b & c), a & b, c], [0, 20, 40], default=60)


def self_test():
    rng = np.random.default_rng(661137)
    trials, n = 128, 22
    for i in range(trials):
        gaps = rng.integers(1, 11, n - 1)
        t = 1 + np.r_[0, gaps.cumsum()]
        shift = rng.choice([-1, 0, 1, 2, -2], n)
        shift[:3] = [-1, 0, 1]
        t += 2
        x = rng.normal(size=(t[-1] + 3, 18)) * 12
        samples = np.stack([x[t - 1], x[t], x[t + 1], x[t + shift]], axis=1)
        noisy = (samples + rng.uniform(-45, 45, (1, 4, 18))).astype("f4")
        if i % 4 == 0:
            shift[shift == -1] = -2
            # Simulate losing anchoring information for every -20 ms event.
            assert not uncenter(noisy, shift * 320, np.zeros(n), [-20, 0, 20])[1].any()
        else:
            rec, ok, _, _ = uncenter(noisy, shift * 320, np.zeros(n), [-20, 0, 20])
            assert ok.all()
            assert np.max(np.abs((rec - rec[0, 0]) - (samples - samples[0, 0]))) < EPS
            assert np.array_equal(gap_class(rec), np.minimum(gaps * 20, 60))
    # Verify the same identities end-to-end through the original contact
    # measurement, including FFT windows, sample rounding and centering.
    t = np.cumsum(np.r_[0.120, 0.020 * rng.integers(1, 10, size=99)])
    shifts = np.tile(np.array([-0.020, 0, 0.020, 0.040]), 25)
    times = t[:, None] + np.column_stack(
        [np.full(100, -0.020), np.zeros(100), np.full(100, 0.020), shifts]
    )
    signals = rng.normal(size=(3, round(RATE * (t[-1] + 0.2))))
    fh, temple, throat = [measure(s, times) for s in signals]
    ratio = np.stack((fh - throat, temple - throat), axis=-1)
    norm = (ratio - np.median(ratio, axis=0)).astype("f4")
    z, ok, red, _ = uncenter(norm, shifts * RATE, np.zeros(100), [-20, 0, 20])
    assert ok.all() and red.all()
    assert np.max(abs((z - z[0, 0]) - (ratio - ratio[0, 0]))) < EPS
    g = gap_class(z)
    assert np.array_equal(g, np.minimum(np.rint(np.diff(t) * 1000), 60))
    return dict(
        validSets=96, gaps=96 * (n - 1), missingLinkSets=32, measuredGaps=len(g)
    )


def adjacent(d):
    """Return reciprocal unique indices, plus exact where available."""
    first = Counter(zip(d["utt"], d["phone"], d["after"]))
    second = Counter(zip(d["utt"], d["prev"], d["phone"]))
    x, y = d["phone"][:-1], d["phone"][1:]
    neighboring = np.diff(d["utt"]) == 0
    both = neighboring & (d["after"][:-1] == y) & (d["prev"][1:] == x)
    unique = np.array(
        [
            i
            for i in np.flatnonzero(both)
            if first[d["utt"][i], x[i], y[i]] == second[d["utt"][i], x[i], y[i]] == 1
        ],
        int,
    )
    info = {"reciprocal": len(unique)}
    if "offset" not in d:
        return unique, info
    exact = np.flatnonzero(neighboring & (np.diff(d["offset"]) == 1))
    assert both[exact].all()
    info.update(exact=len(exact), spurious=len(np.setdiff1d(unique, exact)))
    return exact, info


def phases(d, calibration, initial):
    """Restore broadband time courses and the headset level scale."""
    shifts = np.array([calibration.get(p, 0) for p in d["phone"]])
    d["shift"] = shifts
    if initial:
        raw = d["ratio"][:, [2, 0, 3, 4]]
        times = [-20, 0, 20]
    else:
        raw = d["ratio"].reshape(len(shifts), 2, 1, 3, 2)
        times = [0]
        level, ok, _, _ = uncenter(d["level"], shifts, d["utt"], times)
        d["alignedLevel"] = level
    z, valid, redundant, info = uncenter(raw, shifts, d["utt"], times)
    if initial:
        d["gap"] = gap_class(z)
    else:
        assert np.array_equal(valid, ok)
    d["valid"], d["redundant"] = valid, redundant
    d["aligned"] = sensors(z)
    return info


def sensors(x):
    return np.concatenate([x, (x[..., 0] - x[..., 1])[..., None]], axis=-1)


def summary(ids, metrics, medians=(), ci=False):
    """Mean of participant statistics. Column order follows metric names."""
    unique = np.unique(ids)
    out = dict(tokens=len(ids), speakers=len(unique))
    if not len(ids):
        return out
    mat = np.column_stack(list(metrics.values()))
    assert np.isfinite(mat).all() and len(ids) == len(mat)
    rows = []
    for speaker in unique:
        block = mat[ids == speaker]
        row = np.mean(block, axis=0)
        if len(medians):
            row[list(medians)] = np.median(block[:, list(medians)], axis=0)
        rows.append(row)
    x = np.array(rows)
    out["mean"] = dict(zip(metrics, x.mean(axis=0)))
    if ci and len(x) >= 2:
        idx = np.random.default_rng(33117).integers(0, len(x), (5000, len(x)))
        draws = x[idx].mean(axis=1)
        out["interval"] = dict(
            zip(metrics, np.percentile(draws, [2.5, 97.5], axis=0).T)
        )
    return out


def six(speaker, paths, ci=False):
    """All steps oriented in the stated direction for this pair."""
    if not len(paths):
        return dict(tokens=0, speakers=0)
    d = np.diff(paths, axis=1)
    net = d.sum(axis=1)
    assert np.allclose(net, paths[:, -1] - paths[:, 0])
    variation = np.abs(d).sum(axis=1)
    ratio = np.divide(net, variation, out=np.zeros(len(net)), where=variation > 0)
    assert np.max(np.abs(ratio)) < 1 + 1e-12
    metrics = dict(
        netDB=net,
        stepsDB1=d[:, 0],
        stepsDB2=d[:, 1],
        stepsDB3=d[:, 2],
        stepsDB4=d[:, 3],
        stepsDB5=d[:, 4],
        netPositive=net > 0,
        efficiency=ratio,
        both=(d[:, 1] > 0) & (d[:, 3] > 0),
        inner=(d[:, 1:4] > 0).all(axis=1),
        full=(d > 0).all(axis=1),
        **{"step" + str(j + 1): d[:, j] > 0 for j in range(5)},
    )
    return dict(
        **summary(speaker, metrics, range(6), ci),
        positive=int((net > 0).sum()),
        inner=int(metrics["inner"].sum()),
        full=int(metrics["full"].sum()),
    )


def shoulders(d, ix, seq, window=0):
    """Matched controls retain observed center jumps but resample slopes.

    For each token take independent draws from different utterances than
    the original. Calculate probabilities exactly, integrating over the
    empirical marginal phone distributions for the same participant.
    """
    sign = -1 if seq in FALL else 1
    raw = sign * d["aligned"][:, :3, window, 0, 0]
    first = raw[:, 2] - raw[:, 1]
    second = raw[:, 1] - raw[:, 0]
    a = d["valid"] & (d["phone"] == seq[0]) & (d["after"] != seq[1])
    b = d["valid"] & (d["phone"] == seq[1]) & (d["prev"] != seq[0])
    speakers, rows = [], []
    for k in ix:
        possible = (d["speaker"] == d["speaker"][k]) & (d["utt"] != d["utt"][k])
        x = first[possible & a]
        y = second[possible & b]
        if not len(x) or not len(y):
            continue
        delta = raw[k + 1, 1] - raw[k, 1]
        actual = float((first[k] > 0) and (second[k + 1] > 0))
        inner = actual * (first[k] + second[k + 1] < delta)
        chance = np.mean(x > 0) * np.mean(y > 0)
        iy = np.sort(y[y > 0])
        n = np.searchsorted(iy, delta - x[x > 0], side="left").sum()
        inner_prob = n / (len(x) * len(y))
        assert inner_prob <= chance + 1e-12
        if not rows:
            grid = (x[:, None] > 0) & (y > 0) & (x[:, None] + y < delta)
            assert np.isclose(grid.mean(), inner_prob)
        speakers.append(d["speaker"][k])
        rows.append(
            [actual, chance, actual - chance, inner, inner_prob, inner - inner_prob]
        )
    if not speakers:
        return dict(tokens=0, speakers=0)
    names = [
        "both",
        "nullBoth",
        "differenceBoth",
        "inner",
        "nullInner",
        "differenceInner",
    ]
    return summary(np.array(speakers), dict(zip(names, np.asarray(rows).T)), ci=True)


def flank(ids, levels, shifts):
    """Check each intra-phone slope and pooled endpoints in true time.

    levels shape (tokens, first/second, pooled/per). The cross-phone
    order of the two interior samples can be ambiguous.
    """
    if not len(ids) or (shifts == 0).any():
        return dict(tokens=len(ids), speakers=len(np.unique(ids)), evaluable=False)
    slope = (levels[:, :, 1] - levels[:, :, 0]) * np.sign(shifts)
    d = levels[:, 1, 0] - levels[:, 0, 0]
    inside = np.where(shifts[:, 0] > 0, levels[:, 0, 1], levels[:, 0, 0])
    later = np.where(shifts[:, 1] < 0, levels[:, 1, 1], levels[:, 1, 0])
    both = (slope > 0).all(axis=1)
    triplet = both & (d > 0)
    nominal = both & (later > inside)
    metrics = dict(
        firstDB=slope[:, 0],
        secondDB=slope[:, 1],
        pooledDB=d,
        first=slope[:, 0] > 0,
        second=slope[:, 1] > 0,
        endpoint=d > 0,
        both=both,
        triplet=triplet,
        nominalFour=nominal,
    )
    return dict(
        **summary(ids, metrics, range(3), ci=True),
        positive=int((d > 0).sum()),
        triplet=int(triplet.sum()),
        nominalFour=int(nominal.sum()),
    )


def common(d, ix, sign, cutoff, max_range=None):
    """Average the same active spectral lines over a single pair."""
    slots = ix[:, None] + [0, 1]
    active = (
        (d["relative"][slots] >= -cutoff) & (d["level"][slots, ..., None] >= -35)
    ).all(axis=(1, 2))
    n = active.sum(axis=1)
    use = n > 0
    if max_range is not None:
        # The two timing columns used different maxima. Restore the
        # between-column offset before computing the range in dB.
        use &= d["valid"][ix]
        use &= np.ptp(d["alignedLevel"][slots], axis=(1, 2)) <= max_range
    out = dict(
        supported=int(use.sum()),
        bins=np.percentile(n[use], [0, 50, 100]) if use.any() else [],
    )
    z = d["narrow"][slots[use]]
    w = active[use] / n[use, None]
    levels = np.einsum("nijtq,nt->nijq", z, w)
    obs = sensors(sign * levels)
    for k, label in enumerate("FTB"):
        out[label] = flank(d["speaker"][ix[use]], obs[..., k], d["shift"][slots[use]])
    return out


def analyze(d, calibration, initial):
    info = phases(d, calibration, initial)
    adj, counts = adjacent(d)
    triples = np.intersect1d(adj, adj - 1)
    info.update(
        adjacency=counts,
        triples={
            s: sum(int("".join(d["phone"][i : i + 3]) == s) for i in triples)
            for s in ["aum", "lam", "vam", "ʁam", "jam", "ʃam"]
        },
    )
    result = dict(coverage=info, transitions={})
    if initial:
        result["symmetric"] = symmetric(d, adj)
    for seq in SEQS:
        sign = -1 if seq in FALL else 1
        ids = adj[(d["phone"][adj] == seq[0]) & (d["phone"][adj + 1] == seq[1])]
        linked = ids[d["valid"][ids]]
        r = dict(count=len(ids), linked=len(linked), direction=sign, flank={})
        result["transitions"][seq] = r
        sets = {"linked": linked}
        if initial:
            r["gaps"] = {
                str(n): int((d["gap"][linked] == n).sum()) for n in [0, 20, 40, 60]
            }
            long = linked[d["gap"][linked] >= 60]
            sets["separated"] = long
            r["curves"] = {}
            r["controls"] = {}
            slots = long[:, None] + [0, 1]
            z = sign * d["aligned"][slots, :3]
            for w, length in enumerate(WINDOWS):
                label = str(length)
                r["controls"][label] = shoulders(d, long, seq, w)
                for b, (low, high) in enumerate(BANDS):
                    for j, sensor in enumerate("FTB"):
                        key = f"{sensor}{length}_{low}-{high}"
                        x = z[..., w, b, j].reshape(-1, 6)
                        r["curves"][key] = six(
                            d["speaker"][long], x, ci=(b == 0 and j == 0)
                        )
                        if b == 0 and j == 0:
                            many = d["redundant"][long]
                            r["curves"][key + "_redundant"] = six(
                                d["speaker"][long[many]], x[many]
                            )
        else:
            r["common"] = {
                label: common(d, ids, sign, cutoff, width)
                for label, cutoff, width in [
                    ("nominal", 20, None),
                    ("strict", 10, None),
                    ("loose", 30, None),
                    ("level", 20, 5),
                ]
            }
        for field, selected in sets.items():
            slots = selected[:, None] + [0, 1]
            z = sign * d["aligned"][slots][:, :, [1 if initial else 0, -1], 0, 0]
            r["flank"][field] = {
                sensor: flank(d["speaker"][selected], z[..., j], d["shift"][slots])
                for j, sensor in enumerate("FTB")
            }
    return result


def symmetric(d, adj):
    """A(0,+20 ms), M(-20 ms,0) in whichever order they were spoken."""
    result = {}
    for win, width in enumerate(WINDOWS):
        blocks = {}
        rows = {}
        for seq in ["am", "ma"]:
            mask = (
                (d["phone"][adj] == seq[0])
                & (d["phone"][adj + 1] == seq[1])
                & d["valid"][adj]
                & (d["gap"][adj] >= (60 if seq == "am" else 20))
            )
            ix = adj[mask]
            a = ix + seq.index("a")
            m = ix + seq.index("m")
            samples = d["aligned"][:, :, win, 0, 0]
            x = samples[a, 2] - samples[a, 1]
            y = samples[m, 1] - samples[m, 0]
            difference = samples[m, 0] - samples[a, 2]
            if seq == "am":
                path = np.column_stack((samples[a, 1:3], samples[m, :2]))
            else:
                path = -np.column_stack((samples[m, :2], samples[a, 1:3]))
            strict = (np.diff(path, axis=1) > 0).all(axis=1)
            ids = d["speaker"][ix]
            rows[seq] = {
                sp: np.median(np.column_stack([x, y, difference])[ids == sp], axis=0)
                for sp in np.unique(ids)
            }
            blocks[seq] = dict(
                **summary(
                    ids,
                    dict(aDB=x, mDB=y, mMinusA=difference, ordered=strict),
                    range(3),
                    ci=True,
                ),
                ordered=int(strict.sum()),
            )
        speakers = sorted(set(rows["am"]) & set(rows["ma"]))
        matrix = np.array([rows["am"][s] - rows["ma"][s] for s in speakers])
        blocks["amMinusMa"] = summary(
            np.arange(len(speakers)),
            dict(zip(["aDB", "mDB", "mMinusA"], matrix.T)),
            ci=True,
        )
        result[str(width)] = blocks
    return result


def lip_distance(data, name):
    path = name.replace("_lab/", "_seq/").replace(".lab", ".seq")
    pos = np.loadtxt(
        io.BytesIO(data.read(path)), skiprows=1, usecols=range(1, 13), comments=None
    )
    return np.hypot(pos[:, 4] - pos[:, 5], pos[:, 10] - pos[:, 11])


def dense_lips(data, name, labels, group, dense):
    """Keep actual 100 Hz samples between linearly interpolated endpoints."""
    distance = lip_distance(data, name)
    clock = np.arange(len(distance)) / 100
    for (a, b, u), (c, d, v) in zip(labels, labels[1:]):
        if abs(b - c) > 1e-9 or u not in {"a", "o", "u"} or v not in {"m", "b", "p"}:
            continue
        for shift in [-10, 0, 10]:
            start, end = (a + b) / 2 + shift / 1000, (c + d) / 2 + shift / 1000
            if start < 0 or end > clock[-1]:
                continue
            left, right = np.interp([start, end], clock, distance)
            ix = (clock > start + 1e-9) & (clock < end - 1e-9)
            t = (clock[ix] - start) / (end - start)
            if not len(t) or abs(right - left) < 1e-12:
                continue
            z = (distance[ix] - left) / (right - left)
            predictions = [
                clock[ix] >= b + shift / 1000 - 1e-9,
                t,
                0.5 - 0.5 * np.cos(np.pi * t),
            ]
            steps = np.arange(len(z)) >= np.arange(len(z) + 1)[:, None]
            rmse = np.mean((np.asarray(predictions) - z) ** 2, axis=1) ** 0.5
            best = np.sqrt(np.min(np.mean((steps - z) ** 2, axis=1)))
            assert best <= rmse[0] + 1e-12
            dense[group + "_" + u + v + "_" + str(shift)].append(
                [
                    right < left,
                    np.all(np.diff(np.r_[0, z, 1]) >= -1e-9),
                    len(z),
                    *rmse,
                    best,
                ]
            )


def lip_summary(dense):
    out = {}
    for key, data in sorted(dense.items()):
        z = np.array(data)
        better = z[:, 5, None] < z[:, [3, 4, 6]]
        out[key] = dict(
            n=len(z),
            closing=int(z[:, 0].sum()),
            monotone=int(z[:, 1].sum()),
            medianInterior=np.median(z[:, 2]),
            medianRMSE=np.median(z[:, 3:], axis=0),
            smoother=better.sum(axis=0),
        )
    return out


def traces(data, name, labels, sequence, test):
    """Sample known positive controls and observed lip motion at CTC times."""
    closure = -lip_distance(data, name)
    clock = np.arange(len(closure)) / 100
    kernel = np.hanning(320) ** 2
    kernel /= kernel.sum()
    for i, (x, p, _) in sequence.items():
        if i + 1 not in sequence:
            continue
        y, r, _ = sequence[i + 1]
        if abs(labels[i][1] - labels[i + 1][0]) > 1e-9 or r - p < 0.060 - 1e-9:
            continue
        a = sum(labels[i][:2]) / 2
        b = sum(labels[i + 1][:2]) / 2
        boundary = labels[i][1]
        centers = (np.array([p, r])[:, None] + [-0.020, 0, 0.020]).ravel()
        t = np.r_[centers, a, b][:, None] + np.arange(-160, 160) / RATE
        if t.min() < 0 or t.max() > clock[-1]:
            continue
        phase = np.clip((t - a) / (b - a), 0, 1)
        h = 0.5 - 0.5 * np.cos(np.pi * phase)
        values = np.stack([h, t >= boundary, np.interp(t, clock, closure)]) @ kernel
        for label in ["all", x + y]:
            test[label].append((1000 * (r - p), values))


def timing_effect(test):
    out = {}
    for label in ["all", "am", "ab", "ap"]:
        if not test[label]:
            continue
        ms, values = zip(*test[label])
        r = dict(
            tokens=len(ms), gapMs=np.rint(np.percentile(ms, [0, 50, 100])).astype(int)
        )
        for k, key in enumerate(["smooth", "step", "lips"]):
            x = np.stack(values)[:, k]
            diff = np.diff(x[:, :6], axis=1)
            delta = x[:, 5] - x[:, 0]
            middle = x[:, 3] - x[:, 2]
            if k < 2:
                assert (diff >= -1e-10).all()
            if key == "lips" and label == "all":
                continue
            denom = x[:, 7] - x[:, 6]
            r[key] = dict(
                positive=int((delta > 1e-9).sum()),
                central=int((middle > 1e-9).sum()),
                inner=int((diff[:, 1:4] > 1e-9).all(axis=1).sum()),
                full=int((diff > 1e-9).all(axis=1).sum()),
                net=delta.sum() / denom.sum() if k == 2 else delta.mean(),
                middle=middle.sum() / denom.sum() if k == 2 else middle.mean(),
                midpointPositive=int((denom > 1e-9).sum()),
            )
        out[label] = r
    return out


def annotated(timing):
    """Manual-label audit on the evaluation half in timing.py."""
    if not (CACHE / "speech_model" / "model.safetensors").exists():
        raise FileNotFoundError("Run timing.py first to cache the frozen French model")
    mic = Mic()
    accepted = 0
    tested = 0
    test = defaultdict(list)
    dense = defaultdict(list)
    records = defaultdict(list)
    pairs = defaultdict(list)
    with zipfile.ZipFile(CACHE / "PB2007.zip") as data:
        for name in sorted(data.namelist()):
            if not name.endswith(".lab"):
                continue
            raw = [
                s.split() for s in data.read(name).decode().splitlines() if s.strip()
            ]
            labels = [
                (int(a) / 1e7, int(b) / 1e7, c)
                for a, b, c in raw
                if not c.startswith("_")
            ]
            if len(labels) == 3 and labels[0][2] == labels[-1][2]:
                dense_lips(data, name, labels, "isolated", dense)
            if len(labels) < 7:
                continue
            text = "".join(CODE[c] for _, _, c in labels)
            path = name.replace("_lab/", "_wav16/").replace(".lab", ".wav")
            signal, fs = sf.read(io.BytesIO(data.read(path)), always_2d=True)
            assert fs == RATE
            events = mic.align(mic.infer(signal.mean(axis=1)), text)
            if not events:
                continue
            accepted += 1
            if accepted % 2:
                continue
            j = 0
            sequence = {}
            dense_lips(data, name, labels, "connected", dense)
            for pos, (a, b, lab) in enumerate(labels):
                phone, t, ok, _ = events[j]
                j += len(CODE[lab])
                if lab == "h" or len(CODE[lab]) != 1 or not ok:
                    continue
                tested += 1
                p = t + timing["correction"]
                q = t + timing["perCorrection"].get(phone, timing["correction"])
                sequence[pos] = phone, p, q
                centers = np.array([p - 0.020, p, p + 0.020, q])
                margin = np.minimum(centers - a, b - centers) + 1e-9
                for label in ["all", phone]:
                    records[label].append(margin)
            traces(data, name, labels, sequence, test)
            for i, (x, p, q) in sequence.items():
                if i + 1 not in sequence:
                    continue
                if abs(labels[i][1] - labels[i + 1][0]) > 1e-9:
                    continue
                y, r, s = sequence[i + 1]
                gap = int(round(1000 * (r - p)))
                assert gap >= 20 and gap % 20 == 0
                for label in ["all", x + y]:
                    pairs[label].append((gap, min(r, s) - max(p, q)))
    assert tested == timing["adjusted"]["n"] and accepted == timing["items"]
    all_records = np.array(records["all"])
    assert np.isclose(np.mean(all_records[:, 1] >= 0), timing["adjusted"]["inLabel"])
    assert np.isclose(np.mean(all_records[:, 3] >= 0), timing["perPhone"]["inLabel"])
    out = dict(
        tokens=tested,
        windows={},
        gaps={},
        sampling=timing_effect(test),
        dense=lip_summary(dense),
    )
    for label in ["all", "a", "u", "m", "o", "i", "n", "d", "b"]:
        x = np.array(records[label])
        if len(x):
            out["windows"][label] = dict(
                n=len(x),
                center=(x >= 0).sum(axis=0),
                all20=(x >= 0.010).sum(axis=0),
                all40=(x >= 0.020).sum(axis=0),
                allThree20=(x[:, :3] >= 0.010).all(axis=1).sum(),
            )
    for label in ["all", *SEQS]:
        x = np.array(pairs[label])
        if len(x):
            out["gaps"][label] = dict(
                n=len(x),
                short=(x[:, 0] < 60).sum(),
                crossed=(x[:, 1] <= 1e-9).sum(),
                overlap40=(x[:, 1] < 0.04 - 1e-9).sum(),
            )
    return out


def run():
    timing = json.loads((CACHE / "speech_timing.json").read_text(encoding="utf8"))
    calibration = offsets(timing)
    a = concatenate(SHARDS)
    a["phone"] = a.pop("phoneme")
    b = combine(VALIDATION)
    assert not set(a["speaker"]) & set(b["speaker"])
    result = dict(
        synthetic=self_test(),
        initial=analyze(a, calibration, True),
        validation=analyze(b, calibration, False),
        annotated=annotated(timing),
    )
    dump("trajectories.json", result)
    for name in ["initial", "validation"]:
        z = result[name]
        print(name, z["coverage"])
        for seq in ["am", "ma", "au", "um", "im", "an", "ab", "ad"]:
            r = z["transitions"][seq]
            print(seq, r["count"], "linked", r["linked"], r.get("gaps"))
    print("Sampling checks", result["annotated"]["sampling"])


if __name__ == "__main__":
    run()
