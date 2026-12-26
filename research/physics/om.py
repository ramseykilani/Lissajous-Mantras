"""Test every rising whole-percent range allowed by Studio. Keep Om's shape fixed."""

import itertools
import numpy as np
from scoring import inputs, guides, carrier, regions, classify, verify, detail, dump


def coordinates(a, b, n=1024):
    t = np.linspace(0, 1, n + 1)
    h = a + (b - a) * (0.5 - 0.5 * np.cos(np.pi * t))
    area = np.sin(np.pi * t)
    area[[0, -1]] = 0
    return h, area


def symmetry(n=1024, bins=256, pad=16):
    """Remove each sweep's mean frequency before sampling symmetric offsets."""
    spans = np.arange(5, 101)[:, None] / 100
    # Approach both ends in this grid. The two zero-area endpoints coincide.
    h, area = coordinates((1 - spans) / 2, (1 + spans) / 2, n)
    p = carrier(h, area, bins, zero_pad=pad)
    err = np.max(abs(p - p[:, ::-1]) / p.max(axis=1, keepdims=True))
    k = p[:, : bins * pad // 2 + 1].argmax(axis=1)
    shift = 0.5 - k / (bins * pad)
    if err > 1e-9:
        raise AssertionError(err)
    return dict(
        relativeError=err,
        noncentral=int(np.count_nonzero(shift)),
        lowerOffset=shift,
        total=len(shift),
    )


def examples(y):
    refs = {"full": (0, 1), "legacy": (0.16, 0.92), "thirds": (1 / 6, 5 / 6)}
    out = {}
    for name, (a, b) in refs.items():
        h, w = coordinates(a, b)
        power = carrier(h, w)
        r = detail(power, y, h, w)
        r["marks"] = [a + f * (b - a) for f in (0.025, 0.5, 0.975)]
        r["markRegions"] = regions(np.round(r["marks"], 12), y)
        r["phaseDwell"] = np.diff(
            np.clip((np.r_[0, (y[:-1] + y[1:]) / 2, 1] - a) / (b - a), 0, 1)
        )
        r["endRegion"] = int(regions(b, y))
        r["startRegion"] = int(regions(a, y))
        r["stability"] = {}
        for bins, n in itertools.product([128, 256, 384], [1024, 2048, 4096]):
            z, amp = coordinates(a, b, n)
            k = detail(carrier(z, amp, bins), y)
            r["stability"][f"{bins}/{n}"] = {
                j: k[j] for j in ["peak", "peaks99", "regions99", "share"]
            }
        out[name] = r
        print(
            name,
            "peaks",
            np.round(r["peaks99"], 5),
            "band %",
            np.round(100 * np.array(r["share"]), 2),
            "audible",
            np.round(r["marks"], 5),
            "centroid",
            round(r["centroid"], 5),
        )
    return out


def run():
    s = inputs()
    y = guides(s)["studio"]
    h, w = coordinates(0, 1)
    print("Studio agreement", verify(carrier(h, w), s["om"]))
    out = {"examples": examples(y), "symmetry": {}, "plots": {}}
    pairs = np.array([(a, b) for a in range(96) for b in range(a + 5, 101)])
    a, b = pairs.T / 100
    masks = {
        "all": a >= 0,
        "middle": (a < 0.5) & (b > 0.5),
        "thirds": (a <= 1 / 3) & (b >= 2 / 3),
    }
    out["positions"] = pairs
    for bins in [128, 256, 384]:
        sym = symmetry(bins=bins)
        out["symmetry"][bins] = sym
        print(
            "symmetry",
            bins,
            sym["relativeError"],
            sym["noncentral"],
            "noncentral spans",
        )
        chunks = []
        for i in range(0, len(a), 256):
            f, w = coordinates(a[i : i + 256, None], b[i : i + 256, None])
            chunks.append(carrier(f, w, bins))
        power = np.concatenate(chunks)
        values = classify(power, y)
        p = values["share"]
        d = sym["lowerOffset"][pairs[:, 1] - pairs[:, 0] - 5]
        mid = (a + b) / 2
        z1, z2 = regions(mid - d, y), regions(mid + d, y)
        end = regions(b, y)
        mark = regions(np.round(0.025 * a + 0.975 * b, 12), y)
        counts = {}
        for name, m in masks.items():

            def count(k):
                return int(np.count_nonzero(k & m))

            def hist(x):
                return np.bincount(x[m], minlength=7)

            counts[name] = dict(
                n=int(m.sum()),
                touchAll=count((regions(a, y) == 0) & (end == 6)),
                end=hist(end),
                landmark=hist(mark),
                rawTop=hist(values["region"]),
                dominant=hist(values["major"]),
                bothCrestsBrow=count((z1 == 5) & (z2 == 5)),
                bothCrestsCrown=count((z1 == 6) & (z2 == 6)),
                oneCrestBrow=count((z1 == 5) | (z2 == 5)),
                oneCrestCrown=count((z1 == 6) | (z2 == 6)),
                crownAndBrow=count((z1 == 5) & (z2 == 6)),
                ambiguous=count(values["tied"]),
                maxBrow=float(p[m, 5].max()),
                maxCrown=float(p[m, 6].max()),
                moreThanHalfBrow=count(p[:, 5] > 0.5),
                moreThanHalfCrown=count(p[:, 6] > 0.5),
                differentEnds=count(mark != end),
            )
        out["plots"][bins] = counts
        if bins == 256:
            print(counts["thirds"])
            # Small per-position outputs permit independent checks of all aggregates.
            out["lookup"] = np.column_stack(
                [
                    values["top"],
                    values["tied"],
                    values["major"],
                    z1,
                    z2,
                    mark,
                    end,
                    np.round(p, 9),
                ]
            )
    dump("om.json", out)
    return out


if __name__ == "__main__":
    run()
