"""Use only A U M to define position. Consonants and body regions are held out.

Nearest Euclidean projection onto a line, or two connected segments. Per-speaker
training uses independent repetitions. No interoceptive labels are available.
"""

from itertools import product
import numpy as np
from scoring import dump, inputs, guides, classify, carrier
from wall_stats import data, calibrate, reslice, NAMES, panels, rank
from replication import VALIDATION
from replica_stats import combine

T = np.linspace(0, 1, 1025)
MAPS = ["chord", "legs", "arc"]
VIEWS = ["six", "three", "tongue"]


def project(x, abc, scale):
    a, u, m = abc / scale
    x = x / scale

    def foot(l, r):
        e = r - l
        if np.linalg.norm(e) < 1e-10:
            raise ValueError("Coincident reference points")
        f = np.clip(np.sum((x - l) * e, axis=-1) / np.sum(e * e), 0, 1)
        d = np.sum((x - l - f[..., None] * e) ** 2, axis=-1)
        return f, d

    h, dc = foot(a, m)
    l, dl = foot(a, u)
    r, dr = foot(u, m)

    def bent(q):
        return np.where(dl <= dr, q * l, q + (1 - q) * r)

    frac = np.linalg.norm(u - a) / (np.linalg.norm(u - a) + np.linalg.norm(m - u))
    return 0.025 + 0.95 * np.stack([h, bent(0.5), bent(frac)], axis=-1)


def transform(x, which):
    # Divide each 2-D gap by the same observed wall length.
    z = x[..., 0, :] / x[..., 3, :]
    if which == "tongue":
        return z[..., 2:]
    if which == "three":
        return np.stack([z[..., 0], z[..., 2], z[..., 3:5].min(axis=-1)], axis=-1)
    return z


def sequence(d, view, standard):
    x = transform(d["x"], view)
    previous = transform(d["previous"], view)
    reference = ~np.isin(d["phone"], NAMES)
    assigned = []
    anchors = []
    for sid in np.unique(d["speaker"]):
        for rep in [1, 2]:
            same = d["speaker"] == sid
            train = same & (d["repeat"] != rep) & reference
            test = same & (d["repeat"] == rep)
            if not test.any():
                continue

            def targets(group):
                a = []
                for v in ["AA", "UW"]:
                    mask = group & (d["vowel"] == v) & (d["phone"] != "M")
                    if not mask.any():
                        return None
                    a.append(x[mask][:, [0, 8], :].reshape(-1, x.shape[-1]))
                mask = group & (d["phone"] == "M")
                if not mask.any():
                    return None
                return a + [x[mask, 3]]

            ref = targets(train)
            held = targets(test & reference)
            if ref is None or held is None:
                continue
            abc = np.array([np.median(v, axis=0) for v in ref])
            scale = (
                np.maximum(np.std(np.concatenate(ref), axis=0), 1e-8) if standard else 1
            )
            xyz = project(np.concatenate([x, previous], axis=1), abc, scale)
            anchors.append(
                (
                    sid,
                    np.stack([np.median(project(v, abc, scale), axis=0) for v in held]),
                )
            )
            for vowel in ["AA", "IY", "UW"]:
                match = test & (d["vowel"] == vowel)
                nas = np.flatnonzero(match & (d["phone"] == "M"))
                if len(nas) != 1:
                    continue
                j = nas[0]
                # Measure the onset gesture and the following vowel within the
                # very same VCV. Join a separate VMV by averaging V midpoints.
                for i in np.flatnonzero(match & ~reference):
                    v1, dc, dv = d["durations"][i]
                    da, dm, _ = d["durations"][j]
                    cwin = xyz[i, 1:6]
                    rel = xyz[i, [3, 4, 5, 6, 7, 8]]
                    vm = xyz[j, [0, 11, 12, 13, 1, 2, 3]]
                    hinge = (rel[-1] + vm[0]) / 2
                    full = np.concatenate([rel[:-1], hinge[None], vm[1:]])
                    t1 = np.array([0, 0.15, 0.25, 0.35, 0.5])
                    t2 = np.array(
                        [
                            0,
                            0.1 * dc,
                            0.25 * dc,
                            0.5 * dc,
                            0.5 * dc + 0.25 * dv,
                            0.5 * (dc + dv),
                        ]
                    )
                    t3 = np.r_[
                        t2,
                        t2[-1]
                        + np.array(
                            [
                                0.25 * da,
                                0.4 * da,
                                0.5 * da,
                                0.5 * da + 0.25 * dm,
                                0.5 * da + 0.4 * dm,
                                0.5 * (da + dm),
                            ]
                        ),
                    ]
                    assigned.append(
                        (
                            sid,
                            rep,
                            vowel,
                            d["phone"][i],
                            xyz[i, 3],
                            cwin,
                            rel,
                            full,
                            t1 / t1[-1],
                            t2 / t2[-1],
                            t3 / t3[-1],
                        )
                    )
    if not assigned:
        raise ValueError("No supported VCVs")
    ids, z = zip(*anchors)
    obs = np.array(
        [np.mean([q for p, q in anchors if p == k], axis=0) for k in sorted(set(ids))]
    )
    return dict(
        zip(
            [
                "speaker",
                "rep",
                "vowel",
                "phone",
                "center",
                "consonant",
                "release",
                "joined",
                "tC",
                "tR",
                "tJ",
            ],
            map(np.array, zip(*assigned)),
        )
    ), obs


