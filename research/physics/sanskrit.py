"""Sanskrit CTC anchors in licensed spoken readings. Never write audio or text to disk."""

import hashlib
import json
import re
import sys
from collections import Counter
import numpy as np
from phones import Mic, network, SANSKRIT, CACHE
from contacts import ColumnReader, waveform, pq
from acoustic import features
from scoring import dump
from cache_io import pending_file, ready_npz, save_npz

ROOT = "https://huggingface.co/datasets/prathoshap/sushrota-sanskrit-asr-data/resolve/"
REV = "9ea73b50734901a5fabbb98233e062a05d1b71f0"
DIR = CACHE / "sanskrit-v2"
CONS = "कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह"
PROBES = "लवरयहशष"
TIMES = ["before", "first", "quarter", "middle", "threeQuarter", "nasal", "after"]


class Reader(ColumnReader):
    def __init__(self, client, slot):
        self.client = client
        self.url = (
            ROOT
            + REV
            + "/data/"
            + (
                "in_the_wild_test-00000-of-00001.parquet"
                if slot == 5
                else f"train-{slot:05d}-of-00005.parquet"
            )
        )
        self.pos = 0
        self.blocks = []
        self.bytes = 0
        self.fetch("bytes=-131072")


def matches(text):
    # Permit overlapping consecutive syllables. Exclude other vowel diacritics.
    for m in re.finditer("([" + CONS + "])(ं|म्)", text):
        i = m.start()
        yield dict(
            letter=m[1],
            i=i,
            ending=m[2],
            cluster=bool(i and text[i - 1] == "्"),
            boundary=m.end() == len(text) or text[m.end()] == " ",
        )


def norm(text):
    return " ".join(re.sub("[^ऀ-ॿ ]|[।॥०-९]", " ", text.replace("ॐ", "ओम्")).split())


def code(text):
    # Group duplicate transcripts in evaluation. Keep the source material outside the cache.
    return int(hashlib.sha256(text.replace(" ", "").encode()).hexdigest()[:8], 16)


def analyze(x, text, mic, candidates, stat, item=0):
    p = mic.infer(x)
    aligned = mic.align(p, text)
    if not aligned:
        stat["alignmentFailure"] += 1
        return []
    stat["ctcSymbols"] += len(aligned)
    stat["agree"] += sum(it[2] for it in aligned)
    rows = []
    for m in candidates:
        i = m["i"]
        sym, t0, ok0, q0 = aligned[i]
        nasal, t1, ok1, q1 = aligned[i + 1]
        if sym != m["letter"] or nasal != m["ending"][0]:
            raise ValueError("Misaligned script indices")
        if t1 - t0 < 0.04 - 1e-8 or t1 - t0 > 0.5 + 1e-8:
            stat["durationExclusion"] += 1
            continue
        if t0 - 0.08 < 0 or t1 + 0.08 > len(x) / 16000:
            stat["edgeExclusion"] += 1
            continue
        # Numerical event keys allow matched sensitivity tests without saving speech.
        # Track prior vowel mark and following group as categorical controls.
        before = text[i - 1] if i else " "
        prior = (
            0
            if before == " "
            else 1
            if before in "अआा"
            else 2
            if before in "इईिी"
            else 3
            if before in "उऊुू"
            else 4
            if before in "एऐओऔेैोौ"
            else 5
        )
        after = text[i + 1 + len(m["ending"]) :].lstrip()[:1]
        following = CONS.index(after) + 1 if after and after in CONS else 0
        rows.append(
            (
                sym,
                m["ending"],
                m["boundary"],
                m["cluster"],
                ok0,
                ok1,
                q0,
                q1,
                t1 - t0,
                item,
                i,
                prior,
                following,
                t0,
                t1,
            )
        )
    if not rows:
        return []
    times = np.array(
        [[t0 - 0.06, *np.linspace(t0, t1, 5), t1 + 0.06] for *_, t0, t1 in rows]
    )
    z, level = features(x, times)
    return [(*r, code(text), feats, db) for r, feats, db in zip(rows, z, level)]


