"""Complete shared-range crossing, including the original failures.

Run after sweeps.py. See RESCALE.md. The first stage retains every possible
root majority, using a norm inequality and ordinary FFTs. The exact tests use
the Studio transform. Results and restart points stay in the external cache.
"""

import argparse
import time

import numpy as np
from scipy.fft import fft

from scoring import CACHE, carrier, classify, dump, guides, inputs, regions, thresholds
from sweeps import MIX, geometry, render, source


N = 1024
BINS = [256, 128, 384]
PERCENT = np.array([(a, b) for a in range(96) for b in range(a + 5, 101)])
LOW, HIGH = PERCENT.T
SCALE = HIGH - LOW
A = LOW / 100
WIDTH = SCALE / 100
FULL = int(np.nonzero((LOW == 0) & (HIGH == 100))[0][0])
ALL = np.arange(len(A))
TIMES = np.arange(N) / N
PAD = 2


def candidates(s):
    data = np.load(CACHE / "comparisons.npz")
    # Match the project convention for distinct trajectories. For a duplicate
    # the first nominal setting in (cell, gesture, mixture) order represents it.
    saved = {
        k: data[k]
        for k in ("which", "geometry", "gesture", "mixture", "signature", "bins")
    }
    native = np.nonzero(saved["bins"] == 256)[0]
    key = np.column_stack(
        [
            saved["which"][saved["geometry"][native]],
            saved["gesture"][native],
            saved["mixture"][native],
        ]
    )
    order = np.lexsort(key.T[::-1])
    ids, ix = np.unique(saved["signature"][native[order]], return_index=True)
    assert np.array_equal(ids, np.arange(45012))
    controls = {}
    # Every proper original span scales to less than the new width by
    # more than 1e-10 even at width .05. A full span can never count.
    spans = data["span"]
    assert np.all((spans < 1 - 2.01e-9) | (spans >= 1 - 1e-10))
    for b in BINS:
        subset = np.nonzero(saved["bins"] == b)[0][order[ix]]
        assert np.array_equal(saved["signature"][subset], ids)
        for guide in guides(s):
            hit = (
                data[guide + "_ok"][subset]
                & (data[guide + "_region"][subset] == np.array([0, 1, 2, 3, 4, 5, 5]))
                & (data["span"][subset] < 1.0 - 1e-10)
            )
            controls[(b, guide)] = hit
    return key[order[ix]], controls


def cells(s, settings, idx):
    # Group the nominal settings for which this probe has identical parameters.
    # Keep the exact binary coordinates. Other probes are never inferred from it.
    sites = geometry(s)[settings[:, 0], idx]
    keys, inv = np.unique(
        np.column_stack([sites, settings[:, 1:]]), axis=0, return_inverse=True
    )
    return keys, inv


def profile(s, ref, j, key):
    a, b, g, m = key
    partial = tuple(v[j : j + 1] for v in ref)
    h, w = render(partial, np.array([[a, b]]), s["dynamics"][int(g)], MIX[int(m)])
    return h[0], w[0]


