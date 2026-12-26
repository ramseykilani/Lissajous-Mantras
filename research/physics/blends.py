"""Can a single convex mix of two measured head/throat ratios preserve both orders?

The intervals are optimistic feasibility bounds, never parameters for Studio.
See BLENDS.md. Numerical input only, no access to speech recordings.
"""

from functools import lru_cache
from itertools import permutations, combinations_with_replacement
import numpy as np
from scipy.optimize import linprog

from closure import cells, matched_values
from contact_stats import load, SHARDS
from replica_stats import combine, VALIDATION
from scoring import dump, guides, inputs, thresholds

SEEDS = {"lvj": (0, 1, 3), "lvʁjʃ": (0, 1, 2, 3, 5)}
CONTROLS = ["aim", "aun", "aub", "aud", "ɡdb", "ktp"]
MARGINS = [0, 0.5, 1, 2]
DRAWS = 2000
TOL = 1e-10


def interval(lines, margin=0):
    """Intersect lines[..., i, 1] + w*(lines[..., i, 0]-lines[..., i, 1]) > margin."""
    a = lines[..., 1] - margin
    b = lines[..., 0] - lines[..., 1]
    cut = -a / np.where(b == 0, 1.0, b)
    low = np.maximum(0, np.where(b > 0, cut, -np.inf).max(axis=-1))
    high = np.minimum(1, np.where(b < 0, cut, np.inf).min(axis=-1))
    possible = ((b != 0) | (a > 0)).all(axis=-1) & (high - low > TOL)
    return possible, low, high


def bounds(lines, margin=0):
    ok, lo, hi = interval(lines, margin)
    if not ok:
        return None
    return dict(
        limits=[lo, hi],
        includeTemple=bool((lines[:, 1] > margin).all()),
        includeForehead=bool((lines[:, 0] > margin).all()),
    )


def maximum_gap(lines):
    """Maximum of the lower envelope at its endpoints or line intersections."""
    base = lines[..., 1]
    step = lines[..., 0] - base
    i, j = np.triu_indices(lines.shape[-2], 1)
    den = step[..., i] - step[..., j]
    w = (base[..., j] - base[..., i]) / np.where(den == 0, 1, den)
    w = np.where((den != 0) & (w > 0) & (w < 1), w, 0)
    at_crossings = (base[..., None, :] + w[..., :, None] * step[..., None, :]).min(
        axis=-1
    )
    best_end = lines.min(axis=-2).max(axis=-1)
    return np.maximum(best_end, at_crossings.max(axis=-1))


def rows(n):
    eye = np.eye(n)
    return np.vstack([np.diff(eye[:3], axis=0), np.diff(eye[3:], axis=0)])


def region_bounds(indices, edges):
    lo = np.r_[-np.inf, edges]
    hi = np.r_[edges, np.inf]
    return [(lo[i], hi[i]) if i is not None else (-np.inf, np.inf) for i in indices]


