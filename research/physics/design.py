"""Power and synthetic checks for NEXT.md. No recordings, inputs or participant records."""

from math import comb, prod

import numpy as np
from scipy.stats import binom

from scoring import CACHE, dump

SEED = 20261224
N = 80
REPS = 4
SIMULATIONS = 20_000
TAIL = 0.05 / (2 * 3 * 2)  # Two upper readings, three outcomes, both directions.
BANDS = np.array([0.09, 0.25, 0.43, 0.62, 0.7875, 0.9375])
# Exploratory reference from HYPOTHESIS.md, used only to test measurement resolution.
EDGES = np.array([0.025, 0.084375, 0.203125, 0.38125, 0.61875, 0.85625])
TIMES = (np.arange(12) + 0.5) / 12


def cutoff(n):
    k = int(binom.isf(TAIL, n, 0.5)) + 1
    # Independent integer check of the discrete boundary.
    s = sum(comb(n, i) for i in range(k, n + 1))
    assert 240 * s <= 2**n < 240 * (s + comb(n, k - 1))
    return k


def power(q, n=N):
    return binom.sf(cutoff(n) - 1, n, q)


def planning(rng):
    rows = []
    for n in (40, 80, 120, 160, 240):
        for q in (0.5, 0.55, 0.60, 0.65, 0.70, 0.75):
            exact = power(q, n)
            mc = np.mean(rng.binomial(n, q, size=SIMULATIONS) >= cutoff(n))
            assert abs(mc - exact) < 0.02
            rows.append(
                dict(n=n, passes=cutoff(n), prevalence=q, power=exact, check=mc)
            )

    joint = []
    for g in (6, 7):
        for p in (0.90, 0.95, 0.98):
            for rho in (0, 0.2, 0.5):
                # Conditional on an individual's beta propensity, component outcomes
                # are independent. This is a sensitivity analysis, not a fitted model.
                q = p**g
                if rho:
                    c = 1 / rho - 1
                    q = prod((p * c + j) / (c + j) for j in range(g))
                joint.append(
                    dict(
                        components=g,
                        marginal=p,
                        correlation=rho,
                        all_pass=q,
                        power=power(q),
                        power_5pct_unresolved=power(0.95 * q),
                    )
                )
    return dict(binomial=rows, dependence=joint)


def motion(h):
    """One complete trial, or batches of trials. Last axis is 12 sampled heights."""
    quarters = h.reshape(*h.shape[:-1], 4, 3).mean(-1)
    delta = quarters[..., -1] - quarters[..., 0]
    broad = (
        (quarters[..., 0] <= 1 / 3)
        & (quarters[..., -1] >= 2 / 3)
        & (np.diff(quarters, axis=-1) > 0).all(-1)
        & ((h >= 1 / 3) & (h <= 2 / 3)).any(-1)
    )
    return delta, broad


def observed_share(h, weight, region):
    idx = np.searchsorted(BANDS, h, side="right")
    return np.sum(weight * (idx == region), axis=-1) / np.sum(weight, axis=-1)


def upper(h, w):
    """Point marks for an idealized report only. No model for surface sensors."""
    _, broad = motion(h)
    terminal = broad & (h[..., -1] >= BANDS[-1])
    tail = h[..., -4:]
    weights = w[-4:]
    center = np.average(tail, weights=weights, axis=-1)
    brow = (center >= BANDS[-2]) & (center < BANDS[-1])
    return broad, terminal, terminal & brow & (observed_share(tail, weights, 5) > 0.5)


def consistent(mask):
    return np.count_nonzero(mask, axis=-1) >= 3


