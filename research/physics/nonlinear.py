"""Sensitivity to nonlinear microphone-to-contact transfer. No phoneme inputs."""

import numpy as np
from bridge import joined, score, grouped, SHARDS
from scoring import dump


def kernel_features(x, width, m=512):
    # Fixed random Fourier approximation of an RBF kernel for RMS difference
    # in dB across the forty bands. Same features before and after a split.
    rng = np.random.default_rng(512)
    freq = rng.normal(size=(x.shape[1], m)) / (width * np.sqrt(x.shape[1]))
    phase = rng.uniform(0, 2 * np.pi, size=m)
    z = np.cos(x @ freq + phase) * np.sqrt(2 / m)
    return np.column_stack([z, np.ones(len(x))])


def fold(z, y, ids, phones, omit):
    penalty = np.eye(z.shape[-1])
    penalty[-1, -1] = 0

    def equations(select):
        x = z[select]
        return x.T @ x, x.T @ y[select]

    keep = ~np.isin(phones, list(omit))
    gram, xy = equations(keep)
    people = np.unique(ids)
    pred = np.zeros_like(y)
    individual = []
    for person in people:
        test = ids == person
        g, h = equations(test & keep)
        coef = np.linalg.solve(gram - g + penalty, xy - h)
        pred[test] = z[test] @ coef
        mask = test & ~keep if omit else test
        individual.append(score(y[mask], pred[mask]))
    use = ~keep if omit else keep
    out = score(y[use], pred[use])
    out["improvement"] = sum((s["gain"] > 0).astype(int) for s in individual)
    out["n"] = int(use.sum())
    if not omit or "aum" in omit:
        out["predicted"] = grouped(pred, phones, ids)
    return out


def run():
    d = joined(SHARDS)
    results = {}
    for width in [10, 5, 20]:
        for j, timing in enumerate(["pooled", "phone"]):
            x = d["air"][:, j]
            z = kernel_features(x, width)
            y = d["contact"][:, j].reshape(len(x), -1).astype(float)
            for omit in ["", "aum", "lvʁjʃ"]:
                key = f"{width}/{timing}/{omit or 'all'}"
                r = fold(z, y, d["speaker"], d["phoneme"], omit)
                results[key] = r
                print(
                    key,
                    "rho",
                    np.round(r["rho"][:2], 2),
                    "gain",
                    np.round(r["gain"][:2], 2),
                    flush=True,
                )
    dump("nonlinear.json", results)


if __name__ == "__main__":
    run()
