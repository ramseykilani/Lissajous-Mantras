"""Independent acoustic contrasts for C+a+ṃ. The guide enters only at evaluation.

Run after lessons.py, speech_frames.py and the Studio export. No network access,
stored recordings or private speaker data in these results. See CONTRAST.md.
"""

from dataclasses import dataclass
from itertools import combinations_with_replacement, permutations, product
import json

import numpy as np
from scipy.optimize import linprog
from scipy.sparse import csr_matrix

from acoustic_path import cepstral, energy
from isolated import CONDITIONS, SYL, alphabet, records, sample
from scoring import CACHE, classify, dump, guides, inputs, thresholds
from speech_axis import average_groups, load

PROBES = SYL[:-1] + ["kṣaṃ"]
LOWER = PROBES[:5]
OM = SYL[-1]
CONTROLS = "taṃ daṃ kaṃ gaṃ saṃ naṃ maṃ".split()
CANDIDATES = PROBES + CONTROLS
SCRIPT = dict(zip([*"लवरयहशष", "क्ष", *"तदकगसनम"], CANDIDATES, strict=True))
METHODS = ["raw", "shared", "reversed", "advance4", "delay4", "pc1", "pc2", "pc4"]
WEIGHTS = ["unit", "level"]
N = 17


@dataclass
class Fold:
    test: np.ndarray
    controls: np.ndarray
    reference: np.ndarray
    norm: np.ndarray


@dataclass
class Sample:
    names: np.ndarray
    groups: np.ndarray
    frames: np.ndarray
    levels: np.ndarray
    folds: list[Fold]
    kind: str


def weights(g):
    """Equal weight for each text, then divide equally among its repetitions."""
    labels, index, count = np.unique(g, return_inverse=True, return_counts=True)
    return (1 / len(labels)) / count[index]


def prototypes(z, labels, groups):
    """Each available control spelling has one vote in the time course."""
    means = []
    for key in CONTROLS:
        m = labels == key
        if not m.any():
            raise ValueError(f"Absent control {key}")
        means.append(np.einsum("i,itd->td", weights(groups[m]), z[m]))
    return np.stack(means)


def exercises(rows, feature, vowel, nasal):
    """Disjoint pronunciation exercises for training, targets and reference."""
    anchor, norm = alphabet(rows, feature, vowel, nasal)
    items = [(k, v) for k in [*CANDIDATES, OM] for v in rows.get(k, [])]
    names = np.array([k for k, v in items])
    groups = np.arange(len(names))
    frames = np.stack([v[feature] for k, v in items])
    levels = np.stack([v["level"] for k, v in items])
    train = prototypes(frames, names, groups)
    # During control evaluation also exclude *all* occurrences of that control.
    return Sample(
        names,
        groups,
        frames,
        levels,
        [Fold(np.ones(len(names), bool), train, anchor, norm)],
        "isolated",
    )


def connected(data, train, feature, dct, vowel, external):
    """Hold out whole normalized texts, even when scoring across partitions."""

    def events(d):
        m = d["agree"] & (d["ending"] == "ं") & np.isin(d["phone"], list(SCRIPT))
        labels = np.array([SCRIPT[k] for k in d["phone"][m]])
        groups = d["group"][m]
        frames = d[feature][m, 1:-1].astype("f8")
        levels = d["metrics"][m, 1:-1, 0].astype("f8")
        return labels, groups, (cepstral(frames) if dct else frames), levels

    names, groups, frames, levels = events(data)
    y, g, x, _ = events(train) if external else (names, groups, frames, levels)
    rx = train["ref_" + feature].astype("f8")
    if dct:
        rx = cepstral(rx)
    rg = train["ref_group"]
    ry = train["ref_phone"]
    folds = []
    for k in [-1] if external else range(5):
        if external:
            exclude = np.union1d(data["group"], data["ref_group"])
            fit = ~np.isin(g, exclude)
            ref = ~np.isin(rg, exclude)
            test = np.ones(len(names), bool)
        else:
            fit = g % 5 != k
            ref = rg % 5 != k
            test = groups % 5 == k
        assert not len(np.intersect1d(np.union1d(g[fit], rg[ref]), groups[test]))
        train_ctrl = prototypes(x[fit], y[fit], g[fit])
        abc = []
        for a in [vowel, "u", "m"]:
            m = ref & (ry == a)
            if not m.any():
                raise ValueError(f"Absent reference {a}")
            abc.append(average_groups(rx[m], rg[m]))
        anchor = np.stack([np.median(v, axis=0) for v in abc])
        norm = np.maximum(np.concatenate(abc).std(axis=0), 1e-8)
        folds.append(Fold(test, train_ctrl, anchor, norm))
    return Sample(
        names, groups, frames, levels, folds, "wild" if external else "scholar"
    )