def smooth(knots, positions, t=T):
    assert np.all(np.diff(knots, axis=-1) > 0)
    ix = (t[None, :, None] >= knots[:, None, :]).sum(axis=2) - 1
    ix = np.clip(ix, 0, knots.shape[1] - 2)
    row = np.arange(len(knots))[:, None]
    u = (t - knots[row, ix]) / (knots[row, ix + 1] - knots[row, ix])
    h = positions[row, ix]
    return h + (positions[row, ix + 1] - h) * (0.5 - 0.5 * np.cos(np.pi * u))


def predict_paths(d, stage, k):
    """No target sound or guide is used to turn observations into signals."""
    x = d[stage][..., k]
    tm = d[{"consonant": "tC", "release": "tR", "joined": "tJ"}[stage]]
    h = smooth(tm, x)
    w = np.sin(np.pi * T) ** 2 * 2 * np.sqrt(np.maximum(h * (1 - h), 0))
    return carrier(h, w), np.ptp(x, axis=1), np.quantile(h, [0.05, 0.95], axis=1)


def score_paths(d, power, span, guide, mask):
    by = panels(d, np.stack([span], axis=1), NAMES, mask)
    # Mean within speaker and probe, then equal weight for each speaker.
    pool = []
    for s in np.unique(d["speaker"]):
        rows = [mask & (d["speaker"] == s) & (d["phone"] == k) for k in NAMES]
        if not all(q.any() for q in rows):
            continue
        pool.append([np.mean(power[q], axis=0) for q in rows])
    if not pool:
        return {"n": 0}
    p = np.array(pool)
    r = classify(p, guide)
    hit = r["ok"] & (r["region"] == np.arange(6))
    scores = classify(p.mean(axis=0), guide)
    q = scores["share"][np.arange(6), np.arange(6)]
    return dict(
        n=len(p),
        medianSpan=np.median(by[:, :, 0], axis=0),
        peak=scores["top"],
        fraction=q,
        aggregate=scores["ok"] & (scores["region"] == np.arange(6)),
        individual=hit.sum(axis=0),
        five=hit[:, :5].all(axis=1).sum(),
        six=hit.all(axis=1).sum(),
        histogram=np.bincount(hit.sum(axis=1), minlength=7),
    )


