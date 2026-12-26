"""Measured anterior fractions under all common endpoint choices.

Run after the Studio export using the bundled aggregate measurements.
Use --check-contours to verify the constants from the optional USC cache.
No recordings, identifiers or estimated coordinates by person are written.
"""

import argparse
import json
from pathlib import Path
import numpy as np
import dental
from body import MEAN, ruler
from scoring import inputs, guides, carrier, classify, regions, thresholds, dump
from rescale import PERCENT, A, WIDTH, FULL, BINS, DURATIONS, above, timing, Selection

N = 1024
ROOT = Path(__file__).resolve().parents[1]
# Componentwise medians over each speaker's P, B and M midpoints, then
# unweighted means across speakers. Recompute with --check-contours.
WALL = {
    "recorded": [0.0877158389, 0.4178372506, 0.4369800755, 0.6576931569, 1],
    "calibrated": [0.0879192533, 0.4212009402, 0.4381558401, 0.6587075865, 1],
}
# Anterior cavity from Table I, IV. Same sex groups as dental.SCALES.
ANTERIOR = {"M": 6.10, "F": 6.08}
PHYSICAL = ["French-a", "M-vtl", "F-vtl", "recorded"]
HORIZONTAL = ["M-short", "F-short"]
# Observational diagnostics from the optional contour cache, independent of
# the scan. Regenerate these aggregate counts using --check-contours.
# Columns in individual are people, any, best shared, 5–95, group pairs, group
# at 5–95. Y columns are tokens, hard palate, oral velum. See MOUTH.md.
OBSERVED = {
    "recorded": {
        "individual": {
            "all": [13, 8, 7, 7, 5, 1],
            "rep1": [13, 10, 8, 6, 6, 1],
            "rep2": [13, 8, 7, 6, 5, 1],
            "AA": [13, 10, 8, 4, 4, 1],
            "IY": [13, 9, 8, 6, 5, 1],
            "UW": [13, 8, 8, 6, 5, 1],
            "P": [13, 8, 8, 8, 6, 1],
            "B": [13, 8, 8, 5, 6, 1],
            "M": [13, 10, 9, 5, 4, 1],
            "repeats": [13, 7, 7, 4, 4, 1],
            "vowels": [13, 7, 7, 1, 3, 1],
            "bilabials": [13, 7, 7, 2, 4, 1],
        },
        "control": {
            "relative/all": {
                "Y": [74, 68, 2],
                "mean": [0.02843, 0.08283, 0.06782, 0.11432, 0.31198, 0.06755],
                "closer": 0,
                "Yerror": [0.3453, 0.2158],
            },
            "relative/A": {"Y": [24, 22, 1]},
            "absolute/all": {
                "Y": [74, 61, 2],
                "mean": [0.06128, 0.06667, 0.12706, 0.13697, 0.37437, 0.08177],
                "closer": 1,
                "Yerror": [0.32752, 0.21794],
            },
            "absolute/A": {"Y": [24, 23, 0]},
            "minimum/all": {
                "Y": [74, 66, 6],
                "mean": [0.04102, 0.14326, 0.06989, 0.12845, 0.28083, 0.06755],
                "closer": 0,
                "Yerror": [0.33117, 0.20167],
            },
            "minimum/A": {"Y": [24, 19, 4]},
        },
    },
    "calibrated": {
        "individual": {
            "all": [13, 9, 7, 3, 6, 1],
            "rep1": [13, 10, 8, 6, 5, 1],
            "rep2": [13, 8, 7, 7, 6, 1],
            "AA": [13, 8, 6, 5, 6, 1],
            "IY": [13, 9, 9, 7, 5, 1],
            "UW": [13, 9, 8, 7, 5, 1],
            "P": [13, 10, 8, 6, 6, 1],
            "B": [13, 9, 8, 6, 6, 1],
            "M": [13, 9, 8, 5, 4, 1],
            "repeats": [13, 8, 7, 5, 5, 1],
            "vowels": [13, 6, 6, 2, 3, 1],
            "bilabials": [13, 7, 7, 2, 4, 1],
        },
        "control": {
            "relative/all": {
                "Y": [74, 64, 6],
                "mean": [0.03741, 0.09075, 0.09036, 0.12661, 0.31042, 0.06909],
                "closer": 0,
                "Yerror": [0.3339, 0.20667],
            },
            "relative/A": {"Y": [24, 23, 0]},
            "absolute/all": {
                "Y": [74, 55, 4],
                "mean": [0.03841, 0.06142, 0.16257, 0.15942, 0.35319, 0.07992],
                "closer": 1,
                "Yerror": [0.30581, 0.19816],
            },
            "absolute/A": {"Y": [24, 23, 0]},
            "minimum/all": {
                "Y": [74, 61, 8],
                "mean": [0.04627, 0.16029, 0.11069, 0.12758, 0.26352, 0.06967],
                "closer": 0,
                "Yerror": [0.33293, 0.2057],
            },
            "minimum/A": {"Y": [24, 19, 3]},
        },
    },
    "bothClocks": [13, 8, 7, 3],
}


