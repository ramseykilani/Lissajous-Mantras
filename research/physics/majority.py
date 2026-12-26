"""Seven-region sensitivity to replacing the peak rule by a majority alone."""

import argparse
import time
import numpy as np
from scipy.fft import fft

from scoring import CACHE, inputs, guides, thresholds, carrier, classify, dump
from rescale import (
    BINS,
    A,
    WIDTH,
    SCALE,
    PERCENT,
    ALL,
    N,
    TIMES,
    above,
    candidates,
    cells,
    grouping,
)
from rescale_upper import data as upper_inputs, verify_choices
from specificity import parse
from sweeps import MIX, render, source
from upper import combinations


def locate(s, settings, b, guide):
    """Independent exact phase shifts on the 63 ranges. No norm screen."""
    pos = np.flatnonzero(above(guide))
    assert len(pos) == 63
    ref = source(s)
    waves = np.exp((2j * np.pi * b) * np.outer(A[pos], TIMES))
    width, lookup = np.unique(SCALE[pos], return_inverse=True)
    start = np.r_[0, np.searchsorted(np.arange(b + 1) / b, thresholds(guide)), b + 1]
    keep = np.ones((len(settings), len(pos)), dtype=bool)
    history = []
    for j in (0, 4, 1, 2, 3):
        ids = np.flatnonzero(keep.any(1))
        keys, idx = cells(s, settings[ids], j)
        flags = np.zeros((len(keys), len(pos)), dtype=bool)
        # Only one representative calculation per distinct parameter tuple
        # at this stage. No aliasing is assumed for a different initial.
        partial = tuple(v[j : j + 1] for v in ref)
        for g, dyn in enumerate(s["dynamics"]):
            for m, mix in enumerate(MIX):
                rows = np.flatnonzero((keys[:, 2] == g) & (keys[:, 3] == m))
                for k in range(0, len(rows), 6):
                    subset = rows[k : k + 6]
                    val, w = render(partial, keys[subset, None, :2], dyn, mix)
                    h = val[:, 0]
                    ink = w[:, 0, :N]
                    phi = np.zeros_like(ink)
                    np.cumsum(
                        (np.pi * b / N) * (h[:, : N - 1] + h[:, 1:N]),
                        axis=1,
                        out=phi[:, 1:],
                    )
                    z = np.sqrt(ink)[:, None, :] * np.exp(
                        (0.01j * width[:, None]) * phi[:, None, :]
                    )
                    sig = z[:, lookup] * waves
                    p = (
                        abs(
                            fft(sig, axis=-1, workers=1, overwrite_x=True)[
                                :, :, : b + 1
                            ]
                        )
                        ** 2
                    )
                    share = p[:, :, start[j] : start[j + 1]].sum(2) / p.sum(2)
                    length = np.ptp(h, axis=1)
                    pshort = length[:, None] * WIDTH[pos] < WIDTH[pos] - 1e-10
                    flags[subset] = (share > 0.5) & pshort
        keep[ids] &= flags[idx]
        history.append(
            dict(slot=j, transforms=len(keys) * len(pos), remaining=int(keep.sum()))
        )
        print(b, history[-1], flush=True)
    p, q = np.nonzero(keep)
    verify_choices(s, np.unique(p), settings, b)
    return p, pos[q], history


def combined(s, settings, index, inventory):
    ref, cells, group, vowels = inventory
    pos, g, m = settings[index]
    dyn = s["dynamics"][g]
    h, w = render(ref, cells[pos], dyn, MIX[m])
    ch, cw = render(group[0], group[1][pos, :, None, :], dyn, MIX[m])
    return np.vstack([h, ch[:, 0], vowels[0]]), np.vstack([w, cw[:, 0], vowels[1]])


def inventory(s):
    _, text, probes, places, ref = parse(s)
    cluster, names, values = upper_inputs()
    combos = np.array([combinations(v[probes[4]], v[probes[6]]) for v in places])
    tags = text + [f"क्षं-{k}/20" for k in range(21)] + ["क्षं-union"] + names
    assert len(tags) == 66
    return (ref, places, (cluster, combos), values), tags, probes


def scan(s, settings, b, guide, inputs, tags, probes):
    t = time.perf_counter()
    path, q, history = locate(s, settings, b, guide)
    rows = []
    strict_rows = []
    for use in grouping(path):
        if not len(use):
            continue
        idx = path[use[0]]
        h, w = combined(s, settings, idx, inputs)
        for k in use:
            r = q[k]
            hp = A[r] + WIDTH[r] * h
            p = carrier(hp, w, bins=b)
            score = classify(p, guide)
            small = np.ptp(hp, axis=1) < WIDTH[r] - 1e-10
            lower = probes[:5]
            assert np.min(score["share"][lower, np.arange(5)]) > 0.5 and np.all(
                small[lower]
            )
            strict = bool(np.all(score["ok"][lower]))
            if strict:
                strict_rows.append(int(idx * len(ALL) + r))
            hits = np.flatnonzero((score["share"][:, 5] > 0.5) & small)
            assert not np.isin(hits, lower).any()
            for j in hits:
                rows.append(
                    [int(idx), int(r), int(j), int(strict), int(score["ok"][j])]
                )
    hit = np.array(rows, dtype=int).reshape(-1, 5)
    if b == 256:
        assert len(strict_rows) == 1123
        assert (
            int(((hit[:, 2] >= 28) & (hit[:, 2] < 50) & (hit[:, 3] == 1)).sum()) == 27
        )
    np.savez_compressed(
        CACHE / f"majority-{b}.npz",
        hit=hit,
        path=path,
        q=q,
        history=np.array(
            [[x["slot"], x["transforms"], x["remaining"]] for x in history]
        ),
        strict=np.array(strict_rows, dtype=int),
    )
    print(
        "profile",
        b,
        "lower",
        len(q),
        "strict",
        len(strict_rows),
        "six",
        len(hit),
        "all strict",
        int(np.sum(hit[:, 3] * hit[:, 4])),
        round(time.perf_counter() - t, 1),
        flush=True,
    )
    print(
        {
            name: int(np.sum(hit[:, 2] == j))
            for j, name in enumerate(tags)
            if np.any(hit[:, 2] == j)
        },
        flush=True,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collect", action="store_true")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--span", type=int, choices=BINS)
    args = parser.parse_args()
    s = inputs()
    settings, _ = candidates(s)
    guide = guides(s)["studio"]
    inv, tags, probes = inventory(s)
    if not args.collect:
        for b in BINS:
            if not args.span or b == args.span:
                scan(s, settings, b, guide, inv, tags, probes)
