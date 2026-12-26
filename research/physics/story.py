"""Reconstruct adult area functions from Story et al. (2018), Eq. 1 and Tables II–IV.

An independent vocal-tract sensitivity. These are two-mode reconstructions
and do not reproduce the particular MRI table used in Bunton & Story (2011).
The input PDF and intermediate tables remain in the external cache.
"""

import hashlib
import re
import numpy as np
import requests
from pypdf import PdfReader
from scoring import CACHE, dump

URL = "https://bpb-us-e2.wpmucdn.com/sites.arizona.edu/dist/f/80/files/2023/10/Story_Vorperian_etal_2018-1.pdf"
DIGEST = "03ba24846a3a411be0a7b2cf22c8c2a5c1e0b96b69b28be413d9293e155e2e80"


def source():
    path = CACHE / "story2018.pdf"
    if not path.exists():
        r = requests.get(URL, timeout=60)
        r.raise_for_status()
        if not r.content.startswith(b"%PDF-"):
            raise ValueError("Not a PDF")
        path.write_bytes(r.content)
    if hashlib.sha256(path.read_bytes()).hexdigest() != DIGEST:
        raise ValueError(
            "Please verify the updated article against the published tables"
        )
    doc = PdfReader(path)
    return [
        re.sub(r"/C0\s*", "-", doc.pages[k].extract_text().replace("−", "-"))
        for k in [20, 21, 22]
    ]


def coefficients(tables):
    # Verify the vowel indices and sign conventions against Table II.
    q = {}
    for label, glyph in [("a", "A"), ("i", "i"), ("u", "u"), ("o", "o")]:
        row = re.search(
            r"^" + glyph + r"\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)", tables[0], re.M
        )
        if not row:
            raise ValueError("Missing vowel " + glyph)
        q[label] = np.array([1.0, float(row[1]), float(row[2])])
    np.testing.assert_allclose(q["u"], [1, -3.48, -1.70])
    np.testing.assert_allclose(q["i"], [1, -5.10, 0.88])
    np.testing.assert_allclose(q["a"], [1, 3.86, 1.35])
    return q


def geometry(text, q):
    t = text.split("Element i", 1)[1].split("VTL (cm)")[0]
    rows = []
    # Some numeric cells wrap to the following line in the text layer.
    number = r"\s+(-?\d+\.\d+)"
    for row in re.finditer(r"^(\d+)" + number * 3, t, re.M):
        if int(row[1]) == len(rows) + 1:
            rows.append(list(map(float, row.groups()[1:])))
    if len(rows) != 44:
        raise ValueError(("Wrong number of rows", len(rows), t[:120], t[-230:]))
    m = re.search(r"L\(i\)\s*\(cm\)\s+([\d.]+)", t)
    if not m:
        raise ValueError("Check section length " + t[-150:])
    dx = float(m[1])
    diam = np.array(rows)
    z = {}
    for key, k in q.items():
        d = diam @ k
        if np.any(d <= 0):
            raise ValueError(("Negative diameter", key, d.min()))
        z[key] = np.column_stack([(np.arange(44) + 0.5) * dx, np.pi / 4 * d**2])
    return z, dx, diam


def main():
    s = source()
    q = coefficients(s)
    male, female = s[1].split("TABLE IV.", 1)
    out = {}
    for key, table, name in [
        ("adultMale", male, "story"),
        ("adultFemale", female + "\n" + s[2], "story_f"),
    ]:
        z, dx, d = geometry(table, q)
        np.testing.assert_allclose(
            d[0], [0.8, 0.004, 0.003] if key == "adultMale" else [0.63, 0.003, 0.002]
        )
        stats = out[key] = dict(
            stepCm=dx,
            lengthCm=44 * dx,
            areaLimits={k: [v[:, 1].min(), v[:, 1].max()] for k, v in z.items()},
        )
        print(key, stats, flush=True)
        np.savez(CACHE / (name + ".npz"), **z)
    dump("story.json", out)


if __name__ == "__main__":
    main()
