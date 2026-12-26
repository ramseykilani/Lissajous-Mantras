"""Offline unitless carrier transform and scoring. The transform has no landmark inputs."""

import json
import numpy as np
from download import CACHE


def inputs():
    return json.loads((CACHE / "studio.json").read_text(encoding="utf8"))


def guides(source):
    studio = np.array([x["y"] for x in source["centers"]])
    return {
        "studio": studio,
        "bands": (np.arange(7) + 0.5) / 7,
        "even": np.linspace(0, 1, 7),
    }


def thresholds(y):
    # Decimal marker midpoints have upward ties, including (.32 + .54)/2 = .43.
    return np.round((y[:-1] + y[1:]) / 2, 14)


def regions(x, y):
    return np.searchsorted(thresholds(y), np.round(x, 14), side="right")


def carrier(h, area, bins=256, offset=32, zero_pad=1):
    """t=0,...,1 on an inclusive grid. DFT uses the first N points only.
    Optional frequency interpolation by zero padding, with unchanged units."""
    h = np.asarray(h, dtype=float)
    n = h.shape[-1] - 1
    if (n & (n - 1)) or n < 2 or offset + bins >= n / 2:
        raise ValueError("Need a power of two above twice the largest frequency.")
    f = offset + np.clip(h[..., :-1], 0, 1) * bins
    phi = np.zeros_like(f)
    np.cumsum((np.pi / n) * (f[..., 1:] + f[..., :-1]), axis=-1, out=phi[..., 1:])
    z = np.sqrt(np.maximum(0, np.asarray(area)[..., :-1])) * np.exp(1j * phi)
    fourier = np.fft.fft(z, n=n * zero_pad, axis=-1) / n
    lo = int(offset * zero_pad)
    return np.abs(fourier[..., lo : lo + bins * zero_pad + 1]) ** 2


def split_power(power, y):
    """Return power fractions and maximum per region. Midpoint ties go up."""
    x = np.linspace(0, 1, power.shape[-1])
    indices = np.searchsorted(np.round(x, 14), thresholds(y), side="left")
    # The Studio transform samples exact integer/bins ratios.
    if len(set(indices)) != 6 or indices[0] == 0 or indices[-1] >= power.shape[-1]:
        raise ValueError("Need finer heights")
    starts = np.r_[0, indices]
    m = np.add.reduceat(power, starts, axis=-1)
    mass = m.sum(axis=-1, keepdims=True)
    if (mass <= 0).any():
        raise ValueError("Silence has no spectrum to normalize")
    return m / mass, np.maximum.reduceat(power, starts, axis=-1)


def classify(power, y):
    share, maximum = split_power(power, y)
    region = maximum.argmax(axis=-1)
    tied = (maximum >= 0.99 * maximum.max(axis=-1, keepdims=True)).sum(axis=-1) > 1
    top = power.argmax(axis=-1) / (power.shape[-1] - 1)
    major = share.argmax(axis=-1)
    ok = (~tied) & (region == major) & (share.max(axis=-1) > 0.5)
    return dict(top=top, region=region, tied=tied, major=major, share=share, ok=ok)


def detail(power, y, h=None, area=None, target=None):
    power = np.asarray(power)
    x = np.arange(len(power)) / (len(power) - 1)
    r = classify(power, y)
    cdf = np.cumsum(power) / power.sum()
    q05, q95 = x[np.searchsorted(cdf, [0.05, 0.95])]
    maxpower = power.max()
    near = np.flatnonzero(power >= maxpower * 0.99)
    regions99 = np.unique(regions(x[near], y))
    maxpoints = (power >= np.r_[-np.inf, power[:-1]]) & (
        power >= np.r_[power[1:], -np.inf]
    )
    crests = x[maxpoints & (power >= 0.99 * maxpower)]
    out = {
        "peak": float(r["top"]),
        "region": int(r["region"]),
        "peaks99": crests.tolist(),
        "regions99": regions99.tolist(),
        "major": int(r["major"]),
        "share": r["share"].tolist(),
        "centroid": float(power @ x / power.sum()),
        "q05": float(q05),
        "q95": float(q95),
        "width90": float(q95 - q05),
    }
    if h is not None:
        h = np.asarray(h)
        w = np.asarray(area, dtype=float).copy()
        w[[0, -1]] *= 0.5
        dwell = np.bincount(regions(h, y), weights=w, minlength=7) / w.sum()
        out.update(
            lo=float(h.min()),
            hi=float(h.max()),
            span=float(np.ptp(h)),
            dwell=dwell.tolist(),
            captured=float(power.sum() / (w.sum() / (len(w) - 1))),
        )
    if target is not None:
        out["target"] = int(target)
        out["error"] = float(r["top"] - y[target])
        out["targetShare"] = float(r["share"][target])
        out["unique"] = bool(not r["tied"] and r["region"] == target)
        out["majority"] = bool(out["targetShare"] > 0.5)
        if h is not None:
            out["joint"] = bool(
                out["unique"] and out["majority"] and out["span"] < 1 - 1e-10
            )
            out["inside"] = bool((regions(h, y) == target).all())
    return out


def verify(power, ref):
    err = float(abs(power / power.max() - ref["power"]).max())
    energy = float(abs(power.sum() - ref["energy"]))
    if err > 1e-8 or energy > 1e-10:
        raise AssertionError((err, energy))
    return err, energy


def dump(name, out, folder=CACHE):
    def cleanup(o):
        if isinstance(o, np.ndarray):
            return o.tolist()
        if isinstance(o, np.generic):
            return o.item()
        raise ValueError(type(o))

    text = json.dumps(
        out, allow_nan=False, default=cleanup, ensure_ascii=False, separators=(",", ":")
    )
    (folder / name).write_text(text + "\n", encoding="utf8")