def anatomy(points):
    """Extend aperture.geometry with explicit wall landmarks and no labels."""
    from aperture import orient, resample, closest

    _, lo, up, pal, soft, phar = points
    pal = orient(pal, up.mean(axis=0))
    soft = orient(soft, pal[-1])
    phar = orient(phar, soft.mean(axis=0))
    stop = int(np.argmin(soft[:, 1]))
    if stop < 1:
        stop = (len(soft) - 1) // 2
    soft = soft[: stop + 1]
    wall = resample(phar, 48)
    high = np.argmin(np.linalg.norm(wall - soft[-1], axis=1))
    wall = wall[min(high, len(wall) - 2) :]
    p = resample(pal, 24)
    v = resample(soft, 12)
    b = resample(wall, 16)
    lips = resample(up, 26)
    bottom = resample(lo, 26)
    _, i = closest(lips, bottom)
    x = np.concatenate([lips[i : i + 1], p, v, b])
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1))]
    return length[[1, 24, 25, 36, 52]] / length[-1]


def wall_sites(wall, variant="center"):
    q, h, s, v, end = wall
    r = (q + h) / 2
    y = (s + v) / 2
    if variant == "end":
        r, y = h, v
    elif variant == "hard":
        y = h
    elif variant == "halves":
        r, y = (3 * q + h) / 4, (q + 3 * h) / 4
    elif variant == "velarH":
        end, y = y, h
    else:
        assert variant == "center"
    return q, np.array([0, q / 2, r - q, y - q, end - q])


def preset():
    q, sites = wall_sites(WALL["recorded"])
    return dict(
        wall=WALL["recorded"],
        classPositions=1 - np.r_[q + sites[[4, 3, 2]], q, 0],
        sites=sites,
    )


def per_speaker_mask(wall, guide):
    # A single source's anatomy is used throughout all probes and ranges.
    q, sites = wall_sites(wall)
    h, w = dental.local(*intervals(q, sites, 0.025))
    pos = np.flatnonzero(above(guide))
    for b in BINS:
        for j in (4, 0, 1, 2, 3):
            if len(pos) == 0:
                break
            p = carrier(A[pos, None] + WIDTH[pos, None] * h[j], w[j], bins=b)
            score = classify(p, guide)
            pos = pos[score["ok"] & (score["region"] == j)]
    ok = np.zeros(len(PERCENT), bool)
    ok[pos] = True
    return ok


