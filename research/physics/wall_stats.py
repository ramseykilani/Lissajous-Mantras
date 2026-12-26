"""Which physical constriction coordinates recover the order in unseen contexts?"""

from collections import defaultdict
from itertools import product, permutations
import re
import sys
import numpy as np
from scipy.stats import rankdata
from aperture import FOLDER, ALL, RATE
from scoring import dump
from contact_stats import contrast

NAMES = ["L", "V", "R", "Y", "H", "SH"]
CLOSE = ["P", "T", "K", "B", "D", "G", "M", "N"]
KEYS = ["recorded", "shortSlack", "fitEnd", "halfSlack", "allSlack", "calibrated"]
SITES = [0, 2, 3, 0, 2, 3, 0, 2]
TIMES = ["v1", "c25", "c40", "c50", "c60", "c75", "v00", "v25", "v50", "v75", "v90"]
WALL = ["teeth", "halfway", "chord", "lip"]
RULES = ["minimum", "absolute", "relative"]


def data(partial=False):
    rows = []
    for path in sorted(FOLDER.glob("*_r?_*.npz")):
        m = re.match(r"(sub\d+)_2drt_0(\d)_vcv\d_r(\d)", path.name)
        if not m:
            continue
        with np.load(path) as z:
            r = dict(z)
        r.update(speaker=m[1], task=int(m[2]), repeat=int(m[3]))
        r["slack"] = r["duration"] - r["frames"][-1] / RATE
        rows.append(r)
    if not partial:
        assert len(rows) == 84, len(rows)
    return rows


def samples(r, t):
    # Nearest available contour frame at the original 83.28 Hz.
    x = 1 + t * RATE
    a = np.searchsorted(r["frames"], x)
    j = np.clip(a, 1, len(r["frames"]) - 1)
    idx = j - (abs(r["frames"][j] - x) > abs(r["frames"][j - 1] - x)).astype(int)
    return r["data"][idx]


def closure_checks(r, offsets):
    # V1, C and V2 midpoints.
    times = (r["times"][:, 1:] + r["times"][:, :-1]) / 2
    z = samples(r, times[:, None, :] + np.asarray(offsets)[None, :, None])[..., 0, :]
    clock = np.stack([z[..., 0], z[..., 2], z[..., 3:5].min(axis=-1)], axis=-1)
    scores = (clock[:, :, 0] + clock[:, :, 2]) / 2 - clock[:, :, 1]
    rows = []
    for i, name in enumerate(CLOSE[:6]):
        mask = r["sounds"] == name
        rows.append(
            np.mean(scores[mask, :, i % 3], axis=0)
            if mask.any()
            else np.full(len(offsets), np.nan)
        )
    return np.stack(rows)


def calibrate(rows):
    grid = np.arange(-60, 61) / RATE
    out = {}
    diag = []
    for r in rows:
        if r["task"] != 1:
            continue
        scores = closure_checks(r, grid)
        k = np.nanargmax(np.nanmean(scores[:3], axis=0))
        out[r["speaker"], r["repeat"]] = grid[k]
        diag.append(
            [
                r["slack"],
                grid[k],
                *np.nanmean(scores[:3, [60, k]], axis=0),
                *np.nanmean(scores[3:, [60, k]], axis=0),
            ]
        )
    return out, np.array(diag)


def reslice(rows, lags, clock):
    cols = []
    for r in rows:
        if clock == "shortSlack" and abs(r["slack"]) > 0.1:
            continue
        a, b, c, d = r["times"].T
        t = np.column_stack(
            [
                (a + b) / 2,
                *[b + (c - b) * u for u in [0.25, 0.4, 0.5, 0.6, 0.75]],
                *[c + (d - c) * u for u in [0, 0.25, 0.5, 0.75, 0.9]],
                a + 0.75 * (b - a),
                a + 0.9 * (b - a),
                b,
            ]
        )
        if clock == "fitEnd":
            t *= 1 - r["slack"] / r["duration"]
        elif clock == "halfSlack":
            t -= 0.5 * r["slack"]
        elif clock == "allSlack":
            t -= r["slack"]
        elif clock == "calibrated":
            if (r["speaker"], r["repeat"]) not in lags:
                continue
            t += lags[r["speaker"], r["repeat"]]
        ok = (t[:, 0] >= 0) & (t[:, 10] <= r["frames"][-1] / RATE)
        for vowel, phone, z, ds in zip(
            r["vowels"][ok],
            r["sounds"][ok],
            samples(r, t[ok]),
            np.diff(r["times"], axis=1)[ok],
        ):
            cols.append((r["speaker"], vowel, phone, r["repeat"], z[:11], z[11:], ds))
    return dict(
        zip(
            ["speaker", "vowel", "phone", "repeat", "x", "previous", "durations"],
            map(np.array, zip(*cols)),
        )
    )


