"""Can an airborne microphone predict simultaneous, relative vibration measurements?"""

import numpy as np
from scoring import dump
from contacts import FOLDER, SHARDS
from contact_stats import load, medians
from acoustic import MEL


def joined(ids):
    data = load(ids)
    data["air"] = np.concatenate(
        [np.load(FOLDER / f"mic-{i:02}.npz")["features"] for i in ids]
    )
    # (event, alignment, band, sensor)
    data["contact"] = data["ratio"][:, [0, 4], 0]
    return data


def fit(x, y):
    """Linear ridge penalty 1 for centered standardized predictors."""
    loc = x.mean(axis=0)
    scale = x.std(axis=0)
    z = (x - loc) / np.maximum(scale, 1e-6)
    base = y.mean(axis=0)
    w = np.linalg.solve(z.T @ z + np.eye(z.shape[1]), z.T @ (y - base))
    w = w / np.maximum(scale[:, None], 1e-6)
    return np.vstack([w, base - loc @ w])


def predict(w, x):
    return x @ w[:-1] + w[-1]


def score(a, b):
    norm = ((a - a.mean(axis=0)) ** 2).sum(axis=0)
    norm2 = ((b - b.mean(axis=0)) ** 2).sum(axis=0)
    rho = ((a - a.mean(axis=0)) * (b - b.mean(axis=0))).sum(axis=0) / np.sqrt(
        norm * norm2
    )
    err = np.sqrt(((a - b) ** 2).mean(axis=0))
    zero = np.sqrt((a**2).mean(axis=0))
    return dict(rho=rho, rmse=err, zero=zero, gain=1 - (err / zero) ** 2)


def grouped(y, phones, subjects):
    aum, count = medians(dict(ratio=y, phoneme=phones, speaker=subjects), "aum")
    mean = np.mean(aum, axis=0)
    return dict(
        speakers=len(aum),
        means=mean,
        ordered=np.all(np.diff(aum, axis=1) > 0, axis=1).sum(axis=0),
    )


def evaluate(data, j, omit=""):
    x = data["air"][:, j].astype(float)
    y = data["contact"][:, j].reshape(len(x), -1).astype(float)
    speakers = data["speaker"]
    phones = data["phoneme"]
    pred = np.zeros_like(y)
    excluded = np.isin(phones, list(omit))
    by = []
    for person in np.unique(speakers):
        test = speakers == person
        train = ~(test | excluded)
        b = fit(x[train], y[train])
        pred[test] = predict(b, x[test])
        measure = test & excluded if omit else test
        by.append(score(y[measure], pred[measure]))
    use = excluded if omit else np.ones(len(x), dtype=bool)
    all_scores = score(y[use], pred[use])
    all_scores.update(
        n=use.sum(),
        individualMedian={m: np.median([v[m] for v in by], axis=0) for m in by[0]},
        improvement=sum((v["gain"] > 0).astype(int) for v in by),
    )
    if not omit or "aum" in omit:
        all_scores["measured"] = grouped(y, phones, speakers)
        all_scores["predicted"] = grouped(pred, phones, speakers)
    return all_scores, fit(x[~excluded], y[~excluded])


def run(ids=SHARDS):
    d = joined(ids)
    out = {
        "speakers": len(set(d["speaker"])),
        "events": len(d["air"]),
        "columns": [
            "broad forehead",
            "broad temple",
            "low forehead",
            "low temple",
            "upper forehead",
            "upper temple",
        ],
    }
    full = []
    for j, timing in enumerate(["pooled", "phone"]):
        out[timing] = {}
        for exclude in ["", "aum", "lvʁjʃ"]:
            r, w = evaluate(d, j, exclude)
            out[timing][exclude or "all"] = r
            if not exclude:
                full.append(w)
            print(
                timing,
                exclude or "all",
                "correlation",
                np.round(r["rho"], 3),
                "gain",
                np.round(r["gain"], 3),
                "speakers",
                r["improvement"],
                flush=True,
            )
            if "predicted" in r:
                print(
                    "predicted A U M grouped",
                    np.round(r["predicted"]["means"][:, :2].T, 2),
                )
    if ids == SHARDS:
        # Compact coefficients enable rechecking transfer without repeating inference.
        out["regression"] = np.stack(full)
        out["melFrequencies"] = MEL
        dump("bridge.json", out)
    return out


if __name__ == "__main__":
    run()
