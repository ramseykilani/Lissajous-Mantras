"""Exact alternatives to the short-seed assignments within the existing grid.

No region or sequence association is used to build the paths. SPECIFICITY.md
records the tests and their limitations. Run after export.mjs and sweeps.py.
"""

from collections import Counter
from fractions import Fraction
from functools import lru_cache
from itertools import combinations, permutations, product
import json
import math
from pathlib import Path
import subprocess

import numpy as np

from scoring import CACHE, inputs, guides, carrier, classify, verify, dump, regions
from sweeps import BINS, MIX, render, source, reference_index, geometry

# Build the same TypeScript modules as export.mjs, in memory. No temporary
# modules or generated source files. Only the known project code is executed.
JS = r"""
import {build} from "esbuild";
const result=await build({
  stdin:{contents:`
    import {stimulus,oral} from "./research/probes.ts";
    import {position,spaces,origins,widths} from "./research/paths.ts";
    const rows=oral.map(text=>{
      const {token,text:word,phones}=stimulus(text);
      if(!token || text!==word)throw Error(text);
      const path=Array.from({length:1025},(_,i)=>token.published(i/1024));
      const {target,phone}=token.initial;
      const cells=[];
      for(const spacing in spaces) for(const refined of [true,false]) for(const origin of origins)
      for(const reverse of [false,true]) for(const inset of [true,false]) for(const width of widths){
          const cell=position(token.initial,{spacing,refined,origin,reverse,inset,width});
          cells.push([cell.from,cell.to]);
      }
      return {text,ipa:phones[0],site:target.s,manner:target.p,cells,
          height:path.map(x=>x.focus),area:path.map(x=>x.area),travel:path.map((_,i)=>token.travel(i/1024))};
    });
    export default rows;
  `,resolveDir:process.cwd()},
  loader:{".csv":"text"},format:"esm",write:false,bundle:true,platform:"node",
});
const text=Buffer.from(result.outputFiles[0].contents).toString("base64");
const mod=await import("data:text/javascript;base64,"+text);
process.stdout.write(JSON.stringify(mod.default));

"""
ROOT = Path(__file__).resolve().parents[2]
SOUND = ("height", "area", "travel")
PRIMARY = BINS.index(256)


def collect(suffix):
    source_code = JS.replace(
        "oral.map(text", "oral.map(x=>x.slice(0,-1)+'" + suffix + "').map(text"
    )
    child = subprocess.run(
        ["node", "--input-type=module", "-e", source_code],
        cwd=ROOT,
        capture_output=True,
    )
    if child.returncode:
        raise RuntimeError(child.stderr[-1000:].decode("utf8", "replace"))
    return json.loads(child.stdout)


def parse(s):
    rows = collect("ं")
    labels = [r["text"] for r in rows]
    probes = np.array([labels.index(r["text"]) for r in s["results"]])
    assert len(rows) == 28 and len(set(labels)) == 28 and len(probes) == 7
    for suffix in ("ँ", "म्"):
        alternate = collect(suffix)
        for p, q in zip(rows, alternate, strict=True):
            assert all(p[k] == q[k] for k in (*SOUND, "cells"))
    cells = np.array([r["cells"] for r in rows]).transpose((1, 0, 2))
    live = np.stack([[r[k] for r in rows] for k in SOUND])
    np.testing.assert_array_equal(live[:, probes], source(s))
    np.testing.assert_array_equal(cells[:, probes], geometry(s))
    return rows, labels, probes, cells, live


@lru_cache(maxsize=18)
def exact_starts(guide, bins):
    """Rational midpoint ties go up, including 5/12 and 11/12 at 384."""
    centers = [Fraction(str(float(v))).limit_denominator(10000) for v in guide]
    assert max(abs(float(q) - raw) for q, raw in zip(centers, guide)) < 1e-12
    return np.array(
        [0] + [math.ceil((x + y) * bins / 2) for x, y in zip(centers, centers[1:])]
    )