def movement(x):
    return x - x.mean(axis=1, keepdims=True)


def contrasts(x, reference, template):
    """A known nuisance waveform or its principal subspace, no label inputs."""
    d = template - template.mean(axis=0)
    _, _, basis = np.linalg.svd(d, full_matrices=False)
    a, u, m = reference
    delta = m - a
    base = delta @ delta
    if base < 1e-12:
        raise ValueError("Degenerate A–M ruler")
    centered = x - a
    raw = (centered @ delta) / base
    result = []
    for name in METHODS:
        if name.startswith("pc"):
            vec = basis[: int(name[2:])]
            # Orthogonal complement projection is self-adjoint, idempotent.
            ruler = delta - (delta @ vec.T) @ vec
            length = ruler @ ruler
            if length < 1e-12:
                raise ValueError("Removal erased the entire A–M ruler")
            z = centered - (centered @ vec.T) @ vec
            q = (centered @ ruler) / length
            np.testing.assert_allclose(q, (z @ ruler) / length, atol=2e-10)
        else:
            nuisance = {
                "raw": np.zeros_like(d),
                "shared": d,
                "reversed": d[::-1],
                "advance4": np.roll(d, -4, axis=0),
                "delay4": np.roll(d, 4, axis=0),
            }[name]
            ruler = delta
            length = base
            z = centered - nuisance
            q = (z @ ruler) / length
            # Every temporal mean is unchanged. Within one fit, all pairwise
            # differences are unchanged if all differences to row zero are.
            np.testing.assert_allclose(q.mean(axis=1), raw.mean(axis=1), atol=2e-10)
            np.testing.assert_allclose(q - q[0], raw - raw[0], atol=2e-10)
        result.append(
            (
                q,
                np.sum(movement(z) ** 2, axis=-1).mean(axis=1),
                np.sqrt(length / base),
                (u - a) @ ruler / length,
            )
        )
    return tuple(np.stack(v) for v in zip(*result))


def estimate(data, scaled):
    """Only control membership is consulted to omit a control while testing it."""
    n = len(data.names)
    q = np.empty((len(METHODS), n, N))
    loss = np.empty((len(METHODS), n))
    holder = np.zeros(n, int)
    rulers = []
    fold_id = np.full(n, -1)
    for k, fold in enumerate(data.folds):
        norm = fold.norm if scaled else 1
        is_control = np.isin(data.names, CONTROLS)
        for omitted in [None, *CONTROLS]:
            m = fold.test & ((data.names == omitted) if omitted else ~is_control)
            if not m.any():
                continue
            keep = np.array(CONTROLS) != omitted
            profile = fold.controls[keep].mean(axis=0) / norm
            q[:, m], loss[:, m], retained, u = contrasts(
                data.frames[m] / norm, fold.reference / norm, profile
            )
            if omitted is None:
                rulers.append(np.stack([retained, u]))
            holder[m] += 1
            fold_id[m] = k
    assert np.all(holder == 1)
    assert np.isfinite(q).all() and np.isfinite(loss).all()
    return q, loss, np.mean(rulers, axis=0), fold_id


def class_rows(data):
    keys = [key for key in [*CANDIDATES, OM] if np.any(data.names == key)]
    index = [np.flatnonzero(data.names == key) for key in keys]
    w = np.zeros((len(keys), len(data.names)))
    medians = []
    for j, ids in enumerate(index):
        g = data.groups[ids]
        w[j, ids] = weights(g)
        # Most groups have one observation. Gather medians in batches by count.
        _, inv, n = np.unique(g, return_inverse=True, return_counts=True)
        order = ids[np.argsort(inv)]
        start = np.cumsum(n) - n
        medians.append(
            [order[start[n == size, None] + np.arange(size)] for size in np.unique(n)]
        )
    return keys, index, w, medians


