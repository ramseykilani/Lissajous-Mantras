"""Independent contact-sensor test. Only numerical summaries persist in the cache."""

import io
import json
import numpy as np
import pyarrow.parquet as pq
import soundfile as sf
from scipy.signal import resample_poly
from cache_io import ready_npz, save_npz
from scoring import CACHE
from phones import network, Mic

REV = "cc59d58fa5859c5b8d82cf2f2d6bde0490550b8e"
ROOT = (
    "https://huggingface.co/datasets/Cnam-LMSSC/vibravox/resolve/"
    + REV
    + "/speech_clean/"
)
FIELDS = [
    "audio." + k
    for k in [
        "headset_microphone",
        "forehead_accelerometer",
        "temple_vibration_pickup",
        "throat_microphone",
    ]
]
META = ["speaker_id", "phonemized_text"]
SHARDS = [0, 1, 2, 27, 28, 29]
BANDS = [(80, 1000), (80, 300), (300, 1000)]
WINDOWS = [40, 20, 60]
FOLDER = CACHE / "sensors-v1"
SHARD_FIELDS = (
    "speaker utt phoneme prev after confidence ratio total count correction".split()
)


class ColumnReader(io.RawIOBase):
    """Only materialize ranges needed for requested columns, one shard at a time."""

    def __init__(self, client, shard):
        self.client = client
        self.url = ROOT + f"test-{shard:05}-of-00030.parquet"
        self.pos = 0
        self.blocks = []
        self.bytes = 0
        self.fetch("bytes=-131072")

    def fetch(self, ranges):
        headers = {"Range": ranges, "Accept-Encoding": "identity"}
        with self.client.get(self.url, timeout=120, headers=headers, stream=True) as r:
            if r.status_code != 206:
                raise RuntimeError(
                    f"Need 206 Partial Content for {ranges}, got {r.status_code}"
                )
            interval, size = r.headers["Content-Range"][6:].split("/")
            start, end = map(int, interval.split("-"))
            self.size = int(size)
            if not ranges.startswith("bytes=-") and "bytes=" + interval != ranges:
                raise RuntimeError("Server returned wrong byte interval")
            data = r.content
            if len(data) != end + 1 - start:
                raise RuntimeError("Short response")
            self.blocks.append((start, end + 1, data))
            self.bytes += len(data)
            return data

    def seek(self, offset, whence=0):
        self.pos = (0, self.pos, self.size)[whence] + offset
        return self.pos

    def tell(self):
        return self.pos

    def seekable(self):
        return True

    def readable(self):
        return True

    def read(self, n=-1):
        a = self.pos
        b = self.size if n < 0 else min(self.size, a + n)
        if b <= a:
            return b""
        self.pos = b
        for i, j, data in self.blocks:
            if i <= a and j >= b:
                return data[a - i : b - i]
        return self.fetch(f"bytes={a}-{b - 1}")

    def prefetch(self, group, selected):
        spans = []
        for i in range(group.num_columns):
            c = group.column(i)
            if not any(
                c.path_in_schema == s or c.path_in_schema.startswith(s + ".")
                for s in selected
            ):
                continue
            lo = c.dictionary_page_offset
            if lo is None:
                lo = c.data_page_offset
            hi = lo + c.total_compressed_size
            if spans and lo - spans[-1][1] < 32768:
                spans[-1][1] = hi
            else:
                spans.append([lo, hi])
        for lo, hi in spans:
            if not any(a <= lo and b >= hi for a, b, data in self.blocks):
                self.fetch(f"bytes={lo}-{hi - 1}")


def inspect():
    with network() as client:
        for i in SHARDS:
            reader = ColumnReader(client, i)
            file = pq.ParquetFile(reader)
            reader.prefetch(file.metadata.row_group(0), META)
            tab = file.read(columns=META, use_threads=False).to_pydict()
            print(
                "metadata",
                i,
                len(tab[META[0]]),
                len(set(tab[META[0]])),
                reader.bytes,
                flush=True,
            )
            if i == 0:
                print(
                    "IPA sample",
                    repr(tab[META[1]][0]),
                    sorted(set("".join(tab[META[1]]))),
                    flush=True,
                )


def waveform(data):
    x, sr = sf.read(io.BytesIO(data["bytes"]), always_2d=True, dtype="float32")
    signal = x.mean(axis=1)
    if sr != 16000:
        signal = resample_poly(signal, 16000, sr)
    return signal


