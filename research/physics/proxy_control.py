"""Stress test a selected cross-language contact proxy. No downloads or audio output.

See PROXY.md for the observation that prompted this analysis, including failures.
This program uses existing numerical research caches and the spoken lesson cache.
"""

from collections import Counter
import hashlib
import io
import json
import math

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

from acoustic import HOP, MEL, N, RATE, spectra
from bridge import SHARDS, fit, joined, score
from contact_stats import contrast
from replica_stats import combine, VALIDATION
from sanskrit import CONS
from spelling import STOPS
from sanskrit_stats import FIVE, SIX, MODES, TIMES, filters, observations, read
from scoring import CACHE, dump, guides, inputs, thresholds
from spoken import GROUPS, extract

TIMINGS = ["pooled", "phone"]
LABELS = FIVE + "शष"
STIMULI = [FIVE, *SIX]
OMIT = "lvʁjʃ"
DRAWS = 2000
FRENCH = ["aum", OMIT, "lvj", "nm", "ɡdb", "ktp", "zv"]
CENTERS = MEL[1:-1]
MODELS = {
    "all": ("", np.ones(len(CENTERS), bool)),
    "omitSeeds": (OMIT, np.ones(len(CENTERS), bool)),
    "omitAUM": ("aum", np.ones(len(CENTERS), bool)),
    "through1000": ("", CENTERS <= 1000),
    "through3500": ("", CENTERS <= 3500),
    "above1000": ("", CENTERS > 1000),
}


def augment(y):
    """F, T, T minus F for each measurement band, broad band first."""
    return np.stack([y[..., ::2], y[..., 1::2], y[..., 1::2] - y[..., ::2]], axis=-1)


def predict(w, x):
    return x @ w[:-1] + w[-1]


def affine_possible(x, edges):
    """Existence only. The comparison permits clipping below the root."""
    x = np.asarray(x)
    n = x.shape[-1]
    lower = np.r_[-np.inf, edges[: n - 1]]
    upper = edges[:n]
    i, j = np.triu_indices(n, 1)
    dx = x[..., j] - x[..., i]
    valid = (dx > 0).all(axis=-1)
    dx = np.where(dx > 0, dx, 1.0)
    lo = np.maximum(0, ((lower[j] - upper[i]) / dx).max(axis=-1))
    hi = ((upper[j] - lower[i]) / dx).min(axis=-1)
    return valid & (lo < hi)


def compare_french(ids, phones, measured, estimated, order):
    people = []
    for s in np.unique(ids):
        groups = [np.flatnonzero((ids == s) & (phones == c)) for c in order]
        if min(map(len, groups)) >= 3:
            people.append(
                [
                    [np.median(x[g], axis=0) for g in groups]
                    for x in (measured, estimated)
                ]
            )
    if len(people) < 2:
        return dict(n=len(people))
    # person x source (measured/estimated) x phone x channel
    z = np.array(people)
    result = dict(
        n=len(z),
        means=z.mean(axis=0),
        ordered=(np.diff(z, axis=2) > 0).all(axis=2).sum(axis=0),
        differences={},
    )
    for i, j in zip(*np.triu_indices(len(order), 1)):
        delta = z[:, :, j] - z[:, :, i]
        r = contrast(delta)
        result["differences"][order[j] + "-" + order[i]] = dict(
            mean=r["mean"],
            bounds=r["bounds"],
            positive=r["positive"],
            agree=(np.sign(delta[:, 0]) == np.sign(delta[:, 1])).sum(axis=0),
        )
    return result


