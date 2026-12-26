"""Write only de-identified aggregate results to research/results. Never upload.

With --check compare a build to the saved tables instead. The core tables are
reproducible from the application, Python math and the historical revision alone.
"""

import argparse
import csv
import io
import json
import math
from pathlib import Path
from scoring import CACHE
import numpy as np

DEST = Path(__file__).resolve().parents[1] / "results"
NAMES = ["Laṃ", "Vaṃ", "Raṃ", "Yaṃ", "Haṃ", "Śaṃ", "Ṣaṃ"]
REGIONS = ["Root", "Sacral", "Navel", "Heart", "Throat", "Brow", "Crown"]


def load(stem):
    return json.loads((CACHE / (stem + ".json")).read_text(encoding="utf8"))


def only(x, *fields):
    return {k: x[k] for k in fields}


def clean(x):
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items()}
    if isinstance(x, (np.ndarray, tuple, list)):
        return [clean(v) for v in x]
    if isinstance(x, np.generic):
        return clean(x.item())
    if isinstance(x, float):
        if not math.isfinite(x):
            raise ValueError("Undefined statistic")
        return round(x, 10)
    return x


def render(data):
    if isinstance(data, list):
        f = io.StringIO()
        writer = csv.DictWriter(f, fieldnames=list(data[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(clean(data))
        return f.getvalue()
    return json.dumps(clean(data), ensure_ascii=False, indent=2, allow_nan=False) + "\n"


def case(name, row, i):
    r = REGIONS[row["target"]]
    if r != REGIONS[min(i, 5)]:
        raise ValueError("Changed case order")
    near = "|".join(REGIONS[k] for k in row["regions99"])
    return dict(
        model=name,
        sound=NAMES[i],
        target=r,
        **only(row, "lo", "hi", "span", "peak", "centroid", "q05", "q95"),
        regions99=near,
        greatestShare=REGIONS[row["major"]],
        **only(row, "targetShare", "unique", "majority", "joint", "inside"),
        targetDwell=row["dwell"][row["target"]],
        **dict(zip(REGIONS, row["share"], strict=True)),
    )


def additional_geometry():
    direct = load("direct")
    spec = load("specificity")
    timing = {
        k: {
            **only(r, "cut", "fullAreaCenter", "fullDwell", "step"),
            **only(r["tests"]["step/256"], "full", "seven"),
        }
        for k, r in direct["windows"].items()
    }
    return dict(
        finalPhase=dict(identity=direct["identity"], windows=timing),
        graded=only(load("graded"), "grid", "tolerances"),
        simpleControl=spec["studio"]["reference_default"]["5"],
        rangesFromFullSuccesses=spec["rescaled"],
        envelope=load("envelope"),
        coda=load("coda")["summary"],
        suffix=load("suffix"),
        mechanics=load("mechanics")["lower"],
        design=load("design"),
        duration=load("duration"),
        seated=only(load("body"), "placements", "grid"),
        dental=only(load("dental_geometry"), "contact", "crossings", "covers"),
    )


def additional_evidence():
    k = load("kinetic")
    mem = load("memory")
    d = load("dental")
    return dict(
        ringing=dict(
            widths=mem["widths"],
            intervals=mem["pb"]["all"],
            span=mem["span"],
            replicas=mem["dvtd"]["measured"],
            thresholds=mem["thresholds"]["1024/256"],
        ),
        shapeChecks=only(load("stress"), "repeats", "permutations", "noise"),
        contactPersistence={
            **only(k, "names", "repeatChannels", "repeatNames"),
            "test": k["test"]["primary"],
            "validation": k["validation"]["primary"],
            "paired40": k["test"]["paired40"],
            "recurrence": k["recurrence"]["primary"]["equalType"],
        },
        dental={
            name: only(
                c["bilabials"],
                "n",
                "trials",
                "mean",
                "min",
                "max",
                "interval95",
                "over13",
                "tokensOver13",
            )
            for name, c in d["dynamic"]["clocks"].items()
        },
        outputSymbols=load("blank"),
        alignmentCheck=load("spelling-5"),
        maskedOnset=load("context")["unknownOnset"]["लवरयह"]["primary"],
        acousticEnergy=load("energy")["aggregate"],
        carry=load("carry")["all"]["all"]["beta"],
        calibration=load("calibration")["diagnostic"],
        finalPortion=load("onset")["summary"],
        hearing=load("perception")["summary"],
        effort=only(load("effort"), "histogram", "rankHistogram"),
        commonMotion=load("contrast")["summary"],
        projections=load("manifold")["summary"],
    )


def geometry():
    s = load("sweeps")
    z = load("limits")
    o = load("om")
    u = load("upper_tests")
    ranges = load("ranges")
    g = s["grid"]
    for group in ["studio", "bands", "even"]:
        for key in ("distinct", "peak", "stable"):
            d = g[group][key]
            assert sum(d["counts"]) == d["n"] == g["distinct"]
    inventory = []
    for row in s["inventory"]["rows"]:
        for mode in ["live", "local"]:
            if mode not in row:
                continue
            r = row[mode]
            inventory.append(
                dict(
                    mode=mode,
                    spelling=row["text"],
                    ipa=" ".join(row["phones"]),
                    petal=REGIONS[row["petal"]],
                    peak=r["peak"],
                    major=REGIONS[r["major"]],
                    targetShare=r["targetShare"],
                    **dict(zip(REGIONS, r["share"], strict=True)),
                )
            )
    modelRows = [
        case(k, r, i) for k, trial in s["cases"].items() for i, r in enumerate(trial)
    ]
    summary = dict(
        comparison=s["compatibility"],
        grid=only(
            g,
            "intervals",
            "uniqueIntervals",
            "settings",
            "distinct",
            "numberOfTransforms",
        ),
        guide={
            k: only(
                g[k],
                "distinct",
                "stable",
                "permutation",
                "peak",
                "peakPermutation",
                "bins",
            )
            for k in ["studio", "bands", "even"]
        },
        bounds=z["settings"],
        flexible={k: v["five"]["maxWorstMass"] for k, v in z["cases"].items()},
        controls=only(s["inventory"], "live", "local"),
        upper=only(u, "total", "agreement", "endingMaximum", "timing"),
        cluster={
            k: only(v, "distinctLower", "settings", "alsoBrow", "maxBrow")
            for k, v in u["clusters"].items()
        },
        symmetry={
            k: only(v, "relativeError", "noncentral", "total")
            for k, v in o["symmetry"].items()
        },
        plots=o["plots"],
        placements={
            k: only(
                v,
                "count",
                "distinctSpanCount",
                "containAll",
                "sharedSuccessCount",
                "sixSha",
                "sixSsa",
            )
            for k, v in ranges["regions"].items()
        },
    )
    # Score the two independent interpretive readings in exact 1/4000 units.
    positions = []
    edges = [360, 1000, 1720, 2480, 3150, 3750]

    def region(h):
        return sum(h >= v for v in edges)

    shared = {tuple(x) for x in ranges["sharedAll"]}
    nested = {tuple(x) for x in ranges["nestAll"]}
    for (i, j), row in zip(o["positions"], o["lookup"], strict=True):
        a, h, m = 39 * i + j, 20 * (i + j), i + 39 * j
        a0, h0, m0 = map(region, [a, h, m])
        if m0 != row[5] or region(40 * j) != row[6]:
            raise AssertionError((i, j, row))
        positions.append(
            dict(
                lowPct=i,
                highPct=j,
                A=a / 4000,
                U=h / 4000,
                M=m / 4000,
                ARegion=REGIONS[a0],
                URegion=REGIONS[h0],
                MRegion=REGIONS[m0],
                allSeven=40 * i < edges[0] and 40 * j > edges[5],
                containsLocal=(i, j) in nested,
                sharedFive=(i, j) in shared,
                navelHeartMouth=a0 == 2 and h0 == 3 and 2800 < m < 3500,
                navelThroatCrown=(a0, h0, m0) == (2, 4, 6),
                rawPeak=row[0],
                rawTie=bool(row[1]),
                highestShare=REGIONS[int(row[2])],
                leftRegion=REGIONS[int(row[3])],
                rightRegion=REGIONS[int(row[4])],
                **dict(zip(REGIONS, row[7:], strict=True)),
            )
        )
    for key in ["allSeven", "navelHeartMouth", "navelThroatCrown"]:
        rows = [r for r in positions if r[key]]
        summary.setdefault("interpretations", {})[key] = dict(
            n=len(rows),
            entersBrow=sum(r["highPct"] > 78.75 and r["lowPct"] < 93.75 for r in rows),
            entersCrown=sum(r["highPct"] > 93.75 for r in rows),
            bottomTopThirds=sum(r["lowPct"] <= 33 and r["highPct"] >= 67 for r in rows),
        )
    upper = []
    for k, q in u["readings"].items():
        for setting, r in q.items():
            if not isinstance(r, dict) or "share" not in r:
                continue
            upper.append(
                dict(
                    spelling=k,
                    ipa=" ".join(q["phones"]),
                    timing=setting,
                    **only(r, "lo", "hi", "peak"),
                    **dict(zip(REGIONS, r["share"], strict=True)),
                )
            )
    if len(upper) != u["total"]:
        raise ValueError("Incomplete alternate reading table")
    bounds = []
    p = load("prefix")
    for k, entries in load("persistence").items():
        r = p["rows"].get("studio/" + k)
        for i, b in enumerate(entries):
            line = r[i] if r else None
            if line:
                assert b["text"] == line["text"]
            n, bins = map(int, k.split("/"))
            bounds.append(
                dict(
                    sound=NAMES[i],
                    samples=n,
                    intervals=bins,
                    **only(
                        b, "vowelTime", "nasalTime", "excludedThrough", "possibleBy"
                    ),
                    ceilingAtVowel=line["simple"]["shareCeiling"] if line else None,
                    suffixEnergyFraction=line["suffixFraction"] if line else None,
                    upperAtLastExclusion=b["lastExcluded"]["upper"],
                    lowerAtWitness=b["firstWitness"]["lower"],
                )
            )
    return {
        "models.csv": modelRows,
        "inventory.csv": inventory,
        "ranges.csv": positions,
        "readings.csv": upper,
        "bounds.csv": bounds,
        "geometry.json": summary,
        "coreSupplement.json": additional_geometry(),
    }


def evidence():
    from spoken import ROOT as INTRO

    v = load("movement")["primary"]["release-full"]["overall"]
    a = load("speech_axis")
    c = load("contacts")["sections"]["pooled"]
    r = load("replication")
    m = load("reduced")
    trial = load("isolated")
    rulers = load("rulers")
    p = load("port")
    fading = load("transfer")
    series = fading["settings"].values()
    projections = {}
    for observed in [False, True]:
        rows = [
            v
            for k, v in trial["projections"].items()
            if (k.split("/")[-2] == "observed") == observed
        ]
        projections["self" if observed else "independent"] = dict(
            n=len(rows),
            maxFive=max(sum(v["success"][:5]) for v in rows),
            allShorter=sum(all(v["shorter"][:5]) for v in rows),
            firstLowerThanLast=sum(v["omRise"] > 0 for v in rows),
        )
    ref = trial["settings"]["40/-30/logMel"]
    width = np.asarray(ref["extent"])[:, 0]
    assert all(v > 0 for v in width)
    raw = dict(
        labels=trial["labels"],
        counts=[rulers["counts"][k] for k in trial["labels"]],
        relativeDiameter=width / width[-1],
        secondOmRatio=ref["secondOm"][0] / width[-1],
        projections=projections,
        diameters={k: rulers["summary"][k]["allFive"] for k in ("9", "17", "33", "65")},
        endsOnly=rulers["summary"]["endsOnly"],
    )
    speech = {
        k: dict(info=a[k]["info"], counts=a[k]["counts"], summary=a["summary"][k])
        for k in ("scholar", "inTheWild")
    }
    speech.update(sharedTexts=a["sharedTexts"], scalar=a["summary"]["metrics"])
    report = dict(
        contactTest={
            **only(c, "speakers", "sentences", "accepted"),
            "aum": only(c["phones"]["aum"], "forehead", "temple"),
        },
        contactValidation={
            **only(
                r, "speakers", "sentences", "accepted", "overlap", "timing", "sensors"
            ),
            "aum": r["wide"]["aum"],
            "matched": r["narrow"]["nominal"][1]["all"],
        },
        motion=only(v, "speakers", "n", "rmse"),
        fading=dict(
            n=sum(v["n"] for v in series),
            mostHits=max(v["maximum"] for v in series),
            minSpan=min(v["minSpan"] for v in series),
            maximumMeanPower=max(v["maxMeanTargetPower"] for v in series),
        ),
        replica=dict(
            official=load("bench")["summary"]["all"],
            **{k: v["summary"]["all"] for k, v in m.items()},
        ),
        speech=speech,
        isolated=raw,
        port=p["proof"],
    )
    assert len(trial["labels"]) == 8 and raw["counts"][-1] == 1
    assert len(a["summary"]["metrics"]["accepted"]) == 4
    # The file addresses and hashes identify the public exercise versions.
    # No speech, speaker identifiers, per-recording features or transcripts.
    files = [
        only(x, "site", "key", "url", "sha256") for x in load("lessons")["entries"]
    ]
    files.extend(
        dict(site="introductory", key=k, url=INTRO + k + ".mp3", sha256=v)
        for k, v in load("spoken")["sha256"].items()
    )
    assert len(files) == 339
    trajectories = [
        case("measured", v, i) for i, v in enumerate(fading["baseline"]["0"])
    ]
    acoustic = []
    for k, v in trial["settings"].items():
        window, gate, method = k.split("/")
        for i, metric in enumerate(trial["axes"]):
            vals = [x[i] for x in v["extent"]]
            acoustic.append(
                dict(
                    windowMs=window,
                    gateDb=gate if gate != "0" else "energy_01_99",
                    representation=method,
                    measure=metric,
                    **dict(zip(NAMES + ["Oṃ"], vals, strict=True)),
                    secondOm=v["secondOm"][i],
                )
            )
    return {
        "evidence.json": report,
        "empiricalSupplement.json": additional_evidence(),
        "exercises.csv": files,
        "tract-fractions.json": dict(
            vowel=load("dental_geometry")["figure"]["a"]["q"],
            closure=load("dental")["dynamic"]["clocks"]["recorded"]["bilabials"][
                "mean"
            ],
        ),
        "measured.csv": trajectories,
        "widths.csv": acoustic,
    }


def save(data, folder=DEST, check=False):
    if not check:
        folder.mkdir(exist_ok=True, parents=True)
    mismatch = []
    for path, table in data.items():
        target = folder / path
        output = render(table)
        if check:
            if not target.exists() or target.read_text(encoding="utf8") != output:
                mismatch.append(path)
        else:
            target.write_text(output, encoding="utf8", newline="")
        print(path, len(output), "characters")
    if mismatch:
        raise ValueError("Differences in " + ", ".join(mismatch))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument(
        "--core", action="store_true", help="No external datasets required"
    )
    parser.add_argument("--output", type=Path, default=DEST)
    args = parser.parse_args()
    data = geometry()
    if not args.core:
        data.update(evidence())
    save(data, args.output, args.check)


if __name__ == "__main__":
    main()