def individual(data_rows, guide):
    people, values, rep, vowel, sound = map(np.asarray, zip(*data_rows))
    np.testing.assert_allclose(np.sum(np.isin(sound, ["P", "B", "M"])), 230)
    unique = np.unique(people)
    assert len(unique) == 13
    groups = dict(all=np.ones(len(people), bool), rep1=rep == 1, rep2=rep == 2)
    groups.update({k: vowel == k for k in ("AA", "IY", "UW")})
    groups.update({k: sound == k for k in ("P", "B", "M")})
    position = np.flatnonzero((PERCENT == [5, 95]).all(1))[0]
    center = np.logical_and.reduce([timing(guide, b)["third"][:, 0] for b in BINS])
    np.testing.assert_array_equal(center, above(guide))
    rows = {}
    joint = {}
    average = {}
    for key, mask in groups.items():
        panel = {}
        for person in unique:
            sel = mask & (people == person)
            if sel.any():
                panel[person] = np.median(values[sel], axis=0)
        joint[key] = {k: per_speaker_mask(w, guide) for k, w in panel.items()}
        average[key] = np.mean(list(panel.values()), axis=0)

    def counts(series):
        if isinstance(series, str):
            series = [series]
        participants = sorted(set.intersection(*(set(joint[k]) for k in series)))
        both = np.array(
            [
                np.logical_and.reduce([joint[k][person] for k in series])
                for person in participants
            ]
        )
        avg = np.logical_and.reduce(
            [per_speaker_mask(average[k], guide) for k in series]
        )
        return [
            len(both),
            int(both.any(1).sum()),
            int(both.sum(0).max()),
            int(both[:, position].sum()),
            int(avg.sum()),
            int(avg[position]),
        ]

    rows = {k: counts(k) for k in groups}
    rows["repeats"] = counts(["rep1", "rep2"])
    rows["vowels"] = counts(["AA", "IY", "UW"])
    rows["bilabials"] = counts(["P", "B", "M"])
    return average["all"], rows, joint["all"]


def compare_sites(observations, wall):
    from wall_stats import location, panels, NAMES

    q, h, s, v, _ = wall
    prediction = wall_sites(wall)[1]
    prediction = np.r_[prediction, prediction[3]]
    rows = {}
    for k in ("relative", "absolute", "minimum"):
        values, site = location(observations, k, 3)
        estimate = panels(observations, values, NAMES)[:, :, 1]
        assert len(estimate) == 13
        y = observations["phone"] == "Y"
        candidates = np.array([prediction[3], h - q])
        error = abs(estimate[:, 3, None] - candidates)
        voters = np.sum(error[:, 0] < error[:, 1])
        for key, mask in (("all", y), ("A", y & (observations["vowel"] == "AA"))):
            counts = np.bincount(site[mask], minlength=6)
            field = dict(
                Y=[int(counts.sum()), int(counts[2] + counts[3]), int(counts[4])]
            )
            if key == "all":
                field.update(
                    mean=estimate.mean(0).astype(float).round(5).tolist(),
                    closer=int(voters),
                    Yerror=error.mean(0).round(5).tolist(),
                )
            rows[k + "/" + key] = field
    return rows


