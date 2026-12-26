"""Oral closure, place and voicing controls using cached French speech features.

The raw signals are unnecessary after contacts.py and replication.py. Keep the
event-level data in the research cache. See CLOSURE.md for the exploratory plan.
"""

import numpy as np

from contact_stats import contrast, load, SHARDS
from replica_stats import combine, VALIDATION, HZ
from scoring import dump

VOWELS = set("aeiouyœɛøɔə")
CONSONANTS = set("ptkbdɡfsvzʃʒlmnjwʁɲŋ")
ORDERS = [
    "aum",
    "aim",
    "aun",
    "aub",
    "aud",
    "iu",
    "bm",
    "dn",
    "nm",
    "ɡdb",
    "ktp",
    "db",
    "tp",
    "zv",
    "sf",
    "iy",
    "eø",
    "ɛœ",
    "bp",
    "dt",
    "ɡk",
    "vf",
    "zs",
    "ʒʃ",
    "lvj",
    "lvʁjʃ",
]
TIMINGS = ["pooled", "phone"]
CHANNELS = ["forehead/throat", "temple/throat", "forehead/temple"]


def channels(r):
    """Cancel the instantaneous throat contribution before any medians."""
    r = r.astype(float, copy=False)
    return np.stack([r[..., 0], r[..., 1], r[..., 0] - r[..., 1]], axis=-1)


def cells(d, indices, timing, mode, db_step=None, minimum=3, centered=True):
    """Return one row per available condition and phone in a single speaker.

    Each key is a phone. Each value is (event count, cell x channel medians).
    A cell can be one broad group, a neighbor, or a frequency x level. Missing
    support remains NaN until the common mask across phone classes is applied.
    """
    phones = d["phone"][indices]
    used = {p: np.flatnonzero(phones == p) for p in set("".join(ORDERS))}
    used = {p: i for p, i in used.items() if len(i) >= 3}
    result = {}
    if mode == "broad":
        y = channels(d["ratio"][indices, timing, :2])
        for p, i in used.items():
            result[p] = len(i), np.median(y[i], axis=0, keepdims=True)
    elif mode in ("prev", "after"):
        y = channels(d["ratio"][indices, timing, :2])
        neighbor = d[mode][indices]
        for p, i in used.items():
            labels = sorted(VOWELS if p in CONSONANTS else CONSONANTS)
            vals = np.full((len(labels), 3), np.nan)
            for j, label in enumerate(labels):
                matched = i[neighbor[i] == label]
                if len(matched):
                    vals[j] = np.median(y[matched], axis=0)
            result[p] = len(i), vals
    elif mode == "frequency":
        y = channels(d["centered" if centered else "narrow"][indices, timing])
        level = d["level"][indices, timing]
        active = (d["relative"][indices, timing] >= -20) & (level[:, None] >= -35)
        strata = np.floor(level / db_step) if db_step else np.zeros(len(level))
        levels = np.unique(strata[level >= -35])
        for p, i in used.items():
            vals = np.full((len(levels), len(HZ), 3), np.nan)
            for j, group in enumerate(levels):
                ids = i[strata[i] == group]
                if len(ids) < minimum:
                    continue
                keep = active[ids].sum(axis=0) >= minimum
                if keep.any():
                    v = np.where(active[ids][:, keep, None], y[ids][:, keep], np.nan)
                    vals[j, keep] = np.nanmedian(v, axis=0)
            result[p] = len(i), vals.reshape(-1, 3)
    else:
        raise ValueError(mode)
    return result


def matched_values(values, order, mask=None):
    """Pair means within a person, using exactly the same cells for every phone."""
    if any(c not in values for c in order):
        return None
    counts = np.array([values[c][0] for c in order])
    x = np.stack([values[c][1] for c in order])
    valid = np.isfinite(x).all(axis=(0, 2))
    if mask is not None:
        valid &= mask
    if not valid.any():
        return None
    return x[:, valid].mean(axis=1), int(valid.sum()), counts


