"""Independent partitions and same-frequency checks for synchronized speech.

Reuse the original headset timing and analyze the same frequency samples
at matched times on all three sensors. Keep only numerical features in cache.
"""

import json
import numpy as np
from contacts import (
    ColumnReader,
    network,
    Mic,
    pq,
    ROOT,
    FIELDS,
    META,
    anchors,
    waveform,
)
from acoustic import features
from scoring import CACHE

FOLDER = CACHE / "replication-v1"
VALIDATION = [0, 1, 2, 21, 22, 23]
HZ = np.arange(80, 1001, 10)


class Validation(ColumnReader):
    def __init__(self, client, slot):
        self.client = client
        self.url = ROOT + f"validation-{slot:05}-of-00024.parquet"
        self.pos = 0
        self.blocks = []
        self.bytes = 0
        self.fetch("bytes=-131072")


def spectrum(x, times):
    n = 640
    i = np.rint(times * 16000).astype(int)[..., None] + np.arange(-n // 2, n // 2)
    assert i.min() >= 0 and i.max() < len(x)
    z = x[i]
    z -= z.mean(axis=-1, keepdims=True)
    return abs(np.fft.rfft(z * np.hanning(n), n=1600, axis=-1)[..., 8:101]) ** 2


def db(p):
    return 10 * np.log10(np.maximum(p, 1e-18))


def sample(row, mic, correction, per):
    sounds = [waveform(row[name]) for name in FIELDS]
    if np.ptp([len(x) for x in sounds]) > 1:
        raise ValueError("Timing mismatch")
    events, times, total = anchors(
        sounds[0], row[META[1]], mic, correction, per, min(map(len, sounds))
    )
    if not events:
        return [], total
    t = times[:, [0, 4]]
    air, head, side, throat = [spectrum(x, t) for x in sounds]
    spectra = np.stack([db(head) - db(throat), db(side) - db(throat)], axis=-1)
    powers = []
    for lo, hi in [(80, 1000), (80, 300), (300, 1000)]:
        take = (HZ >= lo) & (HZ <= hi)
        a, b, c = [db(p[..., take].sum(axis=-1)) for p in (head, side, throat)]
        powers.append(np.stack([a - c, b - c], axis=-1))
    ratio = np.concatenate(powers, axis=-1)
    ratio -= np.median(ratio, axis=0, keepdims=True)
    amplitude = db(air.sum(axis=-1))
    amplitude -= amplitude.max(axis=0, keepdims=True)
    local = db(air)
    local -= local.max(axis=-1, keepdims=True)
    predictors, _ = features(sounds[0], t)
    return [
        (i, k, prev, after, r, sp, q, s, mel)
        for (i, k, prev, after, _, _), r, sp, q, s, mel in zip(
            events, ratio, spectra, amplitude, local, predictors
        )
    ], total


def run(slot, client, mic, timing):
    dest = FOLDER / f"validation-{slot:02}.npz"
    if dest.exists():
        return
    reader = Validation(client, slot)
    file = pq.ParquetFile(reader)
    records = []
    sentences = total = 0
    for g in range(file.num_row_groups):
        reader.prefetch(file.metadata.row_group(g), FIELDS + META)
        tab = file.read_row_group(g, columns=FIELDS + META, use_threads=False)
        reader.blocks = reader.blocks[:1]
        print(
            "Validation",
            slot,
            g,
            tab.num_rows,
            "MB",
            round(reader.bytes / 1e6, 1),
            flush=True,
        )
        for j in range(tab.num_rows):
            row = {key: tab.column(key)[j].as_py() for key in tab.column_names}
            found, n = sample(row, mic, timing["correction"], timing["perCorrection"])
            records.extend((row[META[0]], slot * 1000 + sentences, *r) for r in found)
            sentences += 1
            total += n
    fields = [
        "speaker",
        "utt",
        "offset",
        "phone",
        "prev",
        "after",
        "ratio",
        "narrow",
        "level",
        "relative",
        "predictors",
    ]
    data = {
        k: np.asarray(v, dtype="f4" if i >= 6 else None)
        for i, (k, v) in enumerate(zip(fields, zip(*records)))
    }
    print(
        slot,
        sentences,
        len(records),
        total,
        "subjects",
        len(np.unique(data["speaker"])),
        flush=True,
    )
    dest.parent.mkdir(parents=True, exist_ok=True)
    pending = dest.with_suffix(".tmp.npz")
    np.savez_compressed(pending, **data, count=sentences, total=total)
    pending.replace(dest)


def main():
    FOLDER.mkdir(parents=True, exist_ok=True)
    timing = json.loads((CACHE / "speech_timing.json").read_text(encoding="utf8"))
    mic = Mic()
    with network() as client:
        for slot in VALIDATION:
            run(slot, client, mic, timing)


if __name__ == "__main__":
    main()
