"""Test normalized release curves against external EMA data. See PLAN.md."""

from collections import Counter
import io
import json
import zipfile

import h5py
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.optimize import brentq, minimize_scalar

from download import CACHE
from cache_io import pending_file, ready_npz, save_npz

U = np.linspace(0, 1, 101)


def H(u):
    return (1 - np.cos(np.pi * u)) / 2


CURVES = {
    "Studio": H,
    "Quadratic clock": lambda u: H(u**2),
    "Cubic clock": lambda u: H(u**3),
    "Raw cubic": lambda u: u**3,
    "Linear": lambda u: u,
    "Min acceleration": lambda u: u * u * (3 - 2 * u),
    "Min jerk": lambda u: u**3 * (10 - 15 * u + 6 * u * u),
}


def model(fn, threshold):
    """Make each model pass through the same velocity-window operation as the data."""
    if not threshold:
        return fn(U)
    eps = 1e-6

    def speed(t):
        return (fn(t + eps) - fn(t - eps)) / (2 * eps)

    peak = minimize_scalar(lambda u: -speed(u), bounds=(0, 1), method="bounded").x
    level = threshold * speed(peak)

    def cut(x):
        return (
            brentq(lambda u: speed(u) - level, *sorted([x, peak]))
            if speed(x) < level
            else x
        )

    a, b = cut(0), cut(1)
    return (fn(a + (b - a) * U) - fn(a)) / (fn(b) - fn(a))


def decode(file):
    """Segmentation axis of the authors' time-varying PCA. MATLAB indices start at 1."""
    refs = file["#refs#"]
    arrays = [
        x
        for x in refs.values()
        if isinstance(x, h5py.Dataset)
        and x.ndim == 2
        and x.shape[0] > 10
        and x.shape[1] == 4
        and x.dtype.kind == "f"
    ]
    if len(arrays) != 1:
        raise ValueError("Ambiguous displacement field")
    signal = arrays[0][:, 0]
    m = file["movs"]
    labels = [
        tuple("".join(map(chr, file[r][()].ravel())) for r in file[a][()].ravel())
        for a in m["tags"][()].ravel()
    ]
    valid = [i for i, tags in enumerate(labels) if "gest" in tags]

    def field(k):
        arr = m[k][()].ravel()
        return np.array([file[arr[i]][0, 0] for i in valid], dtype=float)

    return (
        signal,
        field("fpos").astype(bool),
        np.array(
            [
                (field(prefix + "onset") - 1, field(prefix + "offset") - 1)
                for prefix in ("", "q")
            ]
        ),
    )


def kinematics():
    rows = []
    counts = Counter()
    with zipfile.ZipFile(CACHE / "signals.zip") as z:
        names = sorted(
            n for n in z.namelist() if n.endswith(("/tt/x/seg.mat", "/tb/x/seg.mat"))
        )
        for idx, name in enumerate(names):
            _, who, sound, bpm, _, sensor, _, _ = name.split("/")
            assert sensor == {"ta": "tt", "ka": "tb"}[sound]
            with h5py.File(io.BytesIO(z.read(name))) as f:
                displacement, closing, bounds = decode(f)
            n = len(displacement)
            if not np.isfinite(displacement).all():
                raise ValueError("Non-finite position: " + name)
            interp = CubicSpline(np.arange(n), displacement)
            for w, (a, b) in enumerate(bounds):
                key = "trim" if w else "full"
                counts[key + " tagged"] += len(a)
                for close, fraction in [(True, "closures"), (False, "releases")]:
                    counts[sound + " " + fraction] += (
                        int((closing == close).sum()) if not w else 0
                    )
                ok = np.isfinite(a + b) & (a >= 0) & (b < n) & (b > a) & (b <= n - 1)
                counts[key + " invalid"] += int((~ok).sum())
                counts[key + " short"] += int((ok & (b - a < 4)).sum())
                ok &= b - a >= 4
                t = a[ok, None] + (b - a)[ok, None] * U
                traj = interp(t)
                for y, c in zip(traj, closing[ok]):
                    d = y[-1] - y[0]
                    if abs(d) < 1e-9:
                        counts[key + " tiny"] += 1
                        continue
                    if c != (d > 0):
                        counts[key + " opposite sign"] += 1
                    progress = (y - y[0]) / d
                    if c:
                        progress = 1 - progress[::-1]
                    rows.append(
                        (
                            who,
                            sound,
                            int(bpm[3:]),
                            "closure" if c else "release",
                            key,
                            progress,
                        )
                    )
            if idx % 100 == 0:
                print("Trials", idx, "/", len(names), flush=True)
    out = list(zip(*rows))
    save_npz(
        CACHE / "release-v1.npz",
        who=out[0],
        sound=out[1],
        bpm=out[2],
        direction=out[3],
        window=out[4],
        obs=out[5],
        counts=json.dumps(dict(counts)),
    )
    return counts


