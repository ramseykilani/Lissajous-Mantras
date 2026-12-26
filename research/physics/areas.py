"""Numerical digitization of Pruthi & Espy-Wilson (2006) Fig. 1.

Reads a published plot as numerical data. Does not modify the figure. Store only
numeric arrays and original research material in the temp cache.
"""

import hashlib
import numpy as np
import pypdf
import requests
from scoring import CACHE

URL = "https://www.isca-archive.org/interspeech_2006/pruthi06_interspeech.pdf"
CHECK = "e1caa88f77e198c885bc4f6ae448824e37293918d9fa215ca43d7c0c8a1681e6"


def read_figure():
    path = CACHE / "pruthi.pdf"
    if not path.exists():
        r = requests.get(URL, timeout=40)
        r.raise_for_status()
        path.write_bytes(r.content)
    if hashlib.sha256(path.read_bytes()).hexdigest() != CHECK:
        raise ValueError("Check source edition")
    report = pypdf.PdfReader(path)
    fig = next(x.image for x in report.pages[1].images if x.image.width == 1598)
    assert fig.size == (1598, 1096)
    return np.array(fig).astype(float)


def digitize():
    a = read_figure()
    r, g, b = a.transpose(2, 0, 1)
    blue = (b > 85) & (b - r > 38) & (b - g > 38)
    red = (r > 85) & (r - b > 38) & (r - g > 38)
    black = (a.max(axis=2) < 95) & (np.ptp(a, axis=2) < 50)
    yy, xx = np.indices(r.shape)
    out = {}

    def trace(name, mask, x0, x1, base, scale, origin=80, percm=48.94):
        y = []
        for x in range(x0, x1 + 1):
            q = np.flatnonzero(mask[:, x])
            if len(q) > 0:
                y.append(((x - origin) / percm, (base - np.median(q)) / scale))
        if len(y) < 8:
            raise ValueError(name)
        out[name] = np.array(y)

    # Scales from ticks on the printed axes. Omit legends and diagonal arrows.
    for label, base, right, legend in [
        ("m", 437.4, 875, 285),
        ("n", 292.2, 740, 285),
        ("u", 582.3, 953, 302),
        ("i", 727.3, 876, 285),
        ("a", 1016.3, 915, 295),
    ]:
        mask = (
            blue
            & (yy < base + 0.5)
            & (yy > base - 109)
            & ~((xx < legend) & (yy < base - 67))
        )
        trace(label, mask, 81, right, base, 15.77)
    trace(
        "nasopharynx",
        blue & (yy > 68) & (yy < 115) & (xx < 560),
        471,
        560,
        148.2,
        15.77,
    )
    # The red and black arrows depart from the circled points of each passage.
    trace(
        "left",
        red & (yy > 82) & (yy < 147) & ~((xx > 744) & (xx < 790) & (yy > 111)),
        572,
        975,
        148.2,
        15.77,
    )
    trace(
        "right",
        black & (yy > 109) & (yy < 146) & ~((xx > 701) & (xx < 737) & (yy > 121)),
        573,
        975,
        148.2,
        15.77,
    )
    for k, color in [("leftSinus", red), ("rightSinus", black)]:
        mask = color & (yy > 520) & (yy < 880) & ~((xx > 1395) & (yy < 577))
        if k == "leftSinus":
            mask &= ~((xx < 1268) & (yy < 604)) & ~(
                (xx >= 1268) & (xx < 1294) & (yy < 593)
            )
        else:
            mask &= ~((xx < 1219) & (yy < 599))
        trace(k, mask, 1075, 1536, 880.4, 61.15, 1073.2, 116.35)
    mask = blue & (yy > 78) & (yy < 414) & ~((xx < 1336) & (yy < 104))
    trace("sphenoid", mask, 1075, 1485, 413.5, 52.32, 1073.2, 116.35)
    for k, z in out.items():
        if np.any(z[:, 1] <= 0):
            raise ValueError(k)
    return out


if __name__ == "__main__":
    data = digitize()
    for k, z in data.items():
        print(
            k,
            len(z),
            np.round(z[[0, -1]], 2).tolist(),
            "min/max",
            np.round([z[:, 1].min(), z[:, 1].max()], 2),
            "max unobserved cm",
            round(float(np.diff(z[:, 0]).max()), 2),
        )
    np.savez(CACHE / "areas.npz", **data)
