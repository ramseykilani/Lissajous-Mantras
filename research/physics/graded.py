"""Continuous proximity and exposure checks on the entire factorial family.

See GRADED.md. The scoring region is never passed to render or to carrier.
"""

from collections import defaultdict
import json
import numpy as np
from scoring import CACHE, carrier, classify, regions, inputs, guides, dump
from sweeps import BINS, MIX, conditions, geometry, render, source

GROUPS = {
    "five": [0, 1, 2, 3, 4],
    "palatal": [0, 1, 2, 3, 4, 5],
    "retroflex": [0, 1, 2, 3, 4, 6],
}
TARGET = np.array([0, 1, 2, 3, 4, 5, 5])
LIMITS = np.array([0.025, 0.05, 0.075, 0.10, 0.125, 0.15])


def metrics(h, w, p, guide):
    """All results have shape [trial,reading] except the pairwise certificate."""
    p = p / p.sum(axis=-1, keepdims=True)
    x = np.arange(p.shape[-1]) / (p.shape[-1] - 1)
    near = p >= 0.99 * p.max(axis=-1, keepdims=True)
    d = np.abs(x - guide[TARGET, None])
    q = classify(p, guide)
    distance = (p * d).sum(axis=-1)
    mu = p @ x
    r = regions(h, guide) == TARGET[:, None]
    dt = np.ones(h.shape[-1])
    dt[0] = dt[-1] = 0.5
    seconds = (r @ dt) / dt.sum()
    ink = (r * w) @ dt / (w @ dt)
    unique = (q["region"] == TARGET) & ~q["tied"]
    share = q["share"][:, np.arange(7), TARGET]
    above = q["region"] == TARGET
    # Use absolute time fractions and area weighting separately.
    # The extrema include zero-area limiting endpoints.
    inside = (regions(h.min(axis=-1), guide) == TARGET) & (
        regions(h.max(axis=-1), guide) == TARGET
    )
    width = np.ptp(h, axis=-1)
    shorter = width < 1 - 1e-10
    out = dict(
        peak=q["top"],
        mu=mu,
        peakError=np.abs(q["top"] - guide[TARGET]),
        centroidError=np.abs(mu - guide[TARGET]),
        competingError=np.max(near * d, axis=-1),
        distance=distance,
        gain=d.mean(axis=-1) - distance,
        seconds=seconds,
        ink=ink,
        inside=inside,
        shorter=shorter,
        peakMatch=above,
        unique=unique,
        massMatch=q["major"] == TARGET,
        share=share,
        span=width,
        strict=unique & (share > 0.5) & shorter,
        occupancy=seconds > 0.5,
        inkMajority=ink > 0.5,
    )
    # 1D W1 equals the integrated absolute difference of the two CDFs.
    cdf = p.cumsum(axis=-1)
    allowance = []
    for j, k in [(3, 5), (2, 6)]:
        diff = np.abs(cdf[:, j, :-1] - cdf[:, k, :-1]).sum(axis=1) / (len(x) - 1)
        lower = np.maximum(0, (guide[5] - guide[j] - diff) / 2)
        assert np.all(lower <= np.maximum(distance[:, j], distance[:, k]) + 1e-11)
        allowance.append(lower)
    out["pairBound"] = np.stack(allowance, axis=-1)
    return out


def evaluate(raw, label):
    take = GROUPS[label]
    q = {k: v[:, take] for k, v in raw.items() if k != "pairBound"}

    def every(v):
        return np.count_nonzero(np.all(v, axis=1))

    names = (
        "inside shorter peakMatch unique massMatch strict occupancy inkMajority".split()
    )
    counts = {k: every(q[k]) for k in names}
    for name in ["peak", "mu"]:
        counts[name + "Ordered"] = every(np.diff(q[name], axis=1) > 1e-10)
    counts["beatsUniform"] = every(q["gain"] > 0)
    counts["closerThanOneSixth"] = every(q["distance"] < 1 / 6)
    threshold = {}
    for t in [1 / 7, 0.25, 1 / 3, 0.5, 2 / 3]:
        hit = q["share"] > t
        threshold[str(t)] = dict(
            mass=every(hit),
            withPeak=every(hit & q["unique"]),
            withSpan=every(hit & q["unique"] & q["shorter"]),
        )
    assert threshold["0.5"]["withSpan"] == counts["strict"]
    frontier = {}
    for name in ["peakError", "competingError", "centroidError", "distance"]:
        worst = q[name].max(axis=1)
        idx = worst.argmin()
        opt = worst[idx]
        frontier[name] = dict(
            best=opt,
            within=(worst[:, None] <= LIMITS + 1e-12).sum(axis=0),
            nBest=(worst <= opt + 1e-10).sum(),
            strictAtBest=np.count_nonzero(
                np.all(q["strict"], axis=1) & (worst <= opt + 1e-10)
            ),
        )
    for name in ["gain", "seconds", "ink", "share"]:
        u = q[name].min(axis=1)
        frontier[name] = dict(best=u.max(), aboveHalf=int((u > 0.5).sum()))
    if label != "five":
        b = raw["pairBound"][:, 0 if label == "palatal" else 1]
        frontier["pairBound"] = dict(min=b.min(), median=np.median(b), max=b.max())
        assert np.all(q["distance"].max(axis=1) >= b - 1e-11)
    return dict(n=len(q["mu"]), counts=counts, threshold=threshold, frontier=frontier)


