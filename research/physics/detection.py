"""Stress-test localizing a consonant when there is little constriction.

This audit was prompted by the initial apparent order. The vowel-only
reference measures spurious detections, not an exchangeable random sample.
The spacing of frames and physiology differ. Use the counts as sensitivities.
"""

import numpy as np
from wall_stats import data, reslice, calibrate, location, NAMES, CLOSE
from contact_stats import contrast
from scoring import dump


def reductions(d, a, b, c):
    x = d["x"]
    # Same code for choosing a site from three samples in either context.
    link = x[:, [a, b, b, b, b, b, b, b, c]]
    distance, idx = location({"x": link}, "absolute", 3)
    loss = (x[:, a, 0] + x[:, c, 0]) / 2 - x[:, b, 0]
    return np.column_stack([loss.max(axis=1), distance[:, 0]])


def summarize(d, values, names, include, estimator):
    out = []
    for s in np.unique(d["speaker"]):
        ok = (d["speaker"] == s) & include
        cells = [ok & (d["phone"] == name) for name in names]
        if all(c.any() for c in cells):
            out.append([estimator(values[c], axis=0) for c in cells])
    if not out:
        return {"n": 0}
    x = np.stack(out)
    z = x[:, :, 1]
    return dict(
        n=len(x),
        mean=x.mean(axis=0),
        delta=contrast(np.diff(z, axis=1)),
        ordered=np.all(np.diff(z, axis=1) > 0, axis=1).sum(),
        averageOrdered=bool(np.all(np.diff(z.mean(axis=0)) > 0)),
    )


def compare(d):
    actual = reductions(d, 0, 3, 8)
    vowel = reductions(d, 7, 8, 9)
    out = {}
    for name in NAMES + CLOSE:
        keep = d["phone"] == name
        indices = [keep & (d["speaker"] == s) for s in np.unique(d["speaker"][keep])]
        a, b = [
            np.stack([np.median(z[m], axis=0) for m in indices])
            for z in [actual, vowel]
        ]
        out[name] = dict(
            tokens=keep.sum(),
            nonpositive=(actual[keep, 0] <= 0).sum(),
            underOne=(actual[keep, 0] <= 1).sum(),
            medianDrop=np.median(actual[keep, 0]),
            actual=a.mean(axis=0),
            vowel=b.mean(axis=0),
            difference=contrast(a - b),
        )
    sensitivity = {}
    for k in [5, 6]:
        for threshold in [None, 0, 0.5, 1, 2]:
            keep = (
                np.ones(len(actual), dtype=bool)
                if threshold is None
                else actual[:, 0] > threshold
            )
            for method in [np.median, np.mean]:
                key = f"{k}-{threshold}-{method.__name__}"
                sensitivity[key] = summarize(d, actual, NAMES[:k], keep, method)
    return dict(sounds=out, estimates=sensitivity)


def main():
    rows = [r for r in data() if len(r["times"])]
    lags, _ = calibrate(rows)
    out = dict(
        columns=["peak narrowing in pixels", "relative distance from front palate"],
        vowels=[0.25, 0.5, 0.75],
    )
    for clock in ["recorded", "calibrated"]:
        r = out[clock] = compare(reslice(rows, lags, clock))
        for c in NAMES:
            b = r["sounds"][c]
            print(
                clock,
                c,
                b["tokens"],
                b["underOne"],
                "control difference",
                np.round(b["difference"]["mean"], 3),
                np.round(b["difference"]["bounds"][:, 0], 3),
            )
        for k, v in r["estimates"].items():
            if k.startswith("5-"):
                print(k, v["n"], np.round(v["mean"][:, 1], 3) if v["n"] else "")
    dump("detection.json", out)


if __name__ == "__main__":
    main()
