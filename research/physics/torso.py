"""Published-summary controls on spatial ratios during phonation. See TORSO.md.

No acoustic source data required. Values are dimensionless power ratios or dB
differences. No calibration to the body guide and no generated audio.
"""

from itertools import product
import numpy as np

from scoring import dump


# Wodicka & Shannon 1990, PMID 2077010. Rows upper/lower posterior chest.
# Columns peak Hz, Q, 300-600 Hz slope in dB per octave.
MEANS = np.array([[143, 2.0, -10], [129, 2.2, -17]])
SDS = np.array([[13, 0.2, 4], [6, 0.4, 5]])
DELAYS_MS = [0.9, 4.1]  # Wodicka et al. 1992, PMID 1452171.
# Omkar chant group means, Tables 2 and 3, DOI 10.7860/JCDR/2025/77365.21111.
PITCH_PAIRS = {
    "menBefore": (138.65, 138.40),
    "menAfter": (129.23, 131.13),
    "womenBefore": (223.06, 223.40),
    "womenAfter": (216.58, 216.22),
}
SLOPES = np.array([0, 6, 12, 18])


def resonance(f, center, q):
    """Squared response of a damped velocity resonance, normalized at the peak."""
    return 1 / (1 + (q * (f / center - center / f)) ** 2)


def response(f, settings, use_rolloff):
    """Power, shape (settings, site, frequencies), on the measured band only."""
    f = np.atleast_1d(np.asarray(f, dtype=float))
    if f.ndim != 1 or not ((f >= 100) & (f <= 600)).all():
        raise ValueError("Frequency outside the torso study")
    center, q, slope = (settings[:, :, i, None] for i in range(3))
    p = resonance(f, center, q)
    if use_rolloff:
        above = resonance(300, center, q) * 10 ** (slope * np.log2(f / 300) / 10)
        p = np.where(f <= 300, p, above)
    return p


def contrast(power):
    return 10 * np.log10(power[:, 0] / power[:, 1])


def harmonic(fundamental, settings, use_rolloff=True):
    """Columns are independent harmonic power slopes. No phase or cross-terms."""
    if not 100 <= fundamental <= 300:
        raise ValueError("Use fundamentals between 100 and 300 Hz")
    k = np.arange(1, int(np.floor(600 / fundamental)) + 1)
    weights = 10.0 ** (-np.log2(k[:, None]) * SLOPES / 10)
    return contrast(response(k * fundamental, settings, use_rolloff) @ weights)


def summary(x):
    """First row references reported means. Ranges are deliberately conservative."""
    return dict(nominal=x[0], minimum=x.min(axis=0), maximum=x.max(axis=0))


