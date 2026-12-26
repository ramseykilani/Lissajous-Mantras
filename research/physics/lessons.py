"""Obtain only individual language pronunciation examples. No verse or line audio.

Temporary research cache. Do not package the audio or excerpts with any build.
"""

from collections import Counter
import hashlib
import io
import re
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from phones import network
from scoring import CACHE, dump
from spoken import GROUPS

ROOT = "https://upasanayoga.org/"
INDEX = ROOT + "SG-Tutor.htm"
COMMONS = "https://upload.wikimedia.org/wikipedia/commons/"
USER_AGENT = "StudioMantraResearch/1.0 (https://www.ramseykilani.ca/mantras/; spoken language research)"
DIR = CACHE / "pronunciation-v1"
EXERCISE = re.compile(
    r"""say\('(Tutor/v\w+/[0-9]+-\d+\.mp3)'\)">([^<>]+)<br><i>([^<>]+)</i>"""
)
CORE = list("l v r y h ś ṣ".split())
BASE = CORE + list("skptdgmnṭ")
LABELS = {
    s + "a" + e: c + "ं" if e == "ṃ" else c + "म्" if e == "m" else c
    for s, c in zip(BASE, "लवरयहशषसकपतदगमनट", strict=True)
    for e in ["ṃ", "m", ""]
}
LABELS.update(
    {
        "a": "अ",
        "ā": "आ",
        "u": "उ",
        "i": "इ",
        "oṃ": "ओं",
        "o": "ओ",
        "aṃ": "अं",
        "kṣaṃ": "क्षं",
        "uṃ": "उं",
        "ūṃ": "ऊं",
    }
)
COMMONS_SET = {
    k: v
    for k, v in zip(
        ["a", "i", "u", "aṃ", "śa", "ṣa", "sa"] + " ".join(GROUPS.values()).split(),
        "अ इ उ अं श ष स ल व र य ह क च ट त प ख छ ठ थ फ ग ज ड द ब घ झ ढ ध भ ङ ञ ण न म".split(),
        strict=True,
    )
}


def audio(x):
    data, rate = sf.read(io.BytesIO(x), always_2d=True)
    if not 0.05 <= len(data) / rate <= 2:
        raise ValueError("Not an individual pronunciation file")
    v = resample_poly(data.mean(axis=1), 16000, rate)
    return v - v.mean()


def selection(source):
    listing = EXERCISE.findall(source)
    if not listing:
        raise ValueError("The pronunciation exercise format changed.")
    counts = Counter()
    for path, syllable, key in listing:
        key = key.strip()
        if LABELS.get(key) != syllable.strip():
            continue
        counts[key] += 1
        if key.endswith("a") and len(key) > 1 and counts[key] > 10:
            continue
        yield "aruna", key, ROOT + path


def examples(client):
    page = client.get(INDEX, timeout=30)
    page.raise_for_status()
    yield from selection(page.content.decode("utf8"))
    for k, v in COMMONS_SET.items():
        filename = f"Sa-{v}." + ("oga" if v in ["अं", "उ", "ङ", "ञ", "ण"] else "ogg")
        if v == "ध":
            filename = "Saध.ogg"
        # Wikimedia's published path layout uses a digest of the file name.
        h = hashlib.md5(filename.encode(), usedforsecurity=False).hexdigest()
        yield "commons", k, COMMONS + h[:1] + "/" + h[:2] + "/" + filename

    # Separate speaker, pronunciation only, CC0. Never pool this with the consonant reader.
    filename = "Om.ogg"
    h = hashlib.md5(filename.encode(), usedforsecurity=False).hexdigest()
    yield "dutta", "oṃ", COMMONS + h[:1] + "/" + h[:2] + "/" + filename


def load(row):
    path = DIR / row["file"]
    x = path.read_bytes()
    if hashlib.sha256(x).hexdigest() != row["sha256"]:
        raise ValueError("Changed data")
    return audio(x)


def fetch(client, site, key, url):
    dest = DIR / (hashlib.sha256(url.encode()).hexdigest()[:24] + Path(url).suffix)
    if dest.exists():
        x = dest.read_bytes()
    else:
        r = client.get(url, timeout=30)
        if r.status_code == 404:
            return None
        r.raise_for_status()
        if r.headers.get("content-type", "").split(";")[0] not in [
            "audio/mpeg",
            "audio/ogg",
            "application/ogg",
        ]:
            raise ValueError(f"Expected a spoken example from {url}")
        x = r.content
    signal = audio(x)
    if not dest.exists():
        dest.write_bytes(x)
    return dict(
        site=site,
        key=key,
        url=url,
        file=dest.name,
        n=len(signal),
        sha256=hashlib.sha256(x).hexdigest(),
        pcm=hashlib.sha256(
            np.round(signal * 32768).astype("<i4").tobytes()
        ).hexdigest(),
    )


def main():
    DIR.mkdir(parents=True, exist_ok=True)
    rows = []
    missing = []
    with network() as client:
        client.headers["User-Agent"] = USER_AGENT
        tasks = list(examples(client))
        print(
            "Expected files",
            len(tasks),
            Counter(k for s, k, _ in tasks if s == "aruna"),
            flush=True,
        )
        for i, (site, key, url) in enumerate(tasks):
            r = fetch(client, site, key, url)
            if r:
                rows.append(r)
            else:
                missing.append(url)
            if i % 25 == 0:
                print(i, "missing", len(missing), flush=True)
    for k in ["aruna", "commons", "dutta"]:
        z = [r for r in rows if r["site"] == k]
        print(
            k,
            len(z),
            "bytes distinct",
            len(set(r["sha256"] for r in z)),
            "pcm distinct",
            len(set(r["pcm"] for r in z)),
        )
    print("Missing", missing)
    dump("lessons.json", dict(entries=rows, missing=missing))


if __name__ == "__main__":
    main()