def typical(x, groups):
    """Median of text-median widths per spelling for each analysis method."""
    return np.stack(
        [
            np.median(
                np.column_stack([np.median(x[:, batch], axis=2) for batch in batches]),
                axis=1,
            )
            for batches in groups
        ],
        axis=1,
    )


def evaluate(data, guide, scaled, primary=False):
    q, loss, anchors, fold = estimate(data, scaled)
    keys, groups, w, medians = class_rows(data)
    if keys[:5] != LOWER:
        raise ValueError("Five-class comparison has missing data")
    ctl = [j for j, k in enumerate(keys) if k in CONTROLS]
    probe = [j for j, k in enumerate(keys) if k in PROBES]
    assert probe == list(range(len(probe)))
    h = 0.025 + 0.95 * np.clip(q, 0, 1)
    span = typical(np.ptp(h, axis=-1), medians)
    raw = q.mean(axis=2) @ w.T
    clipped = h.mean(axis=2) @ w.T
    intensity = np.mean((q - q.mean(axis=2, keepdims=True)) ** 2, axis=2) @ w.T
    spectrum = loss @ w.T
    r = dict(
        nControl=len(ctl),
        rulerLength=anchors[0],
        uOnChord=anchors[1],
        inOrder=np.all(np.diff(raw[:, :5], axis=1) > 0, axis=1),
        clippedOrder=np.all(np.diff(clipped[:, :5], axis=1) > 0, axis=1),
        motion={},
        power={},
    )
    for name, ids in [("five", range(5)), ("controls", ctl)]:

        def ratio(z):
            return 1 - z[:, ids].mean(axis=1) / z[0, ids].mean()

        r["motion"][name] = dict(
            spectralReduction=ratio(spectrum),
            coordinateReduction=ratio(intensity),
            medianSpan=np.median(span[:, ids], axis=1),
            reducedSpan=(span[:, ids] < span[0, ids] - 1e-10).sum(axis=1),
        )
    r["ranks"] = rank_sensitivity(q, fold, w, data.names, primary)
    if OM in keys:
        j = keys.index(OM)
        narrower = span < span[0, j] - 1e-10
        also_om = span < span[:, j, None] - 1e-10
        r["narrower"] = {
            label: dict(
                probes=b[:, :5].sum(axis=1),
                controls=b[:, ctl].sum(axis=1),
                sixth={keys[k]: b[:, k] for k in probe[5:]},
            )
            for label, b in [("rawOm", narrower), ("correctedOm", also_om)]
        }
    else:
        narrower = also_om = np.ones_like(span, dtype=bool)
    if primary:
        r.update(
            labels=keys,
            tokens=[len(v) for v in groups],
            texts=[len(np.unique(data.groups[v])) for v in groups],
            distinctProbeTexts=len(np.unique(data.groups[np.isin(data.names, PROBES)])),
            distinctLowerTexts=len(np.unique(data.groups[np.isin(data.names, LOWER)])),
            rawMean=raw,
            clippedMean=clipped,
            span=span,
            perSoundReduction=1 - spectrum / spectrum[0],
            bound=occupancy_ceiling(data, q[0], fold, guide, w, keys),
        )
    target = np.array([min(5, j) for j in probe])
    for weight in WEIGHTS:
        event = []
        for i in range(0, len(data.names), 96):
            section = slice(i, i + 96)
            amp = data.levels[section] if weight == "level" else None
            event.append(energy(h[:, section], amp))
        p = w @ np.concatenate(event, axis=1)
        check = classify(p, guide)
        ok = check["ok"][:, probe] & (check["region"][:, probe] == target)
        passed = ok & narrower[:, probe]
        s = dict(
            spectralFive=ok[:, :5].sum(axis=1),
            passingFive=passed[:, :5].sum(axis=1),
            withCommonOm=(ok[:, :5] & also_om[:, :5]).sum(axis=1),
            sixth={keys[k]: passed[:, k] for k in probe[5:]},
            concentratedControls=check["ok"][:, ctl].sum(axis=1),
            concentratedLower=check["ok"][:, :5].sum(axis=1),
        )
        if primary:
            s.update(
                peak=check["top"],
                assignedShare=check["share"][:, probe, target],
                accepted=passed,
                band=check["region"],
            )
        if OM in keys:
            j = keys.index(OM)
            s.update(
                omUpper=check["share"][:, j, 5:],
                omCrown=check["ok"][:, j] & (check["region"][:, j] == 6),
            )
        r["power"][weight] = s
    return r


