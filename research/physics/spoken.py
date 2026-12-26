"""Explore spectral distances in published *spoken* Sanskrit syllables. Does not use chakra targets."""

from itertools import permutations
import io
import json
import hashlib
import requests
from requests.adapters import HTTPAdapter
import numpy as np
import soundfile as sf
from scipy.ndimage import gaussian_filter1d
from scipy.signal import resample_poly
from scipy.spatial.distance import pdist
from scipy.stats import rankdata

from download import CACHE

# Introductory Sanskrit lessons 1a and 1b, using individual letter links only.
ROOT = "https://www.introductory-sanskrit.com/uploads/4/2/9/4/42948489/"
GROUPS = {
    "onsets": "la va ra ya ha",
    "voiceless": "ka ca rta ta pa",
    "voiceless aspirated": "kha cha rtha tha pha",
    "voiced": "ga ja rda da ba",
    "voiced aspirated": "gha jha rdha dha bha",
    "nasal": "nga nya rna na ma",
}
# Historical reference only, from c75bd4f, src/phonetics/registry.ts.
OLD = [
    [16, 22, 34, 56, 68],
    [66, 80, 44, 54, 28],
    [70, 84, 48, 58, 32],
    [58, 72, 36, 46, 20],
    [62, 76, 40, 50, 24],
    [94, 89.5, 88, 91, 97.5],
]


def heights(group):
    place = (
        np.array([0.75, 1, 0.5, 0.25, 0]) if group == "onsets" else np.linspace(0, 1, 5)
    )
    base = np.clip((place + int(group == "nasal")) / 2, 0.025, 0.975)
    refined = place.copy()
    if group == "onsets":
        refined[1] = (0.75 + 1) / 2  # [ʋ]
    dental = 0.025 + 0.95 * abs(refined - 0.75) if group != "nasal" else base
    return {
        "current": base,
        "old": np.array(OLD[list(GROUPS).index(group)]) / 100,
        "dental": dental,
    }


def extract(data):
    signal, rate = sf.read(io.BytesIO(data), always_2d=True)
    x = resample_poly(signal.mean(axis=1), 16000, rate)
    x -= x.mean()
    frames = np.lib.stride_tricks.sliding_window_view(x, 400)[::80]
    p = np.abs(np.fft.rfft(frames * np.hanning(400), n=1600)) ** 2
    smooth = gaussian_filter1d(p, 10, axis=1)[:, 15:351]
    db = 10 * np.log10(np.maximum(smooth, 1e-18))
    levels = 10 * np.log10(np.maximum(p.sum(axis=1), 1e-18))
    return db - db.mean(axis=1, keepdims=True), levels - levels.max()


def get_features():
    signals = {}
    folder = CACHE / "spoken"
    folder.mkdir(exist_ok=True, parents=True)
    with requests.Session() as client:
        client.mount("https://", HTTPAdapter(max_retries=2))
        for word in ("a " + " ".join(GROUPS.values())).split():
            path = folder / (word + ".mp3")
            if not path.exists():
                response = client.get(ROOT + path.name, timeout=25)
                response.raise_for_status()
                if "audio" not in response.headers.get("Content-Type", ""):
                    raise ValueError("unexpected type: " + word)
                path.write_bytes(response.content)
            data = path.read_bytes()
            signals[word] = (*extract(data), hashlib.sha256(data).hexdigest())
    return signals


def segment(data, threshold, duration):
    env, level, _ = data
    n = np.flatnonzero((level[:-1] >= threshold) & (level[1:] >= threshold))
    if not n.size:
        raise ValueError("No sustained onset")
    i = n[0]
    length = duration // 5
    if len(level) < i + length:
        raise ValueError("Short onset")
    return env[i : i + length].mean(axis=0)


def score(raw, h):
    # Ties in coordinates are exact. Permute whole syllables, preserving covariance.
    X = np.array(list(permutations(h)))
    ii, jj = np.triu_indices(5, 1)
    A = rankdata(np.round(np.abs(X[:, ii] - X[:, jj]), 10), axis=1)
    b = rankdata(pdist(raw))
    A -= A.mean(axis=1, keepdims=True)
    b -= b.mean()
    rho = (A @ b) / (np.linalg.norm(A, axis=1) * np.linalg.norm(b))
    return [float(rho[0]), int((rho >= rho[0] - 1e-12).sum())]


def run():
    signals = get_features()
    out = {"sha256": {w: s[2] for w, s in signals.items()}, "groups": {}}
    for group, words in GROUPS.items():
        samples = words.split()
        rows = {}
        for threshold in (-30, -20, -40):
            for duration in (60, 30, 90):
                obs = np.array(
                    [segment(signals[w], threshold, duration) for w in samples]
                )
                row = {key: score(obs, h) for key, h in heights(group).items()}
                reference = segment(signals["a"], threshold, duration)
                row["distance"] = np.sqrt(
                    np.mean((obs - reference) ** 2, axis=1)
                ).tolist()
                rows[f"{threshold}/{duration}"] = row
        out["groups"][group] = rows
        print(group, rows["-30/60"], flush=True)
        print(
            "ranges",
            [
                (
                    k,
                    round(min(r[k][0] for r in rows.values()), 3),
                    round(max(r[k][0] for r in rows.values()), 3),
                )
                for k in heights(group)
            ],
        )
    (CACHE / "spoken.json").write_text(
        json.dumps(out, allow_nan=False), encoding="utf8"
    )
    return out


if __name__ == "__main__":
    run()
