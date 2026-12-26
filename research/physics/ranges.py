"""Test how each possible Om range interacts with the other five complete paths."""

import numpy as np
from scoring import inputs, guides, carrier, regions, classify, dump
from sweeps import conditions


def shared(cases, guide, a, b):
    """Apply one affine scale to every path, as in Studio. Do not re-fit the areas."""
    h0 = np.array([p["height"][::4] for p in cases])
    w = np.array([p["area"][::4] for p in cases])
    all_joint = []
    for i in range(0, len(a), 64):
        u = a[i : i + 64, None, None]
        z = b[i : i + 64, None, None]
        h = u + (z - u) * h0
        p = carrier(h, w)
        r = classify(p, guide)
        ok = r["ok"] & (np.ptp(h, axis=-1) < (z - u)[:, :, 0] - 1e-10)
        all_joint.append(ok & (r["region"] == np.array([0, 1, 2, 3, 4, 5, 5])))
    return np.concatenate(all_joint)


def run():
    s = inputs()
    guide = guides(s)["studio"]
    cases = conditions(s)
    pairs = np.array([(a, b) for a in range(96) for b in range(a + 5, 101)])
    a, b = pairs.T / 100
    middle = (a < 0.5) & (b > 0.5)
    thirds = (a <= 1 / 3) & (b >= 2 / 3)
    lo, U, hi = [
        regions(np.round(a + f * (b - a), 12), guide) for f in [0.025, 0.5, 0.975]
    ]
    begins = regions(a, guide)
    ends = regions(b, guide)
    broad = (begins == 0) & (ends == 6)
    # For a continuous ascending sweep the upper endpoint is silent. A region
    # entered only at that endpoint is excluded from nonzero area coverage.
    masks = {
        "all": b > a,
        "middle": middle,
        "thirds": thirds,
        "allSeven": broad,
        "Aroot_Uheart_Mbrow": (lo == 0) & (U == 3) & (hi == 5),
        "Aroot_Uheart_Mbrow_entersCrown": (lo == 0)
        & (U == 3)
        & (hi == 5)
        & (ends == 6),
        "Aroot_Uheart_Mcrown": (lo == 0) & (U == 3) & (hi == 6),
        "lowToBrowThenCrown": thirds & (hi == 5) & (ends == 6),
        "lowToCrown": thirds & (hi == 6),
        "bellyChestBrow": (lo == 1) & (U == 3) & (hi == 5),
        "bellyChestBrowCrown": (lo == 1) & (U == 3) & (hi == 5) & (ends == 6),
        "full": (a == 0) & (b == 1),
        "legacy": (a == 0.16) & (b == 0.92),
    }
    out = {"regions": {}}
    print("Testing shared and independent Om ranges", flush=True)
    joint = shared(cases["reference"], guide, a, b)
    all5 = joint[:, :5].all(axis=1)
    lower = min(min(x["height"]) for x in cases["reference"][:5])
    upper = max(max(x["height"]) for x in cases["reference"][:5])
    longest = max(np.ptp(x["height"]) for x in cases["reference"][:5])
    nests = (a <= lower + 1e-10) & (b >= upper - 1e-10)
    for label, mask in masks.items():
        selected = pairs[mask]
        out["regions"][label] = {
            "count": len(selected),
            "distinctSpanCount": int(np.count_nonzero(mask & (b - a > longest))),
            "containAll": int(np.count_nonzero(mask & nests)),
            "sharedSuccessCount": int(np.count_nonzero(mask & all5)),
            "sharedSuccess": np.bincount(joint[mask, :5].sum(axis=1), minlength=6),
            "sixSha": int(np.count_nonzero(mask & all5 & joint[:, 5])),
            "sixSsa": int(np.count_nonzero(mask & all5 & joint[:, 6])),
            "min": selected.min(axis=0) if len(selected) else None,
            "max": selected.max(axis=0) if len(selected) else None,
            "pairs": selected if 0 < len(selected) <= 50 else [],
        }
        print(
            label,
            len(selected),
            "nested",
            out["regions"][label]["containAll"],
            "shared",
            out["regions"][label]["sharedSuccessCount"],
            flush=True,
        )
    out["sharedAll"] = pairs[all5]
    out["nestAll"] = pairs[nests]
    dump("ranges.json", out)
    return out


if __name__ == "__main__":
    run()