def location(row, rule, t):
    x = row["x"]
    gap = x[:, t, 0]
    center = x[:, t, 1]
    chord = x[:, t, 2]
    avg = (x[:, 0, 0] + x[:, 8, 0]) / 2
    delta = avg - gap
    idx = {
        "minimum": -gap,
        "absolute": delta,
        "relative": delta / np.maximum(avg, 0.01),
    }[rule].argmax(axis=1)
    pick = np.arange(len(x)), idx
    tooth = abs(center[pick] - center[:, 1])
    values = np.column_stack(
        [tooth, np.where(idx == 1, center[:, 1] / 2, tooth), chord[pick], center[pick]]
    )
    return values, idx


def panels(data, z, labels, keep=None):
    arr = []
    for s in np.unique(data["speaker"]):
        mask = data["speaker"] == s
        if keep is not None:
            mask &= keep
        g = [mask & (data["phone"] == c) for c in labels]
        if all(a.any() for a in g):
            arr.append([np.median(z[a], axis=0) for a in g])
    return np.array(arr)


def rank(x, order=False):
    # (speaker, consonant, system). Whole-label permutations. Rank ties
    # to 1e-8 tract units before scoring.
    if not len(x):
        return {"n": 0}
    n, k, _ = x.shape
    c = x.mean(axis=0)
    result = dict(
        n=n,
        mean=c,
        sd=x.std(axis=0),
        ordered=(np.diff(x, axis=1) > 0).all(axis=1).sum(axis=0),
        meanOrdered=(np.diff(c, axis=0) > 0).all(axis=0),
        positive=(np.diff(x, axis=1) > 0).sum(axis=0),
    )
    if order:
        ref = np.arange(k) - (k - 1) / 2
        score = rankdata(np.round(c, 8), axis=0) - (k + 1) / 2
        null = np.array(list(permutations(ref))) @ score
        rho = null[0] / np.maximum(
            1e-12, np.linalg.norm(score, axis=0) * np.linalg.norm(ref)
        )
        result.update(
            rho=rho,
            atLeast=(null >= null[0] - 1e-10).sum(axis=0),
            total=len(null),
            paired=contrast(np.diff(x, axis=1)),
        )
    return result


def assess(d, rule, t, subgroups=False):
    z, idx = location(d, rule, t)
    out = {}
    for key, lab in [
        ("voiceless", CLOSE[:3]),
        ("voiced", CLOSE[3:6]),
        ("five", NAMES[:5]),
        ("six", NAMES),
    ]:
        cells = panels(d, z, lab)
        out[key] = rank(cells, subgroups)
        if subgroups:
            for condition in ["AA", "IY", "UW", 1, 2]:
                ok = (
                    d["vowel"] == condition
                    if isinstance(condition, str)
                    else d["repeat"] == condition
                )
                out[key][str(condition)] = rank(panels(d, z, lab, ok))
    if subgroups:
        out["identity"] = {}
        for k in ALL:
            mask = d["phone"] == k
            out["identity"][k] = dict(
                n=int(mask.sum()),
                counts=np.bincount(idx[mask], minlength=6),
                center=np.percentile(z[mask], [25, 50, 75], axis=0),
            )
    return out


def gap_tests(d, classes=NAMES):
    """Paired repetition generalization, matched on speaker and vowel.
    Support is the same in both directions. Quantify residual identity by
    cross-repetition projection on the mid-C difference vectors.
    """
    selected = []
    nsets = 0
    gaps = d["x"][:, :, 0, :]
    for s in np.unique(d["speaker"]):
        srows = []
        for v in ["AA", "UW", "IY"]:
            y = (d["speaker"] == s) & (d["vowel"] == v)
            common = [y & (d["phone"] == c) for c in classes]
            if any(not np.any(z & (d["repeat"] == r)) for z in common for r in [1, 2]):
                continue
            nsets += 1
            pair = np.array(
                [
                    [np.mean(gaps[m & (d["repeat"] == r)], axis=0) for m in common]
                    for r in [1, 2]
                ]
            )
            # shape (2 reps, k sounds, t frames, 6 distances)
            dist = ((pair[:, None] - pair[::-1, :, None]) ** 2).sum(axis=-1)
            guess = dist.argmin(axis=2)
            correct = (guess == np.arange(len(classes))[None, :, None]).mean(
                axis=(0, 1)
            )
            contrastive = pair - pair.mean(axis=1, keepdims=True)
            signal = (contrastive * contrastive[::-1]).sum(axis=(1, 3)).mean(axis=0)
            proj = (
                (contrastive * contrastive[::-1, :, 3:4, :])
                .sum(axis=(1, 3))
                .mean(axis=0)
            )
            srows.append(np.stack([correct, signal, proj]))
        if srows:
            selected.append(np.stack(srows).mean(axis=0))
    if not selected:
        return {"n": 0}
    x = np.array(selected)
    means = x.mean(axis=0)
    rng = np.random.default_rng(335)
    boot = x[rng.integers(0, len(x), size=(5000, len(x)))].mean(axis=1)
    return dict(
        n=len(x),
        groups=nsets,
        classes=classes,
        chance=1 / len(classes),
        accuracy=means[0],
        ci=np.quantile(boot[:, 0], [0.025, 0.975], axis=0),
        strength=means[1],
        beta=means[2] / means[1, 3],
        betaCI=np.quantile(boot[:, 2] / boot[:, 1, 3, None], [0.025, 0.975], axis=0),
    )