def speakers():
    rows = [r for r in data() if len(r["times"])]
    lags, _ = calibrate(rows)
    body = guides(inputs())["studio"]
    out = {}
    for clock in ["recorded", "calibrated"]:
        d = reslice(rows, lags, clock)
        for view, std in product(VIEWS, [False, True]):
            key = f"{clock}-{view}-{'scaled' if std else 'units'}"
            z, held = sequence(d, view, std)
            result = dict(anchors=rank(held), positions={}, motions={})
            for name in ["all", "AA", "IY", "UW"]:
                keep = (
                    np.ones(len(z["phone"]), bool)
                    if name == "all"
                    else z["vowel"] == name
                )
                pos = panels(z, z["center"], NAMES, keep)
                result["positions"][name] = rank(pos)
            for stage in ["consonant", "release", "joined"]:
                result["motions"][stage] = {}
                for k, model in enumerate(MAPS):
                    p, span, _ = predict_paths(z, stage, k)
                    scores = {}
                    for label in ["all", "AA", "IY", "UW"]:
                        keep = (
                            np.ones(len(span), bool)
                            if label == "all"
                            else z["vowel"] == label
                        )
                        scores[label] = score_paths(z, p, span, body, keep)
                    result["motions"][stage][model] = scores
            out[key] = result
            print(
                key,
                held.shape[0],
                result["anchors"]["ordered"],
                "mean",
                np.round(result["positions"]["all"]["mean"][:, 1], 2),
                flush=True,
            )
    return out


def sensors():
    # Separate validation partitions. Restrict prototypes to independently observed
    # A U M measurements. French comparisons do not include Sanskrit H.
    sets = [combine(VALIDATION[:3]), combine(VALIDATION[3:])]
    obs = list("aumlvʁjʃ")
    out = {}
    for view, j, std in product(
        ["acoustic", "sensors", "broad", "forehead"], [0, 1], [False, True]
    ):
        key = f"{view}-{'phone' if j else 'pooled'}-{'scaled' if std else 'units'}"
        runs = []
        for sid in sorted(set(sets[0]["speaker"]) & set(sets[1]["speaker"])):

            def group(d):
                z = d["ratio"][:, j]
                if view == "acoustic":
                    z = d["predictors"][:, j]
                if view == "broad":
                    z = z[:, :2]
                if view == "forehead":
                    z = z[:, :1]
                return [z[(d["phone"] == c) & (d["speaker"] == sid)] for c in obs]

            x, y = map(group, sets)
            if min(len(p) for p in [*x, *y]) < 3:
                continue
            person = []
            for train, test in [(x, y), (y, x)]:
                pts = np.concatenate(train[:3])
                ref = np.stack([np.median(p, axis=0) for p in train[:3]])
                scale = np.maximum(pts.std(axis=0), 1e-8) if std else 1
                person.append([np.median(project(q, ref, scale), axis=0) for q in test])
            runs.append(np.mean(person, axis=0))
        if not runs:
            continue
        z = np.stack(runs)
        out[key] = dict(
            anchors=rank(z[:, :3]), comparison=rank(z[:, 3:]), lvj=rank(z[:, [3, 4, 6]])
        )
    return out


def check():
    pts = np.array([[0, 0], [3, 0], [3, 4]], float)
    np.testing.assert_allclose(
        (project(pts, pts, 1) - 0.025) / 0.95,
        [[0, 0, 0], [0.36, 0.5, 3 / 7], [1, 1, 1]],
        atol=1e-10,
    )
    z = np.array([[0.08, 0.30, 0.92]])
    x = np.array([[0, 0.5, 1]])
    np.testing.assert_allclose(smooth(x, z)[0, ::512], z[0])


def run():
    check()
    mri = speakers()
    for episode in ["consonant", "release", "joined"]:
        all_obs = [
            r
            for v in mri.values()
            for f in v["motions"][episode].values()
            for r in f.values()
            if r["n"]
        ]
        n = np.array([sum(r["aggregate"]) for r in all_obs])
        print(
            episode,
            len(n),
            "aggregated hits",
            np.bincount(n, minlength=7),
            "maximum individually",
            max(np.flatnonzero(q["histogram"])[-1] for q in all_obs),
        )
    French = sensors()
    for k in ["acoustic-phone-units", "sensors-phone-units", "broad-phone-units"]:
        print(
            k, French[k]["anchors"]["ordered"], French[k]["comparison"]["mean"].round(2)
        )
    dump("anchors.json", dict(mri=mri, sensors=French, maps=MAPS))


if __name__ == "__main__":
    run()