@lru_cache(maxsize=None)
def restrict(indices, edges, groups=1):
    """Eliminate unknown intercept and positive scale as in BLENDS.md."""
    n = len(indices)
    eye = np.eye(n)
    regions = region_bounds(indices, edges)
    lower, upper, direct = (
        [np.zeros(n)],
        [],
        list(np.kron(np.eye(groups), rows(n // groups))),
    )
    for i, (li, _) in enumerate(regions):
        if not np.isfinite(li):
            continue
        for j, (_, uj) in enumerate(regions):
            if not np.isfinite(uj):
                continue
            r = li - uj
            if r == 0:
                direct.append(eye[i] - eye[j])
            elif r > 0:
                upper.append((eye[i] - eye[j]) / r)
            else:
                lower.append((eye[i] - eye[j]) / r)
    direct.extend(a - b for a in upper for b in lower)
    return np.unique(np.array(direct), axis=0)


def independently_feasible(x, indices, edges, groups=1):
    """Independent linear program with variables w, inverse scale, shift and slack."""
    a = x[:, 1]
    b = x[:, 0] - a
    matrix = [[0, -1, 0, 1]]
    rhs = [0]
    for line in np.kron(np.eye(groups), rows(len(x) // groups)):
        matrix.append([-line @ b, 0, 0, 1])
        rhs.append(line @ a)
    for i, (lo, hi) in enumerate(region_bounds(indices, edges)):
        if np.isfinite(lo):
            matrix.append([-b[i], lo, 1, 0])
            rhs.append(a[i])
        if np.isfinite(hi):
            matrix.append([b[i], -hi, -1, 1])
            rhs.append(-a[i])
    result = linprog(
        [0, 0, 0, -1],
        A_ub=matrix,
        b_ub=rhs,
        bounds=[(0, 1), (0, None), (None, None), (0, 1)],
        options={"primal_feasibility_tolerance": 1e-9},
    )
    if result.status not in (0, 2):
        raise ArithmeticError(result.message)
    return result.success and result.x[-1] > 1e-9


def placements(order):
    for key, aum in [
        ("seedsOnly", (None, None, None)),
        ("mBrow", (0, 3, 5)),
        ("mCrown", (0, 3, 6)),
    ]:
        yield key, aum + SEEDS[order]


def verify(edges):
    rng = np.random.default_rng(8045)
    # Joint order must be strict, including when two lines cross at one point.
    assert not interval(np.array([[-1.0, 1.0], [1.0, -1.0]]))[0]
    assert bounds(np.array([[1.0, 0.0], [1.0, 0.0]]))["includeForehead"]
    assert not bounds(np.array([[1.0, 0.0], [1.0, 0.0]]))["includeTemple"]
    count = 0
    for order in SEEDS:
        n = len(order) + 3
        for _, indices in placements(order):
            for i in range(32):
                x = rng.normal(size=(n, 2))
                if i % 2:
                    x[:3] = np.sort(x[:3], axis=0)
                    x[3:] = np.sort(x[3:], axis=0)
                measured = restrict(indices, edges) @ x
                possible = interval(measured)[0]
                assert bool(possible) == bool(independently_feasible(x, indices, edges))
                count += 1
                lines = rows(n) @ x
                assert (maximum_gap(lines) > 0) == interval(lines)[0]
    return count


def controls(values):
    result = {}
    for order in CONTROLS:
        pairs = [
            r[0][:, :2] for v in values if (r := matched_values(v, order)) is not None
        ]
        row = dict(n=len(pairs))
        if len(pairs) > 1:
            lines = np.diff(np.stack(pairs), axis=1)
            row.update(
                personCount=interval(lines)[0].sum(),
                meanBounds=bounds(lines.mean(axis=0)),
                maximumGapDb=maximum_gap(lines.mean(axis=0)),
            )
        result[order] = row
    return result


def persons(values, seed, separate):
    rows_in = []
    for v in values:
        blocks = ("aum", seed) if separate else ("aum" + seed,)
        parts = [matched_values(v, block) for block in blocks]
        if any(part is None for part in parts):
            continue
        means, coverage, counts = zip(*parts)
        rows_in.append((np.vstack(means)[:, :2], coverage, np.concatenate(counts)))
    return rows_in


def boot_check(x, matrix):
    """Resample speakers for strict orders without readjusting any centers."""
    rng = np.random.default_rng(345)
    n = len(x)
    samples = x[rng.integers(0, n, (DRAWS, n))].mean(axis=1)
    lines = matrix @ samples
    best = maximum_gap(lines)
    return dict(
        orderedDraws=(best > 0).sum(),
        maximumGapQuantilesDb=np.percentile(best, [2.5, 50, 97.5]),
        differenceIntervalsDb=np.percentile(lines, [2.5, 97.5], axis=0),
    )


def analyze(values, seed, edges, separate=False):
    subject_data = persons(values, seed, separate)
    result = dict(n=len(subject_data))
    if len(subject_data) < 2:
        return result
    records, coverage, counts = zip(*subject_data)
    x = np.stack(records)
    matrix = rows(x.shape[1])
    lines = matrix @ x
    mean = x.mean(axis=0)
    average = matrix @ mean
    permutations_ok = 0
    for p in permutations(range(3, x.shape[1])):
        if interval(matrix @ mean[[0, 1, 2, *p]])[0]:
            permutations_ok += 1
    result.update(
        eventsBeforeMatching=np.sum(counts, axis=0),
        commonCells=np.percentile(coverage, [0, 50, 100], axis=0),
        means=mean,
        differences=average,
        aum=bounds(average[:2]),
        seeds=bounds(average[2:]),
        joint=bounds(average),
        allPeople=bounds(lines.reshape(-1, 2)),
        maximumGapDb=maximum_gap(average),
        marginsDb={
            str(m): dict(group=bounds(average, m), people=interval(lines, m)[0].sum())
            for m in MARGINS
        },
        ordersWithAum=permutations_ok,
        bootstrap=boot_check(x, matrix),
    )
    if not separate:
        tests = {}
        for key, target in placements(seed):
            constraints = restrict(target, edges)
            window = bounds(constraints @ mean)
            assert (window is not None) == bool(
                independently_feasible(mean, target, edges)
            )
            tests[key] = dict(group=window, people=interval(constraints @ x)[0].sum())
        result["affine"] = tests
    return result


def report(values, edges, separate=False):
    row = {order: analyze(values, order, edges, separate) for order in SEEDS}
    if not separate:
        row["controls"] = controls(values)
    return row


def evaluate(d, validation, timing, edges):
    result = {}
    groups = [np.flatnonzero(d["speaker"] == s) for s in np.unique(d["speaker"])]
    for name, band, parity in [
        ("broad", 0, None),
        ("low", 1, None),
        ("upper", 2, None),
        ("even", 0, 0),
        ("odd", 0, 1),
    ]:
        part = dict(d, ratio=d["ratio"][:, :, 2 * band : 2 * band + 2])
        values = [
            cells(
                part,
                g if parity is None else g[d["utt"][g] % 2 == parity],
                timing,
                "broad",
            )
            for g in groups
        ]
        result[name] = report(values, edges)
    if validation:
        for name, kwargs in [
            ("frequency", {}),
            ("uncentered", {"centered": False}),
            ("level5", {"db_step": 5}),
            ("level3", {"db_step": 3, "minimum": 1}),
        ]:
            values = [cells(d, g, timing, "frequency", **kwargs) for g in groups]
            result[name] = report(values, edges)
            result[name + "ByBlock"] = report(values, edges, True)
    return result


def median_pieces(values):
    """Exact median of mixed, centered event ratios on 0 <= w <= 1."""
    t = values[:, 1]
    step = values[:, 0] - t
    i, j = np.triu_indices(len(values), 1)
    den = step[i] - step[j]
    w = (t[j] - t[i]) / np.where(den == 0, 1, den)
    knots = np.unique(np.r_[0.0, w[(den != 0) & (w > 0) & (w < 1)], 1.0])
    mid = (knots[:-1] + knots[1:]) * 0.5
    # Between event intersections the central event(s) cannot change.
    k = np.unique([(len(t) - 1) // 2, len(t) // 2])
    ids = np.argpartition(t + mid[:, None] * step, k, axis=1)[:, k]
    lines = values[ids].mean(axis=1)
    keep = np.r_[True, (np.diff(lines, axis=0) != 0).any(axis=-1)]
    starts = knots[:-1][keep]
    lines = lines[keep]
    check = np.linspace(0, 1, 17)
    chosen = lines[np.searchsorted(starts, check, side="right") - 1]
    exact = np.median(t + check[:, None] * step, axis=1)
    assert np.allclose(
        check * chosen[:, 0] + (1 - check) * chosen[:, 1], exact, rtol=0, atol=1e-10
    )
    return starts, lines


def event_aggregation(d, timing, seed, primary):
    """Post-hoc robustness to the order of mixing and event aggregation."""
    order = "aum" + seed
    groups = []
    for speaker in np.unique(d["speaker"]):
        ix = np.flatnonzero(d["speaker"] == speaker)
        events = [
            d["ratio"][ix[d["phone"][ix] == p], timing, :2].astype(float) for p in order
        ]
        if min(map(len, events)) >= 3:
            groups.append(events)
    assert len(groups) == primary["n"]
    matrix = rows(len(order))
    mean = np.array([[v.mean(axis=0) for v in group] for group in groups]).mean(axis=0)
    mean_lines = matrix @ mean
    curves = [[median_pieces(v) for v in group] for group in groups]
    knots = np.unique(
        np.concatenate([p[0] for group in curves for p in group] + [[1.0]])
    )
    mid = (knots[:-1] + knots[1:]) * 0.5
    scores = np.zeros((len(mid), len(order), 2))
    for group in curves:
        for i, (starts, lines) in enumerate(group):
            scores[:, i] += lines[np.searchsorted(starts, mid, side="right") - 1]
    scores /= len(groups)
    assert np.allclose(primary["means"][:, 0], scores[-1, :, 0])
    assert np.allclose(primary["means"][:, 1], scores[0, :, 1])
    lines = matrix @ scores
    local = knots[1:, None] * lines[:, :, 0] + (1 - knots[1:, None]) * lines[:, :, 1]
    start = knots[:-1, None] * lines[:, :, 0] + (1 - knots[:-1, None]) * lines[:, :, 1]
    best = maximum_gap(np.stack([local, start], axis=-1)).max()
    ok, lo, hi = interval(lines)
    widths = np.minimum(hi, knots[1:]) - np.maximum(lo, knots[:-1])
    width = np.maximum(widths[ok], 0).sum()
    assert bool(width > TOL) == bool(best > 0)
    return dict(
        n=len(groups),
        meanEvents=dict(
            joint=bounds(mean_lines),
            means=mean,
            differences=mean_lines,
            maximumGapDb=maximum_gap(mean_lines),
        ),
        medianAfterMix=dict(
            segments=len(mid),
            joint=bool(best > 0),
            feasibleLength=width,
            maximumGapDb=best,
        ),
    )


def intersections(a, b):
    """Keep w common to independent groups. No scale or intercept is transferred."""
    result = {}
    for seed in SEEDS:
        if min(a[seed]["n"], b[seed]["n"]) < 2:
            continue
        lines = np.vstack([a[seed]["differences"], b[seed]["differences"]])
        result[seed] = dict(joint=bounds(lines), maximumGapDb=maximum_gap(lines))
    return result


def all_om_regions(first, second, edges):
    """Post-hoc optimistic bounds over all rising triples of seven guide regions.

    Include shared-band triples. A < U < M is always strict in dB.
    Failure of the necessary sign condition short-circuits all triples.
    """
    result = {}
    for seed in SEEDS:
        a, b = first[seed], second[seed]
        if min(a["n"], b["n"]) < 2:
            continue
        x, y = a["means"], b["means"]
        both = np.vstack([x, y])
        tests = dict(test=[], validation=[], commonWeight=[], commonCalibration=[])
        possible = [v["joint"] is not None for v in (a, b)]
        for triple in combinations_with_replacement(range(7), 3):
            if not any(possible):
                break
            indices = triple + SEEDS[seed]
            matrix = restrict(indices, edges)
            c, d = matrix @ x, matrix @ y
            if bounds(c) is not None:
                tests["test"].append(triple)
            if bounds(d) is not None:
                tests["validation"].append(triple)
            if bounds(np.vstack([c, d])) is None:
                continue
            tests["commonWeight"].append(triple)
            joint = bounds(restrict(2 * indices, edges, groups=2) @ both)
            assert (joint is not None) == bool(
                independently_feasible(both, 2 * indices, edges, groups=2)
            )
            if joint is not None:
                tests["commonCalibration"].append(triple)
        result[seed] = tests
    return result


def observations():
    old = load(SHARDS)
    old["phone"] = old["phoneme"]
    # Both corrected timings, one window, then flattened (band x site).
    old["ratio"] = old["ratio"][:, [0, 4], 0].reshape(len(old["phone"]), 2, 6)
    new = combine(VALIDATION)
    if set(old["speaker"]) & set(new["speaker"]):
        raise ValueError("Expected different speakers")
    return old, new


def main():
    edges = tuple(thresholds(guides(inputs())["studio"]))
    old, new = observations()
    result = dict(
        units="dB",
        weights="w on forehead, 1-w on temple",
        channels=["forehead/throat", "temple/throat"],
        draws=DRAWS,
        checks=verify(edges),
        test={},
        validation={},
        common={},
        aggregation={},
        omRegions={},
        edges=edges,
    )
    for t, timing in enumerate(["pooled", "phone"]):
        first = evaluate(old, False, t, edges)
        second = evaluate(new, True, t, edges)
        result["test"][timing] = first
        result["validation"][timing] = second
        result["aggregation"][timing] = {
            name: {s: event_aggregation(data, t, s, stats["broad"][s]) for s in SEEDS}
            for name, data, stats in (("test", old, first), ("validation", new, second))
        }
        agg = result["aggregation"][timing]
        event_means = [
            {s: data[s]["meanEvents"] | {"n": data[s]["n"]} for s in SEEDS}
            for data in (agg["test"], agg["validation"])
        ]
        agg["commonMeanEvents"] = intersections(*event_means)
        result["omRegions"][timing] = {
            k: all_om_regions(first[k], second[k], edges) for k in first
        }
        result["omRegions"][timing]["meanEvents"] = all_om_regions(*event_means, edges)
        result["common"][timing] = {
            k: intersections(first.get(k, first["broad"]), second[k]) for k in second
        }
        for site, checks in [("test", first), ("validation", second)]:
            checks["repeat"] = intersections(checks["even"], checks["odd"])
            for name in ["broad", "frequency", "level5", "level3"]:
                if name in checks:
                    for order in SEEDS:
                        row = checks[name][order]
                        print(
                            site,
                            timing,
                            name,
                            order,
                            row["n"],
                            row.get("joint"),
                            round(float(row["maximumGapDb"]), 3)
                            if "maximumGapDb" in row
                            else "n/a",
                            flush=True,
                        )
    dump("blends.json", result)
    return result


if __name__ == "__main__":
    main()
