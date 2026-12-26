"""How long do consonant-specific differences persist in repeated French VCVs?"""

from collections import defaultdict
import io
import zipfile
import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import CubicSpline
from scoring import CACHE, dump

VOWELS = set("a e^ e i y u o^ x x^ a~ e~ x~ o~ o".split())
STEPS = {
    "previous50": (0, 0.5),
    "previous90": (0, 0.9),
    "start": (1, 0),
    "contact": (1, 0.5),
    "v00": (2, 0),
    "v25": (2, 0.25),
    "v50": (2, 0.5),
    "v75": (2, 0.75),
    "v90": (2, 0.9),
}
MID = list(STEPS).index("contact")


def read():
    groups = defaultdict(list)
    with zipfile.ZipFile(CACHE / "PB2007.zip") as z:
        for name in sorted(z.namelist()):
            if not name.endswith(".lab"):
                continue
            labels = [
                l.split() for l in z.read(name).decode().splitlines() if l.strip()
            ]
            active = [
                (int(a) / 1e7, int(b) / 1e7, c)
                for a, b, c in labels
                if not c.startswith("_")
            ]
            if len(active) != 3 or active[0][2] != active[2][2]:
                continue
            v = active[0][2]
            c = active[1][2]
            if v not in VOWELS or c in VOWELS:
                continue
            if len(groups[v, c]) >= 2:
                continue
            times = np.array(
                [
                    (1 - frac) * active[j][0] + frac * active[j][1]
                    for j, frac in STEPS.values()
                ]
            )
            file = name.replace("_lab/", "_seq/").replace(".lab", ".seq")
            pos = np.loadtxt(
                io.BytesIO(z.read(file)),
                skiprows=1,
                usecols=range(1, 13),
                comments=None,
            )
            if times[-1] * 100 > len(pos) - 1:
                continue
            q = CubicSpline(np.arange(len(pos)) / 100, pos)(times)
            wav = name.replace("_lab/", "_wav16/").replace(".lab", ".wav")
            x, sr = sf.read(io.BytesIO(z.read(wav)), always_2d=True)
            assert sr == 16000
            frames = np.rint(times[:, None] * sr).astype(int) + np.arange(-200, 200)
            if frames.min() < 0 or frames.max() >= len(x):
                continue
            x = x.mean(axis=1)
            power = (
                abs(np.fft.rfft((x[frames] - x.mean()) * np.hanning(400), n=1600)) ** 2
            )
            db = 10 * np.log10(
                np.maximum(1e-18, gaussian_filter1d(power, 10, axis=1)[:, 15:351])
            )
            signals = db - db.mean(axis=1, keepdims=True)
            groups[v, c].append(np.concatenate([q, signals], axis=1))
    data = defaultdict(dict)
    for (v, c), g in groups.items():
        if len(g) == 2:
            data[v][c] = np.array(g)
    return data


def transform(a, view):
    if view == "acoustic":
        return a[..., 12:]
    b = a[..., :12].reshape(*a.shape[:-1], 2, 6)
    if view == "tongue":
        b = b[..., 1:4]
    if view == "lips":
        b = b[..., 4:6]
    if view == "jawRelative":
        b = b[..., 1:] - b[..., :1]
    return b.reshape(*a.shape[:-1], -1)


def report(data, view, subset=None):
    rows = []
    for v, obs in data.items():
        if subset == "a" and v != "a":
            continue
        controls = [
            item
            for c, item in obs.items()
            if subset != "analogues" or c in ["l", "v", "j", "r", "s^"]
        ]
        if len(controls) < 3:
            continue
        a = transform(np.array(controls), view)
        a -= a.mean(axis=0, keepdims=True)
        p, q = a[:, 0], a[:, 1]
        cov = ((p[:, MID, None, :] * q + q[:, MID, None, :] * p) / 2).sum(axis=(0, 2))
        auto = (p * q).sum(axis=(0, 2))
        rows.append((v, len(controls), cov, auto))
    if not rows:
        raise ValueError("No repeated gestures")
    co = sum(z[2] for z in rows)
    ref = co[MID]
    return dict(
        pairs=sum(z[1] for z in rows),
        vowels=len(rows),
        beta=dict(zip(STEPS, co / ref)),
        power=dict(zip(STEPS, sum(z[3] for z in rows) / ref)),
        byVowel={
            v: dict(n=n, beta=dict(zip(STEPS, c / c[MID])), denominator=c[MID])
            for v, n, c, a in rows
        },
    )


def run():
    data = read()
    out = {}
    for group in ["all", "a", "analogues"]:
        out[group] = {}
        for view in ["all", "tongue", "lips", "jawRelative", "acoustic"]:
            r = report(data, view, group)
            out[group][view] = r
            print(
                group,
                view,
                r["pairs"],
                "at 0 25 50 75 90%",
                np.round([r["beta"][x] for x in list(STEPS)[4:]], 3),
                "vowel middle power",
                round(r["power"]["v50"], 4),
                flush=True,
            )
    dump("carry.json", out)
    return out


if __name__ == "__main__":
    run()