class Selection:
    def __init__(self, b, rulers):
        self.b = b
        self.rulers = rulers
        self.starts = np.array(
            [
                np.searchsorted(np.round(np.arange(b + 1) / b, 14), thresholds(g))
                for g in rulers.values()
            ]
        )
        self.rotors = np.exp((2j * np.pi * b / 100) * np.outer(np.arange(96), TIMES))
        self.which = SCALE - 5
        # DFT index of frequency -r/PAD for each start. A rotated time signal
        # shifts its transform without changing the frequency spacing.
        r = np.rint(PAD * b * A).astype(int)
        self.shift = np.abs(b * A - r / PAD)
        self.row = (SCALE - 5) * PAD + ((-r) % PAD)
        self.left = b + (-r) // PAD
        self.top = self.left + self.starts[:, 0].max()
        self.end = self.left + b + 1
        self.spans = np.arange(5, 101)[:, None] / 100
        self.count = np.zeros(5, dtype="int64")

    def direct(self, h, w, j, idx):
        """Use the ordinary frequency integral for sparse non-root calls."""
        answer = []
        for start in range(0, len(idx), 160):
            part = idx[start : start + 160]
            z = carrier(A[part, None] + WIDTH[part, None] * h, w, bins=self.b)
            answer.append(self.accept(z, j))
        return np.concatenate(answer) if answer else np.zeros(0, dtype="uint8")

    def accept(self, z, j):
        n = len(z)
        out = np.zeros(n, dtype="uint8")
        mass = z.sum(1)
        assert np.min(mass) > 0
        for k, edges in enumerate(self.starts):
            left = edges[j - 1] if j else 0
            right = edges[j]
            target = z[:, left:right]
            outside = z[:, right:].max(1)
            if j:
                outside = np.maximum(outside, z[:, :left].max(1))
            ok = (2 * target.sum(1) > mass) & (outside < 0.99 * target.max(1))
            out[ok] |= 1 << k
        return out

    def wave(self, h, w):
        phase = np.empty(N)
        phase[0] = 0
        np.cumsum((np.pi * self.b / N) * (h[: N - 1] + h[1:N]), out=phase[1:])
        return np.sqrt(w[:-1]) * np.exp(1j * self.spans * phase)

    def root(self, h, w, verify=False):
        """Prune only if the largest root cannot contain half the band power.

        A phase constant is immaterial. Center at the energy-weighted mean
        time. Parseval and |exp(ix)-1| <= |x| bound the norm of the difference.
        The two disjoint subvector norm changes sum to <= sqrt(2) that norm.
        """
        self.count[0] += len(ALL)
        if np.ptp(h) >= 1 - 1e-10:
            return np.zeros(len(ALL), dtype="uint8")
        z = self.wave(h, w)
        base = fft(z, n=N * PAD, axis=1, workers=1)
        # Arrange each staggered grid as (-b,...,0,...,b).
        b = self.b
        y = base.reshape(96, N, PAD)
        q = np.concatenate((y[:, -b:, :], y[:, : b + 1, :]), axis=1).transpose(0, 2, 1)
        power = abs(q.reshape(-1, 2 * b + 1)) ** 2
        cdf = np.empty((96 * PAD, 2 * b + 2))
        cdf[:, 0] = 0
        np.cumsum(power, axis=1, out=cdf[:, 1:])
        middle = cdf[self.row, self.top]
        target = np.sqrt(np.maximum(0, middle - cdf[self.row, self.left]))
        other = np.sqrt(np.maximum(0, cdf[self.row, self.end] - middle))
        total = w[:-1].sum()
        center = w[:-1] @ TIMES / total
        sd = np.sqrt(w[:-1] @ (TIMES - center) ** 2 / total)
        correction = (2 * np.pi * np.sqrt(2) * self.shift * sd + 1e-6) * np.sqrt(
            N * total
        )
        possible = np.flatnonzero(other - target <= correction)
        self.count[1] += len(possible)
        answer = np.zeros(len(ALL), dtype="uint8")
        for start in range(0, len(possible), 160):
            part = possible[start : start + 160]
            x = z[self.which[part]] * self.rotors[LOW[part]]
            p = abs(fft(x, axis=1, workers=1)[:, : b + 1]) ** 2
            answer[part] = self.accept(p, 0)
            if verify:
                gap = np.sqrt(p[:, self.starts[:, 0].max() :].sum(1)) - np.sqrt(
                    p[:, : self.starts[:, 0].max()].sum(1)
                )
                assert (
                    np.max(np.abs(gap - (other - target)[part]) - correction[part]) <= 0
                )
        self.count[2] += np.count_nonzero(answer)
        if verify:
            np.testing.assert_array_equal(answer, self.direct(h, w, 0, ALL))
        return answer


def check(s, idx, b, which, ref, rulers, settings):
    """Unmodified carrier, standard guide classification, no screen."""
    pos, gesture, mix = settings[idx]
    val, ink = render(ref, geometry(s)[pos], s["dynamics"][gesture], MIX[mix])
    results = []
    for i in range(0, len(which), 24):
        part = which[i : i + 24]
        hp = A[part, None, None] + WIDTH[part, None, None] * val[None, :, :]
        power = carrier(hp, ink, bins=b)
        valid = np.ptp(hp, axis=-1) < WIDTH[part, None] - 1e-10
        hits = []
        for guide in rulers.values():
            r = classify(power, guide)
            hits.append(valid & r["ok"] & (r["region"] == [0, 1, 2, 3, 4, 5, 5]))
        bits = np.zeros(valid.shape, dtype="uint8")
        for k, ok in enumerate(hits):
            bits[ok] |= 1 << k
        results.append(bits)
    return np.vstack(results)


