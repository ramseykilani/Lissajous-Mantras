"""Recalibrate emission time on connected speech, following failure on isolated VCV."""

import io
import zipfile
from collections import defaultdict
from difflib import SequenceMatcher
import numpy as np
import soundfile as sf
from phones import CACHE, Mic, summary
from scoring import dump

# French PB2007 label conventions. /ɥ/ has no single model symbol, omit from
# all timing scores while retaining a close glide in the forced sequence.
CODE = {
    **{k: k for k in "aeiyuopbtdkfvsɡzmnljw"},
    "s^": "ʃ",
    "z^": "ʒ",
    "r": "ʁ",
    "h": "y",
    "q": "ə",
    "g": "ɡ",
    "e^": "ɛ",
    "o^": "ɔ",
    "x": "ø",
    "x^": "œ",
    "a~": "ɑ̃",
    "e~": "ɛ̃",
    "o~": "ɔ̃",
    "x~": "œ̃",
}


def diagnostic(traces, offset=0):
    t = np.array(traces)[:, :2].astype(float)
    error = t[:, 0] - offset
    in_label = abs(error) <= t[:, 1] / 2 + 1e-9
    return summary(np.column_stack([error, in_label, t[:, 1]]))


def pairs(data):
    groups = defaultdict(list)
    for a, b, x, conf in data:
        groups[x].append([a, b])
    return dict(groups)


def check():
    mic = Mic()
    rows = []
    match = expected = output = 0
    with zipfile.ZipFile(CACHE / "PB2007.zip") as z:
        for name in sorted(z.namelist()):
            if not name.endswith(".lab"):
                continue
            labels = [
                l.split() for l in z.read(name).decode().splitlines() if l.strip()
            ]
            labels = [
                (int(a) / 1e7, int(b) / 1e7, c)
                for a, b, c in labels
                if not c.startswith("_")
            ]
            if len(labels) < 7:
                continue
            text = "".join(CODE[s] for a, b, s in labels)
            wav = name.replace("_lab/", "_wav16/").replace(".lab", ".wav")
            y, sr = sf.read(io.BytesIO(z.read(wav)), always_2d=True)
            assert sr == 16000
            p = mic.infer(y.mean(axis=1))
            rec = "".join(sym for sym, t, q in mic.greedy(p) if sym != "|")
            expected += len(text)
            output += len(rec)
            match += sum(
                b.size
                for b in SequenceMatcher(
                    None, text, rec, autojunk=False
                ).get_matching_blocks()
            )
            aligned = mic.align(p, text)
            if not aligned:
                continue
            j = 0
            obs = []
            for a, b, lab in labels:
                sym, t, ok, q = aligned[j]
                j += len(CODE[lab])
                if lab == "h" or len(CODE[lab]) > 1 or not ok:
                    continue
                obs.append([(a + b) / 2 - t, b - a, sym, q])
            rows.append(obs)
            if len(rows) % 40 == 0:
                print(len(rows), "connected items", flush=True)
    train = sum(rows[::2], [])
    test = sum(rows[1::2], [])
    shift = float(np.median([t[0] for t in train]))
    by_symbol = pairs(test)
    train_groups = pairs(train)
    per = {
        k: float(np.median(np.array(v)[:, 0]))
        for k, v in train_groups.items()
        if len(v) >= 5
    }
    per_test = [[a - per.get(k, shift), b] for a, b, k, q in test]
    out = dict(
        items=len(rows),
        assigned=len(train) + len(test),
        expectedSymbols=expected,
        decodedSymbols=output,
        alignedGreedy=match,
        training=diagnostic(train),
        raw=diagnostic(test),
        correction=shift,
        adjusted=diagnostic(test, shift),
        perPhone=diagnostic(per_test),
        perCorrection=per,
        correctedByPhone={
            k: diagnostic(v, per.get(k, shift)) for k, v in by_symbol.items()
        },
        byPhone={k: diagnostic(v, shift) for k, v in by_symbol.items()},
        confidence={
            str(q): diagnostic([v for v in test if v[-1] >= q], shift)
            for q in [0, 0.5, 0.9]
        },
    )
    print({k: v for k, v in out.items() if k != "byPhone"})
    print({k: v for k, v in out["byPhone"].items() if k in "aumlʁjvʃ"})
    dump("speech_timing.json", out)


if __name__ == "__main__":
    check()
