"""Orthographic sensitivity. Compare originals and alternate constraints on the same acoustics."""

from collections import Counter
from sanskrit import Reader, Mic, SANSKRIT, network, pq, norm, matches, waveform
from scoring import dump

STOPS = ["कखगघङ", "चछजझञ", "टठडढण", "तथदधन", "पफबभम"]


def spell(text, mode):
    out = []
    for i, s in enumerate(text):
        if s != "ं" or mode == "asWritten":
            out.append(s)
            continue
        following = text[i + 1 :].strip()[:1]
        subs = "म"
        if mode == "samePlace" and following:
            subs = next((q[-1] for q in STOPS if following in q), "म")
        out.append(subs + "्")
    return "".join(out)


def run(slot=5):
    mic = Mic(SANSKRIT)
    stats = {key: Counter() for key in ["asWritten", "explicitM", "samePlace"]}
    decoded = Counter()
    with network() as client:
        reader = Reader(client, slot)
        f = pq.ParquetFile(reader)
        for j in range(f.num_row_groups):
            group = f.metadata.row_group(j)
            reader.prefetch(group, ["source", "text"])
            fields = f.read_row_group(
                j, columns=["source", "text"], use_threads=False
            ).to_pydict()
            needed = []
            for k, (txt, source) in enumerate(zip(fields["text"], fields["source"])):
                if source != ("flywheel" if slot == 5 else "scholar"):
                    continue
                txt = norm(txt)
                if not any(v["ending"] == "ं" for v in matches(txt)):
                    continue
                needed.append((k, txt))
            if not needed:
                continue
            reader.prefetch(group, ["audio"])
            audio = f.read_row_group(j, columns=["audio"], use_threads=False).column(
                "audio"
            )
            reader.blocks = reader.blocks[:1]
            for k, text in needed:
                x = waveform(audio[k].as_py())
                p = mic.infer(x)
                decoded.update(c for c, t, v in mic.greedy(p) if c in "ंमङञणन")
                for label, c in stats.items():
                    variant = spell(text, label)
                    events = mic.align(p, variant)
                    c["items"] += 1
                    if not events:
                        continue
                    for target in matches(text):
                        if target["ending"] != "ं":
                            continue
                        i = target["i"] + (
                            0 if label == "asWritten" else text[: target["i"]].count("ं")
                        )
                        first, nasal = events[i : i + 2]
                        assert first[0] == target["letter"]
                        c["n"] += 1
                        c["onset"] += int(first[2])
                        c["nasal"] += int(nasal[2])
                        c["both"] += int(first[2] and nasal[2])
                        c["withHalant"] += int(
                            nasal[2] and label != "asWritten" and events[i + 2][2]
                        )
            print("Spelling", slot, j, stats["asWritten"]["n"], flush=True)
    print("Decoding", decoded, stats, flush=True)
    dump(f"spelling-{slot}.json", dict(unconstrained=decoded, conditions=stats))


if __name__ == "__main__":
    import sys

    run(int(sys.argv[1]) if len(sys.argv) > 1 else 5)