def change(a, b, settings):
    single = contrast(response([a, b], settings, False))
    return dict(
        hz=[a, b],
        harmonics=[int(600 // a), int(600 // b)],
        singleDb=summary(single[:, 1] - single[:, 0]),
        harmonicDb=summary(harmonic(b, settings) - harmonic(a, settings)),
        simpleHarmonicDb=summary(
            harmonic(b, settings, False) - harmonic(a, settings, False)
        ),
    )


def facial_comparison():
    # Within-cell differences of published mean velocity levels in dB.
    # Kitamura & Ohtani (2015), Table 3, PF2 through PF4. Rows are singers.
    # No individual recordings or raw observations are used.
    diff = np.array([[-0.1, 6.2, 3.9], [1.4, 3.3, -0.4], [9.8, -2.5, 0.7]])
    complete = np.ones(diff.shape, bool)
    complete[:2, 0] = False  # One /i/ repetition missing in each of these cells.
    result = {}
    for key, mask in [("available", np.ones_like(complete)), ("complete", complete)]:
        values = diff[mask]
        # Equal participant weight even after removing incomplete cells.
        by_person = np.array([v[m].mean() for v, m in zip(diff, mask)])
        result[key] = dict(
            n=len(values),
            positive=(values > 0).sum(),
            minimum=values.min(),
            maximum=values.max(),
            median=np.median(values),
            equalPersonMean=by_person.mean(),
            positivePeople=(by_person > 0).sum(),
        )
    return result


def check(settings):
    for frequency in [99.99, 600.01]:
        try:
            response(frequency, settings, False)
        except ValueError:
            pass
        else:
            raise AssertionError("Must reject an extrapolated measurement")
    peak, q = settings[:, :, 0], settings[:, :, 1]
    width = peak / q
    lo = (np.sqrt(width**2 + 4 * peak**2) - width) / 2
    hi = lo + width
    for f in (lo, hi):
        np.testing.assert_allclose(resonance(f, peak, q), 0.5, atol=1e-12)
    np.testing.assert_allclose(resonance(peak, peak, q), 1)
    # Unknown fixed gains cancel from changes of the ratio.
    p = response([129, 143], settings, True)
    observed = np.diff(contrast(p), axis=1)
    scaled = np.diff(contrast(p * np.array([0.1, 7])[None, :, None]), axis=1)
    np.testing.assert_allclose(scaled, observed, atol=1e-12)
    # At one frequency, even unequal source levels cannot change the ratio.
    x = response(140, settings, True)
    error = np.abs(np.diff(contrast(x * np.array([1.0, 0.002, 35.0])), axis=1)).max()
    assert error < 1e-12
    return dict(halfPowerHz=np.stack([lo[0], hi[0]], axis=-1), matchedErrorDb=error)


def main():
    # A Cartesian stress test. The joint probability of these values is unknown.
    z = np.array(list(product([0, -1, 1], repeat=6))).reshape(-1, 2, 3)
    settings = MEANS + z * SDS
    tests = check(settings)
    roll = response([300, 600], settings, False)
    predicted = 10 * np.log10(roll[:, :, 1] / roll[:, :, 0])
    corrected = response([300, 600], settings, True)
    slopes = 10 * np.log10(corrected[:, :, 1] / corrected[:, :, 0])
    np.testing.assert_allclose(slopes, settings[:, :, 2], atol=1e-12)
    # Only the difference of the reported trends is measured here.
    delta = MEANS[0] - MEANS[1]
    sd_limits = np.stack([np.abs(SDS[0] - SDS[1]), SDS[0] + SDS[1]], axis=-1)
    f = np.arange(100, 301)
    line = contrast(response(f, settings[:1], False))[0]
    line -= line[0]
    same_pitch = {}
    for a in [129, 143, 220]:
        multiple = harmonic(a, settings)
        same_pitch[str(a)] = summary(multiple[:, -1] - multiple[:, 0])
    out = dict(
        columns=["peakHz", "Q", "upperOctaveDb"],
        sites=["upper", "lower"],
        observed=dict(
            mean=MEANS,
            sd=SDS,
            meanDifference=delta,
            pairedSdLimits=sd_limits,
            phaseDelayMs=DELAYS_MS,
            nominalPhaseSeconds=3,
            delayOverThreeSeconds=np.array(DELAYS_MS) / 3000,
        ),
        stressSettings=len(settings),
        checks=tests,
        predictedRolloffDb=summary(predicted),
        predictionMinusObservedDb=predicted[0] - MEANS[:, 2],
        pitchCurve=dict(
            hz=f,
            contrastChangeFrom100Db=line,
            minAtHz=f[line.argmin()],
            maxAtHz=f[line.argmax()],
            rangeDb=np.ptp(line),
        ),
        harmonicDeclineDbPerOctave=SLOPES,
        betweenPeakProbes=change(129, 143, settings),
        pitchInputs={
            key: change(a, b, settings) for key, (a, b) in PITCH_PAIRS.items()
        },
        decline18Minus0AtFixedPitchDb=same_pitch,
        japaneseForeheadIminusA=facial_comparison(),
    )
    dump("torso.json", out)
    print(
        "Single resonance roll-off",
        np.round(predicted[0], 3),
        "versus",
        MEANS[:, 2],
        "dB/octave",
    )
    print("129 to 143 Hz", out["betweenPeakProbes"]["singleDb"])
    print(
        "Pitch-only probes",
        {
            key: round(float(r["singleDb"]["nominal"]), 4)
            for key, r in out["pitchInputs"].items()
        },
    )
    return out


if __name__ == "__main__":
    main()