def shortened(p, span, g):
    # Independent regrouping of frequency bins. If two regions include
    # a sample within 1% of the strongest one, neither is a match.
    starts = exact_starts(tuple(g), p.shape[-1] - 1)
    totals = np.add.reduceat(p, starts, axis=-1)
    peaks = np.maximum.reduceat(p, starts, axis=-1)
    near = peaks >= 0.99 * peaks.max(axis=-1, keepdims=True)
    valid = (np.sum(near, axis=-1) == 1) & (span < 1 - 1e-10)
    strong = 2 * totals > totals.sum(axis=-1, keepdims=True)
    hit = strong & near
    return np.where(valid & hit.any(axis=-1), hit.argmax(axis=-1), -1)


def make_grid(s, cells, live, targets):
    # Evaluate identical inputs once, then expand back to the nominal grid.
    # Reduce the 28 live traces to identical triples. Do not combine different
    # sites just because a particular formula maps them to the same position.
    all_cells, geomidx = np.unique(cells.reshape(-1, 2), axis=0, return_inverse=True)
    geomidx = geomidx.reshape(cells.shape[:2])
    _, u, which = np.unique(
        live.transpose(1, 0, 2), axis=0, return_index=True, return_inverse=True
    )
    reduced = live[:, u]
    pairs, inverse = np.unique(
        np.stack([geomidx, np.broadcast_to(which, geomidx.shape)], axis=-1).reshape(
            -1, 2
        ),
        axis=0,
        return_inverse=True,
    )
    inverse = inverse.reshape(geomidx.shape)
    np.testing.assert_array_equal(all_cells[pairs[inverse, 0]], cells)
    np.testing.assert_array_equal(reduced[:, pairs[inverse[0], 1]], live)
    gridshape = (len(s["dynamics"]), len(MIX), len(cells), len(BINS), live.shape[1])
    out = {name: np.empty(gridshape, dtype=np.int8) for name in targets}
    for gi, dyn in enumerate(s["dynamics"]):
        for mi, mix in enumerate(MIX):
            scores = {
                name: np.empty((len(pairs), len(BINS)), np.int8) for name in targets
            }
            for i in range(0, len(pairs), 128):
                part = slice(i, i + 128)
                idx, k = pairs[part].T
                h, w = render(reduced[:, k], all_cells[idx], dyn, mix)
                span = np.ptp(h, axis=-1)
                for j, bins in enumerate(BINS):
                    power = carrier(h, w, bins=bins)
                    for name, g in targets.items():
                        scores[name][part, j] = shortened(power, span, g)
            for name, score in scores.items():
                out[name][gi, mi] = score[inverse].transpose(0, 2, 1)
        print("Computed", gi + 1, "of", len(s["dynamics"]), flush=True)
    return out, dict(
        distinctGeometries=len(np.unique(np.round(cells, 12), axis=0)),
        liveTraces=len(u),
        uniqueCells=len(all_cells),
        cellAndTracePairs=len(pairs),
        nominal=int(np.prod(gridshape[:-2])),
        resolutions=BINS,
    )


def reference(s, cells, live, label):
    z = cells[reference_index(s)]
    h, w = render(live, z, s["dynamics"][0], 0)
    rows = {p["text"]: p for p in s["baseline"]}
    err = [
        verify(p, rows[k]["local"]) for k, p in zip(label, carrier(h, w), strict=True)
    ]
    return h, w, np.max(err, axis=0)


def cache_check(s, grid, probes):
    # Re-index the original seven-token comparison table. Check every joint
    # outcome, including all failed settings and controls at each resolution.
    with np.load(CACHE / "comparisons.npz") as p:
        index = np.empty(
            (len(s["dynamics"]), len(MIX), len(p["which"]), len(BINS)), int
        )
        j = np.searchsorted(BINS, p["bins"])
        index.fill(-1)
        index[p["gesture"], p["mixture"], p["geometry"], j] = np.arange(len(j))
        assert index.min() >= 0 and index.size == len(j)
        idx = index[:, :, p["idx"]]
        short = p["span"] < 1 - 1e-10
        for key, values in grid.items():
            old = np.where(short & p[key + "_ok"], p[key + "_region"], -1)
            np.testing.assert_array_equal(values[..., probes], old[idx])
        return {key: values[..., probes].size for key, values in grid.items()}


def reduce_grid(grid):
    base = grid[..., PRIMARY, :]
    across = np.where(np.all(grid == base[..., None, :], axis=-2), base, -1)
    return {
        "default": base.reshape(-1, base.shape[-1]),
        "stable": across.reshape(-1, across.shape[-1]),
    }


