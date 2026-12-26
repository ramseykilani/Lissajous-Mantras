"""Acoustic persistence and cross-language transfer diagnostics for spoken Sanskrit.

Report only aggregate statistics. Treat each (normalized text, onset) as one
observation for acoustic classification. Labels enter the classifier but never
the trajectory or contact regression. Empty classes never become predictions.
"""

from collections import Counter
import json
import numpy as np
from scipy.spatial.distance import pdist
from sanskrit import TIMES, PROBES
from variants import variant_dir, MODES
from spoken import heights, score
from scoring import CACHE, dump

FIVE = PROBES[:5]
PAIRS = ["यश", "रष", "लव", "रय"]
SIX = [FIVE + "श", FIVE + "ष"]


def read(mode, slots):
    folder = variant_dir(mode)
    rows = []
    agg = Counter()
    for k in slots:
        agg.update(json.loads((folder / f"{k}.json").read_text(encoding="utf8")))
        with np.load(folder / f"{k}.npz") as raw:
            data = dict(raw)
            data["slot"] = np.full(len(data["letter"]), k)
            rows.append(data)
    return {key: np.concatenate([r[key] for r in rows]) for key in rows[0]}, dict(agg)


def filters(data, mode):
    plain = ~data["cluster"]
    nasal = plain & data["nasalMatch"]
    clean = nasal & data["onsetMatch"]
    main = nasal if mode == "unknownOnset" else clean
    return {
        "primary": main,
        "noAgreementFilter": plain,
        "wordEnd": main & data["boundary"],
        "internal": main & ~data["boundary"],
        "longer": main & (data["duration"] >= 0.16 - 1e-9),
        "explicit": main & (data["ending"] == "म्"),
        "dot": main & (data["ending"] == "ं"),
    }


def observations(data, selection, classes):
    keep = selection & np.isin(data["letter"], list(classes))
    y = np.array([classes.index(k) for k in data["letter"][keep]], dtype=int)
    pairs = np.column_stack([data["group"][keep], y])
    keys, inv, n = np.unique(pairs, axis=0, return_inverse=True, return_counts=True)
    z = np.zeros((len(keys), len(TIMES), data["features"].shape[-1]))
    np.add.at(z, inv, data["features"][keep])
    x = z / n[:, None, None]
    return x, keys[:, 1], keys[:, 0], np.bincount(y, minlength=len(classes))


def centers(x, y, k):
    if np.any(np.bincount(y, minlength=k) == 0):
        return None
    return np.stack([x[y == j].mean(axis=0) for j in range(k)])


def predict(x, c):
    d = ((x[:, None] - c[None]) ** 2).sum(axis=-1)
    return d.argmin(axis=1)


def validation(x, y, g, k, other=None):
    # No random seed or repetition. Whole normalized texts stay in one fold.
    pred = np.empty((len(y), len(TIMES)), dtype=int)
    if other is None:
        for j in range(5):
            test = g % 5 == j
            if not test.any():
                continue
            mean = centers(x[~test], y[~test], k)
            if mean is None:
                return None
            pred[test] = predict(x[test], mean)
    else:
        train, labels, groups = other[:3]
        free = ~np.isin(groups, g)
        mean = centers(train[free], labels[free], k)
        if mean is None:
            return None
        pred = predict(x, mean)
    if np.any(np.bincount(y, minlength=k) == 0):
        return None
    acc = np.stack([(pred[y == i] == i).mean(axis=0) for i in range(k)])
    return dict(balanced=acc.mean(axis=0), byClass=acc, chance=1 / k)


def distances(mean):
    coords = heights("onsets")
    return {
        scale: [score(z, h) for z in mean.transpose(1, 0, 2)]
        for scale, h in coords.items()
    }


def proxy(mean, coef):
    # 2 alignment variants × class × time × 6 sensor/band combinations.
    q = np.stack([mean @ w[:-1] + w[-1] for w in coef])
    ordered = np.all(np.diff(q, axis=1) > 0, axis=1)
    # Spearman between absolute proxy estimates and the proposed order.
    from scipy.stats import rankdata

    z = rankdata(q, axis=1)
    k = len(mean)
    a = np.arange(k) - (k - 1) / 2
    rho = np.einsum("k,mktd->mtd", a, z) / (a @ a)
    return dict(relativeDb=q, ordered=ordered, rho=rho)


def classify(data, sel, classes, coef=None, train=None):
    x, y, g, n = observations(data, sel, classes)
    k = len(classes)
    r = dict(
        classes=classes,
        tokens=n,
        textCount=np.bincount(y, minlength=k),
        validation=validation(x, y, g, k),
    )
    if train is not None:
        r["transfer"] = validation(x, y, g, k, observations(*train, classes))
    mean = centers(x, y, k)
    if mean is not None:
        r["typicalDistanceDb"] = np.median(
            [pdist(m) / np.sqrt(m.shape[1]) for m in mean.transpose(1, 0, 2)], axis=1
        )
        if classes == FIVE:
            r["scale"] = distances(mean)
        if coef is not None:
            r["proxy"] = proxy(mean, coef)
    return r


