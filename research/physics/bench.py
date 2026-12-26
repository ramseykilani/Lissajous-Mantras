"""Independent scoring of the Dresden group's FEM curves against their bench data."""

import json

import numpy as np

from download import CACHE


SPEED = 345.0  # m/s, 22 C, Birkholz et al. (2020)
LENGTH = 0.1654 + 0.6 * 0.0085  # m, their test cylinder plus their end correction
F = np.arange(150.0, 3501.0)  # Hz


def tube(f=F):
    # Lossless uniform one-dimensional tract. Only used as a reference.
    return 1 / np.abs(np.cos(2 * np.pi * f * LENGTH / SPEED))


def load(path):
    freq, amp, phase = np.loadtxt(path, skiprows=1).T
    assert np.all(np.diff(freq) > 0) and freq[0] <= F[0] and freq[-1] >= F[-1]
    return np.interp(F, freq, amp)


def shapes():
    files = sorted((CACHE / "tracts").glob("*-vvtf-measured.txt"))
    assert len(files) == 44
    names = [f.name.removesuffix("-vvtf-measured.txt") for f in files]
    measured = np.array([load(f) for f in files])
    calculated = np.array(
        [load(f.with_name(f.name.replace("measured", "calculated"))) for f in files]
    )
    return names, measured, calculated


def db(amp):
    assert np.all(np.isfinite(amp)) and np.min(amp) > 0
    level = 20 * np.log10(amp)
    return level - level.mean(axis=-1, keepdims=True)


def distance(a, b):
    return np.sqrt(np.mean((a - b) ** 2, axis=-1))


def group(name):
    return "consonant" if 9 <= int(name.split("-")[1]) <= 14 else "vowel"


def compare(names, measured, predictions):
    target = db(measured)
    predicted = db(predictions)
    rows = []
    for n, key in enumerate(names):
        ids = [j for j, k in enumerate(names) if key[:2] == k[:2] and n != j]
        match = distance(predicted[n], target[n])
        wrong = distance(predicted[n], target[ids])
        rows.append(
            dict(
                name=key,
                kind=group(key),
                rmse=float(match),
                wrong=float(np.median(wrong)),
                rank=int(1 + (wrong < match).sum()),
                baseline=float(distance(db(tube()), target[n])),
            )
        )
    return rows


def summary(rows):
    report = {}
    for subset in ["all", "vowel", "consonant", "s1", "s2"]:
        sub = [r for r in rows if subset in ["all", r["name"][:2], r["kind"]]]
        med = {
            k: float(np.median([r[k] for r in sub]))
            for k in ["rmse", "wrong", "baseline", "rank"]
        }
        med["first"] = sum(r["rank"] == 1 for r in sub)
        med["better"] = sum(r["rmse"] < r["baseline"] for r in sub)
        med["n"] = len(sub)
        report[subset] = med
    return report


if __name__ == "__main__":
    names, measured, calculated = shapes()
    rows = compare(names, measured, calculated)
    report = summary(rows)
    print(json.dumps(report, indent=2))
    print("Non-first matches", [(r["name"], r["rank"]) for r in rows if r["rank"] != 1])
    (CACHE / "bench.json").write_text(
        json.dumps(dict(summary=report, rows=rows), allow_nan=False)
    )