def grouping(values):
    order = np.argsort(values, kind="stable")
    splits = np.flatnonzero(np.diff(values[order])) + 1
    return np.split(order, splits)


def root_blocks(s, keys, ref, selector, verify, restart):
    """Write a restart point every 2,000 profiles. Reuse only on request."""
    from hashlib import sha256
    from pathlib import Path

    digest = sha256()
    for file in ("scoring.py", "sweeps.py", "rescale.py"):
        digest.update(Path(__file__).with_name(file).read_bytes())
    digest.update((CACHE / "studio.json").read_bytes())
    digest.update(np.__version__.encode("ascii"))
    digest.update(keys.tobytes())
    name = f"blocks-{selector.b}-{digest.hexdigest()[:20]}"
    path = CACHE / name
    path.mkdir(parents=True, exist_ok=True)
    for start in range(0, len(keys), 2000):
        part = keys[start : start + 2000]
        record = path / f"{start}.npz"
        if restart and record.is_file():
            with np.load(record, allow_pickle=False) as saved:
                np.testing.assert_array_equal(part, saved["keys"])
                data = saved["flags"]
                assert data.dtype == np.uint8 and data.shape == (len(part), len(ALL))
                selector.count += saved["count"]
            print("Recovered", record.name, flush=True)
        else:
            count = selector.count.copy()
            data = np.empty((len(part), len(ALL)), dtype="uint8")
            for j, key in enumerate(part):
                h, w = profile(s, ref, 0, key)
                data[j] = selector.root(h, w, verify=start + j in verify)
            temp = record.with_suffix(".part.npz")
            np.savez_compressed(
                temp, keys=part, flags=data, count=selector.count - count
            )
            temp.replace(record)
        yield from data


def begin(s, settings, ref, selector, limit=0, restart=False):
    keys, index = cells(s, settings, 0)
    result = []
    t = time.perf_counter()
    rng = np.random.default_rng(1742)
    verify = set(rng.choice(len(keys), size=12, replace=False))
    if limit:
        keys = keys[rng.choice(len(keys), limit, replace=False)]
        verify = {0} if limit >= 20 else set()
    print("Root candidates", len(keys), flush=True)
    if limit:
        for i, key in enumerate(keys):
            h, w = profile(s, ref, 0, key)
            selector.root(h, w, verify=i in verify)
        print("benchmark", selector.count[:3], time.perf_counter() - t, flush=True)
        return None
    for i, flags in enumerate(root_blocks(s, keys, ref, selector, verify, restart)):
        x = np.flatnonzero(flags)
        result.append((x, flags[x]))
        if (i + 1) % 2000 == 0 or i == len(keys) - 1:
            print(
                "root",
                i + 1,
                "seconds",
                round(time.perf_counter() - t, 2),
                "screen",
                selector.count[:3],
                flush=True,
            )
    n = np.array([len(result[i][0]) for i in index])
    paths = np.repeat(np.arange(len(index)), n)
    pairs = np.concatenate([result[i][0] for i in index])
    flags = np.concatenate([result[i][1] for i in index])
    return paths, pairs, flags


def subset(s, ref, selector, settings, paths, pairs, bits, j):
    # Evaluate a trajectory once at each range still needed for any surviving
    # setting. Never use a score to alter a trajectory or its range.
    keys, index = cells(s, settings, j)
    flags = np.zeros(len(paths), dtype="uint8")
    attempts = 0
    if len(paths):
        groups = index[paths]
        for rows in grouping(groups):
            key = keys[groups[rows[0]]]
            p, ix = np.unique(pairs[rows], return_inverse=True)
            h, w = profile(s, ref, j, key)
            if np.ptp(h) >= 1 - 1e-10:
                continue
            attempts += len(p)
            flags[rows] = selector.direct(h, w, min(j, 5), p)[ix]
    flags &= bits
    print(
        "slot",
        j,
        "transforms",
        attempts,
        "remaining",
        np.count_nonzero(flags),
        flush=True,
    )
    return flags