def calibrate(train, validation):
    published = np.array(
        json.loads((CACHE / "bridge.json").read_text(encoding="utf8"))["regression"]
    )
    ids, phones = validation["speaker"], validation["phone"]
    if set(ids) & set(train["speaker"]):
        raise ValueError("Overlapping French speaker partitions")
    results, weights = {}, {}
    for model, (omit, features) in MODELS.items():
        rows = ~np.isin(train["phoneme"], list(omit))
        results[model] = {}
        weights[model] = {}
        for j, timing in enumerate(TIMINGS):
            x = train["air"][rows, j].astype(float)
            y = train["contact"][rows, j].reshape(len(x), 6).astype(float)
            w = np.zeros((x.shape[1] + 1, 6))
            w[np.r_[features, True]] = fit(x[:, features], y)
            if model == "all":
                np.testing.assert_allclose(w, published[j], atol=1e-9, rtol=1e-9)
                direct = fit(x, y[:, 1:2] - y[:, 0:1])
                np.testing.assert_allclose(w[:, 1] - w[:, 0], direct[:, 0], atol=1e-9)
            weights[model][timing] = w
            measured = augment(validation["ratio"][:, j].astype(float))[:, 0]
            estimated = augment(predict(w, validation["predictors"][:, j]))[:, 0]
            checks = {}
            for order in ["all", "aum", OMIT, "lvj"]:
                use = (
                    np.ones(len(ids), bool)
                    if order == "all"
                    else np.isin(phones, list(order))
                )
                checks[order] = dict(
                    n=use.sum(), **score(measured[use], estimated[use])
                )
            results[model][timing] = dict(
                scores=checks,
                phones={
                    k: compare_french(ids, phones, measured, estimated, k)
                    for k in FRENCH
                },
            )
    return results, weights


def resample_regression(train, expected, rng, upper=False):
    """Refit broad T-F or upper F on speaker resamples. Ridge closed form in raw units."""
    x = train["air"][:, 1].astype(float)
    measured = train["contact"][:, 1].astype(float)
    if upper:
        x = x[:, CENTERS <= 3500]
        t = measured[:, 2, 0]
    else:
        t = measured[:, 0, 1] - measured[:, 0, 0]
    z = np.column_stack([x, np.ones(len(x)), t])
    groups = [z[train["speaker"] == k] for k in np.unique(train["speaker"])]
    grams = np.array([v.T @ v for v in groups])

    def solve(weights):
        g = np.einsum("bs,sij->bij", weights, grams)
        n = g[:, -2, -2]
        avg = g[:, -2] / n[:, None]
        centered = g - avg[:, :, None] * g[:, -2:-1]
        xx = centered[:, :-2, :-2].copy()
        # Standardized ridge penalty 1 is diag(variance) in raw coordinates.
        i = np.arange(x.shape[1])
        xx[:, i, i] += np.maximum(xx[:, i, i] / n[:, None], 1e-12)
        b = np.linalg.solve(xx, centered[:, :-2, -1:])[:, :, 0]
        return np.column_stack([b, avg[:, -1] - (avg[:, :-2] * b).sum(axis=1)])

    size = len(groups)
    np.testing.assert_allclose(
        solve(np.ones((1, size)))[0], expected, atol=1e-8, rtol=1e-8
    )
    m = rng.multinomial(size, np.full(size, 1 / size), size=DRAWS)
    return solve(m)


def order_stats(samples, edges):
    x = samples[np.isfinite(samples).all(axis=1)]
    if not len(x):
        return dict(draws=0)
    delta = np.diff(x, axis=1)
    return dict(
        draws=len(x),
        ordered=(delta > 0).all(axis=1).sum(),
        affine=affine_possible(x, edges).sum(),
        positive=(delta > 0).sum(axis=0),
        bounds=np.percentile(delta, [2.5, 97.5], axis=0),
    )


def resample_text(x, labels, groups, w, refits, rng, edges, at=1):
    """Resample normalized texts, preserving labels shared by any one text."""
    unique, inv = np.unique(groups, return_inverse=True)
    n = len(unique)
    draw = rng.multinomial(n, np.full(n, 1 / n), size=DRAWS)
    by_text = np.full((DRAWS, len(LABELS)), np.nan)
    by_speaker = np.full_like(by_text, np.nan)
    both = np.full_like(by_text, np.nan)
    for k in range(len(LABELS)):
        keep = labels == k
        if not keep.any():
            continue
        z = x[keep, at]
        sample = draw[:, inv[keep]].astype(float)
        count = sample.sum(axis=1)
        valid = count > 0
        avg = sample[valid] @ z / count[valid, None]
        by_text[valid, k] = predict(w, avg)
        by_speaker[:, k] = refits[:, :-1] @ z.mean(axis=0) + refits[:, -1]
        both[valid, k] = np.sum(refits[valid, :-1] * avg, axis=1) + refits[valid, -1]
    return {
        order: {
            key: order_stats(values[:, [LABELS.index(c) for c in order]], edges)
            for key, values in [
                ("texts", by_text),
                ("speakers", by_speaker),
                ("both", both),
            ]
        }
        for order in STIMULI
    }