def unique_assignments(profiles, k):
    """Union of disjoint-slot Cartesian products. Each product contains no
    repeated letter because a passing letter can occupy only one slot."""
    if not len(profiles):
        return set(), 0, 0
    complete = np.logical_and.reduce([np.any(profiles == j, axis=1) for j in range(k)])
    rows = profiles[complete]
    seen = set()
    largest = 0
    for row in rows:
        groups = [np.flatnonzero(row == j).tolist() for j in range(k)]
        count = math.prod(map(len, groups))
        before = len(seen)
        segments = set(product(*groups))
        assert len(segments) == count
        seen.update(segments)
        assert 0 <= len(seen) - before <= count
        largest = max(largest, count)
    return seen, len(rows), largest


def class_denominator(letters):
    """Number of distinct choices from matching (equal or disjoint) classes."""
    units = Counter(tuple(x) for x in letters)
    assert len(set().union(*units)) == sum(len(x) for x in units)
    return math.prod(math.perm(len(a), n) for a, n in units.items())


def compare(rows, choices, probes, k):
    manner = np.array([r["manner"] for r in rows])
    place = np.array(
        [0.875 if r["ipa"] in ("ʋ", "v", "f") else r["site"] for r in rows]
    )
    original = probes[:k]
    class1 = np.flatnonzero(manner == 0)
    class2 = np.flatnonzero(manner > 0)
    assert len(class1) == 20 and len(class2) == 8
    controls = {
        "all": [np.arange(len(rows))] * k,
        "stops": [class1] * k,
        "nonStops": [class2] * k,
        "manner": [np.flatnonzero(manner == manner[c]) for c in original],
        "placeSha": [np.flatnonzero(place == place[c]) for c in original],
        "sameFive": [probes[:5]] * k,
    }
    if k == 6:
        del controls["sameFive"]
        controls["placeSsa"] = [
            *controls["placeSha"][:5],
            np.flatnonzero(place == place[probes[6]]),
        ]
    report = {}
    data = np.array(sorted(choices), int).reshape(-1, k)
    assert not np.any(np.diff(np.sort(data, axis=1), axis=1) == 0)
    for tag, lettersets in controls.items():
        match = np.logical_and.reduce(
            [np.isin(data[:, j], letters) for j, letters in enumerate(lettersets)]
        )
        report[tag] = dict(
            total=class_denominator(lettersets), covered=int(match.sum())
        )
    same = (data[:, :5] == original[:5]).sum(axis=1)
    report["samePositionHistogram"] = np.bincount(same, minlength=6)
    report["completelyDisjoint"] = int((~np.isin(data, probes[:5]).any(axis=1)).sum())
    if k == 6:
        brow = np.unique(data[same == 5, 5])
        report["browAfterFive"] = [rows[i]["text"] for i in brow]
        report["sha"] = tuple(original) in choices
        report["ssa"] = tuple(probes[[0, 1, 2, 3, 4, 6]]) in choices
    else:
        report["matchesOriginal"] = tuple(original) in choices
        report["permutations"] = [
            [rows[i]["text"] for i in seq]
            for seq in permutations(original)
            if seq in choices
        ]
    return report


def disclosure(labels, probes, group):
    """Version-space diagnostic, independent of how a setting might be selected."""
    valid = group[:, probes] == np.arange(len(probes))
    closures = []
    for n in range(len(probes) + 1):
        for disclosed in combinations(range(len(probes)), n):
            keep = valid[:, disclosed].all(axis=1)
            if keep.any() and valid[keep].all():
                closures.append(disclosed)
        if closures:
            break
    holdout = []
    for j, c in enumerate(probes):
        known = np.delete(valid, j, axis=1).all(axis=1)
        ok = group[known] == j
        target = ok[:, c]
        alternatives = ok.copy()
        alternatives[:, c] = False
        counts = ok.sum(axis=0)
        assert not np.any(counts[np.delete(probes, j)])
        holdout.append(
            dict(
                text=labels[c],
                surviving=len(ok),
                predicts=int(target.sum()),
                unique=int((target & ~alternatives.any(axis=1)).sum()),
                noLetter=int((~ok.any(axis=1)).sum()),
                alternatives=int(alternatives.any(axis=1).sum()),
                letterCounts={labels[q]: int(v) for q, v in enumerate(counts) if v},
                hiddenRegionHistogram=np.bincount(
                    group[known, c].astype(int) + 1, minlength=8
                ),
            )
        )
    return dict(held=holdout, minimumForcing=closures)


