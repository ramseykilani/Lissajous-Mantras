"""Package the frozen application, comparison and offline tables.

Use --check from a clean unpacked archive to verify all distributed files.
Building the zip requires Git with the two original Studio revisions. No data
cache, recordings, environment files, package caches or history are packaged.
"""

import argparse
import hashlib
import io
from pathlib import Path, PurePosixPath
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED = "0f1a3fd495c964a00da82d2f69ddd06b8adc8a37"
OLD = "c75bd4fed06e9e844cbde44f44ee44e67173ee68"
TARGET = ROOT / "portable" / "Seven-Sweeps-source.zip"
BANNER = "Seven-Sweeps/"
DIGESTS = "SHA256SUMS"
APP = {
    "AGENTS.md",
    "HYPOTHESIS.md",
    "PROJECT_INTENT.md",
    "PRONUNCIATION.md",
    "README.md",
    "SOUNDS.md",
    "SPEC.md",
    "SPECTRUM.md",
    "STUDIO.md",
    "index.html",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "vite.config.ts",
    ".gitignore",
    ".gitattributes",
    "wrangler.toml",
}
FOLDERS = {"src", "scripts", "examples", "public", "docs", "tests"}
RESEARCH = {
    ".md",
    ".py",
    ".mjs",
    ".cjs",
    ".ts",
    ".css",
    ".html",
    ".txt",
    ".csv",
    ".json",
}
UPDATED = [
    "HYPOTHESIS.md",
    "PROJECT_INTENT.md",
    "tests/bija.test.ts",
    "tests/seven-sweeps.test.ts",
    "bija-spectra.svg",
    "portable/Seven-Sweeps.html",
]

START = """# Seven sweeps

* Open [the self-contained lab](portable/Seven-Sweeps.html) locally. Choose Studio to see the reference prediction or Local to inspect the experimental one. Everything is silent. No personal input or network connection is required.
* Read [the comparison](research/README.md), [methods and evidence](research/physics/RESULTS.md), [table guide](research/results/README.md) and [next decisive measurement](research/physics/NEXT.md).
* To verify this unpacked copy before rebuilding, run `python research/bundle.py --check` from this folder. Follow [the reproduction guide](research/physics/REPRODUCE.md) for all simulations. No external observations are needed for the core calculations. Rechecking the empirical evidence from scratch requires the named public datasets and their terms.
* The application uses the frozen Studio sources. The lab is a separate build. No exploratory model is used in the released application. The earlier exploratory cubic is included as a failed comparison. Files in `research/historical/` provide the subset used to recompute the older comparison without a Git checkout.

This is a private project handoff. No licenses for third-party materials are changed. Preserve the source and font credits. Aggregate tables contain no recordings or model weights.
"""


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check():
    n = 0
    seen = set()
    for line in (ROOT / DIGESTS).read_text(encoding="utf8").splitlines():
        expected, path = line.split("  ", 1)
        file = (ROOT / path).resolve()
        if not file.is_relative_to(ROOT) or path in seen or file.is_symlink():
            raise ValueError(path)
        seen.add(path)
        if digest(file.read_bytes()) != expected:
            raise ValueError("Mismatch in " + path)
        n += 1
    if n < 200:
        raise ValueError("Incomplete manifest")
    print(n, "files match", DIGESTS)


def read_revision(rev, *paths):
    raw = subprocess.check_output(
        ["git", "archive", "--format=zip", rev, *paths], cwd=ROOT
    )
    with ZipFile(io.BytesIO(raw)) as z:
        for x in z.infolist():
            if not x.is_dir():
                yield x.filename, z.read(x)


def collect():
    data = {"START.md": START.encode("utf8")}
    for name, raw in read_revision(PUBLISHED):
        path = PurePosixPath(name)
        if name not in APP and path.parts[0] not in FOLDERS:
            raise ValueError("Unexpected file in application snapshot: " + name)
        if name not in UPDATED and (ROOT / name).read_bytes().replace(
            b"\r\n", b"\n"
        ) != raw.replace(b"\r\n", b"\n"):
            raise ValueError("Working Studio no longer matches snapshot: " + name)
        data[name] = raw
    if not APP.issubset(data):
        raise ValueError("Missing tracked files")
    for name, raw in read_revision(OLD, "src/math", "src/phonetics"):
        if not name.endswith((".ts", ".csv")) or name.endswith(".test.ts"):
            continue
        data[f"research/historical/{OLD}/{name}"] = raw
    for path in (ROOT / "research").rglob("*"):
        key = path.relative_to(ROOT)
        if (
            not path.is_file()
            or key.parts[:2] == ("research", "checkpoints")
            or "historical" in key.parts
            or "__pycache__" in key.parts
        ):
            continue
        if any(q.startswith(".") for q in key.parts):
            continue
        if (
            path.suffix not in RESEARCH
            or path.is_symlink()
            or not path.resolve().is_relative_to(ROOT)
        ):
            raise ValueError("Unexpected file: " + str(key))
        raw = path.read_bytes()
        raw.decode("utf8")
        data[key.as_posix()] = raw
    for name in UPDATED:
        data[name] = (ROOT / name).read_bytes()
    if len({k.casefold() for k in data}) != len(data):
        raise ValueError("Duplicate path")
    data[DIGESTS] = "".join(f"{digest(data[k])}  {k}\n" for k in sorted(data)).encode()
    return data


def pack():
    data = collect()
    out = io.BytesIO()
    with ZipFile(out, "w") as z:
        for name in sorted(data):
            if ".." in name.split("/") or name.startswith("/") or "\\" in name:
                raise ValueError(name)
            item = ZipInfo(BANNER + name, (2026, 12, 26, 0, 0, 0))
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            z.writestr(item, data[name], compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(out) as z:
        for k, v in data.items():
            if z.read(BANNER + k) != v:
                raise ValueError(k)
    TARGET.write_bytes(out.getvalue())
    print(TARGET, len(data), "files", TARGET.stat().st_size, "bytes")
    print(digest(out.getvalue()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check", action="store_true", help="Verify the files in a fresh extraction"
    )
    if parser.parse_args().check:
        check()
    else:
        pack()
