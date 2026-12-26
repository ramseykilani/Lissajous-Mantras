"""Oral and nasal output as a continuous vowel statistic. See NASALANCE.md."""

from itertools import product
import numpy as np
from scipy.signal import butter, freqs
from nasal import Tract
from scoring import CACHE, carrier, inputs, guides, classify, dump

# From the Studio place registry at the reference rounding.
PLACE = {"a": 0.0, "i": 0.25, "u": 1.0}
EDGES = [0.01, 0.025, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1.0]
PORTS = np.unique(
    np.round(
        np.r_[
            np.linspace(0, 0.05, 21),
            np.linspace(0.05, 0.10, 11),
            np.linspace(0.1, 0.4, 16),
            np.linspace(0.4, 1.0, 13),
        ],
        6,
    )
)
START = [0.0, 0.5, 1.0]
FILTERS = ["wide", "fourPoles", "fourEach"]


def sources():
    scan = np.arange(80, 301, 5)
    check = np.arange(89, 106)
    cases = np.array(
        [(f0, slope) for slope in [0, 6, 12, 18] for f0 in np.union1d(scan, check)]
    )
    waves = [np.arange(f, 3501, f) for f, s in cases]
    freq = np.unique(np.concatenate(waves))
    weights = np.zeros((len(cases), len(freq)))
    for i, ((f, slope), wave) in enumerate(zip(cases, waves)):
        imp = 10 ** (-slope * np.log2(wave / f) / 10)
        weights[i, np.searchsorted(freq, wave)] = imp / imp.sum()
    # Proportional squared radiated pressure of a compact acoustic source
    # at a common distance is omega² times its squared outlet volume flow.
    W = weights * (2 * np.pi * freq) ** 2
    w = [W]
    for n in [2, 4]:
        b, a = butter(
            n, 2 * np.pi * np.array([350, 650]), btype="bandpass", analog=True
        )
        _, v = freqs(b, a, worN=2 * np.pi * freq)
        w.append(W * abs(v) ** 2)
    return (
        freq,
        np.stack(w),
        cases,
        np.isin(cases[:, 0], check),
        np.isin(cases[:, 0], scan),
    )


def tables(t, w):
    scores = []
    for vowel in PLACE:
        out = []
        for coupling in PORTS:
            x = t.solve(vowel, coupling)
            if x["clipped"]:
                raise ValueError("Opening exceeds local oral geometry")
            n = np.sqrt(w @ (abs(x["noseFlow"]) ** 2))
            o = np.sqrt(w @ (abs(x["mouthFlow"]) ** 2))
            out.append(n / (n + o))
        scores.append(out)
    # vowel × filter × excitation × opening
    return np.asarray(scores).transpose(0, 2, 3, 1)


def direction(x):
    # Vowels in array order a, i, u. Larger values expected for i and u.
    return ((x[1] > x[2]) & (x[2] > x[0])).sum(axis=-1)


def validation(t, probe):
    keep = PORTS <= 0.05
    x = PORTS[keep]
    y = t[:, :, probe, :][..., keep]
    slope = (y @ (x - x.mean())) / np.sum((x - x.mean()) ** 2)
    end = y[..., -1]
    return dict(
        n=int(probe.sum()),
        medianNbyOpening=np.median(y, axis=2),
        slope=np.median(slope, axis=-1),
        slopeOrder=direction(slope),
        endOrder=direction(end),
        limitedSteeper=(slope[:, 1:] > slope[:, 0:1]).sum(axis=2),
        ascending=np.all(np.diff(y, axis=-1) > 0, axis=-1).sum(axis=-1),
        medianEnd=np.median(end, axis=-1),
    )


def positions(vowel, table, start, end):
    t = np.linspace(0, 1, 1025)
    a = end * (start + (1 - start) * (0.5 - 0.5 * np.cos(t * np.pi)))
    score = np.stack([np.interp(a, PORTS, r) for r in table])
    h = np.clip((PLACE[vowel] + score) / 2, 0.025, 0.975)
    w = 2 * np.sin(np.pi * t) ** 2 * np.sqrt(h * (1 - h))
    w[:, [0, -1]] = 0.0
    return h, w


def report(t, scan, guide):
    out = {}
    for i, vowel in enumerate(PLACE):
        rows = out[vowel] = {}
        for k, filt in enumerate(FILTERS):
            tests = rows[filt] = {}
            for begin, end in product(START, EDGES):
                h, a = positions(vowel, t[i, k, scan, :], begin, end)
                p = carrier(h, a)
                z = classify(p, guide)
                moving = np.ptp(h, axis=1) > 1e-10
                key = f"{begin:g}-{end:g}"
                tests[key] = dict(
                    n=len(h),
                    moving=moving.sum(),
                    motionToBrow=np.sum(moving & z["ok"] & (z["region"] == 5)),
                    meets=np.bincount(z["region"][z["ok"]], minlength=7),
                    minBrow=np.min(z["share"][:, 5]),
                    medianBrow=np.median(z["share"][:, 5]),
                    maxBrow=np.max(z["share"][:, 5]),
                    medianLimits=np.median([h.min(axis=1), h.max(axis=1)], axis=1),
                )
    return out


def main():
    y = guides(inputs())["studio"]
    f, w, cases, check, scan = sources()
    result = dict(
        steps={},
        filters=FILTERS,
        vowels=list(PLACE),
        areaCheck=PORTS[PORTS <= 0.05],
        initialRatio=START,
        endPortCm2=EDGES,
        nScan=int(scan.sum()),
    )
    with np.load(CACHE / "areas.npz") as raw:
        data = dict(raw)
    for step in [0.1, 0.2, 0.05]:
        t = Tract(data, step=step, f=f)
        z = tables(t, w)
        assert (
            np.isfinite(z).all()
            and z.min() >= 0
            and z.max() <= 1
            and z[..., 0].max() == 0
        )
        r = validation(z, check)
        print(
            "Geometry step",
            step,
            "n",
            r["n"],
            "slopes",
            r["slope"].round(2),
            "order",
            r["slopeOrder"],
            r["endOrder"],
            "steeper",
            r["limitedSteeper"],
            "monotone",
            r["ascending"],
            flush=True,
        )
        out = report(z, scan, y)
        result["steps"][str(step)] = dict(validation=r, projections=out)
        for group in [0.0, 0.5, 1.0]:
            for cap in [0.05, 1.0]:
                cells = [
                    out["u"][key][f"{group:g}-{end:g}"]
                    for key in FILTERS
                    for end in EDGES
                    if end <= cap
                ]
                print(
                    "U",
                    group,
                    cap,
                    "n",
                    sum(v["n"] for v in cells),
                    "moving Brow",
                    sum(v["motionToBrow"] for v in cells),
                    "best share",
                    round(max(v["maxBrow"] for v in cells), 3),
                    flush=True,
                )
    dump("nasalance.json", result)


if __name__ == "__main__":
    main()
