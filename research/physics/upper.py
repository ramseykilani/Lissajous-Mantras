"""Score the additional teaching sequences independently of the simulator.

All cluster compositions in this file are sensitivity tests. A single-onset
rule provides no prediction for clusters or for onset-free nasal vowels.
"""

import json
import numpy as np
from scoring import CACHE, inputs, guides, carrier, detail, classify, dump
from sweeps import MIX, geometry, render
from limits import capacity

LOWER = "लवरयह"
SPELLINGS = ["ं", "ँ", "म्"]


def readings(rows, y):
    # Confirm that the two kinds of diacritic have the same numerical reading
    # under the published parser even if a described IPA realization differs.
    out = {}
    for word, r in rows.items():
        item = {key: r[key] for key in ["phones", "ids", "times"]}
        for name, curve in r["profiles"].items():
            z = detail(curve["power"], y)
            item[name] = {
                "lo": curve["lo"],
                "hi": curve["hi"],
                "peak": z["peak"],
                "regions": z["regions99"],
                "share": z["share"],
            }
        out[word] = item
    return out


def compare(rows, y):
    groups = {}
    for final in SPELLINGS:
        names = [c + final for c in LOWER]
        paired = {}
        for key in rows[names[0]]["profiles"]:
            pp = [rows[k]["profiles"][key] for k in names]
            power = np.stack([p["power"] for p in pp])
            guide = classify(power, y)
            spans = np.array([p["hi"] - p["lo"] for p in pp])
            targets = np.arange(5)
            paired[key] = dict(
                peak=guide["top"],
                share=guide["share"][targets, targets],
                span=spans,
                hit=(guide["region"] == targets) & guide["ok"] & (spans < 1 - 1e-10),
                worst=capacity(power)["maxWorstMass"],
            )
        groups[final] = paired
    return groups


def combinations(first, last):
    """22 rules independent of labels, including an interval enclosing both."""
    q = np.arange(21)[:, None] / 20.0
    endpoints = first + q * (last - first)
    low = min(first[0], last[0])
    high = max(first[1], last[1])
    return np.concatenate([endpoints, [[low, high]]])


def cluster(s, rows, y):
    # For k + ṣ the inputs to the place transform are the same two classes
    # as the fifth and seventh stimuli. Verify against the actual parsed cells.
    entry = rows["क्षं"]
    assert entry["ids"][:2] == ["ka", "ssa"]
    p = {r["text"]: r for r in s["baseline"]}
    assert p["कं"]["cell"] == p["हं"]["cell"] and p["षं"]["ids"][0] == "ssa"
    live = entry["profiles"]["studio"]
    h = np.array(live["h"])
    area = np.array(live["area"])
    angle = 2 * np.arccos(np.sqrt(np.clip(h, 0, 1))) / np.pi
    travel = np.r_[0, np.cumsum(abs(np.diff(angle)))]
    ref = (h[None], area[None], (travel / travel[-1])[None])
    all_cells = geometry(s)
    with np.load(CACHE / "comparisons.npz") as raw:
        cols = "which geometry gesture mixture bins studio_ok studio_region span signature".split()
        pack = {k: raw[k] for k in cols}
    output = {}
    for bins in [128, 256, 384]:
        ok = (
            pack["studio_ok"][:, :5]
            & (pack["studio_region"][:, :5] == np.arange(5))
            & (pack["span"][:, :5] < 1 - 1e-10)
        )
        good = np.flatnonzero((pack["bins"] == bins) & ok.all(axis=1))
        stats = []
        for k in good:
            ix = pack["which"][pack["geometry"][k]]
            gestures = all_cells[ix]
            combo = combinations(gestures[4], gestures[6])
            dyn = s["dynamics"][pack["gesture"][k]]
            a, w = render(ref, combo[:, None, :], dyn, MIX[pack["mixture"][k]])
            result = classify(carrier(a[:, 0], w[:, 0], bins=bins), y)
            q = result["share"][:, 5]
            hit = (
                result["ok"]
                & (result["region"] == 5)
                & (np.ptp(a[:, 0], axis=1) < 1 - 1e-10)
            )
            stats.append((q, hit))
        share, hits = map(np.stack, zip(*stats))
        output[str(bins)] = dict(
            passingTuples=len(good),
            distinctLower=len(np.unique(pack["signature"][good])),
            settings=hits.size,
            alsoBrow=hits.sum(),
            maxBrow=share.max(),
            meanByRule=share.mean(axis=0),
            bestByRule=share.max(axis=0),
            countByRule=hits.sum(axis=0),
        )
    return output


def main():
    s = inputs()
    y = guides(s)["studio"]
    raw = json.loads((CACHE / "upper.json").read_text(encoding="utf8"))
    rows = {v["word"]: v for v in raw}
    key = "studio"
    check = 0.0
    for p in s["baseline"]:
        if p["text"] in rows:
            check = max(
                check,
                np.max(
                    np.abs(
                        np.asarray(p["live"]["power"])
                        - rows[p["text"]]["profiles"][key]["power"]
                    )
                ),
            )
    if check > 1e-10:
        raise ValueError("Mismatch with Studio export")
    changes = []
    for start in [*LOWER, "श", "ष", "क्ष", "अ", "इ", "उ", "ऊ"]:
        for suffix in SPELLINGS[1:]:
            a, b = [rows[start + end]["profiles"][key] for end in ["ं", suffix]]
            changes.append(np.max(np.abs(np.array(a["power"]) - b["power"])))
    numbers = readings(rows, y)
    duration = compare(rows, y)
    compounds = cluster(s, rows, y)
    n = sum(len(r["profiles"]) for r in raw)
    print(len(raw), n, check, "spelling maximum", max(changes))
    for word in ["क्षं", "उँ", "उम्", "शं", "ॐ"]:
        q = numbers[word][key]
        print(
            word,
            "motion",
            q["lo"],
            q["hi"],
            "peak",
            q["peak"],
            "upper",
            np.round(q["share"][5:], 3),
        )
    for ending, z in duration.items():
        print(
            ending,
            "best majority of five",
            max(r["hit"].sum() for r in z.values()),
            "maximum with all boundaries free",
            max(r["worst"] for r in z.values()),
        )
    for name, x in compounds.items():
        print(name, x["settings"], x["alsoBrow"], x["maxBrow"])
    dump(
        "upper_tests.json",
        dict(
            total=n,
            agreement=check,
            endingMaximum=max(changes),
            readings=numbers,
            timing=duration,
            clusters=compounds,
        ),
    )


if __name__ == "__main__":
    main()
