"""Cross-speaker onset signatures at matched C-V-X anchors. See KINETIC.md."""

from collections import Counter, defaultdict
from itertools import combinations
import numpy as np
from scoring import CACHE, dump

CONSONANTS = "ptkbdɡfsvzʃʒlmnjwʁɲŋ"
VOWELS = "aeiouyœɛøɔə"
VOICED = "bdɡvzʒlmnjwʁɲŋ"
SHARDS = {"test": [0, 1, 2, 27, 28, 29], "validation": [0, 1, 2, 21, 22, 23]}
N_DRAW = 5000
SEED = 20261226
NAMES = [
    "initial",
    "vowel",
    "ending",
    "vowelMinusInitial",
    "endingMinusInitial",
    "endingMinusVowel",
    "endingMinusHalfInitial",
]


def load(name):
    """Only read cached event summaries. The test utterance IDs restart in each shard."""
    test = name == "test"
    folder = CACHE / ("sensors-v1" if test else "replication-v1")
    data = defaultdict(list)
    for shard in SHARDS[name]:
        with np.load(folder / f"{name}-{shard:02}.npz") as a:
            for key in ("speaker", "utt", "prev", "after", "ratio"):
                data[key].append(a[key])
            if test:
                assert data["utt"][-1].max() < 1000
                data["utt"][-1] += 1000 * shard
                data["phone"].append(a["phoneme"])
                with np.load(folder / f"mic-{shard:02}.npz") as b:
                    data["air"].append(b["features"])
            else:
                data["phone"].append(a["phone"])
                data["offset"].append(a["offset"])
                data["air"].append(a["predictors"])
    d = {k: np.concatenate(v, axis=0) for k, v in data.items()}
    assert len(set(map(len, d.values()))) == 1
    assert d["air"].shape[1:] == (2, 40)
    assert d["ratio"].shape[1:] == ((5, 3, 3, 2) if test else (2, 6))
    assert len(set(zip(d["utt"], d["speaker"]))) == len(set(d["utt"]))
    return d


def triples(d, exact):
    k, p, f, u = (d[k] for k in ("phone", "prev", "after", "utt"))
    pair = (u[:-1] == u[1:]) & (p[1:] == k[:-1]) & (f[:-1] == k[1:])
    if exact:
        pair &= np.diff(d["offset"]) == 1
    else:
        before, after = Counter(zip(u, k, f)), Counter(zip(u, p, k))
        pair &= np.array(
            [
                before[b, i, j] == after[b, i, j] == 1
                for b, i, j in zip(u[:-1], k[:-1], k[1:])
            ]
        )
    c = np.isin(k, list(CONSONANTS))
    v = np.isin(k, list(VOWELS))
    return np.flatnonzero(pair[:-1] & pair[1:] & c[:-2] & v[1:-1] & c[2:])


def values(d, channel="F", timing="phone", window=40):
    if channel == "air":
        return d["air"][:, int(timing == "phone")].astype(float)
    if "offset" in d:
        assert window == 40 and timing in ("pooled", "phone")
        z = d["ratio"][:, int(timing == "phone")].reshape(-1, 3, 2)
    else:
        i = ["pooled", "raw", "early", "late", "phone"].index(timing)
        z = d["ratio"][:, i, [40, 20, 60].index(window)]
    z = z.astype(float)
    return dict(
        F=z[:, 0, 0],
        T=z[:, 0, 1],
        B=z[:, 0, 0] - z[:, 0, 1],
        low=z[:, 1, 0],
        high=z[:, 2, 0],
    )[channel][:, None]