def interval_scores(q, cls, wt, bands):
    """All indicator vectors vs a shared shift, including boundary ties.

    Give each assignment a tolerance, including offsets at both closed ends.
    Overlapping alternatives can only make the upper bound more permissive.
    """
    cuts = (bands - 0.025) / 0.95
    lo = np.r_[-np.inf, cuts][cls] - q - 1e-10
    hi = cuts[cls] - q + 1e-10
    starts = np.r_[lo, hi]
    # Intervals opening at an endpoint enter before intervals ending there leave.
    delta = np.zeros((len(starts), len(bands)))
    delta[np.arange(len(q)), cls] = wt
    delta[len(q) + np.arange(len(q)), cls] = -wt
    seq = np.argsort(starts, kind="stable")
    profiles = delta[seq].cumsum(axis=0)
    # Also evaluate closed membership directly. Check maxima with arbitrary
    # mixtures below. Return only attainable profiles at sorted endpoints.
    last_open = np.r_[starts[seq][1:] != starts[seq][:-1], True]
    use = (seq < len(q)) & (last_open | (np.roll(seq, -1) >= len(q)))
    return np.maximum(0, profiles[use]), lo, hi


def order_score(cls, wt, mix):
    """Maximum weighted mass an arbitrary ordered classifier can retain.

    Inputs are in increasing q order. At token i either skip it or assign its
    target after a subsequence ending at no higher a target. Optimal ordered
    assignment reduces to a maximum-weight nondecreasing subsequence.
    """
    best = np.zeros(len(mix))
    for target, count in zip(cls, wt):
        best[target] = max(best[: target + 1]) + mix[target] * count
    return best.max()


def order_hull(rows, size):
    """Tighten the occupancy bound with a common mixture of class weights.

    Use a finite cutting-plane LP. For any nonnegative weights summing to one,
    the maximum weighted score upper-bounds the worst individual score. Every
    returned ceiling is computed by an explicit maximization, independent of
    the LP's claim of optimality. Randomizing whole assignments is relaxed.
    """
    mix = np.full(size, 1 / size)
    cuts = []
    certificate = np.inf
    for i in range(100):
        total = np.zeros(size)
        for labels, counts in rows:
            best = np.zeros(size)
            profile = np.zeros((size, size))
            for label, count in zip(labels, counts):
                source = best[: label + 1].argmax()
                best[label] = best[source] + count * mix[label]
                profile[label] = profile[source]
                profile[label, label] += count
            total += profile[best.argmax()]
        upper = total @ mix
        if upper < certificate:
            certificate = upper
            weights = mix.copy()
        cuts.append(total)
        objective = np.r_[np.zeros(size), 1.0]
        simplex = np.r_[np.ones(size), 0.0]
        fit = linprog(
            objective,
            A_ub=np.column_stack([cuts, -np.ones(len(cuts))]),
            b_ub=np.zeros(len(cuts)),
            A_eq=simplex[None],
            b_eq=[1.0],
            method="highs",
            options={
                "dual_feasibility_tolerance": 1e-9,
                "primal_feasibility_tolerance": 1e-9,
            },
        )
        if not fit.success:
            raise ValueError(fit.message)
        if certificate <= fit.fun + 1e-8:
            break
        m = np.maximum(0, fit.x[:-1])
        mix = m / m.sum()
    verified = sum(order_score(labels, wt, weights) for labels, wt in rows)
    np.testing.assert_allclose(verified, certificate, atol=2e-10)
    return dict(
        weights=weights, ceiling=verified, gap=verified - fit.fun, iterations=i + 1
    )


