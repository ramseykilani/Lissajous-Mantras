"""Additional upper readings of each lower success in RESCALE.md."""

import argparse
from time import perf_counter
import numpy as np

from aggregate import load, save
from scoring import CACHE, inputs, guides, carrier, classify, dump
from specificity import parse
from upper import combinations
from rescale import BINS, A, WIDTH, FULL, candidates, above, grouping, PERCENT
from sweeps import render, MIX, geometry


def data():
    raw = {x["word"]: x for x in load("upper")}
    assert raw["क्षं"]["ids"][:2] == ["ka", "ssa"]
    r = raw["क्षं"]["profiles"]["studio"]
    h = np.array(r["h"])
    angle = (2 / np.pi) * np.arccos(np.sqrt(np.clip(h, 0, 1)))
    t = np.r_[0, np.cumsum(abs(np.diff(angle)))]
    ref = (h[None], np.array(r["area"])[None], (t / t[-1])[None])
    vowels = {}
    for item in ["उँ", "ऊं", "अं", "इं"]:
        for name, p in raw[item]["profiles"].items():
            vowels[item + "/" + name] = (p["h"], p["area"])
    assert len(vowels) == 16
    return ref, list(vowels), np.array(list(vowels.values())).transpose(1, 0, 2)


def verify_choices(s, index, settings, bins):
    # A future success on a collapsed setting needs a separate audit of its
    # complete oral inventory and cluster. Verify uniqueness on this grid.
    with np.load(CACHE / "comparisons.npz") as source:
        sig = source["signature"][source["bins"] == bins]
    counts = np.bincount(sig)
    assert (counts[index] == 1).all()
    pos = geometry(s)
    _, inverse, counts = np.unique(
        np.round(pos, 12), axis=0, return_counts=True, return_inverse=True
    )
    assert (counts[inverse[settings[index, 0]]] == 1).all()


