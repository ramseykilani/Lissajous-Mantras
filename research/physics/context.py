"""Do individual frames carry information beyond spelling context?

The class labels are used to *evaluate* predictions and to train prototypes
on independent text groups. Predictions are made event by event. Test labels
are never used to preprocess inputs or choose the training observations.
"""

import numpy as np
from sanskrit_stats import read, filters, FIVE, SIX, MODES, TIMES, centers, predict
from scoring import dump

CODES = {"prior": 6, "following": 34, "boundary": 2, "ending": 2}


def inputs(data, classes, mask):
    keep = mask & np.isin(data["letter"], list(classes))
    label = np.array([classes.index(k) for k in data["letter"][keep]], int)
    part = data["group"][keep]
    out = {"spectrum": data["features"][keep]}
    for col, n in CODES.items():
        h = data[col][keep]
        if col == "ending":
            h = h == "ं"
        out[col] = np.eye(n)[h.astype(int)][:, None, :]
    out["context"] = np.concatenate([out[c] for c in CODES], axis=-1)
    return out, label, part


def train_means(x, y, groups, k):
    # Each (text, class) has the same training weight. No aggregation at test.
    grid = np.column_stack([groups, y])
    pair, i, n = np.unique(grid, axis=0, return_inverse=True, return_counts=True)
    xbar = np.zeros((len(pair), *x.shape[1:]))
    np.add.at(xbar, i, x)
    return centers(xbar / n[:, None, None], pair[:, 1], k)


def balanced(hit, labels, groups, k):
    out = []
    for i in range(k):
        mask = labels == i
        if not mask.any():
            return None
        g, index, n = np.unique(groups[mask], return_inverse=True, return_counts=True)
        counts = np.zeros((len(g), hit.shape[1]))
        np.add.at(counts, index, hit[mask])
        out.append((counts / n[:, None]).mean(axis=0))
    return np.mean(out, axis=0)


def measure(train, test, k):
    external = test is not None
    t, y, g = train
    z, q, h = train if not external else test
    results = {}
    for which, x in z.items():
        outcomes = np.zeros((len(q), x.shape[1]), bool)
        for fold in [-1] if external else range(5):
            learn = ~np.isin(g, h) if external else g % 5 != fold
            probe = np.full(len(h), True) if external else h % 5 == fold
            if not probe.any():
                continue
            means = train_means(t[which][learn], y[learn], g[learn], k)
            if means is None:
                return None
            outcomes[probe] = predict(x[probe], means) == q[probe, None]
        results[which] = balanced(outcomes, q, h, k)
    return dict(
        tokens=np.bincount(q, minlength=k),
        texts=len(np.unique(h)),
        shared=len(np.intersect1d(g, h)) if external else 0,
        score=results,
    )


def main():
    out = dict(times=TIMES)
    for key in MODES:
        train, _ = read(key, range(5))
        test, _ = read(key, [5])
        out[key] = {}
        for classes in [FIVE, *SIX]:
            out[key][classes] = {}
            for subset in [
                "primary",
                "noAgreementFilter",
                "wordEnd",
                "internal",
                "explicit",
                "dot",
            ]:
                a, b = [
                    inputs(d, classes, filters(d, key)[subset]) for d in [train, test]
                ]
                res = measure(a, None, len(classes))
                transfer = measure(a, b, len(classes))
                out[key][classes][subset] = dict(scholar=res, inTheWild=transfer)
                if classes == FIVE and subset == "primary":
                    for name, r in [("scholar", res), ("other", transfer)]:
                        if not r or r["score"]["spectrum"] is None:
                            continue
                        print(
                            key,
                            name,
                            r["texts"],
                            np.round(r["score"]["spectrum"], 3),
                            {
                                k: round(float(v[0]), 3)
                                for k, v in r["score"].items()
                                if k != "spectrum"
                            },
                        )
    dump("context.json", out)


if __name__ == "__main__":
    main()