def contour_values(guide):
    """Return group aggregates only. No connection or cache writes."""
    from aperture import RATE, DATA, parts
    from scipy.io import loadmat
    from wall_stats import data, calibrate, reslice

    rows = [r for r in data() if len(r["times"])]
    offset = calibrate(rows)[0]
    estimates = {"recorded": [], "calibrated": []}
    for r in rows:
        speaker = r["speaker"]
        mask = np.isin(r["sounds"], ["B", "P", "M"])
        t = r["times"]
        if not mask.any():
            continue
        task = r["task"]
        rep = r["repeat"]
        name = f"{speaker}_2drt_0{task}_vcv{task}_r{rep}_track.mat"
        records = loadmat(DATA / speaker / "track" / name, simplify_cells=True)[
            "trackdata"
        ]
        frames = r["frames"]
        np.testing.assert_array_equal(frames, [el["frameNo"] for el in records])
        for key, table in estimates.items():
            lag = 0 if key == "recorded" else offset[speaker, rep]
            keep = (
                mask
                & ((t[:, 0] + t[:, 1]) / 2 + lag >= 0)
                & ((0.1 * t[:, 2] + 0.9 * t[:, 3]) + lag <= frames[-1] / RATE)
            )
            u = (t[keep, 1] + t[keep, 2]) / 2 + lag
            x = 1 + RATE * u
            j = np.clip(np.searchsorted(frames, x), 1, len(frames) - 1)
            j -= (abs(frames[j] - x) > abs(frames[j - 1] - x)).astype(int)
            for index, phone, vowel in zip(
                j, r["sounds"][keep], r["vowels"][keep], strict=True
            ):
                values = anatomy(parts(records[index]))
                assert abs(values[0] - r["data"][index, 1, 1]) < 1e-6
                table.append((speaker, values, rep, vowel, phone))
    outputs = {}
    joint = {}
    for key, data_rows in estimates.items():
        coords, aggregate, joint[key] = individual(data_rows, guide)
        np.testing.assert_allclose(coords, WALL[key], atol=1e-9, rtol=0)
        obs = reslice(rows, offset, key)
        outputs[key] = dict(individual=aggregate, control=compare_sites(obs, coords))
    ids = sorted(set(joint["recorded"]) & set(joint["calibrated"]))
    common = np.stack(
        [joint["recorded"][name] & joint["calibrated"][name] for name in ids]
    )
    position = np.flatnonzero((PERCENT == [5, 95]).all(1))[0]
    outputs["bothClocks"] = [
        len(ids),
        int(common.any(1).sum()),
        int(common.sum(0).max()),
        int(common[:, position].sum()),
    ]
    return outputs


def posterior(key, ends):
    q, h, s, v, _ = WALL[key]
    r, y = (h, v) if ends else ((q + h) / 2, (s + v) / 2)
    return (r - q) / (1 - q), (y - q) / (1 - q)


def cases(s):
    """Specify all positions without region labels or expected values."""
    collected = {}

    def add(name, q, r=1 / 3, y=2 / 3, l=0):
        # r,y and l are relative to the *remaining* posterior length.
        assert 0 <= l <= r < y < 1 and 0 < q < 1
        sites = np.array([l * (1 - q), q / 2, r * (1 - q), y * (1 - q), 1 - q])
        assert name not in collected
        collected[name] = (q, sites)

    add("ordinal", 0.25)
    for row in s["places"]:
        c = row["config"]
        if (
            c["origin"] == "dental"
            and c["refined"]
            and not c["reverse"]
            and c["width"] == "bisect"
            and not c["inset"]
            and c["spacing"] != "ordinal"
        ):
            loc = [p["site"] for p in row["cells"]]
            add(c["spacing"], 2 * loc[1], loc[2] / loc[4], loc[3] / loc[4])
    dental.GUIDE = guides(s)["studio"]
    plot = dental.digitized()
    for label, x in plot.items():
        add("French-" + label, x["q"])
    for name, v in zip(["low", "high"], plot["a"]["qRange"], strict=True):
        add("French-a-" + name, v)
    for sex in ANTERIOR:
        lip, length, short = dental.SCALES["IV/" + sex]
        for name, den in [("vtl", length), ("short", short)]:
            label = sex + "-" + name
            add(label, lip / den)
            for case, anterior, front in [
                ("zone", 1.9, 0),
                ("tap", 0.7, 0),
                ("both", 0.7, 0.7),
            ]:
                for extent in [0.5, 1]:
                    add(
                        f"{label}-{case}-{extent}",
                        lip / den,
                        anterior / (den - lip),
                        extent * ANTERIOR[sex] / (den - lip),
                        front / (den - lip),
                    )
    path = ROOT / "results" / "empiricalSupplement.json"
    obs = json.loads(path.read_text(encoding="utf8"))["dental"]
    for key in WALL:
        q = obs[key]["mean"]
        assert abs(q - WALL[key][0]) < 1e-7
        add(key, q)
        for side in ["min", "max"]:
            add(key + "-" + side, obs[key][side])
    for key in [*PHYSICAL, *HORIZONTAL, "calibrated"]:
        q = collected[key][0]
        for label, factor in dental.SENSORY.items():
            if label != "unit":
                add(key + "-" + label, q * factor / (1 - q + q * factor))
        for rule, ends in [("center", False), ("end", True)]:
            add(
                key + "-" + rule,
                q,
                *posterior("calibrated" if key == "calibrated" else "recorded", ends),
            )
    for key in WALL:
        for variant in ("center", "end", "hard", "halves", "velarH"):
            collected[key + "-" + variant] = wall_sites(WALL[key], variant)
    return collected


