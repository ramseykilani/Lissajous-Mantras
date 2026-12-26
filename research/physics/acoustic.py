"""Utterance-centered acoustic features. No spelling, phone classes or targets here."""

import numpy as np

RATE = 16000
N = 640
HOP = 160
FFT = 1600
NFEATURE = 40
MEL = 700 * np.expm1(
    np.linspace(np.log1p(80 / 700), np.log1p(7500 / 700), NFEATURE + 2)
)
FREQ = np.fft.rfftfreq(FFT, 1 / RATE)
WINDOW = np.hanning(N)


def filters():
    out = []
    for a, b, c in zip(MEL, MEL[1:], MEL[2:]):
        tri = np.maximum(0, np.minimum((FREQ - a) / (b - a), (c - FREQ) / (c - b)))
        out.append(tri / tri.sum())
    return np.array(out).T


W = filters()


def spectra(x, times):
    idx = np.rint(RATE * np.asarray(times)).astype(int)[..., None] + np.arange(
        -N // 2, N // 2
    )
    if idx.min() < 0 or idx.max() >= len(x):
        raise ValueError("Signal ends inside requested frame")
    signal = x[idx]
    signal = signal - signal.mean(axis=-1, keepdims=True)
    p = abs(np.fft.rfft(signal * WINDOW, n=FFT, axis=-1)) ** 2
    mel = 10 * np.log10(np.maximum(p @ W, 1e-18))
    z = mel - mel.mean(axis=-1, keepdims=True)
    level = 10 * np.log10(np.maximum(p.sum(axis=-1), 1e-18))
    return z, level


def features(x, times):
    z, level = spectra(x, np.arange(N // 2, len(x) - N // 2, HOP) / RATE)
    active = level >= level.max() - 30
    raw, db = spectra(x, times)
    return raw - np.median(z[active], axis=0), db - level.max()
