"""Read selected numeric Annot-16 tracks and timing tiers directly from the public archive.

No videos, images, executables or full archive necessary. Keep interim data outside
the project. Source and CC BY 4.0 attribution in the experiment notes.
"""

import re
import struct
import zlib
import zipfile
from scoring import CACHE
from phones import network

URL = "https://zenodo.org/api/records/18931763/files/75SpeakerAnnot16.zip/content"
SIZE = 3509265130
TAIL = 1 << 20
DATA = CACHE / "usc16"
FOLDER = "75SpeakerAnnot16/"


def partial(client, a, b):
    with client.get(
        URL,
        headers={"Range": f"bytes={a}-{b - 1}", "Accept-Encoding": "identity"},
        stream=True,
        timeout=120,
    ) as r:
        if r.status_code != 206:
            raise ValueError(f"Need HTTP Range, status {r.status_code}")
        if r.headers["Content-Range"] != f"bytes {a}-{b - 1}/{SIZE}":
            raise ValueError("Archive version")
        blob = r.content
        if len(blob) != b - a:
            raise ValueError("Truncated range")
        return blob


def unpack(info, raw):
    assert raw[:4] == b"PK\x03\x04"
    a, b = struct.unpack_from("<HH", raw, 26)
    if raw[30 : 30 + a].decode("utf-8") != info.filename:
        raise ValueError("Mismatched name")
    start = 30 + a + b
    stream = raw[start : start + info.compress_size]
    if info.compress_type == zipfile.ZIP_DEFLATED:
        stream = zlib.decompress(stream, -15)
    elif info.compress_type != zipfile.ZIP_STORED:
        raise ValueError("Unexpected compression")
    if len(stream) != info.file_size or zlib.crc32(stream) != info.CRC:
        raise ValueError("Corrupted member")
    return stream


class Archive:
    def __init__(self, client):
        self.client = client
        tail = CACHE / "uscDirectory.tmp"
        if not tail.is_file():
            tail.write_bytes(partial(client, SIZE - TAIL, SIZE))
        with zipfile.ZipFile(tail) as z:
            entries = [
                p
                for p in z.infolist()
                if p.filename.startswith(FOLDER) and not p.is_dir()
            ]
        self.entries = {}
        for p in entries:
            name = p.filename[len(FOLDER) :]
            if (
                not re.fullmatch(
                    r"sub\d+/(track|alignment)/[a-zA-Z0-9_.-]+\.(mat|TextGrid)", name
                )
                and name != "README.md"
            ):
                continue
            p.header_offset += SIZE - TAIL
            self.entries[name] = p

    def read(self, name, save=False):
        info = self.entries[name]
        dest = DATA / name
        if dest.is_file():
            data = dest.read_bytes()
            if zlib.crc32(data) != info.CRC:
                raise ValueError(name)
            return data
        a = info.header_offset
        b = min(SIZE, a + info.compress_size + 1024)
        data = unpack(info, partial(self.client, a, b))
        if save:
            dest.parent.mkdir(exist_ok=True, parents=True)
            dest.write_bytes(data)
        return data

    def labels(self, person):
        items = [
            (k, z)
            for k, z in self.entries.items()
            if k.startswith(person + "/alignment/")
        ]
        first = min(z.header_offset for k, z in items)
        last = max(z.header_offset + z.compress_size + 1024 for k, z in items)
        if last - first > 1 << 21:
            raise ValueError("Unusually scattered labels")
        data = partial(self.client, first, last)
        return {k: unpack(z, data[z.header_offset - first :]) for k, z in items}

    @property
    def subjects(self):
        return sorted(set(k.split("/")[0] for k in self.entries if k.startswith("sub")))


def timing_file(k):
    return k.replace("/track/", "/alignment/").replace("_track.mat", "_text.TextGrid")


def decode(data):
    if data[:2] in (b"\xfe\xff", b"\xff\xfe"):
        return data.decode("utf-16")
    return data.decode("utf-8-sig")


def keys(archive):
    return sorted(
        k
        for k in archive.entries
        if "vcv" in k and k.endswith("_track.mat") and timing_file(k) in archive.entries
    )


def fetch():
    with network() as client:
        archive = Archive(client)
        tasks = keys(archive)
        print(
            "Matched VCV runs",
            len(tasks),
            "subjects",
            len(set(k.split("/")[0] for k in tasks)),
            flush=True,
        )
        for person in archive.subjects:
            trials = [k for k in tasks if k.startswith(person + "/")]
            if not trials:
                continue
            if not all((DATA / timing_file(k)).exists() for k in trials):
                table = archive.labels(person)
                for k in trials:
                    name = timing_file(k)
                    path = DATA / name
                    path.parent.mkdir(exist_ok=True, parents=True)
                    path.write_bytes(table[name])
        for j, k in enumerate(tasks):
            b = archive.read(k, True)
            if not b.startswith(b"MATLAB 5.0"):
                raise ValueError("Expected MATLAB track table")
            print(j + 1, "of", len(tasks), round(len(b) / 1e6, 1), "MB", flush=True)


if __name__ == "__main__":
    fetch()