def intervals(q, sites, inset):
    # Dental at zero and bilabial at q stay in the inventory, even if a
    # measured L proxy is offset from the incisor line.
    x = np.sort(np.r_[0, q, sites])
    x = x[np.r_[True, np.diff(x) > 1e-10]]
    bounds = (x[1:] + x[:-1]) / 2
    edges = np.r_[0, bounds, min(1, 2 * x[-1] - bounds[-1])]
    index = np.argmin(abs(x[None, :] - sites[:, None]), axis=1)
    unscaled = np.stack([edges[index], edges[index + 1]])
    return inset + (1 - 2 * inset) * unscaled


def check_coordinates(s, geometries):
    count = 0
    for row in s["places"]:
        c = row["config"]
        if (
            c["origin"] != "dental"
            or not c["refined"]
            or c["reverse"]
            or c["width"] != "bisect"
        ):
            continue
        q, sites = geometries[c["spacing"]]
        got = intervals(q, sites, 0.025 if c["inset"] else 0)
        edge = [[cell[k] for cell in row["cells"]] for k in ("from", "to")]
        np.testing.assert_allclose(
            got[:, [0, 1, 2, 3, 4, 3, 2]], edge, atol=2e-14, rtol=0
        )
        count += 1
    assert count == 6
    for q, sites in geometries.values():
        if abs(sites[2] - (1 - q) / 3) + abs(sites[3] - 2 * (1 - q) / 3) < 1e-12:
            np.testing.assert_allclose(
                intervals(q, sites, 0.025), dental.cells(q)[:, :5], atol=2e-14, rtol=0
            )


def measurement_guides(s):
    return dict(
        studio=guides(s)["studio"],
        **{
            name + suffix: ruler(v, base=ref)[0]
            for name, v in MEAN.items()
            for suffix, ref in [("", 0), ("Shift", 2.13)]
        },
    )


def upper_masks(axes):
    flags = []
    for y in axes.values():
        by_bin = []
        for b in BINS:
            by_bin.append(np.stack(list(timing(y, b).values()), axis=1))
        flags.append(np.stack(by_bin))
    return np.stack(flags)


def interiors(mask):
    bounds = {tuple(pair) for pair in PERCENT[mask]}
    return [
        list(pair)
        for pair in sorted(bounds)
        if all(
            (pair[0] + da, pair[1] + db) in bounds
            for da in range(-1, 2)
            for db in range(-1, 2)
            if pair[0] + da >= 0 and pair[1] + db <= 100
        )
    ]


