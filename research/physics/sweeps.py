"""Unfitted grid over location, motion, spatial mixing and transform resolution."""

import itertools
import csv
import numpy as np
from scoring import CACHE, inputs, guides, carrier, classify, detail, verify, dump

PLACEMENT = dict(
    spacing="ordinal",
    refined=True,
    origin="dental",
    reverse=False,
    inset=True,
    width="bisect",
)
MIX = np.arange(11) / 10
BINS = (128, 256, 384)
KEYS = (
    "spacing",
    "refined",
    "origin",
    "reverse",
    "inset",
    "width",
    "mode",
    "clock",
    "common",
    "bins",
)
RAW = ("live", "old", "distance", "cubic")


def source(s, n=1024):
    if s["n"] % n:
        raise ValueError(n)
    step = s["n"] // n
    h, w = [
        np.array([p["live"][k][::step] for p in s["results"]])
        for k in ("height", "area")
    ]
    travel = np.array([p["travel"][::step] for p in s["results"]])
    return h, w, travel


def geometry(s):
    return np.array([[[c["from"], c["to"]] for c in p["cells"]] for p in s["places"]])


def motion(t, clock):
    if clock == "cosine":
        return 0.5 - 0.5 * np.cos(np.pi * t)
    if clock == "acceleration":
        return t * t * (3 - 2 * t)
    if clock == "jerk":
        return t**3 * (10 + t * (-15 + 6 * t))
    raise ValueError(clock)


def render(ref, cells, dynamics, mix=0):
    """Broadcast groups of places over tokens, then time samples."""
    live, area, travel = ref
    t = np.linspace(0, 1, live.shape[-1])
    mode = dynamics["mode"]
    u = (
        live
        if mode == "project"
        else travel
        if mode == "travel"
        else motion(t, dynamics["clock"])
    )
    lo = cells[..., :1]
    local = lo + (cells[..., 1:] - lo) * u
    h = local + mix * (live - local)
    if mode == "project" or mode == "travel":
        w = area
    elif mode == "full":
        w = 2 * np.sqrt(np.maximum(0, u * (1 - u)))
    else:
        radius = np.sin(np.pi * t)
        radius[[0, -1]] = 0
        w = (
            2
            * radius ** (4 if mode == "fade" else 2)
            * np.sqrt(np.maximum(0, local * (1 - local)))
        )
    return h, np.broadcast_to(w, h.shape)


def reference_index(s):
    return next(i for i, p in enumerate(s["places"]) if p["config"] == PLACEMENT)


def compatibility(s):
    ref = source(s)
    errors = []
    for i, p in enumerate(s["results"]):
        for j, name in enumerate(["live", "cubic"]):
            raw = p[name]
            errors.append(
                verify(carrier(raw["height"][::4], raw["area"][::4]), s["checks"][i][j])
            )
    cell = geometry(s)[reference_index(s)]
    for j, d in enumerate(s["dynamics"]):
        f, w = render(ref, cell, d)
        for i, p in enumerate(carrier(f, w)):
            errors.append(verify(p, s["checks"][i][j + 2]))
    print(
        "Compared",
        len(errors),
        "TypeScript spectra. Max error (normalized bins, energy):",
        np.max(errors, axis=0),
    )
    return {"cases": len(errors), "maximum": np.max(errors, axis=0)}


def conditions(s):
    cells = geometry(s)
    cases = {
        k: [
            {"height": np.array(p[k]["height"]), "area": np.array(p[k]["area"])}
            for p in s["results"]
        ]
        for k in RAW
    }
    base = source(s, 4096)
    for loc, delta in [
        ("reference", {}),
        ("arc", {"spacing": "arc"}),
        ("horizontal", {"spacing": "horizontal"}),
        ("coarse", {"refined": False}),
        ("noInset", {"inset": False}),
        ("nearest", {"width": "nearest"}),
        ("fixed", {"width": "fixed"}),
        ("palatal", {"origin": "palatal"}),
        ("labial", {"origin": "labial"}),
        ("anterior", {"origin": "throat"}),
        ("retroflex", {"origin": "retroflex"}),
        ("studio", {"origin": "studio"}),
    ]:
        i = next(
            i
            for i, item in enumerate(s["places"])
            if item["config"] == {**PLACEMENT, **delta}
        )
        for j, dynamics in enumerate(s["dynamics"]):
            if loc != "reference" and j:
                break
            h, w = render(base, cells[i], dynamics)
            name = loc if j == 0 else dynamics["mode"] + "-" + dynamics["clock"]
            cases[name] = [{"height": a, "area": b} for a, b in zip(h, w)]
    return cases