def validate(rows, lags, diag):
    out = {}
    for clock in KEYS:
        good = []
        for r in rows:
            if clock == "shortSlack" and abs(r["slack"]) > 0.1:
                continue
            targets = (
                CLOSE[:6] if r["task"] == 1 else CLOSE[6:] if r["task"] == 2 else []
            )
            if not targets:
                continue
            if clock == "calibrated" and (r["speaker"], r["repeat"]) not in lags:
                continue
            d = reslice([r], lags, clock)
            aperture = d["x"][:, :, 0, :]
            vavg = (aperture[:, 0] + aperture[:, 8]) / 2
            z = vavg - aperture[:, 3]
            for i, symbol in enumerate(targets):
                mask = d["phone"] == symbol
                if not mask.any():
                    continue
                vals = z[mask]
                if symbol in ("K", "G"):
                    delta = vavg[mask, 3:5].min(axis=1) - aperture[mask, 3, 3:5].min(
                        axis=1
                    )
                else:
                    delta = vals[:, SITES[CLOSE.index(symbol)]]
                good.append((r["speaker"], symbol, delta.mean()))
        result = {}
        for key, labels in [
            ("calibration", "PTK"),
            ("verification", "BDG"),
            ("nasals", "MN"),
        ]:
            per = defaultdict(list)
            for s, phone, value in good:
                if phone in labels:
                    per[s].append(value)
            z = np.array([np.mean(g) for g in per.values()])
            if len(z):
                result[key] = contrast(z)
        out[clock] = result
    return out


def run(partial=False):
    rows = data(partial)
    if not rows:
        raise ValueError("Run aperture.py first")
    all_rows = rows
    rows = [r for r in rows if len(r["times"])]
    lags, diag = calibrate(rows)
    if partial:
        rows = [r for r in rows if (r["speaker"], r["repeat"]) in lags]
    stats = dict(
        availableTasks=len(all_rows),
        frames=sum(len(r["frames"]) for r in all_rows),
        tasks=len(rows),
        subjects=len(set(r["speaker"] for r in rows)),
        matched=sum(len(r["times"]) for r in rows),
        available=sum(int(r["available"]) for r in all_rows),
        slack=np.percentile([r["slack"] for r in rows], [0, 25, 50, 75, 100]),
        calibration=np.percentile(diag, [0, 25, 50, 75, 100], axis=0),
        controls=validate(rows, lags, diag),
    )
    print(
        "timing",
        stats["tasks"],
        stats["matched"],
        stats["available"],
        "slack",
        np.round(stats["slack"], 3),
        "lag",
        np.round(stats["calibration"][:, 1], 3),
    )
    out = dict(info=stats, axes=WALL, times=TIMES, models={})
    for clock in KEYS:
        print(
            clock,
            {
                k: round(float(v["mean"]), 3)
                for k, v in stats["controls"][clock].items()
            },
            flush=True,
        )
        if not stats["controls"][clock]:
            continue
        d = reslice(rows, lags, clock)
        result = dict(n=len(d["x"]), subjects=len(set(d["speaker"])), gap={}, scores={})
        for name, lab in [("all", NAMES), ("five", NAMES[:5]), ("stops", CLOSE[:6])]:
            result["gap"][name] = gap_tests(d, lab)
        for rule, t in product(RULES, [2, 3, 4]):
            if len(set(d["phone"])) < len(ALL):
                continue
            s = assess(d, rule, t, t == 3)
            result["scores"][rule + "-" + TIMES[t]] = s
            if (
                t == 3
                and clock in ["recorded", "shortSlack", "calibrated"]
                and s["six"]["n"]
            ):
                print(
                    rule,
                    "controls",
                    s["voiceless"]["ordered"][-1],
                    s["voiced"]["ordered"][-1],
                    "five/six",
                    s["five"]["ordered"][0],
                    s["six"]["ordered"][0],
                    "means",
                    np.round(s["six"]["mean"][:, 0], 3),
                    flush=True,
                )
        out["models"][clock] = result
        if result["gap"]["all"]["n"]:
            print(
                "Identity",
                np.round(result["gap"]["all"]["accuracy"], 2),
                "carry",
                np.round(result["gap"]["all"]["beta"], 2),
                flush=True,
            )
    if not partial:
        dump("aperture.json", out)
    return out


if __name__ == "__main__":
    run("--partial" in sys.argv)