def score_sounds(sites, selectors, y, region_ids, debug=False):
    """All 4,656 pairs, plus a separate evaluation on all 63 full crossings."""
    h, w = dental.local(*sites)
    assert np.all(np.ptp(h, axis=1) < 1 - 1e-8)
    keep = np.flatnonzero(above(y))
    assert len(keep) == 63
    masks = []
    stats = []
    for select in selectors:
        flags = select.root(h[0], w[0], verify=debug)
        # Once one of the five missed, this setting cannot pass.
        for j in [4, 1, 2, 3]:
            k = np.flatnonzero(flags)
            if not len(k):
                break
            flags[k] &= select.direct(h[j], w[j], j, k)
        masks.append((flags[None, :] & (1 << region_ids)) > 0)
        # Recompute all seven candidate syllables at all seven-crossing
        # Studio pairs, without the root screen or breaking early.
        ix = np.array([0, 1, 2, 3, 4, 3, 2])
        f = A[keep, None, None] + WIDTH[keep, None, None] * h[None, ix, :]
        p = carrier(f, w[ix], bins=select.b)
        r = classify(p, y)
        np.testing.assert_array_equal(p[:, [3, 2]], p[:, 5:])
        targets = np.array([0, 1, 2, 3, 4, 5, 5])
        ok = (r["region"] == targets) & r["ok"]
        assert not (ok[:, :5].all(1) & ok[:, 5:].any(1)).any()
        assert np.all(np.ptp(f, axis=-1) < WIDTH[keep, None] - 1e-10)
        np.testing.assert_array_equal(ok[:, :5].all(1), masks[-1][0, keep])
        shares = np.diagonal(r["share"][:, :5], axis1=1, axis2=2)
        stats.append(
            dict(
                matched=ok.sum(0),
                maxHits=ok[:, :5].sum(1).max(),
                sharesMax=shares.max(0),
                bestWorst=shares.min(1).max(),
                full=shares[keep == FULL][0],
            )
        )
    return np.stack(masks, axis=1), stats


def report(hits, tails, axes):
    # Joint intersections require a single interval pair.
    crosses = above(axes["studio"])
    keep = hits[0].all(axis=0)
    pairs = keep & crosses
    upper = tails & hits[:, :, :, None, None]
    with_brow = upper[0].all(axis=0)
    names = list(axes)
    reference = [names.index(k) for k in ("studio", "women", "men")]
    common = upper[reference].all(axis=(0, 1))
    shifted = upper.all(axis=(0, 1))
    return dict(
        all=hits[0].sum(1),
        seven=hits[0][:, crosses].sum(1),
        full=hits[0, :, FULL],
        allStable=keep.sum(),
        sevenStable=pairs.sum(),
        ranges=PERCENT[pairs],
        interior=interiors(pairs),
        alternatives={k: upper[i].all(0).sum(0) for i, k in enumerate(axes) if i},
        byDuration={
            k: PERCENT[mask]
            for k, mask in zip(DURATIONS, with_brow[:, :, 0].T, strict=True)
            if mask.any()
        },
        combined=with_brow.sum(0),
        byBin=upper[0].sum(1),
        anatomical=common.sum(0),
        offset=shifted.sum(0),
    )


def scan(s):
    inventory = cases(s)
    check_coordinates(s, inventory)
    axes = measurement_guides(s)
    selectors = [Selection(b, axes) for b in BINS]
    tail = upper_masks(axes)
    region_ids = np.arange(len(axes))[:, None]
    groups = {}
    for name, inset in [("usual", 0.025), ("zero", 0)]:
        summaries = {}
        masks = {}
        for label, (q, sites) in inventory.items():
            edges = intervals(q, sites, inset)
            hits, obs = score_sounds(
                edges, selectors, axes["studio"], region_ids, label == "ordinal"
            )
            res = report(hits, tail, axes)
            masks[label] = hits
            summaries[label] = dict(q=q, sites=sites, edges=edges, checks=obs, **res)
            if label in PHYSICAL + HORIZONTAL + [
                "ordinal",
                "arc",
                "horizontal",
                "recorded-end",
                "recorded-center",
            ]:
                print(
                    name,
                    label,
                    "seven",
                    res["seven"],
                    "stable",
                    res["sevenStable"],
                    "anatomy",
                    res["anatomical"][0],
                    "H share max",
                    round(float(obs[0]["sharesMax"][4]), 4),
                    flush=True,
                )
        pooled = {}
        for suffix in (
            "",
            "-center",
            "-end",
            *("-" + k for k in dental.SENSORY if k != "unit"),
        ):
            for key, group in [("full", PHYSICAL), ("horizontal", HORIZONTAL)]:
                shared = np.logical_and.reduce(
                    [masks[label + suffix] for label in group]
                )
                pooled[key + suffix] = report(shared, tail, axes)
        groups[name] = dict(rows=summaries, pooled=pooled)
    return dict(
        resolutions=BINS,
        durations=DURATIONS,
        axes=axes,
        count=len(inventory),
        coordinates=WALL,
        groups=groups,
    )


