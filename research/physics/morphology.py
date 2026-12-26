"""Do the location and severity of one constriction suffice? Dresden shape ablations."""

import numpy as np
from scipy.spatial.distance import pdist
from scipy.stats import spearmanr
from bench import shapes, db, compare, summary
from reduced import response
from scoring import CACHE, dump


def flatten(dx, areas, keep):
    r = areas.copy()
    removed = np.ones(len(r), dtype=bool)
    removed[keep] = False
    r[removed] = np.average(areas[removed], weights=dx[removed])
    np.testing.assert_allclose(dx @ areas, dx @ r, rtol=1e-12)
    return r


def test(n, names, observations):
    keys = ["all", "uniform", "one", "oral", "five", "reverse", "noLoss", "noLoad"]
    predict = {k: [] for k in keys}
    features = []
    for name in names:
        with np.load(CACHE / "reduced-v1" / (name + ".npz")) as z:
            dx, A, W, lip = [
                z[k]
                for k in ("length" + str(n), "area" + str(n), "wall" + str(n), "lip")
            ]
        x = (np.cumsum(dx) - dx / 2) / dx.sum()
        nearest = int(np.argmin(A))
        # A separate analysis ignores the rear 40%, which can include the glottis.
        front = np.flatnonzero(x >= 0.4)
        oral = int(front[np.argmin(A[front])])
        radius = max(1, int(np.rint(n / 16)))
        keep = np.flatnonzero(abs(np.arange(n) - oral) <= radius)
        r = dx @ A / (dx @ A[::-1])
        for key, a in [
            ("all", A),
            ("uniform", flatten(dx, A, [])),
            ("one", flatten(dx, A, [nearest])),
            ("oral", flatten(dx, A, [oral])),
            ("five", flatten(dx, A, keep)),
            ("reverse", A[::-1] * r),
            ("noLoss", A),
            ("noLoad", A),
        ]:
            predict[key].append(
                response(dx, a, W, lip, loss=key != "noLoss", radiate=key != "noLoad")
            )
        features.append((x[oral], A[oral] * 1e4, dx.sum() * 100))
    values = {}
    for k, p in predict.items():
        rows = compare(names, observations, np.array(p))
        s = summary(rows)
        values[k] = dict(
            median=s["all"]["rmse"],
            correct=s["all"]["first"],
            bySpeaker=[s[name]["first"] for name in ["s1", "s2"]],
        )
    features = np.array(features)
    reps = []
    for i in [0, 22]:
        ips = range(i + 8, i + 14)
        z = features[ips]
        obs = db(observations[ips])
        d = pdist(obs) / np.sqrt(obs.shape[1])
        rho = float(spearmanr(pdist(z[:, :1]), d).statistic)
        a, b = np.triu_indices(len(z), 1)
        k = np.argmin(abs(z[a, 0] - z[b, 0]))
        reps.append(
            dict(
                rho=rho,
                names=[names[j] for j in ips],
                features=z,
                closest=[names[ips[a[k]]], names[ips[b[k]]]],
                minimalGap=abs(z[a[k], 0] - z[b[k], 0]),
                atMinimum=d[k],
                medianDistance=np.median(d),
            )
        )
    print(
        n,
        {k: (round(v["median"], 2), v["correct"]) for k, v in values.items()},
        flush=True,
    )
    print(
        [
            (
                round(z["rho"], 3),
                z["closest"],
                round(z["minimalGap"], 4),
                round(z["atMinimum"], 2),
            )
            for z in reps
        ]
    )
    return dict(results=values, consonants=reps)


if __name__ == "__main__":
    names, obs, _ = shapes()
    dump("morphology.json", {n: test(n, names, obs) for n in (16, 32, 64)})
