"""Summarize the additional window enumeration without writing participant data."""

import argparse
from aggregate import save, load, only


def tables():
    w = load("windows")
    rows = []
    for kind in ("box", "attack", "hann"):
        branch = w[kind]
        for mode, guides in branch["rows"].items():
            for guide, all_bins in guides.items():
                for bins in ("256", "128", "384"):
                    scans = all_bins[bins]
                    for group, r in scans.items():
                        assert r["n"] == branch["windowCount"]
                        rows.append(
                            dict(
                                taper=kind,
                                step=branch["step"],
                                model=mode,
                                guide=guide,
                                bins=int(bins),
                                selection=group,
                                **only(r, "n", "peak", "majority", "joint", "mostHits"),
                                bestWorst=r["best"]["value"],
                                retainedOnSuccess=None
                                if r["retention"] is None
                                else r["retention"]["value"],
                                withOmBrow=r["withOmBrow"]["n"],
                                withOmCrown=r["withOmCrown"]["n"],
                            )
                        )
    # Box tests three guides. The smooth checks use Studio only.
    assert len(rows) == 225
    assert sum(r["n"] for r in rows if r["selection"] == "lower") == 23863635
    return {"windows.csv": rows}


if __name__ == "__main__":
    flags = argparse.ArgumentParser(description=__doc__)
    flags.add_argument("--check", action="store_true")
    save(tables(), check=flags.parse_args().check)
