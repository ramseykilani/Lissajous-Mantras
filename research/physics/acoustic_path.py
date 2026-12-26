"""Coordinates for held-out speech, and simulated spectra of those coordinates.

All transforms are functions of spectra and the reference only. The order of
the comparison labels is consulted exclusively by the subsequent report.
"""

import numpy as np
from scipy.fft import dct
from anchors import MAPS as MAPS, T, project as project
from scoring import carrier


def cepstral(x):
    return dct(x, axis=-1, norm="ortho")[..., 1:13]


def smooth_frames(x, count=1024):
    """Half-cosine interpolation on a regular grid without a pairwise time array."""
    u = np.linspace(0, x.shape[-1] - 1, count + 1)
    pos = np.minimum(u.astype(int), x.shape[-1] - 2)
    f = 0.5 - 0.5 * np.cos(np.pi * (u - pos))
    return x[..., pos] * (1 - f) + x[..., pos + 1] * f


def energy(x, db=None, bins=256):
    h = smooth_frames(x)
    w = 2 * np.sin(np.pi * T) ** 2 * np.sqrt(np.maximum(h * (1 - h), 0))
    if db is not None:
        # Same radius profile, multiplied by relative RMS pressure. Area is
        # proportional to radius squared. No cross-recording loudness claim.
        w *= 10 ** (smooth_frames(db - db.max(axis=-1, keepdims=True)) / 10)
    w[..., 0] = w[..., -1] = 0
    p = carrier(h, w, bins=bins)
    return p / p.sum(axis=-1, keepdims=True)


def closest_trajectory(x, trajectory, scale=1):
    """Nearest point to a measured polyline. No monotonicity enforcement."""
    a = trajectory / scale
    shape = x.shape
    z = (x / scale).reshape(-1, shape[-1])
    d = np.diff(a, axis=0)
    length = np.linalg.norm(d, axis=1)
    if length.sum() <= 1e-9:
        raise ValueError("Reference has zero extent")
    delta = z[:, None] - a[None, :-1]
    f = np.clip(
        np.einsum("nik,ik->ni", delta, d) / np.maximum(length, 1e-10) ** 2, 0, 1
    )
    err = np.sum((delta - f[..., None] * d) ** 2, axis=-1)
    idx = err.argmin(axis=-1)
    path = np.r_[0, np.cumsum(length)]
    pos = np.arange(len(z)), idx
    h = (path[idx] + f[pos] * length[idx]) / path[-1]
    return (0.025 + 0.95 * h).reshape(shape[:-1]), np.sqrt(err[pos]).reshape(shape[:-1])