def rank_sensitivity(q, fold, w, names, primary):
    mask = np.isin(names, LOWER)
    labels = np.array([LOWER.index(key) for key in names[mask]])
    weight = w[:5, mask].sum(axis=0)
    mix = np.full(5, 0.2)
    out = {}
    for k in (0, 5, 6, 7):
        rows = []
        for fi in np.unique(fold):
            j = np.flatnonzero(fold[mask] == fi)
            order = j[np.argsort(q[k, mask][j].T, kind="stable")]
            rows.extend((labels[o], weight[o] / N) for o in order)
        groups = np.array([order_score(cls, wt, mix) for cls, wt in rows]).reshape(
            -1, N
        )
        radius = np.sin(np.linspace(0, np.pi, N)) ** 2
        detail = dict(
            equal=groups.sum(), radius=groups.sum(axis=0) @ radius / radius.mean()
        )
        if primary and k == 0:
            # Rank the target order among relabelings using exactly the same
            # overly generous scoring rule. Equal weights in every class.
            values = []
            for perm in permutations(range(5)):
                y = np.array(perm)
                values.append(sum(order_score(y[c], wt, mix) for c, wt in rows))
            np.testing.assert_allclose(values[0], groups.sum())
            detail.update(
                permutations=len(values),
                atLeastAsGood=np.sum(values >= values[0] - 1e-10),
                percentiles=np.percentile(values, [0, 25, 50, 75, 100]),
            )
        out[METHODS[k]] = detail
    return out


def shift_mix(profiles, size):
    """Optimize nonnegative class weights for a ceiling, never for prediction."""
    # min_{w >= 0, sum w=1} sum_{fold,t} max_b score(fold,t,w,b)
    # Each per-frame score is the maximum of linear functions in w.
    z = np.vstack(profiles)
    row = np.repeat(np.arange(len(profiles)), [len(p) for p in profiles])
    A = np.zeros((len(z), size + len(profiles)))
    A[:, :size] = z
    A[np.arange(len(z)), size + row] = -1
    constraint = np.r_[np.ones(size), np.zeros(len(profiles))]
    fit = linprog(
        1 - constraint,
        A_ub=csr_matrix(A),
        b_ub=np.zeros(len(z)),
        A_eq=constraint[None],
        b_eq=[1.0],
        method="highs",
    )
    if not fit.success:
        raise ValueError(fit.message)
    m = np.maximum(0, fit.x[:size])
    return m / m.sum()


def bound_one(q, y, fold, wt, cuts):
    records = []
    n = len(cuts)
    for f in np.unique(fold):
        m = fold == f
        for t in range(N):
            v = q[m, t]
            label, count = y[m], wt[m] / N
            if not len(v):
                continue
            p, lo, hi = interval_scores(v, label, count, cuts)
            order = np.argsort(v, kind="stable")
            records.append((p, lo, hi, label, count, order))
    mixtures = {
        "equal": np.full(n, 1 / n),
        "shift": shift_mix([r[0] for r in records], n),
    }
    result = {}
    for name, mix in mixtures.items():
        score, monotone = 0.0, 0.0
        for p, lo, hi, labels, count, order in records:
            direct = np.r_[lo, hi]
            brute = ((lo <= direct[:, None]) & (hi >= direct[:, None])) @ (
                mix[labels] * count
            )
            score += brute.max()
            np.testing.assert_allclose((p @ mix).max(), brute.max(), atol=2e-12)
            monotone += order_score(labels[order], count[order], mix)
        result[name] = dict(weights=mix, sharedShift=score, anyIncreasing=monotone)
    rows = [(z[3][z[5]], z[4][z[5]]) for z in records]
    result["optimizedWeights"] = order_hull(rows, n)
    return result


def occupancy_ceiling(data, q, fold, guide, w, keys):
    cuts = thresholds(guide)
    cases = {"five": LOWER}
    for sixth in PROBES[5:]:
        if sixth in keys:
            cases[sixth] = LOWER + [sixth]
    out = {}
    for name, labels in cases.items():
        m = np.isin(data.names, labels)
        y = np.array([labels.index(k) for k in data.names[m]])
        wt = w[[keys.index(k) for k in labels]][:, m].sum(axis=0)
        np.testing.assert_allclose(np.bincount(y, wt), np.ones(len(labels)))
        out[name] = bound_one(q[m], y, fold[m], wt, cuts[: len(labels)])
    return out


