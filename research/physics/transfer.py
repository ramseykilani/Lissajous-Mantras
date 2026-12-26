"""Predict the same Studio carrier with a time-varying context constrained by PB2007."""

import json
from pathlib import Path
from itertools import product
import numpy as np
from scoring import CACHE, inputs, guides, carrier, detail, classify, dump
from sweeps import render, geometry, source, reference_index

FOLDER = Path(__file__).resolve().parents[1] / "results"
KNOTS = ["contact", "v00", "v25", "v50", "v75", "v90"]


def curve(beta, t, visit, ratio=0.5):
    """Interpolate normalized contrasts to the Studio clock, no shared-space fitting."""
    a, b, c = visit
    onset = b - (b - a) * ratio
    end = b + (c - b) * ratio
    x = [a, onset, (onset + b) / 2, b, (b + end) / 2, b + 0.8 * (end - b), c]
    return np.interp(t, x, [*np.clip(beta, 0, 1), 0.0])


def run():
    s = inputs()
    ref = source(s)
    guide = guides(s)["studio"]
    t = np.linspace(0, 1, 1025)
    body, ink, _ = ref
    places = geometry(s)
    idx = reference_index(s)
    visits = [p["times"] for p in s["results"]]
    readings = json.loads((CACHE / "carry.json").read_text(encoding="utf8"))
    out = {}
    baseline = {}
    for subset, feature in product(
        ["all", "a", "analogues"], ["all", "lips", "tongue", "jawRelative", "acoustic"]
    ):
        beta = [readings[subset][feature]["beta"][x] for x in KNOTS]
        if subset == "all" and feature == "all":
            # Keep the checked-in lab reproducible. Verification should not
            # silently replace its coefficients after a source change.
            expected = json.loads(
                (FOLDER / "carry-profile.json").read_text(encoding="utf8")
            )
            np.testing.assert_allclose(beta, expected, rtol=0, atol=1e-8)
            dump("carry-profile.json", beta)
        for width in [0.5, 1 / 3, 2 / 3]:
            a = np.array([curve(beta, t, v, width) for v in visits])
            for j in [0, 9]:
                local, r = render(ref, places, s["dynamics"][j])
                h = body + (local - body) * a
                p = carrier(h, ink)
                c = classify(p, guide)
                hits = c["ok"] & (c["region"] == np.array([0, 1, 2, 3, 4, 5, 5]))
                results = hits[:, :5].sum(axis=1)
                name = f"{subset}/{feature}/{width:.4g}/{j}"
                out[name] = dict(
                    n=len(h),
                    maximum=results.max(),
                    counts=np.bincount(results, minlength=6),
                    maxMeanTargetPower=c["share"][:, np.arange(5), np.arange(5)]
                    .mean(axis=1)
                    .max(),
                    minSpan=np.ptp(h[:, :5], axis=-1).min(),
                )
                if subset == "all" and feature == "all" and width == 0.5:
                    rows = [
                        detail(x, guide, y, z, min(k, 5))
                        for k, (x, y, z) in enumerate(zip(p[idx], h[idx], ink))
                    ]
                    baseline[str(j)] = rows
                    print(
                        name,
                        np.round([x["peak"] for x in rows], 3),
                        np.round([x["targetShare"] for x in rows], 3),
                        np.round([x["span"] for x in rows], 3),
                        flush=True,
                    )
    print(
        "settings",
        sum(k["n"] for k in out.values()),
        "max hits",
        max(k["maximum"] for k in out.values()),
        "shortest",
        min(k["minSpan"] for k in out.values()),
        "largest mean power",
        max(k["maxMeanTargetPower"] for k in out.values()),
    )
    dump("transfer.json", dict(baseline=baseline, settings=out))


if __name__ == "__main__":
    run()