def save_scan(s, settings, controls, b, bench=0, restart=False):
    ref = source(s)
    r = guides(s)
    selection = Selection(b, r)
    start = time.perf_counter()
    output = begin(s, settings, ref, selection, bench, restart)
    if bench:
        return
    paths, pairs, bits = output
    for j in (4, 1, 2, 3):
        flags = subset(s, ref, selection, settings, paths, pairs, bits, j)
        keep = flags > 0
        paths, pairs, bits = paths[keep], pairs[keep], flags[keep]
    extra = [subset(s, ref, selection, settings, paths, pairs, bits, j) for j in (5, 6)]
    print(
        "Five hits",
        len(paths),
        "eligible trajectories",
        len(np.unique(paths)),
        "six",
        *(np.count_nonzero(x) for x in extra),
        flush=True,
    )
    # Independent direct transform for every surviving setting, for all seven
    # curves. Add independent failures and check full-range equivalence.
    for rows in grouping(paths):
        if not len(rows):
            continue
        full = check(s, paths[rows[0]], b, pairs[rows], ref, r, settings)
        lower = np.bitwise_and.reduce(full[:, :5], axis=1)
        np.testing.assert_array_equal(lower, bits[rows])
        for k in (0, 1):
            np.testing.assert_array_equal(lower & full[:, 5 + k], extra[k][rows])
    rng = np.random.default_rng(20261226)
    for i in rng.choice(len(settings), size=128, replace=False):
        part = rng.choice(len(ALL), size=16, replace=False)
        direct = check(s, i, b, part, ref, r, settings)
        lower = np.bitwise_and.reduce(direct[:, :5], axis=1)
        saved = np.zeros(len(ALL), dtype="uint8")
        saved[pairs[paths == i]] = bits[paths == i]
        np.testing.assert_array_equal(lower, saved[part])
    for k, key in enumerate(r):
        valid = (bits & (1 << k)) > 0
        full = (pairs == FULL) & valid
        expected = controls[(b, key)]
        np.testing.assert_array_equal(
            paths[full], np.nonzero(expected[:, :5].all(1))[0]
        )
        print(
            key,
            b,
            "pass",
            full.sum(),
            "->",
            valid.sum(),
            "settings",
            len(np.unique(paths[valid])),
            "ranges",
            len(np.unique(pairs[valid])),
            flush=True,
        )
        if b == 256 and key == "studio":
            cond = valid & np.isin(paths, paths[full])
            assert cond.sum() == 1471
            assert ((LOW[pairs[cond]] < 9) & (HIGH[pairs[cond]] > 93.75)).sum() == 798
    result = CACHE / f"shared-{b}.npz"
    np.savez_compressed(
        result,
        settings=settings,
        paths=paths,
        pairs=pairs,
        bits=bits,
        sha=extra[0],
        ssa=extra[1],
        count=selection.count[:3],
    )
    print(
        "Verified",
        result.name,
        "in",
        round(time.perf_counter() - start, 1),
        "seconds",
        flush=True,
    )


DURATIONS = {
    "third": 1 / 3,
    "aruna": 25 / 64,
    "dutta": 27 / 64,
    "eleven": 5 / 11,
    "half": 0.5,
    "twoThirds": 2 / 3,
    "whole": 1.0,
}


def above(guide):
    edges = thresholds(guide)
    return (A < edges[0]) & (HIGH / 100 > edges[5])


def timing(guide, bins):
    """Both Brow readings require a pass entering all seven regions."""
    from direct import evaluate, occupied

    chosen = np.flatnonzero(above(guide))
    ab = PERCENT[chosen] / 100
    a, b = ab.T
    verdicts = {}
    for name, d in DURATIONS.items():
        center = b - 0.25 * (b - a) * (1 - np.cos(np.pi * d))
        area = occupied(ab, 1 - d, guide)[:, 5]
        _, majority, crest, _, _ = evaluate(ab, 1 - d, "step", guide, bins)
        ok = (regions(center, guide) == 5) & (area > 0.5) & majority[:, 0]
        flags = np.zeros((len(ALL), 2), dtype=bool)
        flags[chosen, 0] = ok
        flags[chosen, 1] = ok & crest[:, 0]
        verdicts[name] = flags
    return verdicts