def exclude(h, w, guide, bins):
    """Enclose every seven-crossing interval by subdividing the endpoint box.

    The test rules out a strict Throat majority for this last local sweep.
    Only the two endpoint parameters vary. The time grid and DFT are fixed.
    """
    n = len(h) - 1
    t = np.arange(n) / n
    v = np.r_[0, np.cumsum((h[:-2] + h[1:-1]) / (2 * n))]
    functions = np.stack([t - v, v])
    prob = w[:-1] / w[:-1].sum()
    centered = functions - (functions @ prob)[:, None]
    coeff = np.sqrt(2) * 2 * np.pi * bins * np.sqrt(centered**2 @ prob)
    assert np.all(coeff > 0)
    rms = np.sqrt(w[:-1].mean())
    inside = regions(np.arange(bins + 1) / bins, guide) == 4
    low, high = thresholds(guide)[[0, -1]]
    mid = np.array([[low / 2, (high + 1) / 2]])
    radius = np.array([low, 1 - high]) / 2
    margin = np.inf
    leaves = 0
    worst = 0.0
    for depth in range(36):
        keep = []
        for i in range(0, len(mid), 128):
            x = mid[i : i + 128]
            z = np.sqrt(w[:-1]) * np.exp(2j * np.pi * bins * (x @ functions))
            p = abs(np.fft.fft(z, axis=-1)[:, : bins + 1] / n) ** 2
            if not i:
                a, b = x[0]
                worst = max(
                    worst, np.max(abs(p[0] - carrier(a + (b - a) * h, w, bins=bins)))
                )
                assert worst < 1e-10
            gap = (np.sqrt(p[:, ~inside].sum(1)) - np.sqrt(p[:, inside].sum(1))) / rms
            remaining = gap - coeff @ radius
            safe = remaining > 1e-7
            if safe.any():
                margin = min(margin, remaining[safe].min())
                leaves += safe.sum()
            if (gap < 0).any():
                return dict(excluded=False, counterexample=x[gap.argmin()])
            keep.append(x[~safe])
        mid = np.concatenate(keep)
        if not len(mid):
            return dict(
                excluded=True,
                depth=depth,
                leaves=leaves,
                minResidual=margin,
                maxDFTerror=worst,
            )
        axis = np.argmax(radius * coeff)
        radius[axis] /= 2
        step = np.zeros(2)
        step[axis] = radius[axis]
        mid = np.vstack([mid - step, mid + step])
    return dict(excluded=False, unresolved=len(mid))


def exclusions(s):
    guides_y = guides(s)["studio"]
    inventory = cases(s)
    rows = {}
    for label, inset in (("usual", 0.025), ("zero", 0)):
        for name in PHYSICAL:
            h, w = dental.local(*intervals(*inventory[name], inset))
            rows[label + "/" + name] = {
                bins: exclude(h[4], w[4], guides_y, bins) for bins in BINS
            }
    return rows


def area_share(ab, edges, guide, order):
    """Time quadrature split at exact region crossings. No binned samples."""
    a, b = ab.T
    lo, hi = edges
    fractions = (np.r_[0, thresholds(guide), 1] - a[:, None]) / (b - a)[:, None]
    t = (
        np.arccos(
            1
            - 2
            * np.clip((fractions[:, None, :] - lo[:, None]) / (hi - lo)[:, None], 0, 1)
        )
        / np.pi
    )
    x, weights = np.polynomial.legendre.leggauss(order)
    dt = np.diff(t, axis=-1)
    points = t[..., :-1, None] + (x + 1) * dt[..., None] / 2
    z = (
        lo[None, :, None, None]
        + (hi - lo)[None, :, None, None] * (1 - np.cos(np.pi * points)) / 2
    )
    values = np.sin(np.pi * points) ** 2 * np.sqrt(z * (1 - z))
    mass = dt * (values @ weights)
    return np.diagonal(mass / mass.sum(-1, keepdims=True), axis1=1, axis2=2)