def checks():
    rng = np.random.default_rng(912039)
    n = 3
    for k in range(1, 9):
        partitions = np.array(list(combinations_with_replacement(range(n), k)))
        for _ in range(9):
            labels = rng.integers(0, n, k)
            wt = rng.random(k)
            mix = rng.dirichlet(np.ones(n))
            brute = ((partitions == labels) @ (wt * mix[labels])).max()
            np.testing.assert_allclose(brute, order_score(labels, wt, mix), atol=1e-12)
    # Perfectly additive synthetic nuisance should vanish on removal.
    g = rng.standard_normal((N, 7))
    a = rng.standard_normal((9, 1, 7))
    q, loss, _, _ = contrasts(a + g, rng.standard_normal((3, 7)), g)
    np.testing.assert_allclose(np.ptp(q[1], axis=1), 0, atol=1e-11)
    np.testing.assert_allclose(loss[1], 0, atol=1e-11)


def summaries(table):
    n_control = next(iter(table.values()))["nControl"]

    def stack(key):
        return np.stack([row[key] for row in table.values()])

    out = dict(
        nSettings=len(table),
        rawOrders=stack("inOrder").sum(axis=0),
        clippedOrders=stack("clippedOrder").sum(axis=0),
        medianReference=np.median(stack("rulerLength"), axis=0),
        uInterior=((stack("uOnChord") > 0) & (stack("uOnChord") < 1)).sum(axis=0),
        byGroup={},
        power={},
    )
    for group in ["five", "controls"]:
        z = [r["motion"][group] for r in table.values()]
        s, a = [
            np.stack([q[k] for q in z])
            for k in ["spectralReduction", "coordinateReduction"]
        ]
        out["byGroup"][group] = dict(
            spectralMedian=np.median(s, axis=0),
            spectralBetter=(s > 0).sum(axis=0),
            coordinateMedian=np.median(a, axis=0),
            coordinateBetter=(a > 0).sum(axis=0),
            alignedBest=(s[:, 1] > s[:, [2, 3, 4]].max(axis=1)).sum(),
            allNarrower=(
                np.stack([q["reducedSpan"] for q in z])
                == (5 if group == "five" else n_control)
            ).sum(axis=0),
        )
    out["ranks"] = {}
    for method in ["raw", "pc1", "pc2", "pc4"]:
        out["ranks"][method] = {}
        for kind in ["equal", "radius"]:
            a = np.array([r["ranks"][method][kind] for r in table.values()])
            out["ranks"][method][kind] = dict(
                range=np.percentile(a, [0, 50, 100]), ceilingBelowHalf=np.sum(a < 0.5)
            )
    if "narrower" in next(iter(table.values())):
        out["narrower"] = {}
        for key in ["rawOm", "correctedOm"]:
            out["narrower"][key] = {}
            for group in ["probes", "controls"]:
                v = np.stack([r["narrower"][key][group] for r in table.values()])
                out["narrower"][key][group] = dict(
                    full=(v == (5 if group == "probes" else n_control)).sum(axis=0),
                    median=np.median(v, axis=0),
                )
    reports = [q for r in table.values() for q in r["power"].values()]
    for key in ["spectralFive", "passingFive", "withCommonOm"]:
        a = np.stack([r[key] for r in reports])
        out["power"][key] = dict(
            total=len(a),
            passed=(a == 5).sum(axis=0),
            maxFive=a.max(axis=0),
            hist=np.stack([np.bincount(col, minlength=6) for col in a.T]),
        )
    out["power"]["sixth"] = {
        k: np.stack([r["sixth"][k] for r in reports]).sum(axis=0)
        for k in reports[0]["sixth"]
    }
    if "omCrown" in reports[0]:
        out["power"]["crown"] = np.stack([r["omCrown"] for r in reports]).sum(axis=0)
    return out