def references(d, x):
    """A separate set of speaking people supplies each external contrast.
    Index the table by (C, vowel excluded from the calibration examples).
    """
    s, k, f = (d[key] for key in ("speaker", "phone", "after"))
    people, ids = np.unique(s, return_inverse=True)
    groups = defaultdict(list)
    for i in np.flatnonzero(np.isin(k, list(CONSONANTS))):
        groups[k[i], ids[i]].append(i)
    out = defaultdict(lambda: np.full((len(people), x.shape[-1]), np.nan))
    for (c, i), rows in groups.items():
        rows = np.array(rows)
        default = np.median(x[rows], axis=0)
        for v in VOWELS:
            mask = f[rows] != v
            if mask.sum() >= 3:
                out[c, v][i] = (
                    default if mask.all() else np.median(x[rows[mask]], axis=0)
                )
    return {k: v for k, v in out.items() if np.isfinite(v[:, 0]).sum() >= 3}


def match(d, indices, x, y, tail="m", vowel=None, initial=CONSONANTS, neighbor=""):
    k = d["phone"]
    cells = defaultdict(lambda: defaultdict(list))
    n = 0
    for i in indices:
        c, v, t = k[i : i + 3]
        if c not in initial or (tail and t != tail) or (vowel and v != vowel):
            continue
        n += 1
        if (c, v) not in x:
            continue
        key = (d["speaker"][i], v, t)
        if neighbor:
            key += (d[neighbor][i if neighbor == "prev" else i + 2],)
        cells[key][c, v].append(i)
    keep = defaultdict(list)
    count = 0
    for key, a in sorted(cells.items()):
        if len(a) < 2:
            continue
        ind = sorted(a)

        def summarize(rows):
            rows = np.asarray(rows)
            data = y[rows] if y.ndim == 3 else y[rows[:, None] + np.arange(3)]
            return np.median(data, axis=0)

        arr = np.array([summarize(a[b]) for b in ind])
        keep[key[0]].append((ind, arr))
        count += sum(map(len, a.values()))
    return list(keep.values()), dict(
        n=len(keep), available=n, matched=count, cells=sum(map(len, keep.values()))
    )


def moments(x, y, check=False):
    """Compute sample variance and cross-covariances. Check by direct pair differences."""
    k = len(x)
    assert y.shape == (k, 3, x.shape[-1]) and k >= 2
    z = x - x.mean(axis=0)
    response = np.concatenate([x[:, None], y], axis=1)
    q = response - response.mean(axis=0)
    answer = (z[:, None] * q).sum(axis=(0, 2)) / (k - 1)
    if check:
        a, b = np.triu_indices(k, 1)
        direct = ((x[a] - x[b])[:, None] * (response[a] - response[b])).sum(
            axis=(0, 2)
        ) / (k * (k - 1))
        assert np.allclose(direct, answer, rtol=1e-10, atol=1e-10)
    return answer


def estimates(a):
    b = a[..., 1:] / a[..., :1]
    c, v, m = np.moveaxis(b, -1, 0)
    return np.stack([c, v, m, v - c, m - c, m - v, m - c / 2], axis=-1)


def draw_summary(d, target):
    beta = estimates(d)
    interval = np.quantile(beta, [0.025, 0.975], axis=0)
    out = dict(draws=len(beta), interval=interval)
    if interval[0, 0] > 0:
        out.update(
            retained=target[1:3] / target[0],
            retainedInterval=np.quantile(
                beta[:, 1:3] / beta[:, :1], [0.025, 0.975], axis=0
            ),
        )
    return out