def refinement(guide, reference):
    from direct import evaluate, occupied, direct_check

    ab = PERCENT[above(guide)] / 100
    test = np.flatnonzero((ab == [0.05, 0.95]).all(1))[0]
    edges = intervals(*wall_sites(WALL["recorded"]), 0.025)
    area = area_share(ab, edges, guide, 64)
    error = np.max(abs(area - area_share(ab, edges, guide, 32)))
    assert error < 1e-10
    good = (area > 0.5).all(1)
    a, b = ab.T
    tail_area = occupied(ab, 2 / 3, guide)[:, 5]
    center = regions(b - (b - a) / 8, guide) == 5
    assert center.all() and (tail_area > 0.5).all()
    tests = []
    valid = []
    spark = []
    for n in (1024, 2048, 4096):
        h, w = dental.local(*edges, n)
        assert np.all(np.ptp(h, axis=1) < 1 - 1e-8)
        for pad in (1, 16):
            for bins in BINS:
                rows = []
                for i in range(0, len(ab), 5):
                    left, right = ab[i : i + 5].T
                    paths = left[:, None, None] + (right - left)[:, None, None] * h
                    p = carrier(paths, w, bins=bins, zero_pad=pad)
                    rows.append(classify(p, guide))
                lower = {k: np.concatenate([r[k] for r in rows]) for k in rows[0]}
                hits = (lower["ok"] & (lower["region"] == np.arange(5))).all(1)
                share, major, peak, _, top = evaluate(
                    ab, 2 / 3, "step", guide, bins, n, pad
                )
                matched = hits & major[:, 0]
                strict = matched & peak[:, 0]
                valid.append(np.stack([hits, matched, strict]))
                power = np.diagonal(lower["share"], axis1=1, axis2=2)
                if pad == 1 and bins == 256 and n == 1024:
                    spark = dict(
                        area=area[test],
                        tail_area=tail_area[test],
                        peaks=lower["top"][test],
                        tail_peak=top[test],
                        power=power[test],
                        tail_power=share[test, 0],
                        maxDFTerror=max(
                            direct_check(0.05 + 0.9 * x, z, bins)
                            for x, z in zip(h, w, strict=True)
                        ),
                    )
                    assert spark["maxDFTerror"] < 1e-10
                tests.append(
                    dict(
                        n=n,
                        pad=pad,
                        bins=bins,
                        lower=hits.sum(),
                        upper=matched.sum(),
                        strict=strict.sum(),
                        example=[hits[test], matched[test], strict[test]],
                        power=power[test],
                        tail_power=share[test, 0],
                    )
                )
    percent = PERCENT[above(guide)]
    native = np.logical_and.reduce(valid[: len(BINS)])
    np.testing.assert_array_equal(percent[native[0]], reference["ranges"])
    joint = np.logical_and.reduce(valid)
    return dict(
        example=spark,
        rows=tests,
        maxQuadratureChange=error,
        area=percent[good],
        lower=percent[joint[0]],
        upper=percent[joint[1]],
        strict=percent[joint[2]],
        plusArea=percent[joint[1] & good],
    )


def main():
    flags = argparse.ArgumentParser(description=__doc__)
    flags.add_argument("--check-contours", action="store_true")
    opts = flags.parse_args()
    if opts.check_contours:
        values = contour_values(guides(inputs())["studio"])
        assert values == OBSERVED, values
        print(
            "Checked both clocks, all wall coordinates, per-speaker and control summaries."
        )
        return
    s = inputs()
    result = scan(s)
    primary = result["groups"]["usual"]["rows"]["recorded-center"]
    sensitivity = dict(refinement=refinement(result["axes"]["studio"], primary))
    result.update(
        preset=preset(),
        observed=OBSERVED,
        sensitivity=sensitivity,
        exclusions=exclusions(s),
    )
    dump("mouth.json", result)


if __name__ == "__main__":
    main()