def groups(grid, rows, probes):
    labels = [r["text"] for r in rows]
    report = {}
    profiles = np.unique(grid, axis=0)
    for name, block in [
        ("all", profiles),
        ("matches", profiles[np.all(profiles[:, probes[:5]] == np.arange(5), axis=1)]),
    ]:
        result = report[name] = {"profiles": len(block)}
        for k in [5, 6]:
            choices, n, largest = unique_assignments(block, k)
            result[k] = dict(
                completeProfiles=n, largest=largest, **compare(rows, choices, probes, k)
            )
    for key, letters in [
        ("five", probes[:5]),
        ("sha", probes[:6]),
        ("ssa", probes[[0, 1, 2, 3, 4, 6]]),
    ]:
        report[key] = {
            name: disclosure(labels, letters, group)
            for name, group in [("nominal", grid), ("distinct", profiles)]
        }
    return report


def om_placements(s, reference_h, area, rows, probes, guide):
    """Every rising placement. 'Shared' moves other gestures too.
    'Independent' changes only the span allowed for a local pass."""
    sequence = np.arange(5)
    labels = [r["text"] for r in rows]
    powers = np.array(s["om"]["power"])
    p = classify(powers, guide)
    out = {
        "full": {
            "upper": p["share"][5:].tolist(),
            "m": int(regions(0.975, guide)),
            "major": int(p["major"]),
            "tied": bool(p["tied"]),
        }
    }
    pairs = np.array([(a, b) for a in range(96) for b in range(a + 5, 101)])
    start, end = pairs.T / 100
    ratio = end - start
    A, U, M = regions(
        np.round(start + np.array([0.025, 0.5, 0.975])[:, None] * ratio, 12), guide
    )
    lo, hi = regions(np.array([start, end]), guide)
    masks = {
        "all": np.ones(len(pairs), bool),
        "thirds": (start <= 1 / 3) & (end >= 2 / 3),
        "allSeven": (lo == 0) & (hi == 6),
        "M_Brow_enter_Crown": (A == 0) & (U == 3) & (M == 5) & (hi == 6),
        "M_Crown": (A == 0) & (U == 3) & (M == 6),
        "full": (start == 0) & (end == 1),
    }
    # Combine only identical reference spatial paths and exact area envelopes.
    _, first, which = np.unique(
        np.stack((reference_h, area), axis=-1),
        axis=0,
        return_index=True,
        return_inverse=True,
    )
    h, w = reference_h[first], area[first]
    span = np.ptp(h, axis=1)
    outcomes = shortened(carrier(h, w), span, guide)
    independent = np.where(span < ratio[:, None] - 1e-10, outcomes, -1)[:, which]
    shared = []
    for i in range(0, len(start), 32):
        a, q = start[i : i + 32, None, None], ratio[i : i + 32, None, None]
        z = a + q * h
        p = carrier(z, w)
        r = shortened(p, np.ptp(z, axis=-1), guide)
        shared.append(np.where(np.ptp(z, axis=-1) < q[:, :, 0] - 1e-10, r, -1))
    shared = np.vstack(shared)[:, which]
    for name, grid in [("independent", independent), ("shared", shared)]:
        out[name] = {}
        for tag, selected in masks.items():
            g = grid[selected]
            f = np.all(g[:, probes[:5]] == sequence, axis=1)
            active = g[f]
            brow = np.flatnonzero(np.any(active == 5, axis=0))
            elig = [
                np.logical_and.reduce([np.any(g == j, axis=1) for j in range(k)])
                for k in (5, 6)
            ]
            any_brow = np.any(active == 5, axis=1)
            out[name][tag] = dict(
                total=len(g),
                matches=f.sum(),
                anyFive=elig[0].sum(),
                anySix=elig[1].sum(),
                originalPlusAny=any_brow.sum(),
                browAfterFive=[labels[k] for k in brow],
                originalPlusSha=np.sum(active[:, probes[5]] == 5),
                originalPlusSsa=np.sum(active[:, probes[6]] == 5),
            )
    return out