def evaluate(h, w, pairs, bins, rulers):
    """Scan with exact equality for sharing work across identical inputs."""
    stacked = np.concatenate([h, w], axis=1)
    _, select, expand = np.unique(
        stacked, axis=0, return_index=True, return_inverse=True
    )
    h, w = h[select], w[select]
    chunk = max(2, 180 // len(select))
    result = {name: [] for name in rulers}
    for i in range(0, len(pairs), chunk):
        q = pairs[i : i + chunk]
        height = A[q, None, None] + WIDTH[q, None, None] * h[None]
        span_ok = np.ptp(height, axis=-1) < WIDTH[q, None] - 1e-10
        power = carrier(height, w, bins=bins)
        for name, guide in rulers.items():
            score = classify(power, guide)
            share = score["share"][..., 5][:, expand]
            location = np.where(score["ok"] & span_ok, score["region"], -1)[:, expand]
            result[name].append((location, share))
    return {k: tuple(map(np.vstack, zip(*v))) for k, v in result.items()}


def summarize(hit, share, mask, sets):
    def group(cols):
        x = hit[:, cols]
        power = share[:, cols]
        if len(power) == 0:
            return dict(tests=0, hits=0, any=0, maxPower=None)
        return dict(
            tests=power.size,
            hits=x.sum(),
            any=x.any(1).sum(),
            majority=(power > 0.5).sum(),
            maxPower=power.max(),
        )

    hit, share = hit[mask], share[mask]
    return {k: group(sel) for k, sel in sets.items()}


def process(s, settings, base, bins):
    start = perf_counter()
    rulers = guides(s)
    _, letters, probes, cells, live = base
    cluster, vowels, (vh, vw) = data()
    with np.load(CACHE / f"shared-{bins}.npz") as scan:
        np.testing.assert_array_equal(settings, scan["settings"])
        paths, pairs, bits, sha, ssa = [
            scan[k] for k in ["paths", "pairs", "bits", "sha", "ssa"]
        ]
    print(bins, "candidates", len(paths), flush=True)
    verify_choices(s, np.unique(paths), settings, bins)
    assert np.array_equal(cells[:, letters.index("कं")], cells[:, probes[4]])
    field = (
        list(letters)
        + ["क्षं/" + str(k) + "/20" for k in range(21)]
        + ["क्षं/union"]
        + vowels
    )
    sets = {
        "otherOnsets": np.setdiff1d(np.arange(28), probes[:5]),
        "ks": np.arange(28, 50),
    }
    sets.update(
        {
            key: np.arange(50 + 4 * i, 54 + 4 * i)
            for i, key in enumerate(["उँ", "ऊं", "अं", "इं"])
        }
    )
    loc = {k: np.full((len(paths), len(field)), -2, dtype=np.int8) for k in rulers}
    share = {k: np.zeros_like(v, dtype=float) for k, v in loc.items()}
    u, v = np.unique(pairs, return_inverse=True)
    for name, (where, power) in evaluate(vh, vw, u, bins, rulers).items():
        loc[name][:, 50:] = where[v]
        share[name][:, 50:] = power[v]
    all_groups = grouping(paths)
    for ix, rows in enumerate(all_groups):
        if not len(rows):
            continue
        p, g, m = settings[paths[rows[0]]]
        dyn = s["dynamics"][g]
        h, w = render(live, cells[p], dyn, MIX[m])
        modes = combinations(cells[p, probes[4]], cells[p, probes[6]])
        ch, cw = render(cluster, modes[:, None, :], dyn, MIX[m])
        trans = evaluate(
            np.vstack([h, ch[:, 0]]),
            np.vstack([w, cw[:, 0]]),
            pairs[rows],
            bins,
            rulers,
        )
        for name, (where, power) in trans.items():
            loc[name][rows, :50] = where
            share[name][rows, :50] = power
        if ix % 100 == 99:
            print(
                "evaluated",
                ix + 1,
                "of",
                len(all_groups),
                round(perf_counter() - start, 1),
                flush=True,
            )
    out = {}
    witnesses = []
    for k, (name, guide) in enumerate(rulers.items()):
        mask = (bits & (1 << k)) != 0
        low_ok = (loc[name][:, probes[:5]] == np.arange(5)).all(1)
        np.testing.assert_array_equal(mask, low_ok)
        hits = loc[name] == 5
        for which, flag in enumerate([sha, ssa]):
            np.testing.assert_array_equal(
                (flag & (1 << k)) != 0, hits[:, probes[5 + which]] & mask
            )
        seven = mask & above(guide)[pairs]
        full = mask & (pairs == FULL)
        where = share[name]
        main = summarize(hits, where, mask, sets)
        out[name] = dict(
            any=main,
            seven=summarize(hits, where, seven, sets),
            full=summarize(hits, where, full, sets),
            encounters={
                f: int(np.sum(v & mask)) for f, v in zip(field, hits.T, strict=True)
            },
        )
        if name == "studio":
            before = load("upper_tests")["clusters"][str(bins)]
            v = out[name]["full"]["ks"]
            assert v["tests"] == before["settings"] and v["hits"] == before["alsoBrow"]
            np.testing.assert_allclose(v["maxPower"], before["maxBrow"], atol=1e-9)
            if bins == 256:
                previous = mask & np.isin(paths, paths[full])
                assert previous.sum() == 1471 and not hits[previous, :28].any()
        print(
            bins,
            name,
            "totals",
            [(label, m["hits"], m["maxPower"]) for label, m in main.items()],
            flush=True,
        )
        for i, j in zip(*np.nonzero(hits & mask[:, None])):
            witnesses.append(
                dict(
                    bins=bins,
                    guide=name,
                    trajectory=int(paths[i]),
                    range=PERCENT[pairs[i]].tolist(),
                    choice=field[j],
                    power=float(where[i, j]),
                    allSeven=bool(seven[i]),
                )
            )
    print("total hits", len(witnesses), round(perf_counter() - start, 1), flush=True)
    dump(f"extra-scale-{bins}.json", dict(bins=bins, stats=out, witnesses=witnesses))


def collect(check=False):
    x = [load(f"extra-scale-{b}") for b in BINS]

    def witness(r):
        return (r["guide"], r["trajectory"], *r["range"], r["choice"])

    stable = set.intersection(*[{witness(r) for r in y["witnesses"]} for y in x])
    all7 = set.intersection(
        *[{witness(r) for r in y["witnesses"] if r["allSeven"]} for y in x]
    )
    result = dict(
        results={y["bins"]: y["stats"] for y in x},
        same=len(stable),
        sameSeven=len(all7),
    )
    save({"upperScales.json": result}, check=check)


if __name__ == "__main__":
    flags = argparse.ArgumentParser(description=__doc__)
    flags.add_argument("--span", type=int, choices=BINS)
    flags.add_argument("--collect", action="store_true")
    flags.add_argument("--check", action="store_true")
    args = flags.parse_args()
    if not args.collect:
        s = inputs()
        setup, _ = candidates(s)
        base = parse(s)
        for b in BINS:
            if args.span is None or b == args.span:
                process(s, setup, base, b)
    if not args.span:
        collect(args.check)
