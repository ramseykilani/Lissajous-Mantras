"""Fetch only published tetrahedra via ranges. Part of the optional lab."""

import zipfile
import zlib
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
from download import Archive, CACHE


def main():
    folder = CACHE / "mesh"
    folder.mkdir(exist_ok=True, parents=True)
    with requests.Session() as s:
        s.mount("https://", HTTPAdapter(max_retries=Retry(total=3, backoff_factor=1)))
        archive = Archive(s)
        local = CACHE / "dvtd.zip"
        with zipfile.ZipFile(local if local.exists() else archive) as z:
            records = sorted(
                (i for i in z.infolist() if i.filename.endswith("-fem.msh")),
                key=lambda i: i.filename,
            )
            assert len(records) == 44
            for rec in records:
                target = folder / rec.filename.split("/")[-1]
                if not target.exists() or zlib.crc32(target.read_bytes()) != rec.CRC:
                    if not local.exists():
                        archive.seek(rec.header_offset)
                        archive.read(
                            rec.compress_size + 30 + len(rec.filename) + len(rec.extra)
                        )
                    target.write_bytes(z.read(rec))
                    archive.blocks.clear()
                print(target.name, flush=True)


if __name__ == "__main__":
    main()