def counts(data):
    out = {}
    for ending in ["म्", "ं"]:
        use = data["ending"] == ending
        out[ending] = dict(
            tokens=int(use.sum()),
            onset=data["onsetMatch"][use].sum(),
            nasal=data["nasalMatch"][use].sum(),
            both=(data["onsetMatch"][use] & data["nasalMatch"][use]).sum(),
        )
    return out


def compare_windows(data, mode):
    """Within-onset repeatability by text, with chance-centered paired contrasts."""
    x, y, g, n = observations(data, filters(data, mode)["primary"], FIVE)
    k = len(FIVE)
    if min(np.bincount(y, minlength=k)) < 4:
        return None
    # Paired text bootstrap of held-out predictions. The classifier itself is
    # kept fixed, so these are descriptive intervals conditional on its fits.
    outputs = np.empty((len(y), len(TIMES)), dtype=float)
    for i in range(5):
        test = g % 5 == i
        mean = centers(x[~test], y[~test], k)
        if mean is None:
            return None
        outputs[test] = predict(x[test], mean) == y[test, None]
    rng = np.random.default_rng(2204)
    groups, index = np.unique(g, return_inverse=True)
    num = len(groups)
    cm = np.zeros((num, k, 1 + len(TIMES)))
    np.add.at(cm, (index, y), np.column_stack([np.ones(len(y)), outputs]))
    boot = []
    for _ in range(40):
        weights = rng.multinomial(num, np.full(num, 1 / num), size=100)
        m = (weights @ cm.reshape(num, -1)).reshape(100, k, -1)
        m = m[(m[:, :, 0] > 0).all(axis=1)]
        boot.append((m[:, :, 1:] / m[:, :, :1]).mean(axis=1))
    z = np.concatenate(boot)
    if not len(z):
        return None
    return dict(
        usable=len(z),
        ci=np.quantile(z, [0.025, 0.975], axis=0),
        nasalVsFirst=np.quantile(z[:, 5] - z[:, 1], [0.025, 0.975]),
        nasalVsBefore=np.quantile(z[:, 5] - z[:, 0], [0.025, 0.975]),
        firstVsBefore=np.quantile(z[:, 1] - z[:, 0], [0.025, 0.975]),
    )


def paired(base, other):
    def key(d, i):
        return tuple(int(d[p][i]) for p in ("slot", "item", "offset"))

    index = {key(other, i): i for i in range(len(other["item"]))}
    pairs = np.array(
        [
            (i, index[key(base, i)])
            for i in range(len(base["item"]))
            if key(base, i) in index
        ]
    )
    if not len(pairs):
        return None
    i, j = pairs.T
    assert (base["group"][i] == other["group"][j]).all()
    out = dict(n=len(i))
    for t in ["t0", "t1"]:
        shift = (other[t][j] - base[t][i]) * 1000
        out[t] = dict(
            signedMs=np.percentile(shift, [10, 50, 90]),
            maeMs=abs(shift).mean(),
            changed40ms=np.mean(abs(shift) >= 40 - 1e-7),
        )
    return out


def experiment(slots=range(5), modes=MODES, store=True):
    bridge = json.loads((CACHE / "bridge.json").read_text(encoding="utf8"))
    coef = np.array(bridge["regression"])
    out = dict(
        times=TIMES, sensorLabels=bridge["columns"], alignment=["pooled", "phone"]
    )
    for mode in modes:
        air, info = read(mode, slots)
        test, other = read(mode, [5])
        out[mode] = {}
        for key, d, stat in [("scholar", air, info), ("inTheWild", test, other)]:
            result = dict(counts=stat, spellings=counts(d))
            f = filters(d, mode)
            tr = filters(air, mode)
            rows = {}
            for name, s in f.items():
                train = (air, tr[name]) if key == "inTheWild" else None
                rows[name] = classify(
                    d, s, FIVE, coef if name == "primary" else None, train
                )
            result["five"] = rows
            result["contrasts"] = {
                p: classify(d, f["primary"], p, coef if p in SIX else None)
                for p in SIX + PAIRS
            }
            result["conditionalIntervals"] = compare_windows(d, mode)
            if mode != "explicitM":
                base, _ = read("explicitM", slots if key == "scholar" else [5])
                result["alignmentVsM"] = paired(base, d)
            out[mode][key] = result
            print(mode, key, stat.get("eligible"), "spelling", result["spellings"])
            for name in ["primary", "noAgreementFilter", "wordEnd"]:
                r = rows[name]

                def fmt(score):
                    return "-" if not score else np.round(score["balanced"], 3)

                print(
                    name,
                    r["tokens"],
                    r["textCount"],
                    fmt(r["validation"]),
                    fmt(r.get("transfer")),
                )
            if rows["primary"].get("scale"):
                print(
                    "distance agreement",
                    [
                        (a, np.round(np.array(b)[:, 0], 2).tolist())
                        for a, b in rows["primary"]["scale"].items()
                    ],
                )
    if store:
        dump("sanskrit.json", out)
    return out


if __name__ == "__main__":
    experiment()