def read_scans(s, setup):
    screens = {}
    saved = {}
    for b in BINS:
        with np.load(CACHE / f"shared-{b}.npz") as data:
            np.testing.assert_array_equal(setup, data["settings"])
            p, q, mask, left, right = [
                data[k] for k in ("paths", "pairs", "bits", "sha", "ssa")
            ]
            screens[b] = dict(
                zip(
                    ["cellsTimesRanges", "transformed", "retained"],
                    data["count"],
                    strict=True,
                )
            )
        assert np.all((mask > 0) & (mask < 8)) and np.all((left | right) & ~mask == 0)
        assert np.all(np.diff(p * len(ALL) + q) > 0)
        for k, name in enumerate(guides(s)):
            keep = (mask & (1 << k)) > 0
            saved[(b, name)] = np.column_stack(
                [p[keep], q[keep], (left[keep] >> k) & 1, (right[keep] >> k) & 1]
            )
    return screens, saved


def independent(s, settings, control):
    """Om varies and short sounds stay on their original coordinates."""
    ref = source(s)
    sites = geometry(s)
    groups = []
    contained = []
    for idx in np.flatnonzero(control[:, :5].all(1)):
        pos, g, m = settings[idx]
        h, _ = render(ref, sites[pos], s["dynamics"][g], MIX[m])
        span = np.ptp(h, axis=1)
        keep = WIDTH > span[:5].max() + 1e-10
        q = ALL[keep]
        lo = h[:5].min()
        hi = h[:5].max()
        nested = (A[q] <= lo + 1e-10) & (HIGH[q] / 100 >= hi - 1e-10)
        extra = control[idx, 5:][None, :] & (WIDTH[q, None] > span[5:][None, :] + 1e-10)
        groups.append(np.column_stack([np.full_like(q, idx), q, extra]))
        contained.append(nested)
    if groups:
        return np.vstack(groups), np.concatenate(contained)
    return np.empty((0, 4), dtype=int), np.empty(0, dtype=bool)


def intersect(trials):
    """Align by path AND endpoint pair before conjunctions across resolutions."""
    a = trials[0]
    for b in trials[1:]:
        _, i, j = np.intersect1d(
            a[:, 0] * len(ALL) + a[:, 1],
            b[:, 0] * len(ALL) + b[:, 1],
            assume_unique=True,
            return_indices=True,
        )
        a = a[i].copy()
        a[:, 2:] &= b[j, 2:]
    return a


def pool(s, setup, rows, guide, tail, fixed=None):
    path, q, left, right = rows.T
    cross = above(guide)[q]
    fore = q == FULL
    new = ~np.isin(path, path[fore])
    dental = np.array([x["config"]["origin"] == "dental" for x in s["places"]])[
        setup[path, 0]
    ]
    mix = setup[path, 2]

    def summary(m):
        return dict(
            combinations=int(m.sum()),
            paths=len(np.unique(path[m])),
            ranges=len(np.unique(q[m])),
            newCombinations=int((m & new).sum()),
            newPaths=len(np.unique(path[m & new])),
            nonDental=int((m & ~dental).sum()),
            mixHistogram=np.bincount(mix[m], minlength=len(MIX)).tolist(),
            sha=int(left[m].sum()),
            ssa=int(right[m].sum()),
        )

    which = np.ones(len(path), dtype=bool)
    result = dict(
        any=summary(which),
        full=summary(fore),
        seven=summary(cross),
        broad=summary((LOW[q] <= 33) & (HIGH[q] >= 67)),
        timing={},
    )
    if fixed is not None:
        result["nested"] = summary(fixed)
        result["nestedSeven"] = summary(fixed & cross)
    for name, ok in tail.items():
        both = ok[q, 0]
        peak = ok[q, 1]
        assert not (both & ~cross).any()
        result["timing"][name] = dict(
            paths=len(np.unique(path[both])),
            ranges=len(np.unique(q[both])),
            combined=int(both.sum()),
            strict=int(peak.sum()),
            withEitherSeparateSixth=int((both & ((left | right) > 0)).sum()),
            newCombinations=int((both & new).sum()),
            newStrict=int((peak & new).sum()),
            nested=None if fixed is None else int((fixed & both).sum()),
        )
    return result