def summary(s):
    ref = source(s)
    c = geometry(s)
    guide = guides(s)["studio"]
    with np.load(CACHE / "comparisons.npz") as d:
        src = {
            k: d[k]
            for k in [
                "bins",
                "signature",
                "geometry",
                "which",
                "gesture",
                "mixture",
                "studio_share",
                "span",
            ]
        }
    selected = np.flatnonzero(src["bins"] == 256)
    chosen = selected[np.unique(src["signature"][selected], return_index=True)[1]]
    trials = src["which"][src["geometry"][chosen]]
    a, b = [src[k][chosen] for k in ("gesture", "mixture")]
    results = {}
    summary = json.loads((CACHE / "sweeps.json").read_text(encoding="utf8"))["grid"][
        "studio"
    ]
    for bins in BINS:
        collector = defaultdict(list)
        order = []
        for j, dyn in enumerate(s["dynamics"]):
            for k, t in enumerate(MIX):
                take = np.flatnonzero((a == j) & (b == k))
                for batch in range(0, len(take), 96):
                    ids = take[batch : batch + 96]
                    h, w = render(ref, c[trials[ids]], dyn, t)
                    p = carrier(h, w, bins)
                    m = metrics(h, w, p, guide)
                    if bins == 256:
                        np.testing.assert_allclose(
                            m["share"],
                            src["studio_share"][chosen[ids]][:, np.arange(7), TARGET],
                            atol=1e-10,
                            rtol=0,
                        )
                        np.testing.assert_allclose(
                            m["span"], src["span"][chosen[ids]], atol=1e-12, rtol=0
                        )
                    for name, z in m.items():
                        collector[name].append(z)
                    order.extend(ids.tolist())
        assert np.array_equal(np.sort(order), np.arange(len(chosen)))
        raw = {k: np.concatenate(v)[np.argsort(order)] for k, v in collector.items()}
        results[bins] = {k: evaluate(raw, k) for k in GROUPS}
        for label, r in results[bins].items():
            print(
                bins,
                label,
                r["counts"],
                {
                    k: np.round(v["best"], 5)
                    for k, v in r["frontier"].items()
                    if "best" in v
                },
                flush=True,
            )
        if bins == 256:
            for name, key in zip(GROUPS, ["five", "sixSha", "sixSsa"]):
                assert (
                    results[bins][name]["counts"]["strict"] == summary["distinct"][key]
                )
                assert results[bins][name]["counts"]["unique"] == summary["peak"][key]
    return results


def controls(s):
    guide = guides(s)["studio"]
    cases = conditions(s)
    out = {}
    for k in ["live", "old", "cubic", "reference"]:
        h, w = [
            np.stack([v[f][::4] for v in cases[k]])[None] for f in ("height", "area")
        ]
        q = metrics(h, w, carrier(h, w), guide)
        out[k] = {f: z[0] for f, z in q.items()}
        print(k, "distance", np.round(q["distance"][0], 4))
    assert np.max(np.abs(out["reference"]["pairBound"] - [0.1675, 0.2775])) < 1e-10
    return out


def alternate(s):
    guide = guides(s)["studio"]
    data = json.loads((CACHE / "upper_tests.json").read_text(encoding="utf8"))
    report = {}
    for form, probe in data["readings"].items():
        rows = [r for r in probe.values() if isinstance(r, dict) and "share" in r]
        if not rows:
            continue
        report[form] = dict(
            n=len(rows),
            closestBrow=min(abs(r["peak"] - guide[5]) for r in rows),
            maxBrow=max(r["share"][5] for r in rows),
            maxCrown=max(r["share"][6] for r in rows),
            minSpan=min(r["hi"] - r["lo"] for r in rows),
        )
    assert sum(v["n"] for v in report.values()) == data["total"]
    return report


if __name__ == "__main__":
    s = inputs()
    dump(
        "graded.json",
        dict(
            tolerances=LIMITS, controls=controls(s), upper=alternate(s), grid=summary(s)
        ),
    )