def synthetic(rng, duplicate_rng, noise, offset_sd, static=False, endpoints=(0.0, 1.0)):
    """Errors in observed positions only. Illustrative clipping at the paper limits."""
    shape = (SIMULATIONS, REPS, len(TIMES))
    bias = rng.normal(0.0, offset_sd, size=(SIMULATIONS, 1, 1))

    def observe(x, stream=rng):
        return np.clip(x + bias + stream.normal(0.0, noise, size=shape), 0.0, 1.0)

    phase = (1 - np.cos(np.pi * TIMES)) / 2
    area = np.sin(np.pi * TIMES)
    a, b = endpoints
    om = observe(a + (b - a) * phase)
    broad, crown, brow = (consistent(x) for x in upper(om, area))
    span = np.ptp(om, axis=-1)
    local = []
    # Śaṃ and Yaṃ have the same predicted trajectory under this place-only rule.
    # Give the two independent measurement errors and the same speaker offset.
    for i, source in enumerate((0, 1, 2, 3, 4, 3)):
        lft, rgt = EDGES[source : source + 2]
        truth = lft + (rgt - lft) * phase
        weights = 2 * area**2 * np.sqrt(truth * (1 - truth))
        if static:
            truth = np.full_like(truth, (lft + rgt) / 2)
        h = observe(truth, duplicate_rng if i == 5 else rng)
        delta, _ = motion(h)
        localized = (observed_share(h, weights, i) > 0.5) & (np.ptp(h, axis=-1) < span)
        passes = consistent(localized & (delta > 0.02)) | consistent(
            localized & (delta < -0.02)
        )
        local.append(passes)
    sham = local.pop()
    lower = np.logical_and.reduce(local)
    result = dict(
        om=endpoints,
        static_seeds=static,
        point_sd=noise,
        common_offset_sd=offset_sd,
        seed_pass=np.mean(local, axis=1),
        five=lower.mean(),
        broad_om=broad.mean(),
        crown_om=crown.mean(),
        brow_then_crown_om=brow.mean(),
        sham=sham.mean(),
        joint_A=(lower & sham & crown).mean(),
        joint_B=(lower & brow).mean(),
    )
    if noise == offset_sd == 0:
        assert np.all(lower == (not static)) and not sham.any()
        assert broad.all() and crown.all() == (b == 1)
        assert brow.all() == (b == 1)
    return result


def resolution():
    out = []
    fine = (np.arange(3072) + 0.5) / 3072
    for n in (12, 24, 48, 96, 3072):
        t = (np.arange(n) + 0.5) / n
        h = (1 - np.cos(np.pi * t)) / 2
        w = np.sin(np.pi * t)
        tail = t > 2 / 3
        x = fine[fine > 2 / 3]
        out.append(
            dict(
                points=n,
                elapsed=observed_share(h[tail], np.ones_like(w[tail]), 5),
                area=observed_share(h[tail], w[tail], 5),
                interpolated_area=observed_share(
                    np.interp(x, t, h), np.interp(x, t, w), 5
                ),
            )
        )
    elapsed = 3 * np.diff(np.arccos(1 - 2 * BANDS[-2:]))[0] / np.pi
    area = 4 * (BANDS[-1] - BANDS[-2])
    assert (
        abs(elapsed - out[-1]["elapsed"]) < 0.001
        and abs(area - out[-1]["area"]) < 0.001
    )
    return dict(exact_elapsed=elapsed, exact_area=area, samples=out)


def main():
    rng = np.random.default_rng(SEED)
    duplicate_rng = np.random.default_rng(SEED + 1)
    results = dict(
        synthetic_only=True,
        seed=SEED,
        sham_seed=SEED + 1,
        simulations=SIMULATIONS,
        family_tail=TAIL,
        default_n=N,
        planning=planning(rng),
        final_third=resolution(),
        sensitivity=[
            synthetic(rng, duplicate_rng, noise, bias, static)
            for static in (False, True)
            for noise, bias in (
                (0, 0),
                (0.01, 0),
                (0.02, 0),
                (0.04, 0),
                (0.08, 0),
                (0.02, 0.03),
            )
        ]
        + [synthetic(rng, duplicate_rng, 0, 0, endpoints=(0.16, 0.92))],
    )
    CACHE.mkdir(exist_ok=True, parents=True)
    dump("design.json", results)
    print(
        f"Synthetic sensitivity only. n={N}, support at >={cutoff(N)}, contrary at <={N - cutoff(N)}."
    )


if __name__ == "__main__":
    main()
