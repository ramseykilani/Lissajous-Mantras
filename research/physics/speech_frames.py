"""Sample speech spectra using a character-constrained clock. No audio is saved.

All outputs in this module are intermediate, in the private cache. A vowel
diacritic provides an approximate time for a vowel, not an isolated vowel.
"""

from collections import Counter
import sys
import re
import numpy as np
from acoustic import RATE, N, HOP, FFT, FREQ, WINDOW, W, spectra
from sanskrit import (
    Reader,
    pq,
    norm,
    code,
    CONS,
    waveform,
    Mic,
    SANSKRIT,
    network,
    CACHE,
)
from spelling import spell
from scoring import dump

FOLDER = CACHE / "speech-axis-v1"
BANDS = [(80, 7500), (150, 3500), (80, 1000)]
METRICS = ["level", "zeroCross"] + [
    f"{a}-{b}-{m}"
    for a, b in BANDS
    for m in ["peak", "center", "median", "spread", "entropy", "tilt"]
]
REFERENCE = {
    "a": "अ",
    "A": "आा",
    "u": "उु",
    "U": "ऊू",
    "m": "म",
    "i": "इि",
    "I": "ईी",
    "o": "ओो",
    "n": "न",
}
CODES = {c: k for k, v in REFERENCE.items() for c in v}
R = np.linspace(0, 1, 17)


def targets(text):
    # Retain a conjunct in full as a separate observation. Skip other clusters.
    for m in re.finditer("(क्ष|[" + CONS + "उऊओ])(ं|म्|ँ)", text):
        i = m.start()
        if i and text[i - 1] == "्":
            continue
        if m[2] == "ँ" and m[1] not in "उऊओ":
            continue
        yield (i, m[1], m[2], m.end() == len(text) or text[m.end()] == " ")


