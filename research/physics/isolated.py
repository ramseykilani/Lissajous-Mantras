"""Measure isolated pronunciation exercises. See ISOLATED.md for design."""

import json
from collections import defaultdict
from itertools import product
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import correlate
from scipy.spatial.distance import pdist
from acoustic import W, FFT
from acoustic_path import MAPS, cepstral, project, closest_trajectory, energy
from limits import capacity
from lessons import load, CORE
from scoring import CACHE, dump, inputs, guides, classify
from spoken import GROUPS, heights, score, segment

EXTENT = ["diameter90", "endToEnd", "travel", "middle90"]
TYPES = ["logMel", "cepstrum", "logLinear", "rootPower"]
CONDITIONS = [
    (win, threshold) for win in [40, 25, 60] for threshold in [-30, -20, -40, 0]
]
SYL = [c + "aṃ" for c in CORE] + ["oṃ"]
FIVE = SYL[:5]


def sample(x, ms, threshold):
    """Normalize 17 chronological frames within active edges. Keep offsets."""
    n = ms * 16
    window = np.hanning(n)
    # Zero padding allows edge-centered measurements of tightly cropped clips.
    z = np.pad(x, n // 2)

    def fft(ix):
        blocks = z[ix[:, None] + np.arange(n)]
        blocks = blocks - blocks.mean(axis=1, keepdims=True)
        return abs(np.fft.rfft(blocks * window, n=FFT, axis=1)) ** 2

    starts = np.arange(0, len(x), 80)
    power = fft(starts).sum(axis=1)
    db = 10 * np.log10(np.maximum(power / power.max(), 1e-18))
    if threshold:
        active = np.flatnonzero((db[1:] >= threshold) & (db[:-1] >= threshold))
        if not len(active):
            raise ValueError("No sustained frames")
        i, j = active[0], active[-1] + 1
    else:
        i, j = np.searchsorted(power.cumsum() / power.sum(), [0.01, 0.99])
    t = np.linspace(starts[i], starts[j], 17)
    p = fft(np.rint(t).astype(int))
    level = 10 * np.log10(np.maximum(p.sum(axis=1), 1e-15))

    def center(w):
        z = 10 * np.log10(np.maximum(w, 1e-18))
        return z - z.mean(axis=1, keepdims=True)

    m = center(p @ W)
    sm = gaussian_filter1d(p, 10, axis=-1)[:, 15:351]
    q = sm / np.maximum(sm.sum(axis=-1, keepdims=True), 1e-15)
    return dict(
        logMel=m,
        cepstrum=cepstral(m),
        logLinear=center(sm),
        rootPower=np.sqrt(q),
        level=level - level.max(),
        ms=np.ptp(t) / 16,
        active=starts[[i, j]] / 16,
    )


def extent(z):
    d = pdist(z)
    first = z[:4].mean(axis=0)
    last = z[-4:].mean(axis=0)
    path = np.linalg.norm(np.diff(z, axis=0), axis=-1)
    return np.array(
        [
            np.quantile(d, 0.90),
            np.linalg.norm(last - first),
            path.sum(),
            np.quantile(pdist(z[4:13]), 0.90),
        ]
    )


def resemblance(d):
    """Waveform similarity after an optimal time shift, diagnostic only."""
    out = {}
    for label in sorted(set(d)):
        rows = d[label]
        values = []
        for i, x in enumerate(rows):
            for y in rows[:i]:
                v = correlate(x, y, method="fft").max() / np.sqrt((x @ x) * (y @ y))
                values.append(v)
        if values:
            out[label] = dict(
                n=len(values), max=max(values), over99=np.sum(np.array(values) > 0.99)
            )
    return out


def records():
    data = json.loads((CACHE / "lessons.json").read_text(encoding="utf8"))
    people = defaultdict(lambda: defaultdict(list))
    seen = defaultdict(list)
    for r in data["entries"]:
        tag = r["site"], r["key"]
        seen[r["pcm"]].append(tag)
        if len(seen[r["pcm"]]) > 1:
            if len(set(seen[r["pcm"]])) > 1:
                raise ValueError("Identical signals carry different labels")
            continue
        people[tag[0]][tag[1]].append(load(r))
    return people, dict(
        n=len(data["entries"]),
        unique=len(seen),
        missing=data["missing"],
        repeated=[v for v in seen.values() if len(v) > 1],
        lengths={sid: {k: len(v) for k, v in g.items()} for sid, g in people.items()},
    )


def open_check(raw):
    """No format tuning to this reader. Repeat the original open-syllable checks."""
    prepared = {k: extract_from_signal(z[0]) for k, z in raw.items()}
    out = {}
    for label, names in GROUPS.items():
        rows = {}
        for thr, ms in product([-30, -20, -40], [60, 30, 90]):
            try:
                words = names.split()
                z = np.stack([segment(prepared[k], thr, ms) for k in words])
                rows[f"{thr}/{ms}"] = {
                    k: score(z, q) for k, q in heights(label).items()
                }
            except ValueError:
                continue
        out[label] = rows
    return out


def extract_from_signal(x):
    # The first series uses sr=16 kHz at this step.
    blocks = np.lib.stride_tricks.sliding_window_view(x, 400)[::80]
    p = abs(np.fft.rfft(blocks * np.hanning(400), n=1600)) ** 2
    y = 10 * np.log10(np.maximum(gaussian_filter1d(p, 10, axis=1)[:, 15:351], 1e-18))
    level = 10 * np.log10(np.maximum(p.sum(axis=1), 1e-18))
    return y - y.mean(axis=1, keepdims=True), level - level.max(), None


def alphabet(rows, feature, a="a", nasal="onset"):
    def proto(tags, slice_):
        return np.stack(
            [v[feature][slice_].mean(axis=0) for k in tags for v in rows[k]]
        )

    ma = (
        proto(["ma"], slice(1, 5))
        if nasal == "onset"
        else proto(["kam", "tam", "dam", "gam", "sam"], slice(12, 16))
    )
    parts = [proto([a], slice(4, 13)), proto(["u"], slice(4, 13)), ma]
    return np.stack([np.median(x, axis=0) for x in parts]), np.maximum(
        np.concatenate(parts).std(axis=0), 1e-8
    )


def axes(g, feature, space, scaled):
    a, kind = space.split("-")
    ref, norm = alphabet(g, feature, a, kind)
    scale = norm if scaled else 1
    keys = [(k, i) for k in SYL for i in range(len(g[k]))]
    y = np.stack([g[k][i][feature] for k, i in keys])
    levels = np.stack([g[k][i]["level"] for k, i in keys])
    z = project(y, ref, scale)
    first = np.array([k for k, i in keys])
    models = dict(zip(MAPS, z.transpose(2, 0, 1)))
    if not scaled and space == "a-onset":
        q, err = closest_trajectory(y, g["oṃ"][0][feature])
        models["observed"] = q
    return first, levels, models, project(ref, ref, scale)[1, 0]


def summarise(labels, x, p, guide, full=False):
    indices = [labels == k for k in SYL]
    # Use mean power, never FFT of a mean coordinate.
    spec = np.stack([p[m].mean(axis=0) for m in indices])
    score = classify(spec, guide)
    goal = np.array([0, 1, 2, 3, 4, 5, 5, 6])
    portions = score["share"][np.arange(len(goal)), goal]
    means = np.stack([x[m].mean(axis=0) for m in indices])
    lengths = np.array([np.median(np.ptp(x[m], axis=-1)) for m in indices])
    passes = score["ok"] & (score["region"] == goal) & (lengths < lengths[-1] - 1e-10)
    shorter = lengths < lengths[-1] - 1e-10
    raw = dict(
        peak=score["top"],
        portion=portions,
        medianSpan=lengths,
        success=passes[:-1],
        shorter=shorter[:-1],
        omEnds=means[-1, [0, -1]],
        omRise=means[-1, -1] - means[-1, 0],
        omCrown=score["ok"][-1] and score["region"][-1] == 6,
    )
    if full:
        raw.update(
            meanHeight=means,
            nearTie=score["tied"],
            share=score["share"],
            worstFive=capacity(spec[:5]),
            amplitude=np.median(np.abs(np.diff(means, axis=-1)), axis=-1),
        )
    return raw


def run(collect=True):
    people, summary = records()
    raw = people["aruna"]
    checks = resemblance(raw)
    print(
        "Recorded",
        summary["unique"],
        "repeated",
        summary["repeated"],
        "high similarity",
        {k: r for k, r in checks.items() if r["over99"]},
    )
    control = open_check(people["commons"])
    print("Open control", control["onsets"].get("-30/60"))
    guide = guides(inputs())["studio"]
    out = dict(
        labels=SYL,
        axes=EXTENT,
        files=summary,
        similarity=checks,
        commons=control,
        settings={},
        projections={},
        open={},
        active={},
    )
    for win, threshold in CONDITIONS:
        name = f"{win}/{threshold}"
        g = {k: [sample(x, win, threshold) for x in vals] for k, vals in raw.items()}
        extra = sample(people["dutta"]["oṃ"][0], win, threshold)
        active = {k: [v["ms"] for v in g[k]] for k in SYL}
        out["active"][name] = dict(speech=active, secondOm=extra["ms"])
        for view in TYPES:
            key = name + "/" + view
            measures = {
                k: np.stack([extent(v[view]) for v in vals]) for k, vals in g.items()
            }
            z = np.stack([np.median(measures[k], axis=0) for k in SYL])
            shorter = z[:-1] < z[-1]
            second = extent(extra[view])
            out["settings"][key] = dict(
                extent=z,
                shorter=shorter,
                individualShorter=np.stack(
                    [(measures[k] < z[-1]).sum(axis=0) for k in SYL[:-1]]
                ),
                secondOm=second,
                secondShorter=z[:-1] < second,
            )
            base = win == 40 and threshold == -30
            if base:
                print(
                    view,
                    "relative to Om",
                    np.round((z / z[-1])[:, 0], 2),
                    "shorter counts",
                    shorter[:5].sum(axis=0),
                    "other Om",
                    np.round(second / z[-1], 2),
                )
                out["open"][view] = {
                    k: np.median(q, axis=0) for k, q in measures.items()
                }
            for space, scaled in product(
                ["a-onset", "a-ending", "ā-onset", "ā-ending"], [False, True]
            ):
                labels, db, models, middle = axes(g, view, space, scaled)
                for method, seq in models.items():
                    for weight in ["unit", "observed"]:
                        h = (
                            key
                            + "/"
                            + space
                            + "/"
                            + str(int(scaled))
                            + "/"
                            + method
                            + "/"
                            + weight
                        )
                        p = energy(seq, db if weight == "observed" else None)
                        primary = base and space == "a-onset" and not scaled
                        out["projections"][h] = dict(
                            **summarise(labels, seq, p, guide, primary), uOnChord=middle
                        )
                        if primary and weight == "unit" and view == "logMel":
                            print(
                                h,
                                "span",
                                np.ptp(seq[-1]).round(2),
                                "endpoints",
                                seq[-1, [0, -1]].round(2),
                                "shares",
                                out["projections"][h]["portion"].round(2),
                            )
        if win == 40 and threshold == -30:
            print(
                "Active ms", [(k, np.median(v)) for k, v in active.items()], extra["ms"]
            )
    for name in ["shorter", "secondShorter"]:
        a = np.stack([v[name] for v in out["settings"].values()])
        print(
            "Shorter on",
            name,
            a.shape,
            "all five",
            a[:, :5].all(axis=1).sum(axis=0),
            "per sound",
            a[:, :, 0].sum(axis=0),
        )
    for use in ["reference", "observed"]:
        items = [
            r
            for k, r in out["projections"].items()
            if ("/observed/" in k) == (use == "observed")
        ]
        success = np.stack([r["success"] for r in items])
        print(
            use,
            len(items),
            "max five",
            success[:, :5].sum(axis=1).max(),
            "all shorter",
            sum(r["shorter"][:5].all() for r in items),
            "Om rises",
            sum(r["omRise"] > 0 for r in items),
        )
    if collect:
        dump("isolated.json", out)
    return out


if __name__ == "__main__":
    run()