def summarize(groups, order, mask=None):
    rows = [v for g in groups if (v := matched_values(g, order, mask)) is not None]
    result = dict(n=len(rows))
    if not rows:
        return result
    x, coverage, counts = zip(*rows)
    x = np.stack(x)
    result.update(
        eventsBeforeMatching=np.sum(counts, axis=0),
        commonCells=np.percentile(coverage, [0, 50, 100]),
        means=x.mean(axis=0),
        ordered=(np.diff(x, axis=1) > 0).all(axis=1).sum(axis=0),
        differences={},
    )
    for a in range(len(order) - 1):
        for b in range(a + 1, len(order)):
            delta = x[:, b] - x[:, a]
            stats = contrast(delta) if len(rows) > 1 else dict(mean=delta.mean(axis=0))
            result["differences"][order[b] + "-" + order[a]] = {
                key: value
                for key, value in stats.items()
                if key in ("mean", "positive", "bounds")
            }
    return result


def analyze(d, validation, timing):
    people = [np.flatnonzero(d["speaker"] == s) for s in np.unique(d["speaker"])]
    checks = {}
    for name in ("broad", "prev", "after"):
        groups = [cells(d, ix, timing, name) for ix in people]
        checks[name] = {
            order: summarize(groups, order)
            for order in ORDERS
            if name == "broad" or set(order) <= VOWELS or set(order) <= CONSONANTS
        }
    if not validation:
        return checks
    for name, params in [
        ("frequency", {}),
        ("uncentered", {"centered": False}),
        ("level5", {"db_step": 5}),
        ("level3", {"db_step": 3, "minimum": 1}),
    ]:
        groups = [cells(d, ix, timing, "frequency", **params) for ix in people]
        checks[name] = {order: summarize(groups, order) for order in ORDERS}
        if name == "frequency":
            for band, b in [
                ("low", HZ <= 300),
                ("mid", (HZ > 300) & (HZ <= 600)),
                ("high", HZ > 600),
            ]:
                checks[band] = {order: summarize(groups, order, b) for order in ORDERS}
    return checks


def check():
    x = np.array([[10, 5], [1, -8], [3, 1]], dtype=float)
    np.testing.assert_allclose(channels(x)[:, 2], channels(x + [[11], [-7], [2]])[:, 2])
    # An extreme value in a cell missing one class must have no influence.
    a = {
        "a": (4, np.array([[4, 4, 4], [100, 100, 100]], float)),
        "m": (3, np.array([[6, 6, 6], [np.nan, np.nan, np.nan]])),
    }
    result, n, _ = matched_values(a, "am")
    assert n == 1 and np.allclose(result[1] - result[0], 2)
    assert matched_values(a, "am", np.array([False, True])) is None
    assert matched_values(a, "aum") is None


def main():
    check()
    first = load(SHARDS)
    first["phone"] = first["phoneme"]
    first["ratio"] = first["ratio"][:, [0, 4], 0, 0]
    second = combine(VALIDATION)
    if set(first["speaker"]) & set(second["speaker"]):
        raise ValueError("Expected independent speakers")
    result = dict(
        channels=CHANNELS,
        units="dB",
        coverage="min, median and max common cells per speaker",
    )
    for name, d in [("test", first), ("validation", second)]:
        result[name] = {}
        for t, timing in enumerate(TIMINGS):
            summary = analyze(d, name == "validation", t)
            result[name][timing] = summary
            for key in ("broad", "frequency", "level5", "level3"):
                if key in summary:
                    a = summary[key]["aum"]
                    means = a.get("means")
                    f = (
                        np.round(means[:, 0] - means[0, 0], 2)
                        if means is not None
                        else "-"
                    )
                    print(
                        name,
                        timing,
                        key,
                        "AUM",
                        a["n"],
                        f,
                        a.get("ordered"),
                        flush=True,
                    )
    dump("closure.json", result)
    return result


if __name__ == "__main__":
    main()
