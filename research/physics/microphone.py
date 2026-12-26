"""Airborne descriptors for the same samples used in the contact check."""

import json
import numpy as np
from contacts import (
    CACHE,
    FOLDER,
    SHARDS,
    Mic,
    network,
    ColumnReader,
    pq,
    waveform,
    FIELDS,
    META,
    anchors,
)
from acoustic import features
from cache_io import ready_npz, save_npz


def shard(client, i, mic, timing):
    target = FOLDER / f"mic-{i:02}.npz"
    if ready_npz(target, ("features",)):
        return
    rows = []
    with np.load(FOLDER / f"test-{i:02}.npz") as src:
        obs = dict(src)
    reader = ColumnReader(client, i)
    file = pq.ParquetFile(reader)
    names = [FIELDS[0], *META]
    u = 0
    for g in range(file.num_row_groups):
        reader.prefetch(file.metadata.row_group(g), names)
        tab = file.read_row_group(g, columns=names, use_threads=False)
        reader.blocks = reader.blocks[:1]
        for j in range(tab.num_rows):
            x = waveform(tab.column(FIELDS[0])[j].as_py())
            text = tab.column(META[1])[j].as_py()
            matched, t, _ = anchors(
                x, text, mic, timing["correction"], timing["perCorrection"], len(x)
            )
            mask = obs["utt"] == u
            if len(matched) != mask.sum():
                raise ValueError(
                    ("Event count mismatch", i, u, len(matched), mask.sum())
                )
            if matched:
                phone = [z[1] for z in matched]
                q = [z[-1] for z in matched]
                assert phone == obs["phoneme"][mask].tolist()
                assert np.max(np.abs(obs["confidence"][mask] - q)) < 1e-4
                feature, levels = features(x, t[:, [0, 4]])
                rows.append(feature)
            u += 1
            if u % 50 == 0:
                print("Airborne", i, u, flush=True)
    r = np.concatenate(rows, axis=0)
    assert len(r) == len(obs["speaker"])
    print("Verified", i, len(r), "matched frames", flush=True)
    save_npz(target, features=r.astype("f4"))


if __name__ == "__main__":
    timing = json.loads((CACHE / "speech_timing.json").read_text(encoding="utf8"))
    mic = Mic()
    with network() as client:
        for i in SHARDS:
            shard(client, i, mic, timing)