def resample(groups, x, target, weights):
    """Reference and prediction resampling, plus exchangeability diagnostic.
    Each x is one-dimensional here and the reference and evaluation people are disjoint.
    """
    rng = np.random.default_rng(SEED + 1)
    keys = sorted({key for g in groups for ind, _ in g for key in ind})
    remap = {k: i for i, k in enumerate(keys)}
    value = np.array([x[key][:, 0] for key in keys]).T
    mask = np.isfinite(value)
    avg = np.nanmean(value, axis=0)
    n = len(value)
    w = rng.multinomial(n, np.ones(n) / n, size=N_DRAW)
    count = w @ mask.astype(float)
    valid = np.all(count > 0, axis=1)
    rx = (w @ np.nan_to_num(value)) / np.maximum(count, 1)
    total = np.zeros((N_DRAW, 4))
    perm = np.zeros((N_DRAW, 4))
    for i, g in enumerate(groups):
        for ind, y in g:
            k = len(ind)
            idx = [remap[j] for j in ind]
            v = rx[:, idx]
            z = v - v.mean(axis=1, keepdims=True)
            response = y[:, :, 0] - y[:, :, 0].mean(axis=0)
            total += (
                weights[:, i, None]
                * np.column_stack([(z * z).sum(axis=1), z @ response])
                / (len(g) * (k - 1))
            )
            r = avg[idx]
            order = rng.random((N_DRAW, k)).argsort(axis=1)
            shuffled = (r - r.mean())[order]
            perm += np.column_stack(
                [(shuffled**2).sum(axis=1), shuffled @ response]
            ) / (len(g) * (k - 1))
    assert np.isfinite(total).all()
    valid &= total[:, 0] > 1e-15
    return dict(
        bothGroups=draw_summary(total[valid], target),
        omittedDraws=int((~valid).sum()),
        shuffled=np.quantile(estimates(perm), [0.025, 0.975], axis=0),
    )


def analyze(d, indices, x, y, joint=False, **kwargs):
    groups, out = match(d, indices, x, y, **kwargs)
    if len(groups) < 3:
        return out
    avg = {k: np.nanmean(v, axis=0) for k, v in x.items()}
    parts = []
    for g in groups:
        rows = [
            moments(np.stack([avg[j] for j in ind]), arr, check=True) for ind, arr in g
        ]
        parts.append(np.mean(rows, axis=0))
    samples = np.stack(parts)
    assert (samples[:, 0] > 1e-15).all()
    target = estimates(samples.mean(axis=0))
    n = len(samples)
    rng = np.random.default_rng(SEED)
    w = rng.multinomial(n, np.ones(n) / n, size=N_DRAW)
    leave = estimates(samples.sum(axis=0) - samples)
    out.update(
        slopes=target,
        variance=samples[:, 0].mean(),
        predictionGroup=draw_summary(w @ samples, target),
        leaveOneOut=np.stack([leave.min(axis=0), leave.max(axis=0)]),
        positive=(estimates(samples) > 0).sum(axis=0),
    )
    if joint:
        out.update(resample(groups, x, target, w))
    return out


# Follow-up: estimate recurrence of arbitrary contrasts, including a change of direction.
CHANNELS = ["F", "T", "B", "air"]
REPEAT = [
    "initial",
    "vowel",
    "ending",
    "initialVowel",
    "initialEnding",
    "endingMinusQuarterInitial",
]


def comparisons(d, include_next=False):
    """All matched pairs, keyed by initial pair, vowel, end and optional next label."""
    groups = defaultdict(lambda: defaultdict(list))
    y = np.hstack([values(d, z) for z in CHANNELS])
    ids = np.unique(d["speaker"], return_inverse=True)[1]
    for i in triples(d, "offset" in d):
        a, v, t = d["phone"][i : i + 3]
        key = (ids[i], v, t, d["after"][i + 2] if include_next else "")
        groups[key][a].append(i)
    out = defaultdict(dict)
    for (p, v, t, z), g in groups.items():
        if len(g) < 2:
            continue
        rows = {
            a: np.median(y[np.array(g[a])[:, None] + np.arange(3)], axis=0) for a in g
        }
        for a, b in combinations(sorted(g), 2):
            out[a, b, v, t, z][p] = rows[a] - rows[b]
    return dict(out)


def product(a, b):
    """Vectorized contrast products for forehead, temple, difference, and air."""
    assert a.shape[-2:] == b.shape[-2:] == (3, 43)

    def dot(i, j):
        return np.add.reduceat(a[..., i, :] * b[..., j, :], [0, 1, 2, 3], axis=-1)

    c, v, m = (dot(j, j) for j in range(3))
    cv = (dot(0, 1) + dot(1, 0)) / 2
    cm = (dot(0, 2) + dot(2, 0)) / 2
    return np.stack([c, v, m, cv, cm, m - c / 4], axis=-1)