def measure(data, times):
    """RMS power ratios at matched times and frequencies on each channel."""
    result = []
    for window in WINDOWS:
        n = 16 * window
        centers = np.rint(16000 * times).astype(int)
        ix = centers[..., None] + np.arange(n) - n // 2
        if ix.min() < 0 or ix.max() >= len(data):
            raise ValueError("Window bounds")
        blocks = data[ix]
        blocks = blocks - blocks.mean(axis=-1, keepdims=True)
        v = np.abs(np.fft.rfft(blocks * np.hanning(n), n=1600, axis=-1)) ** 2
        levels = []
        for a, b in BANDS:
            power = v[..., a // 10 : b // 10 + 1].sum(axis=-1)
            levels.append(10 * np.log10(np.maximum(power, 1e-18)))
        result.append(np.stack(levels, axis=-1))
    # shape (events,offsets,windows,bands)
    return np.stack(result, axis=2)


def anchors(x, text, mic, correction, per, available):
    p = mic.infer(x)
    events = mic.align(p, text)
    accepted = []
    for i, (k, t, good, q) in enumerate(events):
        if k in ["|", "<unk>", "̃"] or not good:
            continue
        if i + 1 < len(events) and events[i + 1][0] == "̃":
            continue
        # Sufficient padding for every time shift and every window.
        if t + min(0, correction - 0.02, per.get(k, correction)) < 0.031:
            continue
        if (
            t + max(0, correction + 0.02, per.get(k, correction))
            > available / 16000 - 0.031
        ):
            continue
        prev = events[i - 1][0] if i else "|"
        after = events[i + 1][0] if i + 1 < len(events) else "|"
        accepted.append((i, k, prev, after, t, q))
    if not accepted:
        return [], None, len(events)
    shifts = np.array(
        [
            [
                correction,
                0,
                correction - 0.02,
                correction + 0.02,
                per.get(v[1], correction),
            ]
            for v in accepted
        ]
    )
    times = np.array([v[4] for v in accepted])[:, None] + shifts
    return accepted, times, len(events)


def events(row, mic, correction, per):
    x = [waveform(row[key]) for key in FIELDS]
    if max(map(len, x)) - min(map(len, x)) > 1:
        raise ValueError("Timing mismatch")
    accepted, times, total = anchors(
        x[0], row[META[1]], mic, correction, per, min(map(len, x))
    )
    if not accepted:
        return [], total
    fh, temple, throat = [measure(signal, times) for signal in x[1:]]
    # No comparison of absolute gains. Center ratio separately for each utterance.
    ratios = np.stack([fh - throat, temple - throat], axis=-1)
    normalized = ratios - np.median(ratios, axis=0)
    return [
        (k, prev, after, q, obs)
        for (_, k, prev, after, t, q), obs in zip(accepted, normalized)
    ], total


def run_shard(client, shard, mic, correction, per):
    path = FOLDER / f"test-{shard:02}.npz"
    if ready_npz(path, SHARD_FIELDS):
        print("Reuse", shard, flush=True)
        return
    reader = ColumnReader(client, shard)
    file = pq.ParquetFile(reader)
    observations = []
    sentences = 0
    total = 0
    for g in range(file.num_row_groups):
        reader.prefetch(file.metadata.row_group(g), FIELDS + META)
        tab = file.read_row_group(g, columns=FIELDS + META, use_threads=False)
        reader.blocks = reader.blocks[:1]
        print(
            "Read",
            shard,
            g,
            tab.num_rows,
            "total MB",
            round(reader.bytes / 1e6, 1),
            flush=True,
        )
        for j in range(tab.num_rows):
            row = {key: tab.column(key)[j].as_py() for key in tab.column_names}
            found, count = events(row, mic, correction, per)
            total += count
            observations.extend((row[META[0]], sentences, *record) for record in found)
            sentences += 1
            if sentences % 25 == 0:
                print(
                    "Timed",
                    shard,
                    sentences,
                    "eligible events",
                    len(observations),
                    flush=True,
                )
    speaker, utt, k, prev, after, q, r = zip(*observations)
    print(
        "Shard",
        shard,
        len(set(speaker)),
        "speakers",
        len(observations),
        "/",
        total,
        "symbols",
        flush=True,
    )
    save_npz(
        path,
        speaker=speaker,
        utt=utt,
        phoneme=k,
        prev=prev,
        after=after,
        confidence=q,
        ratio=np.asarray(r, dtype="f4"),
        total=total,
        count=sentences,
        correction=correction,
    )


def main(shards):
    FOLDER.mkdir(exist_ok=True)
    timing = json.loads((CACHE / "speech_timing.json").read_text(encoding="utf8"))
    mic = Mic()
    with network() as client:
        for shard in shards:
            run_shard(client, shard, mic, timing["correction"], timing["perCorrection"])


if __name__ == "__main__":
    import sys

    if "--inspect" in sys.argv:
        inspect()
    else:
        main([int(i) for i in sys.argv[1:]] or SHARDS)