def audit(rows, grid, report):
    # Independent exhaustive permutation loop over the non-stops including
    # all seven original probes.
    letters = np.array([i for i, r in enumerate(rows) if r["manner"] > 0])
    patterns = np.unique(grid[:, letters], axis=0)
    results = []
    for k in (5, 6):
        matches, _, _ = unique_assignments(patterns, k)
        target = report["all"][k]["nonStops"]["covered"]
        # Exhaustively ask whether each permutation's required pass bits
        # intersect, without constructing products from the prediction rows.
        bits = [
            [
                int.from_bytes(np.packbits(patterns[:, i] == j).tobytes(), "little")
                for i in range(len(letters))
            ]
            for j in range(k)
        ]
        hits = 0
        for p in permutations(range(len(letters)), k):
            ok = -1
            for j, i in enumerate(p):
                ok &= bits[j][i]
            assert (ok != 0) == (p in matches)
            hits += ok != 0
        assert hits == target
        results.append(dict(n=math.perm(len(letters), k), hits=hits))
    return results


def order_window(values):
    """Continuous-origin diagnostic for a score monotone in place distance.
    Check all order cells and breakpoints exactly with rational arithmetic.
    The six values are in target order, with the unused lip place last.
    """
    d, v, r, p, t, lip = map(lambda value: Fraction(str(value)), values)
    assert t < p < r < d < v < lip
    lower, upper = (r + v) / 2, (d + v) / 2
    exit_point = (lip + t) / 2
    marks = sorted({(i + j) / 2 for i, j in combinations([d, v, r, p, t, lip], 2)})
    samples = [marks[0] - 1, *marks, marks[-1] + 1]
    samples.extend((a + b) / 2 for a, b in zip(marks, marks[1:]))

    def increasing(x):
        return all(a < b for a, b in zip(x, x[1:]))

    counts = np.zeros(3, dtype=int)
    for x in samples:
        z = [abs(x - i) for i in [d, v, r, p, t, lip]]
        five = increasing(z[:5])
        mirrored = increasing(z[:5][::-1])
        six = increasing(z)
        assert five == (lower < x < upper)
        assert not mirrored
        assert six == (lower < x < min(exit_point, upper))
        counts += [five, mirrored, six]
    assert bool(counts[0])
    assert bool(counts[2]) == (r - t < lip - v)
    return dict(
        classes=[float(i) for i in (t, p, r, d, v, lip)],
        minOrigin=float(lower),
        maxOrigin=float(upper),
        maxForLips=float(exit_point),
        separationGap=float(r - t - lip + v),
        requiredRatioChange=float((r - t) / (lip - v)),
        tests=len(samples),
        fivePossible=bool(counts[0]),
        sixPossible=bool(counts[2]),
    )


def order_checks(s):
    out = {}
    for item in s["places"]:
        c = item["config"]
        if (
            c["origin"] != "throat"
            or not c["refined"]
            or c["reverse"]
            or c["inset"]
            or c["width"] != "bisect"
        ):
            continue
        # Origin at zero without inversion or margins exports the physical
        # drawing's normalized position or the normalized ordinal coordinate.
        sites = [q["site"] for q in item["cells"]]
        assert sites[5] == sites[3] and sites[6] == sites[2]
        assert abs(2 * sites[1] - sites[0] - 1) < 1e-12
        out[c["spacing"]] = order_window(sites[:5] + [1])
    # Positive control on a nonanatomical coordinate: the obstruction
    # can vanish when the unused lip site is sufficiently far forward.
    out["warpedControl"] = order_window([0.3, 0.65, 0.2, 0.1, 0.0, 1.0])
    assert out["warpedControl"]["sixPossible"]
    return out