def pair_summary(parts, w):
    """Use multiplicity weights of both groups to keep within-person dependence."""
    n, m = w.shape
    num = parts.sum(axis=(0, 1))
    den = w.sum()
    phi = num / den
    ix = np.r_[num - parts.sum(axis=0), num - parts.sum(axis=1)]
    iw = np.r_[den - w.sum(axis=0), den - w.sum(axis=1)]
    loo = ix / iw[:, None, None]
    rng = np.random.default_rng(SEED + 2)
    left = rng.multinomial(n, np.ones(n) / n, size=N_DRAW)
    right = rng.multinomial(m, np.ones(m) / m, size=N_DRAW)
    weights = (left[:, :, None] * right[:, None, :]).reshape(N_DRAW, -1).astype(float)
    scale = weights @ w.ravel()
    valid = scale > 0
    sampled = (weights @ parts.reshape(n * m, -1)).reshape(N_DRAW, *phi.shape)
    sampled = sampled[valid] / scale[valid, None, None]
    return dict(
        estimate=phi,
        leaveOneOut=np.stack([loo.min(axis=0), loo.max(axis=0)]),
        interval=np.quantile(sampled, [0.025, 0.975], axis=0),
        omittedDraws=int((~valid).sum()),
    )


def recurrence(x, y, initial=CONSONANTS, minimum=1, tail="m", vowel=None):
    selected = [
        k
        for k in sorted(x.keys() & y.keys())
        if k[0] in initial
        and k[1] in initial
        and (not tail or k[3] == tail)
        and (not vowel or k[2] == vowel)
        and min(len(x[k]), len(y[k])) >= minimum
    ]
    left = sorted({p for k in selected for p in x[k]})
    right = sorted({p for k in selected for p in y[k]})
    mapx = {p: i for i, p in enumerate(left)}
    mapy = {p: i for i, p in enumerate(right)}
    out = dict(
        types=len(selected),
        test=len(left),
        validation=len(right),
        pairs=sum(len(x[k]) * len(y[k]) for k in selected),
    )
    if min(len(left), len(right)) < 3:
        return out
    w = np.zeros((len(left), len(right)))
    w2 = np.zeros_like(w)
    terms = np.zeros((*w.shape, len(CHANNELS), len(REPEAT)))
    terms2 = np.zeros_like(terms)
    direct = []
    for k in selected:
        a, b = np.stack(list(x[k].values())), np.stack(list(y[k].values()))
        idx = np.ix_([mapx[p] for p in x[k]], [mapy[p] for p in y[k]])
        p = product(a[:, None], b[None, :])
        expected = product(a.mean(axis=0), b.mean(axis=0))
        assert np.allclose(p.mean(axis=(0, 1)), expected, rtol=1e-10, atol=1e-10)
        direct.append(expected)
        scale = 1 / (len(a) * len(b))
        w[idx] += scale
        terms[idx] += p * scale
        w2[idx] += 1
        terms2[idx] += p
    out["equalType"] = pair_summary(terms, w)
    assert np.allclose(
        np.mean(direct, axis=0), out["equalType"]["estimate"], rtol=1e-10, atol=1e-10
    )
    out["equalPair"] = pair_summary(terms2, w2)
    return out


def recurrence_study(test, validation):
    x, y = comparisons(test), comparisons(validation)
    out = dict(
        primary=recurrence(x, y),
        a=recurrence(x, y, vowel="a"),
        repeated=recurrence(x, y, minimum=2),
        voiced=recurrence(x, y, initial=VOICED),
        analogues=recurrence(x, y, initial="lvʁj"),
        all=recurrence(x, y, tail=None),
        allRepeated=recurrence(x, y, tail=None, minimum=2),
        allVoiced=recurrence(x, y, tail=None, initial=VOICED),
        allAnalogues=recurrence(x, y, tail=None, initial="lvʁj"),
        next=recurrence(comparisons(test, True), comparisons(validation, True)),
    )
    for key, r in out.items():
        if "equalType" in r:
            print(
                "repeat",
                key,
                r["types"],
                r["pairs"],
                np.round(r["equalType"]["estimate"][0], 3),
                flush=True,
            )
    return out


