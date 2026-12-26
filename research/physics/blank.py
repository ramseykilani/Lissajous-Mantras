"""Confirm which label the two pinned encoders emit between characters."""

from collections import Counter
import io
import zipfile
import numpy as np
import soundfile as sf
from phones import CACHE, FRENCH, SANSKRIT, Mic
from scoring import dump


def verify():
    out = {}
    with zipfile.ZipFile(CACHE / "PB2007.zip") as z:
        y = []
        for name in sorted(z.namelist()):
            if not name.endswith(".lab") or "__MACOSX" in name:
                continue
            labels = [
                t.split() for t in z.read(name).decode().splitlines() if t.strip()
            ]
            if len([s for _, _, s in labels if not s.startswith("_")]) >= 7:
                y.append(name.replace("_lab/", "_wav16/").replace(".lab", ".wav"))
                if len(y) == 12:
                    break
        waves = [
            sf.read(io.BytesIO(z.read(file)), always_2d=True)[0].mean(axis=1)
            for file in y
        ]
    assert len(waves) == 12
    for snapshot in [FRENCH, SANSKRIT]:
        model = Mic(snapshot)
        rows = {}
        for name, test in [
            ("zeros", [np.zeros(32000), np.zeros(16000)]),
            ("noise", [np.random.default_rng(1).normal(size=16000)]),
            ("speech", waves),
        ]:
            p = np.concatenate([model.infer(x) for x in test])
            counts = Counter(map(int, p.argmax(axis=1)))
            common = [(i, model.letters[i], c) for i, c in counts.most_common(6)]
            assert common[0][0] == model.blank and common[0][2] > len(p) / 2
            rows[name] = dict(
                frames=len(p), top=common, nominalPad=counts[model.codes["<pad>"]]
            )
            print(snapshot[0], name, rows[name], flush=True)
        out[snapshot[0]] = rows
    dump("blank.json", out)


if __name__ == "__main__":
    verify()