def diagnostic_examples(s, letters, probes, cells, live):
    """After inspecting counts, verify two concrete witnesses independently.
    Both are settings already in the family. No new settings or motion rules."""
    cases = {
        "six": (
            dict(
                spacing="ordinal",
                refined=True,
                origin="labial",
                reverse=False,
                inset=True,
                width="bisect",
            ),
            "local",
            "cosine",
            0,
        ),
        "unrelatedFive": (
            dict(
                spacing="arc",
                refined=False,
                origin="dental",
                reverse=False,
                inset=True,
                width="nearest",
            ),
            "fade",
            "acceleration",
            0.1,
        ),
    }
    out = {}
    for key, (config, mode, clock, mix) in cases.items():
        idx = next(i for i, z in enumerate(s["places"]) if z["config"] == config)
        dyn = next(
            z for z in s["dynamics"] if z["mode"] == mode and z["clock"] == clock
        )
        h, w = render(live, cells[idx], dyn, mix)
        guide = guides(s)["studio"]
        by_resolution = []
        for b in BINS:
            power = carrier(h, w, b)
            r = classify(power, guide)
            z = shortened(power, np.ptp(h, axis=-1), guide)
            np.testing.assert_array_equal(
                z, np.where(r["ok"] & (np.ptp(h, axis=-1) < 1 - 1e-10), r["region"], -1)
            )
            by_resolution.append(z)
            if b == 256:
                metrics = {
                    a: dict(peak=r["top"][j], bestShare=np.max(r["share"][j]))
                    for j, a in enumerate(letters)
                }
        stable = np.where(
            np.all(np.array(by_resolution) == by_resolution[0], axis=0),
            by_resolution[0],
            -1,
        )
        k = 6 if key == "six" else 5
        choices, _, _ = unique_assignments(stable[None, :], k)
        alternatives = [seq for seq in choices if not set(seq).intersection(probes[:5])]
        if key == "unrelatedFive":
            assert tuple(probes[:5]) in choices and alternatives
        else:
            assert choices and not alternatives
        out[key] = dict(
            config=config,
            mode=mode,
            clock=clock,
            mix=mix,
            regions=[
                [letters[q] for q in np.flatnonzero(stable == j)] for j in range(k)
            ],
            assignments=len(choices),
            completelyDisjoint=len(alternatives),
            metrics=metrics,
            sharedAssignments=np.sum(
                np.array(list(choices))[:, :5] == probes[:5], axis=0
            ),
        )
    return out


def verify_boundaries(s):
    """Compare exact arithmetic against the two standard labeling routines."""
    checked = 0
    for guide in guides(s).values():
        for bins in BINS:
            for pad in (1, 16, 32):
                n = bins * pad
                pos = exact_starts(tuple(guide), n)
                idx = np.arange(n + 1)
                expected = np.searchsorted(pos, idx, side="right") - 1
                np.testing.assert_array_equal(regions(idx / n, guide), expected)
                np.testing.assert_array_equal(
                    regions(np.linspace(0, 1, n + 1), guide), expected
                )
                # Every first bin and the last bin of each region.
                for ix in (pos, np.r_[pos[1:] - 1, n]):
                    p = np.zeros((len(pos), n + 1))
                    p[np.arange(len(pos)), ix] = 1
                    np.testing.assert_array_equal(
                        classify(p, guide)["region"], np.arange(7)
                    )
                    np.testing.assert_array_equal(
                        shortened(p, np.zeros(7), guide), np.arange(7)
                    )
                checked += 1
    return checked