def sampling():
    """Different changes with identical retained sample windows. No audio output."""
    rate = 16000
    offsets = np.array([-12.5, 0, 7.5, 27.5])
    times = np.arange(-60 * 16, 380 * 16 + 1) / (rate / 1000)
    centers = np.array([0, 160, 320])
    # L, A, M in the timing calibration. 20,40,60 ms Hann windows fit +/-30 ms.
    per = np.array([-7.5, 27.5, -27.5])
    frame = centers[:, None] + np.column_stack([np.tile(offsets, (3, 1)), per])
    support = np.any(abs(times[:, None] - frame.ravel()) <= 30, axis=1)

    def H(t):
        return 0.5 - 0.5 * np.cos(np.pi * np.clip(t, 0, 1))

    smooth = 1 - 0.7 * H((times - 60) / 40) - 0.3 * H((times - 220) / 40)
    abrupt = 1 - 0.7 * (times >= 80) - 0.3 * (times >= 240)
    assert np.allclose(smooth[support], abrupt[support], atol=1e-12)
    # Every sensor value on every retained window can therefore be identical.
    assert np.isclose(np.max(np.abs(smooth - abrupt)), 0.35)
    return dict(
        rate=rate,
        spacingMs=160,
        windowMs=[20, 40, 60],
        outsideDifference=np.max(np.abs(smooth - abrupt)),
        insideDifference=np.max(np.abs(smooth[support] - abrupt[support])),
    )


def synthetic():
    rng = np.random.default_rng(1)
    for width in (1, 40):
        for n in (2, 3, 8):
            x = rng.normal(size=(n, width))
            for beta in [[1, 1, 1], [1, 0.5, 0.2], [1, 0, 0], [1, 0, -1]]:
                y = x[:, None] * np.array(beta)[None, :, None] + rng.normal(
                    size=(1, 3, width)
                )
                assert np.allclose(estimates(moments(x, y, True))[:3], beta, atol=1e-12)
    # Ideal samples can agree at every anchor despite different speeds between them.
    t = np.linspace(0, 2, 201)
    state = np.array([1.0, 0.3, 0.0])
    i = np.minimum(t.astype(int), 1)
    w = 0.5 - 0.5 * np.cos(np.pi * (t - i))
    smooth = state[i] + w * (state[i + 1] - state[i])
    steps = state[np.floor(t + 0.5).astype(int)]
    assert np.allclose(smooth[::100], steps[::100])
    # Unit contrast changes direction across two of the airborne components.
    z = np.zeros((3, 43))
    z[0, 3] = 1
    z[2, 4] = 1
    assert np.allclose(product(z, z)[3], [1, 0, 1, 0, 0, 0.75])
    return dict(
        sameAnchors=state,
        betweenDifference=np.max(np.abs(smooth - steps)),
        windows=sampling(),
    )


