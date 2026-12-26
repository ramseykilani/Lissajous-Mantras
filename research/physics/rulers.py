"""Exploratory projection, reference and edge checks for ISOLATED.md.

Read the lessons.py cache only. No body coordinates, target regions or fitted
parameters enter these controls. See RULERS.md for assumptions and outputs.
"""

from itertools import product

import numpy as np
from scipy.fft import dct
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.distance import pdist

from acoustic import FFT, RATE, W
from acoustic_path import MAPS, closest_trajectory, project
from isolated import (
    CONDITIONS,
    EXTENT,
    FIVE,
    SYL,
    TYPES,
    alphabet,
    extent,
    records,
    sample,
)
from scoring import dump


CONTROLS = "taṃ daṃ saṃ naṃ kaṃ maṃ gaṃ".split()
ENDINGS = "kam tam dam gam sam".split()
VOWELS = ["a", "ā", "u", "i"]
RESOLUTIONS = [9, 17, 33, 65]
READERS = ["aruna", "dutta"]


def frame_power(x, window, centers):
    padded = np.pad(x, window // 2)
    blocks = padded[centers[:, None] + np.arange(window)]
    tapered = (blocks - blocks.mean(axis=1, keepdims=True)) * np.hanning(window)
    return np.abs(np.fft.rfft(tapered, n=FFT)) ** 2


def edges(x, ms, gate):
    """Keep runs of at least two active centers. Compare the strongest run."""
    grid = np.arange(0, len(x), RATE // 200)
    p = frame_power(x, ms * RATE // 1000, grid).sum(axis=1)
    levels = 10 * np.log10(np.maximum(p / p.max(), 1e-18))
    if gate:
        changes = np.flatnonzero(np.diff(np.r_[False, levels >= gate, False]))
        runs = [(a, b) for a, b in changes.reshape(-1, 2) if b - a >= 2]
        i, j = runs[0][0], runs[-1][1] - 1
        start, stop = max(runs, key=lambda pair: p[slice(*pair)].sum())
    else:
        i, j = np.searchsorted(p.cumsum() / p.sum(), [0.01, 0.99])
        start, stop = i, j + 1
    return dict(
        active=grid[[i, j]],
        strongest=grid[[start, stop - 1]],
        runs=len(runs) if gate else None,
        fraction=p[start:stop].sum() / p.sum(),
        medianDb=np.median(levels),
        spanMs=(grid[j] - grid[i]) * 1000 / RATE,
    )


def features(x, ms, limits, count):
    """Variable sampling density on the same continuous active interval."""
    grid = np.rint(np.linspace(*limits, count)).astype(int)
    p = frame_power(x, ms * RATE // 1000, grid)

    def centered(power):
        levels = 10 * np.log10(np.maximum(power, 1e-18))
        return levels - levels.mean(axis=1, keepdims=True)

    mel = centered(p @ W)
    smooth = gaussian_filter1d(p, 10, axis=1)[:, 15:351]
    return dict(
        logMel=mel,
        cepstrum=dct(mel, norm="ortho")[:, 1:13],
        logLinear=centered(smooth),
        rootPower=np.sqrt(
            smooth / np.maximum(smooth.sum(axis=1, keepdims=True), 1e-15)
        ),
    )


def widths(z):
    q = (len(z) - 1) // 4
    return np.array(
        [
            np.quantile(pdist(z), 0.9),
            np.linalg.norm(z[-q:].mean(axis=0) - z[:q].mean(axis=0)),
            np.linalg.norm(np.diff(z, axis=0), axis=1).sum(),
            np.quantile(pdist(z[q:-q]), 0.9),
        ]
    )


def resolution(raw, windows, ms, count, original, strongest=False):
    """Widths per repeat, then per label. Last two rows are the two Oṃs."""
    limits = "strongest" if strongest else "active"
    values = {}
    for key, signals in raw.items():
        measures = []
        for j, x in enumerate(signals):
            e = windows[key][j]
            spectra = features(x, ms, e[limits], count)
            w = np.stack([widths(spectra[view]) for view in TYPES])
            if count == 17 and not strongest:
                check = original[key][j]
                np.testing.assert_allclose(check["active"], e["active"] * 1000 / RATE)
                np.testing.assert_allclose(
                    w, [extent(check[view]) for view in TYPES], atol=1e-10
                )
            measures.append(w)
        values[key] = np.stack(measures)
    data = {}
    for i, view in enumerate(TYPES):
        med = np.stack([np.median(values[k][:, i], axis=0) for k in [*SYL, "dutta"]])
        any_shorter = np.stack(
            [(values[k][:, i, None, :] < med[-2:]).any(axis=0) for k in SYL[:-1]]
        )
        data[view] = dict(
            medians=med,
            allFive=(med[:5, None, :] < med[-2:]).all(axis=0),
            individualPossible=any_shorter,
        )
    return data


def exemplars(g, view, vowel, nasal):
    def means(keys, segment):
        return np.stack([r[view][segment].mean(axis=0) for k in keys for r in g[k]])

    a, u, i = (means([k], slice(4, 13)) for k in [vowel, "u", "i"])
    m = (
        means(["ma"], slice(1, 5))
        if nasal == "onset"
        else means(ENDINGS, slice(12, 16))
    )
    return [a, u, m], i


def held_chord(parts, unrelated, scaled, ends_only=False):
    """Hold out one entire exercise before estimating its raw A–M coordinate."""

    def position(groups, x):
        training = groups[::2] if ends_only else groups
        scale = np.maximum(np.concatenate(training).std(axis=0), 1e-8) if scaled else 1
        a, m = [np.median(rows, axis=0) / scale for rows in groups[::2]]
        return np.sum((x / scale - a) * (m - a), axis=-1) / np.sum((m - a) ** 2)

    results = []
    for j, rows in enumerate(parts):
        held = []
        for idx, x in enumerate(rows):
            train = parts.copy()
            train[j] = np.delete(rows, idx, axis=0)
            held.append(position(train, x))
        results.append(np.median(held))
    results.append(np.median(position(parts, unrelated)))
    a, u, m, i = np.clip(results, 0, 1)
    return dict(
        raw=results,
        uBetween=a < u < m,
        iBetween=a < i < m,
        uPrototype=position(parts, np.median(parts[1], axis=0)),
    )


def geometry(x, ref, scale):
    """Inspect projections frame by frame before any carrier transform."""
    h = project(x, ref, scale)
    nodes = ref / scale
    directions = np.diff(nodes, axis=0)
    delta = x[..., None, :] / scale - nodes[:-1]
    f = np.clip((delta * directions).sum(axis=-1) / (directions**2).sum(axis=-1), 0, 1)
    errors = np.linalg.norm(delta - f[..., None] * directions, axis=-1)
    positions = (f + np.arange(2)) / 2
    closest = np.take_along_axis(positions, errors.argmin(axis=-1)[..., None], axis=-1)[
        ..., 0
    ]
    legs = h[..., MAPS.index("legs")]
    np.testing.assert_allclose(0.025 + 0.95 * closest, legs, atol=1e-10)
    min_error = errors.min(axis=-1)
    similar = errors.max(axis=-1) < 1.05 * np.maximum(min_error, 1e-15)
    ambiguous = similar & (np.ptp(positions, axis=-1) > 0.2)
    jumps = np.abs(np.diff(legs, axis=1)) > 0.5
    # Projection on the straight chord is nonexpansive before the .95 scaling.
    # The two-leg map can introduce jumps when the nearest segment changes.
    chord = h[..., MAPS.index("chord")]
    distance = np.linalg.norm(np.diff(x / scale, axis=1), axis=-1)
    bound = 0.95 * distance / np.linalg.norm(nodes[0] - nodes[-1]) + 1e-9
    change = np.abs(np.diff(chord, axis=1))
    if np.any(change > bound):
        raise AssertionError("Projection on a segment exceeded its distance bound")
    amplified = jumps & (np.abs(np.diff(legs, axis=1)) > bound)
    clamps = (legs < 0.02501) | (legs > 0.97499)
    residual = min_error / np.linalg.norm(nodes[0] - nodes[-1])
    return dict(
        ambiguous=ambiguous.sum(),
        clamped=clamps.sum(),
        jumps=jumps.sum(),
        residual=np.median(residual),
        om=h[-1].T,
        chordJumps=(change > 0.5).sum(),
        aboveChordBound=amplified.sum(),
    )


def replacements(g, view):
    """Substitute each same-reader control clip for the Oṃ trajectory."""
    labels = np.array([k for k in FIVE for _ in g[k]])
    x = np.stack([r[view] for k in FIVE for r in g[k]])
    raw = np.array([np.quantile(pdist(z), 0.9) for z in x])
    longest = max(np.median(raw[labels == k]) for k in FIVE)
    out = {}
    for key in ["oṃ", *CONTROLS]:
        out[key] = []
        for r in g[key]:
            ref = r[view]
            h, _ = closest_trajectory(x, ref)
            spans = np.ptp(h, axis=1) / 0.95
            med = np.array([np.median(spans[labels == k]) for k in FIVE])
            diameter = np.quantile(pdist(ref), 0.9)
            out[key].append(
                dict(
                    ms=r["ms"],
                    spans=med,
                    diameter=diameter,
                    shorter=med.max() < 1 - 1e-9,
                    under90=med.max() < 0.9,
                    rawShorter=longest < diameter,
                )
            )
    return out


def totals(rows):
    return np.sum([[r["shorter"], r["under90"], r["rawShorter"]] for r in rows], axis=0)


def duration_controls(rulers):
    """Average tied nearest durations within a setting before averaging settings."""
    choices = []
    for rows in rulers.values():
        target = rows["oṃ"][0]["ms"]
        other = [(k, item) for k in CONTROLS for item in rows[k]]
        gaps = np.array([abs(item["ms"] - target) for k, item in other])
        keep = [(k, item) for gap, (k, item) in zip(gaps, other) if gap == gaps.min()]
        choices.append(
            dict(
                labels=[k for k, _ in keep],
                gap=gaps.min(),
                rates=totals([item for _, item in keep]) / len(keep),
            )
        )
    return dict(
        rates=np.mean([c["rates"] for c in choices], axis=0),
        meanGap=np.mean([c["gap"] for c in choices]),
        selections={k: sum(k in c["labels"] for c in choices) for k in CONTROLS},
    )


def summarize(data):
    summary = {}
    for count, settings in data["widths"].items():
        rows = list(settings.values())
        possible = np.stack([r["individualPossible"] for r in rows])
        summary[count] = dict(
            n=len(rows),
            allFive=np.sum([r["allFive"] for r in rows], axis=0),
            anyFive=possible[:, :5].all(axis=1).sum(axis=0),
            noShorter=(~possible).sum(axis=0),
        )
        print("Widths", count, summary[count]["allFive"].tolist())

    refs = data["references"]
    for key in ["held", "endsOnly"]:
        rows = [v[key] for v in refs.values()]
        summary[key] = dict(
            n=len(rows),
            u=sum(bool(r["uBetween"]) for r in rows),
            i=sum(bool(r["iBetween"]) for r in rows),
            both=sum(bool(r["uBetween"] and r["iBetween"]) for r in rows),
            prototype=sum(bool(0 < r["uPrototype"] < 1) for r in rows),
        )
        print(key, summary[key])

    grouped = {
        k: [r for v in data["rulers"].values() for r in v[k]] for k in ["oṃ", *CONTROLS]
    }
    grouped["other"] = [r for k in CONTROLS for r in grouped[k]]
    summary["rulers"] = {
        k: dict(n=len(v), counts=totals(v)) for k, v in grouped.items()
    }
    summary["equalSpelling"] = np.mean(
        [totals(grouped[k]) / len(grouped[k]) for k in CONTROLS], axis=0
    )
    summary["closestDuration"] = duration_controls(data["rulers"])
    print("Rulers", summary["rulers"])
    all_g = [row["geometry"] for row in refs.values()]
    size = data["probeCount"]
    medians = {
        k: np.median([r[k] for r in all_g]) / divisor
        for k, divisor in [
            ("clamped", 17 * size),
            ("ambiguous", 17 * size),
            ("residual", 1),
            ("jumps", 16 * size),
            ("chordJumps", 16 * size),
            ("aboveChordBound", 16 * size),
        ]
    }
    om = np.concatenate([v["om"] for v in all_g])
    summary["geometry"] = dict(
        **medians,
        omCount=len(om),
        omRise=(om[:, -1] > om[:, 0]).sum(),
        omDrawdown=np.median(np.max(np.maximum.accumulate(om, axis=1) - om, axis=1)),
    )
    summary["jumpCounts"] = {
        k: np.sum([v[k] for v in all_g])
        for k in ["jumps", "chordJumps", "aboveChordBound"]
    }
    print("Geometry", summary["geometry"])
    return summary


def run():
    people, manifest = records()
    raw = people["aruna"]
    if any(len(people[reader]["oṃ"]) != 1 for reader in READERS):
        raise ValueError("Expected one Oṃ exercise per reader")
    probes = {k: raw[k] for k in SYL}
    probes["dutta"] = people["dutta"]["oṃ"]
    keys = [*SYL, *VOWELS, "ma", *ENDINGS, *CONTROLS]
    counts = {k: len(raw[k]) for k in keys}
    out = dict(
        entries=manifest["n"],
        unique=manifest["unique"],
        counts=counts,
        probeCount=sum(counts[k] for k in SYL),
        measures=EXTENT,
        probes=SYL,
        readers=READERS,
        maps=MAPS,
        edges={},
        widths={str(n): {} for n in [*RESOLUTIONS, "strongest"]},
        rulers={},
        references={},
    )
    for ms, gate in CONDITIONS:
        name = f"{ms}/{gate}"
        g = {k: [sample(x, ms, gate) for x in raw[k]] for k in keys}
        g["dutta"] = [sample(probes["dutta"][0], ms, gate)]
        windows = {k: [edges(x, ms, gate) for x in xs] for k, xs in probes.items()}
        out["edges"][name] = windows
        for count in RESOLUTIONS:
            for view, row in resolution(probes, windows, ms, count, g).items():
                out["widths"][str(count)][f"{name}/{view}"] = row
        if gate:
            for view, row in resolution(
                probes, windows, ms, 17, g, strongest=True
            ).items():
                out["widths"]["strongest"][f"{name}/{view}"] = row
        for view in TYPES:
            key = f"{name}/{view}"
            out["rulers"][key] = replacements(g, view)
            x = np.stack([r[view] for k in SYL for r in g[k]])
            for vowel, nasal, scaled in product(
                ["a", "ā"], ["onset", "ending"], [False, True]
            ):
                parts, control = exemplars(g, view, vowel, nasal)
                ref, norm = alphabet(g, view, vowel, nasal)
                ident = f"{key}/{vowel}-{nasal}/{int(scaled)}"
                out["references"][ident] = dict(
                    held=held_chord(parts, control, scaled),
                    endsOnly=held_chord(parts, control, scaled, ends_only=True),
                    geometry=geometry(x, ref, norm if scaled else 1),
                )
    out["summary"] = summarize(out)
    dump("rulers.json", out)


if __name__ == "__main__":
    run()
