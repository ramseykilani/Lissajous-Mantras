"""Articulatory distances from a real-time MRI contour sequence.

No transcript, phoneme names or body coordinates enter geometry(). The
points are 2-D pixels. A small gap need not be a complete closure in 3-D.
"""

import re
import numpy as np
from scipy.io import loadmat
from contours import DATA, decode, timing_file, keys, Archive
from phones import network

RATE = 83.28
SITES = [
    "lips",
    "lowerLipToDental",
    "anteriorPalate",
    "posteriorPalate",
    "velum",
    "pharynx",
]
VOWELS = {"AA", "UW", "IY"}
ALL = "P B T D K G M N F V W TH S SH L R Y H".split()
FOLDER = DATA / "gaps-v1"


def tier(text):
    # Use the phone tier only. Keep offsets relative to the aligned source audio.
    duration = float(re.search(r"xmax\s*=\s*([.\d]+)", text)[1])
    body = re.split(r'name\s*=\s*"[^"]*phone[^"]*"', text, flags=re.I)[1]
    body = body.split("item [")[0]
    intervals = re.findall(
        r'xmin\s*=\s*(\S+)\s+xmax\s*=\s*(\S+)\s+text\s*=\s*"([^"]*)"', body
    )
    assert intervals and len(intervals) == int(
        re.search(r"intervals: size\s*=\s*(\d+)", body)[1]
    )
    values = []
    for a, b, s in intervals:
        sound = re.sub("[0-2]$", "", s.upper())
        if sound == "HH":
            sound = "H"
        values.append((float(a), float(b), sound))
    return duration, values


def trials(values):
    for i in range(1, len(values) - 1):
        p, (a, b, s), q = values[i - 1 : i + 2]
        if p[2] != q[2] or p[2] not in VOWELS or s not in ALL:
            continue
        yield p[2], s, [p[0], a, b, q[1]]


def parts(record):
    segments = record["contours"]["segment"]

    def grab(s, i):
        seg = segments[s - 1]
        z = seg["v"][np.asarray(seg["i"]).reshape(-1) == i]
        if len(z) < 2 or not np.isfinite(z).all():
            raise ValueError("Unsupported contour format")
        return z

    return [grab(1, 2), grab(1, 4), grab(3, 5), grab(3, 1), grab(3, 2), grab(2, 2)]


def resample(curve, count):
    d = np.linalg.norm(np.diff(curve, axis=0), axis=1)
    t = np.r_[0, np.cumsum(d)]
    u = np.linspace(0, t[-1], count)
    return np.column_stack([np.interp(u, t, curve[:, k]) for k in range(2)])


def orient(p, t):
    # First point faces the reference.
    return p if np.linalg.norm(p[0] - t) <= np.linalg.norm(p[-1] - t) else p[::-1]


def closest(x, y):
    d = ((x[:, None] - y[None]) ** 2).sum(axis=-1)
    i, j = np.unravel_index(d.argmin(), d.shape)
    return np.sqrt(d[i, j]), i


def geometry(points):
    tongue, lo, up, pal, soft, phar = points
    # Work from lips toward the back of the mouth. Orient by end proximity.
    pal = orient(pal, up.mean(axis=0))
    soft = orient(soft, pal[-1])
    phar = orient(phar, soft.mean(axis=0))
    tip = pal[0]
    # The soft palate contour returns on its nasal surface. Follow only the
    # oral face to its most inferior point, then join the nearest posterior wall.
    stop = int(np.argmin(soft[:, 1]))
    if stop < 1:
        stop = (len(soft) - 1) // 2
    soft = soft[: stop + 1]
    wall = resample(phar, 48)
    high = np.argmin(np.linalg.norm(wall - soft[-1], axis=1))
    wall = wall[min(high, len(wall) - 2) :]
    p = resample(pal, 24)
    v = resample(soft, 12)
    b = resample(wall, 16)
    lips = resample(up, 26)
    bottom = resample(lo, 26)
    surface = resample(tongue, 96)
    l, i = closest(lips, bottom)
    d, _ = closest(tip[None], bottom)
    # Use the position on the fixed upper boundary, with a second convention
    # for the uncertain labiodental region in the subsequent analysis.
    x = np.concatenate([lips[i : i + 1], p, v, b])
    length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1))]
    gap = [l, d]
    ix = [0, 1]
    for j, k in [(1, 13), (13, 25), (25, 37), (37, 53)]:
        delta, m = closest(x[j:k], surface)
        gap.append(delta)
        ix.append(j + m)
    coord = length[ix] / length[-1]
    chord = np.linalg.norm(x[ix] - tip, axis=1) / length[-1]
    return np.array([gap, coord, chord, np.full(len(ix), length[-1])])


def extract(k):
    dest = FOLDER / (k.split("/")[-1][:-4] + ".npz")
    if dest.exists():
        return
    duration, phones = tier(decode((DATA / timing_file(k)).read_bytes()))
    tokens = list(trials(phones))
    raw = loadmat(DATA / k, simplify_cells=True)["trackdata"]
    frames = np.array([item["frameNo"] for item in raw], dtype=int)
    if not np.all(np.diff(frames) > 0):
        raise ValueError("Ambiguous frame order " + k)
    # Preserve all frames for timing checks.
    obs = np.array([geometry(parts(item)) for item in raw])
    assert np.isfinite(obs).all()
    FOLDER.mkdir(exist_ok=True, parents=True)
    tmp = dest.with_suffix(".tmp.npz")
    np.savez_compressed(
        tmp,
        frames=frames,
        data=obs.astype("f4"),
        duration=duration,
        sounds=[x for _, x, t in tokens],
        vowels=[v for v, _, t in tokens],
        times=[t for _, _, t in tokens],
        available=sum(s in ALL for a, b, s in phones),
    )
    tmp.replace(dest)
    print(
        k.split("/")[-1][:-10],
        len(frames),
        len(tokens),
        round(duration - frames[-1] / RATE, 3),
        flush=True,
    )


def main():
    with network() as c:
        tasks = keys(Archive(c))
    ndone = 0
    for k in tasks:
        if not (DATA / k).exists():
            continue
        extract(k)
        ndone += 1
    print("Computed", ndone, "of", len(tasks), "VCV runs")


if __name__ == "__main__":
    main()