def verify_baselines(out):
    """Optional consistency check if both predecessor studies have run."""
    files = [CACHE / "isolated.json", CACHE / "speech_axis.json"]
    if not all(path.exists() for path in files):
        return 0
    isolated, speech = [json.loads(path.read_text(encoding="utf8")) for path in files]
    n = 0
    for key, row in out["settings"]["isolated"].items():
        win, edge, feature, vowel, nasal, scaled = key.split("/")
        prefix = f"{win}/{edge}/{feature}/{vowel}-{nasal}/{scaled}/chord/"
        for weight, name in [("unit", "unit"), ("level", "observed")]:
            base = isolated["projections"][prefix + name]
            z = row["power"][weight]
            assert sum(base["success"][:5]) == z["passingFive"][0]
            assert sum(base["shorter"][:5]) == row["narrower"]["rawOm"]["probes"][0]
            if "assignedShare" in z:
                np.testing.assert_allclose(
                    base["portion"][:-1], z["assignedShare"][0], atol=2e-10
                )
                np.testing.assert_allclose(
                    base["medianSpan"][:-1], row["span"][0][:7], atol=2e-10
                )
            n += 1
    for name, label in [("scholar", "scholar"), ("wild", "inTheWild")]:
        for key, row in out["settings"][name].items():
            feature, dct, vowel, scaled = key.split("/")
            code = "/".join(
                [
                    vowel + "um",
                    feature,
                    "dct" if dct == "1" else "full",
                    "scaled" if scaled == "1" else "raw",
                    "chord",
                ]
            )
            for weight in WEIGHTS:
                series = speech[label]["models"][code]["settings"]
                base = series["whole/" + weight]["writtenDot"]
                assert base["five"] == row["power"][weight]["spectralFive"][0]
                n += 1
    return n


def calculate(short=False):
    checks()
    guide = guides(inputs())["studio"]
    reader = records()[0]["aruna"]
    scholar = load(range(5))[0]
    wild = load([5])[0]
    tables = dict(isolated={}, scholar={}, wild={})
    main = {}
    for win, edge in CONDITIONS[:1] if short else CONDITIONS:
        g = {k: [sample(v, win, edge) for v in items] for k, items in reader.items()}
        cases = product(["logMel", "cepstrum"], ["a", "ā"], ["onset", "ending"])
        for feature, vowel, nasal in cases:
            data = exercises(g, feature, vowel, nasal)
            for scaled in [False, True]:
                key = "/".join(
                    map(str, [win, edge, feature, vowel, nasal, int(scaled)])
                )
                primary = not tables["isolated"]
                if primary:
                    main["isolated"] = key
                tables["isolated"][key] = evaluate(data, guide, scaled, primary)
                if short:
                    break
            if short:
                break
        print("Pronunciation", win, edge, len(tables["isolated"]), flush=True)
    for external in [False, True]:
        name = "wild" if external else "scholar"
        for feature, dct, vowel in product(
            ["shape", "centered"], [False, True], ["a", "A"]
        ):
            data = connected(
                wild if external else scholar, scholar, feature, dct, vowel, external
            )
            for scaled in [False, True]:
                key = "/".join(map(str, [feature, int(dct), vowel, int(scaled)]))
                primary = not tables[name]
                if primary:
                    main[name] = key
                tables[name][key] = evaluate(data, guide, scaled, primary)
                if short:
                    break
            print(name, feature, dct, vowel, len(tables[name]), flush=True)
            if short:
                break
    out = dict(
        methods=METHODS,
        primary=main,
        settings=tables,
        summary={k: summaries(v) for k, v in tables.items()},
    )
    for k, v in out["summary"].items():
        s = tables[k][main[k]]
        print(k, v["nSettings"], s["tokens"])
        print("Base", np.round(s["rawMean"][0, :5], 3))
        print("Reduction", np.round(s["motion"]["five"]["spectralReduction"], 3))
        print("Power", np.round(s["power"]["unit"]["assignedShare"][1], 3))
        print("Ceiling", s["bound"]["five"])
    return out


if __name__ == "__main__":
    result = calculate()
    print("Predecessor comparisons", verify_baselines(result))
    dump("contrast.json", result)