def differences(d, indices, x, y, paired=False, **kwargs):
    """Subtract anchors before taking medians to cancel sentence centers."""
    if paired:
        # Columns of y are three time shifts. Use V - M at each.
        rows = (y[1:-1] - y[2:])[:, :, None]
        names = [
            "early",
            "pooled",
            "late",
            "earlyMinusPooled",
            "pooledMinusLate",
            "earlyMinusLate",
        ]
    else:
        c, v, t = y[:-2], y[1:-1], y[2:]
        rows = np.stack([v - c, t - c, v - t], axis=1)
        names = ["vowelMinusInitial", "endingMinusInitial", "vowelMinusEnding"]
    groups, out = match(d, indices, x, rows, **kwargs)
    if len(groups) < 3:
        return out
    avg = {k: np.nanmean(v, axis=0) for k, v in x.items()}
    samples = np.array(
        [
            np.mean(
                [
                    moments(np.stack([avg[j] for j in ind]), arr, check=True)
                    for ind, arr in g
                ],
                axis=0,
            )
            for g in groups
        ]
    )
    n = len(samples)
    rng = np.random.default_rng(SEED)
    w = rng.multinomial(n, np.ones(n) / n, size=N_DRAW)

    def calculate(a):
        b = a[..., 1:] / a[..., :1]
        if not paired:
            return b
        e, m, last = np.moveaxis(b, -1, 0)
        return np.stack([e, m, last, e - m, m - last, e - last], axis=-1)

    out.update(
        names=names,
        estimate=calculate(samples.mean(axis=0)),
        interval=np.quantile(calculate(w @ samples), [0.025, 0.975], axis=0),
    )
    return out


def study(name, d, train):
    exact = name == "validation"
    indices = triples(d, exact)
    out = {}
    if exact:
        simple = triples(d, False)
        true = np.intersect1d(indices, simple)
        out["screen"] = dict(
            trueCount=len(indices),
            filtered=len(simple),
            falsePairs=len(simple) - len(true),
            trueM=int((d["phone"][indices + 2] == "m").sum()),
            filteredM=int((d["phone"][simple + 2] == "m").sum()),
            falseM=int((d["phone"][np.setdiff1d(simple, true) + 2] == "m").sum()),
        )
    x = references(train, values(train))
    y = values(d)
    cases = {
        "primary": {},
        "a": {"vowel": "a"},
        "all": {"tail": None},
        "endsN": {"tail": "n"},
        "endsL": {"tail": "l"},
        "endsR": {"tail": "ʁ"},
        "next": {"neighbor": "after"},
        "before": {"neighbor": "prev"},
        "voiced": {"initial": VOICED},
        "analogues": {"initial": "lvʁj"},
    }
    cases.update(
        allVoiced={"initial": VOICED, "tail": None},
        allAnalogues={"initial": "lvʁj", "tail": None},
    )
    for key, settings in cases.items():
        out[key] = analyze(d, indices, x, y, joint=(key == "primary"), **settings)
    if exact:
        out["filtered"] = analyze(d, simple, x, y)
    for channel in ("T", "B", "low", "high", "air"):
        out[channel] = analyze(
            d, indices, references(train, values(train, channel)), values(d, channel)
        )
    pooled = references(train, values(train, timing="pooled"))
    for timing in ["pooled"] if exact else ["early", "pooled", "late"]:
        for width in [40] if exact else [20, 40, 60]:
            out[f"{timing}{width}"] = analyze(
                d, indices, pooled, values(d, timing=timing, window=width)
            )
    out["direct"] = differences(d, indices, x, y)
    if not exact:
        for width in (20, 40, 60):
            r = np.hstack(
                [values(d, timing=t, window=width) for t in ("early", "pooled", "late")]
            )
            out[f"paired{width}"] = differences(d, indices, pooled, r, paired=True)
            if width == 40:
                out["pairedAll"] = differences(
                    d, indices, pooled, r, paired=True, tail=None
                )
                out["pairedVoiced"] = differences(
                    d, indices, pooled, r, paired=True, initial=VOICED
                )
    for key, a in out.items():
        if "slopes" in a:
            print(
                name,
                key,
                a["n"],
                a["matched"],
                a["cells"],
                np.round(a["slopes"][:3], 4),
                flush=True,
            )
    return out


def main():
    control = synthetic()
    test, validation = load("test"), load("validation")
    assert not set(test["speaker"]) & set(validation["speaker"])
    out = dict(
        controls=control,
        names=NAMES,
        seed=SEED,
        repeatChannels=CHANNELS,
        repeatNames=REPEAT,
        recurrence=recurrence_study(test, validation),
        test=study("test", test, validation),
        validation=study("validation", validation, test),
    )
    dump("kinetic.json", out)


if __name__ == "__main__":
    main()
