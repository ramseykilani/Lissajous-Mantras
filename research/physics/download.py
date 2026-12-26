"""Optional fetch of scientific sensor data outside the repository. No files are executed."""

from pathlib import Path
import hashlib
import io
import os
import tempfile
import zipfile

import requests
from requests.adapters import HTTPAdapter
from urllib3.util import Retry

DEFAULT = Path(tempfile.gettempdir()) / "Studio-physics-20261224"
CACHE = Path(os.environ.get("STUDIO_PHYSICS_DATA", DEFAULT)).resolve()
if CACHE.is_relative_to(Path(__file__).resolve().parents[2]):
    raise ValueError("Store external data outside the repository")

# Published checksums for accidental corruption. Zenodo 2273898 and 6390598.
RECORDS = [
    (2273898, "signals.zip", "cdb1d74d97851ca4eca7552ed8b8150d"),
    (6390598, "PB2007.zip", "af891c214c730071348bb0851be7ead1"),
]
DRESDEN = "https://vocaltractlab.de/dvtd.zip"
SIZE = 1129467424  # Figshare 11897187.v1, mirrored by the authors.


def download_movements(session):
    for record, name, checksum in RECORDS:
        path = CACHE / name
        if not path.exists():
            url = f"https://zenodo.org/api/records/{record}/files/{name}/content"
            pending = path.with_suffix(".download")
            with session.get(url, stream=True, timeout=90) as r:
                r.raise_for_status()
                with pending.open("wb") as out:
                    for b in r.iter_content(2**18):
                        out.write(b)
        else:
            pending = path
        with pending.open("rb") as f:
            if hashlib.file_digest(f, "md5").hexdigest() != checksum:
                raise ValueError(f"Unexpected data in {pending}")
        if pending != path:
            pending.replace(path)
        print("Verified", name, flush=True)


class Archive(io.RawIOBase):
    """Read just the two transfer curves and inner surface per shape via HTTP ranges."""

    def __init__(self, session):
        self.session = session
        self.pos = 0
        self.blocks = {}

    def seek(self, offset, whence=0):
        self.pos = [0, self.pos, SIZE][whence] + offset
        return self.pos

    def tell(self):
        return self.pos

    def seekable(self):
        return True

    def read(self, n=-1):
        a = self.pos
        b = min(a + n, SIZE) if n >= 0 else SIZE
        if b <= a:
            return b""
        for (start, end), data in self.blocks.items():
            if start <= a and end >= b:
                self.pos = b
                return data[a - start : b - start]
        start = min(a, SIZE - 2**20) if b == SIZE else a
        headers = {"Range": f"bytes={start}-{b - 1}", "Accept-Encoding": "identity"}
        with self.session.get(DRESDEN, headers=headers, timeout=60, stream=True) as r:
            if (
                r.status_code != 206
                or r.headers.get("Content-Range") != f"bytes {start}-{b - 1}/{SIZE}"
            ):
                raise ValueError(
                    "Use the authors' dvtd.zip archive if ranges are unavailable"
                )
            data = r.content
        self.blocks[start, b] = data
        self.pos = b
        return data[a - start :]


def download_tracts(session):
    target = CACHE / "tracts"
    target.mkdir(exist_ok=True)
    local = CACHE / "dvtd.zip"
    remote = Archive(session)
    with zipfile.ZipFile(local if local.exists() else remote) as z:
        shapes = sorted(
            {n.split("/")[1] for n in z.namelist() if n.endswith("-vvtf-measured.txt")}
        )
        if len(shapes) != 44:
            raise ValueError("Expected 44 shapes")
        for shape in shapes:
            members = [
                i
                for i in z.infolist()
                if i.filename.split("/")[1] == shape
                and i.filename.endswith(
                    ("-vvtf-calculated.txt", "-vvtf-measured.txt", "-inner-surface.stl")
                )
            ]
            if len(members) != 3:
                raise ValueError(shape)
            for group in (
                [i for i in members if i.filename.endswith(".txt")],
                [i for i in members if i.filename.endswith(".stl")],
            ):
                paths = [target / Path(i.filename).name for i in group]
                if all(
                    p.exists() and zipfile.crc32(p.read_bytes()) == i.CRC
                    for p, i in zip(paths, group)
                ):
                    continue
                if not local.exists():
                    start = min(i.header_offset for i in group)
                    end = max(
                        i.header_offset
                        + i.compress_size
                        + 30
                        + len(i.filename)
                        + len(i.extra)
                        for i in group
                    )
                    remote.seek(start)
                    remote.read(end - start)
                for p, i in zip(paths, group):
                    p.write_bytes(z.read(i))
                remote.blocks.clear()
            print("Verified", shape, flush=True)


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True, parents=True)
    with requests.Session() as s:
        retry = Retry(total=3, backoff_factor=1, status_forcelist=[429, 502, 503, 504])
        s.mount("https://", HTTPAdapter(max_retries=retry))
        download_movements(s)
        download_tracts(s)
