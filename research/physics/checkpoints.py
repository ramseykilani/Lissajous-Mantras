"""Verify the small numerical snapshots. Use --restore only after the exports.

This is optional. Run the simulations instead for an independent replication.
Only regular files explicitly listed below can enter the external cache.
"""

import argparse
import hashlib
import json
import os
from importlib.metadata import version
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SOURCE = HERE.parent / "checkpoints"
EXPECTED = {
    "shared-256.npz",
    "extra-scale-256.json",
    *(f"majority-{b}.npz" for b in (128, 256, 384)),
    *(
        f"blocks-{b}-43e8f97166c5b3a48980/{start}.npz"
        for b in (128, 384)
        for start in (0, 2000, 4000)
    ),
}


def verify(base, entries):
    for name, digest in entries.items():
        path = base / name
        if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(base):
            raise ValueError(f"Missing or invalid file {name}")
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(f"Digest mismatch for {name}. Recompute instead.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--restore", action="store_true")
    args = parser.parse_args()
    meta = json.loads((SOURCE / "manifest.json").read_text(encoding="utf8"))
    files = meta["checkpoints"]
    if set(files) != EXPECTED or set(meta["exports"]) != {"studio.json", "upper.json"}:
        raise ValueError("Unexpected checkpoint manifest")
    verify(SOURCE, files)
    verify(HERE, meta["scripts"])
    print(f"Verified {len(files)} simulation files and their producer scripts.")
    if not args.restore:
        return
    if not os.environ.get("STUDIO_PHYSICS_DATA"):
        parser.error("Set STUDIO_PHYSICS_DATA to the external calculation directory")
    target = Path(os.environ["STUDIO_PHYSICS_DATA"]).resolve()
    if target.is_relative_to(ROOT):
        parser.error("The cache must be outside the repository")
    for package in ("numpy", "scipy"):
        if version(package) != meta[package]:
            parser.error(f"{package} version differs. Use pinned dependencies or recompute.")
    verify(target, meta["exports"])
    # Fail before copying if an existing result would be overwritten.
    for key in files:
        out = target / key
        if out.is_symlink() or not out.resolve().is_relative_to(target):
            raise ValueError(f"Unexpected output path {key}")
        if out.exists():
            verify(target, {key: files[key]})
    for key in files:
        out = target / key
        if not out.exists():
            out.parent.mkdir(exist_ok=True, parents=True)
            with out.open("xb") as f:
                f.write((SOURCE / key).read_bytes())
    verify(target, files)
    print("Verified restored files in", target)


if __name__ == "__main__":
    main()
