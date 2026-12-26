"""Spelling and onset-masking checks on exactly the same recordings as sanskrit.py."""

from collections import Counter
import sys
from sanskrit import readings, analyze, network, save, cached, CACHE, DIR, Mic, SANSKRIT
from spelling import spell

MODES = ["asWritten", "explicitM", "samePlace", "unknownOnset"]


def variant_dir(label):
    return DIR if label == "asWritten" else CACHE / f"sanskrit-v2-{label}"


class Alternate:
    """Map the alternate alignment back to original character offsets and spellings.

    'nasalMatch' still scores the alternate constraint. For a hidden onset, timestamp
    selection cannot depend on the consonant's identity. Include mismatches in the
    onset-masked analysis to avoid reintroducing the label in the selection step.
    """

    def __init__(self, model, posterior, mode, candidates):
        self.mic = model
        self.p = posterior
        self.mode = mode
        self.candidates = candidates

    def infer(self, x):
        return self.p

    def align(self, p, text):
        if self.mode == "asWritten":
            return self.mic.align(p, text)
        variant = spell(text, "explicitM" if self.mode == "unknownOnset" else self.mode)
        indices = [i + text[:i].count("ं") for i in range(len(text))]
        hidden = (
            [indices[m["i"]] for m in self.candidates]
            if self.mode == "unknownOnset"
            else []
        )
        aligned = self.mic.align(p, variant, hidden)
        if not aligned:
            return []
        out = []
        for char, j in zip(text, indices):
            other, t, ok, q = aligned[j]
            if char == "ं":
                assert other in "ङञणनम" and aligned[j + 1][0] == "्"
                other = char
            out.append((other, t, ok, q))
        return out


def run(slots):
    mic = Mic(SANSKRIT)
    with network() as client:
        for slot in slots:
            modes = [key for key in MODES if not cached(variant_dir(key), slot)]
            if not modes:
                continue
            rows = {key: [] for key in modes}
            stats = {key: Counter() for key in modes}
            base = Counter()
            for x, text, cand in readings(slot, client, base):
                p = mic.infer(x)
                # Same posterior, labels and speech across alternatives.
                base["frames"] += len(p)
                base["blank"] += int((p.argmax(axis=1) == mic.blank).sum())
                base["nominalPad"] += int(
                    (p.argmax(axis=1) == mic.codes["<pad>"]).sum()
                )
                for key in modes:
                    adapter = Alternate(mic, p, key, cand)
                    rows[key].extend(
                        analyze(x, text, adapter, cand, stats[key], base["items"])
                    )
            for key in modes:
                save(rows[key], stats[key] + base, variant_dir(key), slot)


if __name__ == "__main__":
    run([int(v) for v in sys.argv[1:]] or [5, 0, 1, 2, 3, 4])