def frame_set(x, times, baseline, peak):
    idx = np.rint(RATE * times).astype(int)[..., None] + np.arange(-N // 2, N // 2)
    assert idx.min() >= 0 and idx.max() < len(x)
    v = x[idx].astype("f8")
    v -= v.mean(axis=-1, keepdims=True)
    power = abs(np.fft.rfft(v * WINDOW, FFT, axis=-1)) ** 2
    mel = 10 * np.log10(np.maximum(1e-18, power @ W))
    z = mel - mel.mean(axis=-1, keepdims=True)
    level = 10 * np.log10(np.maximum(1e-18, power.sum(axis=-1))) - peak
    metrics = [level, np.mean(np.diff(v > 0, axis=-1), axis=-1)]
    for lo, hi in BANDS:
        keep = (FREQ >= lo) & (FREQ <= hi)
        f = FREQ[keep]
        w = np.maximum(power[..., keep], 1e-18)
        w /= w.sum(axis=-1, keepdims=True)
        center = w @ f
        high = w[..., f >= np.sqrt(lo * hi)].sum(axis=-1)
        metrics.extend(
            [
                f[w.argmax(axis=-1)],
                center,
                f[(np.cumsum(w, axis=-1) < 0.5).sum(axis=-1)],
                np.sqrt(np.sum(w * (f - center[..., None]) ** 2, axis=-1)),
                -np.sum(w * np.log(w), axis=-1) / np.log(len(f)),
                10 * np.log10(np.clip(high, 1e-15, 1) / np.clip(1 - high, 1e-15, 1)),
            ]
        )
    return z, z - baseline, np.stack(metrics, axis=-1)


def analyze(x, text, mic, stat, anchors, examples):
    cand = list(targets(text))
    stat["written"] += len(cand)
    stat["writtenCluster"] += sum(v == "क्ष" for _, v, _, _ in cand)
    stat["writtenCandrabinduU"] += sum(v == "उ" and e == "ँ" for _, v, e, _ in cand)
    indices = np.arange(len(text)) + np.cumsum(
        np.r_[0, np.array(list(text[:-1])) == "ं"]
    )
    hidden = [
        indices[i + j]
        for i, c, e, _ in cand
        if c[0] in CONS
        for j, v in enumerate(c)
        if v in CONS
    ]
    view = spell(text, "explicitM")
    p = mic.infer(x)
    z = mic.align(p, view, hidden)
    if not z:
        stat["alignmentFailure"] += 1
        return
    group = code(text)
    events = []
    excluded = set()
    covered = []
    for i, c, e, end in cand:
        if c in ["उ", "ऊ", "ओ"]:
            stat[c + e] += 1
        j = i + len(c)
        t0 = z[indices[i]][1]
        _, t1, ok, _ = z[indices[j]]
        covered.append((t0 - 0.1, t1 + 0.1))
        excluded.update(range(i, j + len(e)))
        if not 0.04 - 1e-8 <= t1 - t0 <= 0.50 + 1e-8:
            continue
        if t0 < 0.08 or t1 + 0.08 > len(x) / RATE:
            continue
        events.append((group, c, e, end, ok, t1 - t0, t0, t1))
    ref = []
    for i, c in enumerate(text):
        if i in excluded or c not in CODES:
            continue
        tag, t, ok, q = z[indices[i]]
        if (
            not ok
            or t < 0.025
            or t + 0.025 > len(x) / RATE
            or any(a <= t <= b for a, b in covered)
        ):
            continue
        if tag != c:
            raise ValueError("Label mismatch")
        ref.append((group, CODES[c], t))
    if not ref and not events:
        return
    a, b = spectra(x, np.arange(N // 2, len(x) - N // 2, HOP) / RATE)
    baseline = np.median(a[b >= b.max() - 30], axis=0)
    if ref:
        times = np.array([r[-1] for r in ref])
        bands = frame_set(x, times, baseline, b.max())
        anchors.extend([(*r[:-1], *values) for r, *values in zip(ref, *bands)])
    if events:
        times = np.stack(
            [np.r_[lo - 0.06, lo + R * (hi - lo), hi + 0.06] for *_, lo, hi in events]
        )
        bands = frame_set(x, times, baseline, b.max())
        examples.extend([(*r[:-2], *values) for r, *values in zip(events, *bands)])


def run(slot, mic, client):
    out = FOLDER / f"{slot}.npz"
    if out.exists() and out.with_suffix(".json").exists():
        return
    anchors = []
    examples = []
    stat = Counter()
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
            text = norm(txt)
            stat["source"] += 1
            if not 0 < len(text) <= 350:
                continue
            if not any(c in CODES for c in text) and not list(targets(text)):
                continue
            needed.append((k, text))
        if not needed:
            continue
        reader.prefetch(group, ["audio"])
        audio = f.read_row_group(j, columns=["audio"], use_threads=False).column(
            "audio"
        )
        reader.blocks = reader.blocks[:1]
        for k, text in needed:
            x = waveform(audio[k].as_py())
            if not 1600 < len(x) <= RATE * 32:
                continue
            analyze(x, text, mic, stat, anchors, examples)
            stat["items"] += 1
        print(
            "speech",
            slot,
            j,
            "items",
            stat["items"],
            "anchors",
            len(anchors),
            "examples",
            len(examples),
            flush=True,
        )
    fields = {}
    for prefix, rows, cols in [
        ("ref_", anchors, ["group", "phone"]),
        ("", examples, ["group", "phone", "ending", "boundary", "agree", "length"]),
    ]:
        for k, v in zip(cols + ["shape", "centered", "metrics"], zip(*rows)):
            value = np.asarray(v)
            if value.dtype.kind == "f":
                assert np.isfinite(value).all()
                value = value.astype("f4")
            fields[prefix + k] = value
    stat["anchors"] = len(anchors)
    stat["examples"] = len(examples)
    print("complete", slot, stat, flush=True)
    pending = out.with_suffix(".tmp.npz")
    np.savez_compressed(pending, **fields)
    pending.replace(out)
    dump(f"{slot}.json", stat, FOLDER)


def main():
    FOLDER.mkdir(exist_ok=True)
    model = Mic(SANSKRIT)
    with network() as client:
        for slot in [int(v) for v in sys.argv[1:]] or [5, 0, 1, 2, 3, 4]:
            run(slot, model, client)


if __name__ == "__main__":
    main()