def average(x, y, size):
    return np.stack(
        [
            x[y == i].mean(axis=0) if (y == i).any() else np.full(x.shape[1:], np.nan)
            for i in range(size)
        ]
    )


def finite(a):
    return np.where(np.isfinite(a), a, None).tolist()


def point_tests(x, edges):
    result = {}
    for order in STIMULI:
        z = x[[LABELS.index(c) for c in order]]
        if np.isfinite(z).all():
            result[order] = dict(
                ordered=np.all(np.diff(z) > 0), affine=affine_possible(z, edges)
            )
    return result


def inventory(d, sel, w):
    """Contrasts with nasal endings in the other letter classes."""
    out = {}
    for group in ["नम", "दब", "गदब", "कतप", "सव"]:
        x, y, _, n = observations(d, sel, group)
        z = predict(w, average(x[:, 1], y, len(group)))
        out[group] = dict(
            tokens=n, textCount=np.bincount(y, minlength=len(group)), onsetDb=finite(z)
        )
    return out


def count_orders(counts, x, edges, mode, model, timing):
    # x is class x time x band x channel. The three measurements are F,T,D.
    for order in STIMULI:
        z = x[[LABELS.index(c) for c in order]]
        if not np.isfinite(z).all():
            continue
        rows = z.reshape(len(order), -1).T
        rows = np.concatenate([rows, -rows], axis=0)
        ordered = (np.diff(rows, axis=1) > 0).all(axis=1)
        movable = affine_possible(rows, edges)
        block = counts[order]
        block["total"] += len(rows)
        block["ordered"] += int(ordered.sum())
        block["affine"] += int(movable.sum())
        for index in np.flatnonzero(movable):
            t, band, channel = np.unravel_index(index % (len(rows) // 2), z.shape[1:])
            block["examples"].append(
                dict(
                    mode=mode,
                    model=model,
                    timing=timing,
                    phase=TIMES[t],
                    band=["broad", "low", "upper"][band],
                    channel=["F", "T", "D"][channel],
                    sign=1 if index < len(rows) // 2 else -1,
                    values=rows[index],
                )
            )
        # A different permutation of the labels would be free to sort each vector.
        for values, works in zip(rows, affine_possible(np.sort(rows, axis=1), edges)):
            if np.unique(values).size != len(values):
                block["tied"] += 1
                continue
            permutation = tuple(np.argsort(values))
            block["ranks"][permutation] += 1
            if works:
                block["move"][permutation] += 1


def summarize_orders(counts):
    result = {}
    for order, v in counts.items():
        identity = tuple(range(len(order)))
        n = v["ranks"][identity]
        assert v["move"][identity] == v["affine"]
        result[order] = dict(
            total=v["total"],
            tied=v["tied"],
            permutations=math.factorial(len(order)),
            seen=len(v["ranks"]),
            atLeastAsFrequent=sum(s >= n for s in v["ranks"].values()),
            ordered=v["ordered"],
            affine=v["affine"],
            feasibleOrders=len(v["move"]),
            sortedFeasible=sum(v["move"].values()),
            examples=v["examples"],
        )
    return result


def read_sanskrit(weights, refits, rng, edges):
    out = {}
    counts = {
        key: dict(
            total=0,
            tied=0,
            ordered=0,
            affine=0,
            ranks=Counter(),
            move=Counter(),
            examples=[],
        )
        for key in STIMULI
    }
    w = weights["all"]["phone"]
    direct = w[:, 1] - w[:, 0]
    for mode in MODES:
        scholar, _ = read(mode, range(5))
        other, _ = read(mode, [5])
        out[mode] = {}
        for source, d in [("scholar", scholar), ("unseenTexts", other)]:
            valid = np.ones(len(d["group"]), bool)
            if source == "unseenTexts":
                valid &= ~np.isin(d["group"], scholar["group"])
            selections = filters(d, mode)
            info = dict(excluded=int((~valid).sum()), subsets={})
            for key, select in selections.items():
                good = valid & select
                x, y, g, n = observations(d, good, LABELS)
                mean = average(x, y, len(LABELS))
                onset = predict(direct, mean[:, 1])
                info["subsets"][key] = dict(
                    tokens=n,
                    textCount=np.bincount(y, minlength=len(LABELS)),
                    onsetDb=finite(onset),
                    criteria=point_tests(onset, edges),
                )
                if key != "primary":
                    continue
                info["inventory"] = inventory(d, good, direct)
                info["profiles"] = {}
                for name, models in weights.items():
                    info["profiles"][name] = {}
                    for timing, beta in models.items():
                        z = augment(predict(beta, mean))
                        q = z[:, :, 0, 2]
                        info["profiles"][name][timing] = dict(
                            broadD=finite(q), criteria=point_tests(q[:, 1], edges)
                        )
                        if source == "scholar":
                            count_orders(counts, z, edges, mode, name, timing)
                if source == "scholar":
                    info["resample"] = resample_text(
                        x, y, g, direct, refits, rng, edges
                    )
                print(
                    mode,
                    source,
                    "text counts",
                    np.bincount(y, minlength=len(LABELS)),
                    "onsets",
                    np.round(onset, 2),
                    flush=True,
                )
            out[mode][source] = info
    return out, summarize_orders(counts)


def lessons(weights):
    """Speech only. Operates on the clips cached and hashed by spoken.py."""
    hashes = json.loads((CACHE / "spoken.json").read_text(encoding="utf8"))["sha256"]
    clips = {}
    for word in ("a " + " ".join(GROUPS.values())).split():
        raw = (CACHE / "spoken" / (word + ".mp3")).read_bytes()
        if hashlib.sha256(raw).hexdigest() != hashes[word]:
            raise ValueError("Spoken clip differs from the earlier acoustic test")
        signal, sr = sf.read(io.BytesIO(raw), always_2d=True)
        x = resample_poly(signal.mean(axis=1), RATE, sr)
        x -= x.mean()
        _, level = extract(raw)
        z, power = spectra(x, np.arange(N // 2, len(x) - N // 2, HOP) / RATE)
        active = z[power >= power.max() - 30]
        clips[word] = x, level, active
    overall = np.median(np.concatenate([c[2] for c in clips.values()]), axis=0)
    results = {}
    for cutoff in [-30, -20, -40]:
        for duration in [60, 30, 90]:
            window = {}
            for local in [True, False]:
                means = {}
                for word, (x, level, active) in clips.items():
                    first = np.flatnonzero(
                        (level[:-1] >= cutoff) & (level[1:] >= cutoff)
                    )[0]
                    start = max(0.0125 + 0.005 * first, N / (2 * RATE))
                    t = start + 0.005 * np.arange(duration // 5)
                    z, _ = spectra(x, t)
                    means[word] = z.mean(axis=0) - (
                        np.median(active, axis=0) if local else overall
                    )
                estimates = {}
                for model, versions in weights.items():
                    estimates[model] = {}
                    for timing, w in versions.items():
                        beta = w[:, 1] - w[:, 0]
                        estimates[model][timing] = {
                            key: predict(
                                beta, np.array([means[c] for c in names.split()])
                            )
                            for key, names in GROUPS.items()
                        }
                window["clip" if local else "pooled"] = estimates
            results[f"{cutoff}/{duration}"] = window
    return results


def nasal_case(train, validation, weights, edges):
    """Post-selection challenge for the only linearly feasible six-class case."""
    w = weights["through3500"]["phone"]
    measured = augment(validation["ratio"][:, 1].astype(float))[:, 2]
    estimated = augment(predict(w, validation["predictors"][:, 1]))[:, 2]
    ids, phones = validation["speaker"], validation["phone"]
    checks = {}
    for order in ["all", "aum", OMIT, "lvj"]:
        use = (
            np.ones(len(ids), bool) if order == "all" else np.isin(phones, list(order))
        )
        checks[order] = dict(n=use.sum(), **score(measured[use], estimated[use]))
    result = dict(
        scores=checks,
        phones={k: compare_french(ids, phones, measured, estimated, k) for k in FRENCH},
        readings={},
    )
    rng = np.random.default_rng(9408)
    beta = w[np.r_[CENTERS <= 3500, True], 4]
    refits = resample_regression(train, beta, rng, upper=True)
    nasal = TIMES.index("nasal")
    # The homorganic transform alters anusvara before nonlabial stop groups only.
    nonlabial = [CONS.index(c) + 1 for family in STOPS[:-1] for c in family]
    for mode in MODES:
        sample, _ = read(mode, range(5))
        other, _ = read(mode, [5])
        rows = {}
        for source, d in [("scholar", sample), ("unseenTexts", other)]:
            selections = filters(d, mode)
            if mode == "samePlace":
                altered = (d["ending"] == "ं") & np.isin(d["following"], nonlabial)
                selections["remainM"] = selections["primary"] & ~altered
                selections["changedNasal"] = selections["primary"] & altered
            rows[source] = {}
            for key, mask in selections.items():
                if source == "unseenTexts":
                    mask = mask & ~np.isin(d["group"], sample["group"])
                x, y, g, n = observations(d, mask, LABELS)
                x = x[..., CENTERS <= 3500]
                z = predict(beta, average(x[:, nasal], y, len(LABELS)))
                rows[source][key] = dict(
                    tokens=n,
                    textCount=np.bincount(y, minlength=len(LABELS)),
                    nasalDb=finite(z),
                    criteria=point_tests(z, edges),
                )
                if key == "primary" and source == "scholar" and mode == "samePlace":
                    rows["resample"] = resample_text(
                        x, y, g, beta, refits, rng, edges, at=nasal
                    )
        result["readings"][mode] = rows
    return result


def verify_affine(reference):
    """Cross-check interval algebra against independent linear-program feasibility."""
    from scipy.optimize import linprog

    edges = thresholds(reference)
    rng = np.random.default_rng(921)
    checked = 0
    for k in (5, 6):
        examples = np.concatenate(
            [
                np.sort(rng.normal(size=(200, k)), axis=1),
                rng.normal(size=(100, k)),
                np.tile(np.arange(k), (4, 1)),
                rng.normal(size=(60, k)) * 0.01 + reference[:k],
            ]
        )
        for x, feasible in zip(examples, affine_possible(examples, edges)):
            basis = np.column_stack([np.ones(k), x])
            a = np.vstack([basis, -basis[1:]])
            limits = np.r_[edges[:k] - 1e-8, -edges[: k - 1]]
            program = linprog(
                [0, 0], A_ub=a, b_ub=limits, bounds=[(None, None), (1e-8, None)]
            )
            if program.status not in (0, 2) or program.success != feasible:
                raise AssertionError("Affine feasibility requires review")
            checked += 1
    return checked


def main():
    rng = np.random.default_rng(9407)
    reference = guides(inputs())["studio"]
    edges = thresholds(reference)
    assert affine_possible(reference[:6], edges)
    assert not affine_possible(reference[:6][::-1], edges)
    assert not affine_possible(np.array([0, 1, 2, 3, 4, 100]), edges)
    train = joined(SHARDS)
    validation = combine(VALIDATION)
    calibration, weights = calibrate(train, validation)
    beta = weights["all"]["phone"]
    refits = resample_regression(train, beta[:, 1] - beta[:, 0], rng)
    readings, screen = read_sanskrit(weights, refits, rng, edges)
    extra = nasal_case(train, validation, weights, edges)
    out = dict(
        verifiedAffine=verify_affine(reference),
        nasalCase=extra,
        channels=["forehead/throat", "temple/throat", "temple/forehead"],
        sensorOrder=["measured", "predicted"],
        labels=LABELS,
        times=TIMES,
        units="dB",
        draws=DRAWS,
        calibration=calibration,
        readings=readings,
        orders=screen,
        lessons=lessons(weights),
        lessonLabels=GROUPS,
    )
    dump("proxy_control.json", out)
    for key, values in screen.items():
        print(
            "Rank counts",
            key,
            {k: v for k, v in values.items() if k != "examples"},
            flush=True,
        )
    return out


if __name__ == "__main__":
    main()