def table(s, setup, normal, stable, tail, threetail):
    paths, pairs = normal[:, :2].T
    same = set(map(tuple, stable[:, :2]))
    full = set(paths[pairs == FULL])
    keep = above(guides(s)["studio"])
    rows = []
    for idx, q, sha, ssa in normal:
        i, g, m = setup[idx]
        config = s["places"][i]["config"]
        dyn = s["dynamics"][g]
        all3 = (idx, q) in same
        row = dict(
            trajectory=idx,
            lowPct=LOW[q],
            highPct=HIGH[q],
            **config,
            mode=dyn["mode"],
            clock=dyn["clock"],
            common=MIX[m],
            alsoAtFull=idx in full,
            allSeven=keep[q],
            sha=bool(sha),
            ssa=bool(ssa),
            stableFive=all3,
            stableThird=all3 and threetail["third"][q, 0],
            stableStrictThird=all3 and threetail["third"][q, 1],
        )
        for key in DURATIONS:
            row[key] = tail[key][q, 0]
            row[key + "Strict"] = tail[key][q, 1]
        rows.append(row)
    return rows


def collect(s, settings, controls, verify=False):
    from aggregate import save

    screens, shared = read_scans(s, settings)
    comboCount = len(settings) * len(ALL)
    report = dict(
        paths=len(settings),
        ranges=len(ALL),
        carrierResolutions=BINS,
        combinationsPerGuideAndResolution=comboCount,
        screens=screens,
        durations=DURATIONS,
        guides={},
    )
    rows = []
    for key, guide in guides(s).items():
        results = {}
        tails = {b: timing(guide, b) for b in BINS}
        tails["all"] = {
            name: np.logical_and.reduce([tails[b][name] for b in BINS])
            for name in DURATIONS
        }
        current = [shared[(b, key)] for b in BINS]
        agreed = intersect(current)
        if key == "studio":
            rows = table(s, settings, current[0], agreed, tails[256], tails["all"])
        for b, data in zip(BINS + ["all"], current + [agreed], strict=True):
            control = (
                np.logical_and.reduce([controls[(b0, key)] for b0 in BINS])
                if b == "all"
                else controls[(b, key)]
            )
            fixed, nested = independent(s, settings, control)
            counts = pool(s, settings, data, guide, tails[b])
            only = pool(s, settings, fixed, guide, tails[b], nested)
            assert counts["full"] == only["full"]
            if key == "studio" and b == 256:
                assert counts["full"]["combinations"] == 38
                assert (
                    counts["timing"]["third"]["combined"]
                    == counts["seven"]["combinations"]
                )
                assert only["seven"]["combinations"] == 38 * 63
            results[b] = dict(shared=counts, omOnly=only)
            print(
                key,
                b,
                "shared lower, new paths, seven, sha, ssa, combined, strict",
                counts["any"]["combinations"],
                counts["any"]["newPaths"],
                counts["seven"]["combinations"],
                counts["any"]["sha"],
                counts["any"]["ssa"],
                counts["timing"]["third"]["combined"],
                counts["timing"]["third"]["strict"],
                flush=True,
            )
        report["guides"][key] = results
    dump("scales.json", report)
    save({"scales.json": report, "shared.csv": rows}, check=verify)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--benchmark", type=int, default=0)
    parser.add_argument("--span", type=int, choices=BINS)
    parser.add_argument("--collect", action="store_true")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Check the two stored tables instead of writing them",
    )
    parser.add_argument(
        "--resume-chunks",
        action="store_true",
        help="Use completed root blocks for the same inputs and implementation",
    )
    args = parser.parse_args()
    if args.collect and (args.span or args.benchmark):
        parser.error("--collect needs all three completed scans")
    if args.benchmark < 0 or args.benchmark > 30164:
        parser.error("Invalid benchmark size")
    s = inputs()
    setup, control = candidates(s)
    for b in BINS:
        if args.collect or (args.span and b != args.span):
            continue
        save_scan(s, setup, control, b, args.benchmark, args.resume_chunks)
        if args.benchmark:
            return
    if not args.span:
        collect(s, setup, control, args.check)


if __name__ == "__main__":
    main()