def examples(s):
    guide = guides(s)["studio"]
    out = {}
    for name, frames in conditions(s).items():
        report = []
        for i, z in enumerate(frames):
            target = min(i, 5)
            h, w = z["height"], z["area"]
            x = detail(carrier(h[::4], w[::4]), guide, h[::4], w[::4], target)
            x["text"] = s["results"][i]["text"]
            x["convergence"] = {}
            for bins, n in itertools.product(BINS, [1024, 2048, 4096]):
                f, a = h[:: 4096 // n], w[:: 4096 // n]
                r = detail(carrier(f, a, bins), guide, f, a, target)
                x["convergence"][f"{bins}/{n}"] = {
                    k: r[k]
                    for k in ["peak", "regions99", "targetShare", "span", "joint"]
                }
            report.append(x)
        out[name] = report
        print(
            name,
            "peaks",
            np.round(100 * np.array([r["peak"] for r in report[:5]]), 1),
            "shares",
            np.round(100 * np.array([r["targetShare"] for r in report[:5]]), 1),
            "joint",
            sum(r["joint"] for r in report[:5]),
        )
    return out


def atlas(s):
    """Separate inventory prediction. Main-vs-petal labels never enter paths."""
    guide = guides(s)["studio"]
    out = {"rows": []}
    # Ordered groups by letter, following the 2019 table. Store only the index.
    petals = ["वशषस", "बभमयरल", "डढणतथदधनपफ", "कखगघङचछजझञटठ", "अआइईउऊऋॠऌॡएऐओऔ", "ह"]
    for row in s["baseline"]:
        letter = row["text"][0]
        target = (
            5
            if row["text"] == "क्षं"
            else next(i for i, letters in enumerate(petals) if letter in letters)
        )
        r = {k: row[k] for k in ["text", "ids", "phones"]}
        r.update(petal=target)
        for key in ["live", "local"]:
            if key not in row:
                continue
            power = np.array(row[key]["power"])
            r[key] = detail(power, guide, target=target)
        out["rows"].append(r)
    for key in ["live", "local"]:
        rows = [r[key] for r in out["rows"] if key in r]
        out[key] = {
            "n": len(rows),
            "unique": sum(r["unique"] for r in rows),
            "majority": sum(r["majority"] for r in rows),
            "mean": np.mean([r["share"] for r in rows], axis=0),
            "union": sorted(set(i for r in rows for i in r["regions99"])),
            "distinct": len({tuple(np.round(r["share"], 10)) for r in rows}),
        }
    print("Inventory", out["live"], out["local"])
    return out


def grid(s):
    """Compute once per distinct five/six-consonant geometry. Retain multiplicities."""
    ref = source(s)
    raw = geometry(s)
    distinct, which, idx = np.unique(
        np.round(raw, 12), axis=0, return_index=True, return_inverse=True
    )
    cells = raw[which]
    n = len(cells)
    y = guides(s)
    print("Distinct interval tuples", n, "of", len(raw), flush=True)
    # Canonical keys at 129 time points prevent repeated settings being counted
    # as new predictions. Include the displayed area, all seven token variants.
    fields = dict(
        geometry=[],
        gesture=[],
        mixture=[],
        bins=[],
        signature=[],
        span=[],
        lo=[],
        hi=[],
    )
    for g in y:
        fields.update(
            {g + "_" + k: [] for k in ["top", "region", "tied", "major", "ok", "share"]}
        )
    signatures = {}
    for j, d in enumerate(s["dynamics"]):
        for k, mix in enumerate(MIX):
            # Chunk to keep peak memory low on small machines.
            for a in range(0, n, 32):
                h, w = render(ref, cells[a : a + 32], d, mix)
                length = len(h)
                stamps = []
                for u, v in zip(h, w):
                    pair = np.stack([u[:, ::8], v[:, ::8]])
                    key = np.rint(pair * 1e9).astype("i4").tobytes()
                    stamps.append(signatures.setdefault(key, len(signatures)))
                for bins in BINS:
                    power = carrier(h, w, bins)
                    fields["geometry"].append(np.arange(a, a + length))
                    for col, value in [("gesture", j), ("mixture", k), ("bins", bins)]:
                        fields[col].append(np.full(length, value, dtype=np.int16))
                    fields["signature"].append(np.array(stamps))
                    fields["span"].append(np.ptp(h, axis=-1))
                    fields["lo"].append(h.min(axis=-1))
                    fields["hi"].append(h.max(axis=-1))
                    for g, guide in y.items():
                        result = classify(power, guide)
                        for measure, x in result.items():
                            fields[g + "_" + measure].append(x)
        print(
            "Grid",
            j + 1,
            len(s["dynamics"]),
            d,
            "distinct signals",
            len(signatures),
            flush=True,
        )
    del signatures
    packed = {k: np.concatenate(v, axis=0) for k, v in fields.items()}
    packed.update(which=which, idx=idx)
    np.savez_compressed(CACHE / "comparisons.npz", **packed)
    return packed


def tally(group, possible):
    """Number of unambiguous local matches, including 0 through 5."""
    m = possible[:, :5] == np.arange(5)
    five = m.all(axis=1)
    return {
        "n": int(group.sum()),
        "counts": np.bincount(m[group].sum(axis=1), minlength=6),
        "each": m[group].sum(axis=0),
        "five": int((group & five).sum()),
        "sixSha": int((group & five & (possible[:, 5] == 5)).sum()),
        "sixSsa": int((group & five & (possible[:, 6] == 5)).sum()),
    }


def permutations_diagnostic(possible):
    assignments = np.array(list(itertools.permutations(range(5))))
    # Preserve every correlation by moving whole token results as a unit.
    unique = np.unique(possible[:, :5], axis=0)
    scores = np.array([np.max((unique == p).sum(axis=1)) for p in assignments])
    return dict(
        actual=scores[0],
        countAtLeast=int((scores >= scores[0]).sum()),
        histogram=np.bincount(scores, minlength=6),
        perfect=assignments[scores == 5],
    )


def summarize(s, pack):
    out = {}
    cells = geometry(s)
    ix = pack["idx"]
    keys = ["geometry", "gesture", "mixture", "bins"]
    numerics = np.column_stack([pack[k] for k in keys])
    lookup = {tuple(z): i for i, z in enumerate(numerics.tolist())}
    configs = np.array(
        list(
            itertools.product(
                range(len(cells)), range(len(s["dynamics"])), range(len(MIX)), BINS
            )
        )
    )
    i, j, k, b = configs.T
    order = np.array(
        [lookup[(int(ix[x]), int(y), int(z), int(w))] for x, y, z, w in configs]
    )
    rep = np.unique(pack["signature"][order], return_index=True)[1]
    unique = np.isin(np.arange(len(order)) // len(BINS), rep // len(BINS))
    print(
        "Geometry",
        len(cells),
        "distinct",
        len(pack["which"]),
        "combined",
        len(order),
        "distinct paths",
        len(rep),
    )
    out.update(
        settings=len(order),
        intervals=len(cells),
        uniqueIntervals=len(pack["which"]),
        distinct=len(rep),
        numberOfTransforms=len(pack["bins"]) * 7,
    )
    flags = []
    for guide in guides(s):
        r = pack[guide + "_region"][order]
        tied = pack[guide + "_tied"][order]
        peak = np.where(~tied, r, -1)
        local = np.where(
            pack[guide + "_ok"][order] & (pack["span"][order] < 1 - 1e-10), r, -1
        )
        targets = np.array([0, 1, 2, 3, 4, 5, 5])
        flags.extend([(peak == targets).sum(axis=1), (local == targets).sum(axis=1)])
        # Persist individual match masks in addition to full-precision numerical cache.
        flags.extend(
            [
                np.sum((value == targets) * (1 << np.arange(7)), axis=1)
                for value in (peak, local)
            ]
        )
        default = unique & (b == 256)
        stats = {
            "all": tally(b > 0, local),
            "distinct": tally(default, local),
            "peak": tally(default, peak),
            "permutation": permutations_diagnostic(local[default]),
            "peakPermutation": permutations_diagnostic(peak[default]),
        }
        consistent = local.reshape(-1, len(BINS), 7)
        across = np.where(
            (consistent == consistent[:, :1]).all(axis=1), consistent[:, 0], -1
        )
        stats["stable"] = tally(unique[:: len(BINS)], across)
        for name, param in [("bins", b), ("common", k), ("gesture", j)]:
            stats[name] = {
                int(p): tally(
                    unique & (param == p) & (True if name == "bins" else b == 256),
                    local,
                )
                for p in np.unique(param)
            }
        # Use nominal counts per design factor to avoid assigning a shared prediction
        # to whichever origin happened to be indexed first.
        for name in KEYS[:6]:
            labels = np.array([q["config"][name] for q in s["places"]])[i]
            stats[name] = {
                str(p): tally((labels == p) & (b == 256), local)
                for p in np.unique(labels)
            }
        out[guide] = stats
        print(
            guide,
            "unique",
            stats["distinct"],
            "stable",
            stats["stable"]["five"],
            "max permutations",
            stats["permutation"]["countAtLeast"],
            "peak",
            stats["peak"]["five"],
        )
    # Full table is reproducible but large. Put it in the external cache.
    with (CACHE / "settings.csv").open("w", newline="", encoding="utf8") as f:
        writer = csv.writer(f)
        writer.writerow(
            [
                *KEYS,
                "id",
                *(
                    g + "_" + what
                    for g in guides(s)
                    for what in (
                        "peak_count7",
                        "local_count7",
                        "peak_bitmask",
                        "local_bitmask",
                    )
                ),
            ]
        )
        for (a, d, m, z), pid, row in zip(
            configs, pack["signature"][order], np.array(flags).T
        ):
            config = {
                **s["places"][a]["config"],
                **s["dynamics"][d],
                "common": MIX[m],
                "bins": z,
            }
            writer.writerow([*[config[q] for q in KEYS], pid, *row])
    return out


def run(reuse=False):
    s = inputs()
    out = {
        "compatibility": compatibility(s),
        "cases": examples(s),
        "inventory": atlas(s),
    }
    dump("cases.json", out)
    data = dict(np.load(CACHE / "comparisons.npz")) if reuse else grid(s)
    out["grid"] = summarize(s, data)
    dump("sweeps.json", out)
    return out


if __name__ == "__main__":
    import sys

    run("--reuse" in sys.argv)