def transfer():
    # x and z channel indices relative to PAR01 (zero-based). See PB2007 README.
    sensors = {"l": 1, "t": 1, "k": 3, "j": 2, "v": 4}
    vowels = set("a e^ e i y u o^ x x^ a~ e~ x~ o~ o q".split())
    rows = []
    with zipfile.ZipFile(CACHE / "PB2007.zip") as z:
        for name in sorted(z.namelist()):
            if not name.endswith(".lab"):
                continue
            labels = [
                line.split()
                for line in z.read(name).decode().splitlines()
                if line.strip()
            ]
            active = [
                i for i, (_, _, phone) in enumerate(labels) if not phone.startswith("_")
            ]
            if len(active) != 3 or active[2] != active[0] + 2:
                continue
            v, c, v2 = [labels[i] for i in active]
            if v[2] != v2[2] or v[2] not in vowels or c[2] not in sensors:
                continue
            path = name.replace("_lab/", "_seq/").replace(".lab", ".seq")
            pos = np.loadtxt(
                io.BytesIO(z.read(path)),
                skiprows=1,
                usecols=range(1, 13),
                comments=None,
            )
            # Some final pauses extend past the last sensor sample. Check the actual speech interval.
            assert int(v2[1]) / 1e5 <= len(pos)
            channel = sensors[c[2]]
            a, b = [(int(p[0]) + int(p[1])) / 2e5 for p in (c, v2)]
            f = CubicSpline(np.arange(len(pos)), pos[:, [channel, channel + 6]])
            y = f(a + U * (b - a))
            chord = y[-1] - y[0]
            norm = np.linalg.norm(chord)
            if norm < 1e-9:
                raise ValueError("Zero chord")
            rows.append((c[2], norm, (y - y[0]) @ chord / (norm * norm)))
    cons, norms, obs = map(np.array, zip(*rows))
    return cons, norms, obs


def summarize(obs, who, threshold=0):
    if not len(obs):
        return {"n": 0}
    pred = {k: model(f, threshold) for k, f in CURVES.items()}
    by = [obs[who == w] for w in sorted(set(who))]
    mean = np.mean([x.mean(axis=0) for x in by], axis=0)
    errors = {
        k: float(np.mean([np.sqrt(np.mean((x - p) ** 2, axis=1)).mean() for x in by]))
        for k, p in pred.items()
    }
    return {
        "n": len(obs),
        "speakers": len(by),
        "rmse": errors,
        "midpoint": float(mean[50]),
        "mean": np.round(mean, 6).tolist(),
    }


def run():
    path = CACHE / "release-v1.npz"
    fields = ("who", "sound", "bpm", "direction", "window", "obs", "counts")
    if not ready_npz(path, fields):
        kinematics()
    with np.load(path) as d:
        who, sound, bpm, direction, window, obs = [
            d[k] for k in ("who", "sound", "bpm", "direction", "window", "obs")
        ]
        res = {"counts": json.loads(str(d["counts"]))}
    results = {}
    for kind in ["release", "closure"]:
        for win in ["full", "trim"]:
            mask = (direction == kind) & (window == win)
            name = f"{kind}-{win}"
            cuts = {"overall": mask}
            for col in (sound, bpm, who):
                cuts.update({str(v): mask & (col == v) for v in sorted(set(col))})
            results[name] = {
                k: summarize(obs[m], who[m], 0.2 if win == "trim" else 0)
                for k, m in cuts.items()
            }
    res["primary"] = results
    cons, lengths, y = transfer()
    res["transfer"] = {}
    for key in sorted(set(cons)):
        ids = cons == key
        # Sensitivity: discard the lower half of chord lengths within phone.
        large = ids & (lengths >= np.median(lengths[ids]))
        for suffix, sel in [("", ids), (" long", large)]:
            res["transfer"][key + suffix] = summarize(y[sel], cons[sel])
    res["curves"] = {k: np.round(f(U), 6).tolist() for k, f in CURVES.items()}
    return res


if __name__ == "__main__":
    result = run()
    print(result["counts"])
    for heading, rows in result["primary"].items():
        for key in ("overall", "ta", "ka"):
            row = rows[key]
            print(
                heading,
                key,
                row["n"],
                round(row["midpoint"], 3),
                {k: round(v, 4) for k, v in row["rmse"].items()},
            )
    for key, row in result["transfer"].items():
        print(
            key,
            row["n"],
            round(row["midpoint"], 3),
            {k: round(v, 4) for k, v in row["rmse"].items()},
        )
    with pending_file(CACHE / "movement.json") as pending:
        pending.write_text(json.dumps(result, allow_nan=False))