def scaled_survivors(s, cells, live, probes, letters, grid):
    """Post-hoc stress test of every originally qualifying setting.
    All 28 trajectories use each range unchanged. Skip later tests only
    when a required earlier one has failed at the same setting and range.
    """
    guide = guides(s)["studio"]
    base = grid[..., PRIMARY, :]
    chosen = np.argwhere((base[..., probes[:5]] == np.arange(5)).all(axis=-1))
    bounds = np.array([(a, b) for a in range(96) for b in range(a + 5, 101)])
    start, end = bounds.T / 100
    ratio = end - start
    lo, hi = regions(np.array([start, end]), guide)
    masks = {
        "all": end > start,
        "thirds": (start <= 1 / 3) & (end >= 2 / 3),
        "allSeven": (lo == 0) & (hi == 6),
        "full": (start == 0) & (end == 1),
    }
    other = np.setdiff1d(np.arange(len(letters)), probes[:5])
    result = np.zeros((len(chosen), len(bounds)), bool)
    upper = np.zeros((*result.shape, len(other)), bool)
    all_ranges = np.arange(len(bounds))
    tested = 0
    for i, (gi, mi, pi) in enumerate(chosen):
        h, w = render(live, cells[pi], s["dynamics"][gi], MIX[mi])

        def apply(indices, columns):
            nonlocal tested
            if not len(indices):
                return np.empty((0, len(columns)), dtype=int)
            tested += len(indices) * len(columns)
            stack = []
            chunk = max(1, 96 // len(columns))
            for j in range(0, len(indices), chunk):
                idx = indices[j : j + chunk]
                span = ratio[idx, None, None]
                path = start[idx, None, None] + span * h[columns]
                scores = shortened(
                    carrier(path, w[columns]), np.ptp(path, axis=-1), guide
                )
                stack.append(
                    np.where(np.ptp(path, axis=-1) < span[:, :, 0] - 1e-10, scores, -1)
                )
            return np.vstack(stack)

        # The order affects runtime only. Each surviving range must pass
        # every lower binding before any extra candidate can count.
        ok = all_ranges
        for j in (0, 4, 1, 2, 3):
            ok = ok[apply(ok, probes[j : j + 1])[:, 0] == j]
        result[i, ok] = True
        upper[i, ok] = apply(ok, other) == 5
        ix = np.flatnonzero(masks["full"])[0]
        assert result[i, ix]
        np.testing.assert_array_equal(upper[i, ix], base[gi, mi, pi, other] == 5)
        # Direct, unscreened comparison at a fixed set of endpoints.
        verify_idx = all_ranges[::503]
        check = apply(verify_idx, np.arange(len(letters)))
        valid = (check[:, probes[:5]] == np.arange(5)).all(axis=1)
        np.testing.assert_array_equal(valid, result[i, verify_idx])
        np.testing.assert_array_equal(
            (check[:, other] == 5) & valid[:, None], upper[i, verify_idx]
        )
    counts = {}
    for tag, mask in masks.items():
        f = result[:, mask]
        k = upper[:, mask]
        counts[tag] = dict(
            pairs=mask.sum(),
            settingPairs=f.size,
            retainFive=f.sum(),
            uniquePairs=f.any(axis=0).sum(),
            allSettings=f.all(axis=0).sum(),
            plusAny=k.any(axis=2).sum(),
            letterHits={
                letters[col]: int(k[:, :, j].sum()) for j, col in enumerate(other)
            },
        )
    return dict(settings=len(chosen), computedIncludingAudits=tested, counts=counts)


def run():
    s = inputs()
    rows, letters, probes, cells, live = parse(s)
    guideset = guides(s)
    h, w, error = reference(s, cells, live, letters)
    checks = verify_boundaries(s)
    controls = diagnostic_examples(s, letters, probes, cells, live)
    grid, summary = make_grid(s, cells, live, guideset)
    summary["baselineMaxError"] = error
    summary["cachedJointChecks"] = cache_check(s, grid, probes)
    print("metadata", summary, flush=True)
    out = dict(metadata=summary, order=order_checks(s))
    for key, g in grid.items():
        info = out[key] = {}
        for tag, block in reduce_grid(g).items():
            info[tag] = groups(block, rows, probes)
            info[tag]["audit"] = audit(rows, block, info[tag])
            top = info[tag]["all"]
            print(
                key,
                tag,
                top["profiles"],
                top[5]["all"],
                top[6]["all"],
                top[6]["browAfterFive"],
                flush=True,
            )
        ref = g[0, 0, reference_index(s)]
        assert np.all(
            ref[PRIMARY] == shortened(carrier(h, w), np.ptp(h, axis=-1), guideset[key])
        )
        for tag, block in reduce_grid(ref).items():
            reference_info = groups(block, rows, probes)["all"]
            reference_info["letters"] = {
                i: [letters[j] for j in np.flatnonzero(block[0] == i)]
                for i in range(-1, 7)
            }
            info["reference_" + tag] = reference_info
    assert (
        controls["six"]["assignments"]
        == out["studio"]["stable"]["all"][6]["all"]["covered"]
        == out["studio"]["default"]["all"][6]["all"]["covered"]
    )
    out.update(boundaries=checks, examples=controls)
    out["rescaled"] = scaled_survivors(s, cells, live, probes, letters, grid["studio"])
    out["om"] = om_placements(s, h, w, rows, probes, guideset["studio"])
    print("passing", out["om"]["shared"]["all"], flush=True)
    print("reference", out["studio"]["reference_default"], flush=True)
    dump("specificity.json", out)
    return out


if __name__ == "__main__":
    run()
