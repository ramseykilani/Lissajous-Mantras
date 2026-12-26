"""How long must a change affect a Studio pass before a majority is possible?

This is a feasibility bound for an intentionally overpermissive mathematical
class. It neither generates a proposed replacement path nor fits a physiology.
"""

import numpy as np
from scipy.linalg import solve_toeplitz
from scipy.optimize import brentq
from prefix import waveform, forward, inverse, terms, split, masks
from scoring import inputs, guides, dump


def extremum(z, j, selected, band):
    """Return a numerical interval containing the greatest attainable half gap.

    Lower bound from a feasible vector. Upper bound from completing the square.
    Keep slack above the largest possible eigenvalue of the compressed operator.
    A nonnegative upper bound alone does not demonstrate feasibility.
    """
    n = len(z)
    tail, E = split(z, j)
    q = selected - 0.5 * band
    c, v = terms(tail, j, q)
    col = -np.fft.ifft(q)[:j]

    def solve(mu):
        b = col.copy()
        b[0] = b[0].real + mu
        return solve_toeplitz((b, b.conj()), v)

    def error(mu):
        x = solve(mu)
        return np.vdot(x, x).real - E

    low = 0.5000001
    mu = low
    if error(low) > 0:
        hi = 1.0
        while error(hi) > 0:
            hi *= 2
        mu = brentq(error, low, hi, xtol=1e-11)
    prefix = solve(mu)
    raw = np.zeros_like(z)
    raw[:j] = prefix
    res = inverse(forward(raw) * (mu - q))[:j] - v
    gap = np.linalg.norm(res)
    # The norm of the inverse is at most 1 / (mu-.5).
    upper = (
        c
        + mu * E
        + np.vdot(v, prefix).real
        + np.linalg.norm(v) * gap / (mu - 0.5)
        + 1e-8
    )

    def score(x):
        y = np.zeros_like(z)
        y[:j] = x
        if np.vdot(x, x).real > E + 1e-8:
            raise AssertionError("Invalid energy")
        return float(abs(tail + forward(y)) ** 2 @ q)

    if np.linalg.norm(prefix) > np.sqrt(E):
        prefix = prefix * (np.sqrt(E) / np.linalg.norm(prefix))
    lower = score(prefix)
    surplus = max(0.0, E - np.vdot(prefix, prefix).real)
    # Where the leading eigenvalue is nearly repeated, use a smooth test
    # vector inside the band. Either sign is feasible. Only the resulting
    # objective value matters here, so no solution vectors ever leave RAM.
    if surplus:
        k = np.mean(np.flatnonzero(selected))
        v0 = np.hanning(j + 2)[1:-1] * np.exp(2j * np.pi * k * np.arange(j) / n)
        v0 *= np.sqrt(surplus) / np.linalg.norm(v0)
        v0 *= 1j * np.exp(-1j * np.angle(np.vdot(prefix, v0)))
        lower = max(lower, score(prefix + v0), score(prefix - v0))
    if gap > 1e-6 or lower > upper + 1e-7:
        raise ArithmeticError((j, lower, upper, gap))
    return dict(lower=lower - 1e-8, upper=upper, usedEnergyCap=E, residual=gap, mu=mu)


def threshold(trial, guide, target, bins, n=1024):
    factor = (len(trial["live"]["height"]) - 1) // n
    h, w = [np.array(trial["live"][k][::factor]) for k in ["height", "area"]]
    z = waveform(h, w, bins)
    selected, band = masks(n, bins, guide, target)
    cache = {}

    def at(j):
        if j not in cache:
            cache[j] = extremum(z, j, selected, band)
        return cache[j]

    first = int(np.ceil(trial["times"][1] * n))
    # Feasible sets are nested. Extending by a sample increases the cap by
    # exactly the energy needed to copy that sample from the original signal.
    assert at(first)["upper"] < 0
    left, right = first, n - 1
    assert at(right)["lower"] > 0
    # A certified negative gap excludes every earlier cut. A positive witness
    # certifies every later cut. Leave a bracket if the two tests disagree.
    for kind in ["upper", "lower"]:
        lo, hi = left, right
        while hi - lo > 1:
            j = (lo + hi) // 2
            if at(j)[kind] < 0:
                lo = j
            else:
                hi = j
        if at(lo)["upper"] < 0:
            left = lo
        if at(hi)["lower"] > 0:
            right = hi
    return dict(
        text=trial["text"],
        vowelTime=trial["times"][1],
        nasalTime=trial["times"][2],
        excludedThrough=left,
        possibleBy=right,
        atVowel=at(first),
        lastExcluded=at(left),
        firstWitness=at(right),
        lowerBoundFraction=left / n,
        fractionOfVowelToNasal=(left / n - trial["times"][1])
        / (trial["times"][2] - trial["times"][1]),
        maxResidual=max(row["residual"] for row in cache.values()),
    )


def main():
    s = inputs()
    y = guides(s)["studio"]
    out = {}
    for n, bins in [(1024, 256), (1024, 128), (1024, 384), (2048, 256)]:
        rows = [threshold(v, y, min(i, 5), bins, n) for i, v in enumerate(s["results"])]
        out[f"{n}/{bins}"] = rows
        print(
            n,
            bins,
            "last excluded / first witness",
            [(r["excludedThrough"], r["possibleBy"]) for r in rows],
            "after vowel fraction",
            np.round([r["fractionOfVowelToNasal"] for r in rows], 3),
            flush=True,
        )
    dump("persistence.json", out)


if __name__ == "__main__":
    main()