def readings(slot, client, stat):
    reader = Reader(client, slot)
    f = pq.ParquetFile(reader)
    target = "flywheel" if slot == 5 else "scholar"
    for j in range(f.num_row_groups):
        group = f.metadata.row_group(j)
        reader.prefetch(group, ["source", "text"])
        columns = f.read_row_group(
            j, columns=["source", "text"], use_threads=False
        ).to_pydict()
        relevant = []
        for k, (text, source) in enumerate(zip(columns["text"], columns["source"])):
            text = norm(text)
            stat["total"] += 1
            if re.fullmatch("[" + PROBES + "](ं|म्)", text):
                stat["standalone"] += 1
            if source != target:
                continue
            stat["source"] += 1
            stat["writtenOm"] += sum(text.count(v) for v in ["ओम्", "ओं"])
            cand = list(matches(text))
            if not cand:
                continue
            stat["textsWithMatch"] += 1
            stat["candidates"] += len(cand)
            if len(text) > 350:
                stat["longExclusion"] += 1
                continue
            relevant.append((k, text, cand))
        if not relevant:
            continue
        # A Parquet row group is the minimum independently decoded unit. Only
        # the selected speech examples are decoded, in memory, for measurements.
        reader.prefetch(group, ["audio"])
        audio = f.read_row_group(j, columns=["audio"], use_threads=False).column(
            "audio"
        )
        reader.blocks = reader.blocks[:1]
        for k, text, cand in relevant:
            x = waveform(audio[k].as_py())
            if not 1600 < len(x) <= 16000 * 32:
                stat["lengthExclusion"] += 1
                continue
            yield x, text, cand
            stat["items"] += 1
        print("Slot", slot, "group", j, "rows", stat["items"], flush=True)


FIELDS = (
    "letter ending boundary cluster onsetMatch nasalMatch onsetProb nasalProb "
    "duration item offset prior following t0 t1 group features level"
).split()


def cached(folder, slot):
    # The final JSON is a completion marker. A shard with zero rows has no NPZ.
    try:
        info = json.loads((folder / f"{slot}.json").read_text(encoding="utf8"))
    except (FileNotFoundError, ValueError):
        return False
    count = info.get("eligible") if isinstance(info, dict) else None
    if type(count) is not int or count < 0:
        return False
    path = folder / f"{slot}.npz"
    return not path.exists() if count == 0 else ready_npz(path, FIELDS, count)


def save(rows, stat, folder, slot):
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{slot}.npz"
    stat["eligible"] = len(rows)
    print(folder.name, slot, stat, flush=True)
    if rows:
        arrays = {k: np.asarray(v) for k, v in zip(FIELDS, zip(*rows), strict=True)}
        if ready_npz(path, FIELDS):
            # A prior interruption may have left only the completed arrays.
            with np.load(path) as old:
                if any(not np.array_equal(old[k], v) for k, v in arrays.items()):
                    raise ValueError(
                        f"Regenerated features differ from {path}. Use a fresh cache."
                    )
        else:
            save_npz(path, **arrays)
    with pending_file(path.with_suffix(".json")) as pending:
        dump(pending.name, stat, pending.parent)


def run(slot, mic, client):
    if cached(DIR, slot):
        print("Cached", slot, flush=True)
        return
    rows = []
    stat = Counter()
    for x, text, cand in readings(slot, client, stat):
        rows.extend(analyze(x, text, mic, cand, stat, stat["items"]))
    save(rows, stat, DIR, slot)


def main():
    DIR.mkdir(exist_ok=True)
    mic = Mic(SANSKRIT)
    with network() as s:
        for i in [int(x) for x in sys.argv[1:]] or [5, 0, 1, 2, 3, 4]:
            run(i, mic, s)


if __name__ == "__main__":
    main()
