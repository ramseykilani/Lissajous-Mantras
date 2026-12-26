"""Independent invariants. No network, Git, recordings or local caches required."""

from fractions import Fraction
import itertools
import json
from pathlib import Path
import unittest

import numpy as np
from scipy.stats import wasserstein_distance
from graded import metrics
from limits import capacity, ordered_limit
from om import coordinates
from persistence import extremum
from prefix import forward, masks, waveform
from scoring import carrier, classify, regions, split_power
from sweeps import motion, render

MARKS = np.array([0, 0.18, 0.32, 0.54, 0.70, 0.875, 1])
ROOT = Path(__file__).resolve().parents[1]


class Spectrum(unittest.TestCase):
    def test_exact_integer_carrier(self):
        # A constant trajectory in one channel is a complex monochromatic signal.
        h = np.full(1025, 0.25)
        p = carrier(h, np.ones_like(h))
        self.assertEqual(np.argmax(p), 64)
        self.assertAlmostEqual(p.sum(), 1, 12)
        self.assertAlmostEqual(p[64], 1, 12)
        for pad in (2, 4, 16):
            fine = carrier(h, np.ones_like(h), zero_pad=pad)
            np.testing.assert_allclose(fine[::pad], p, atol=1e-13)

    def test_silence_has_no_hit(self):
        h = np.linspace(0, 1, 1025)
        p = carrier(h, np.zeros_like(h))
        self.assertEqual(float(p.max()), 0.0)
        with self.assertRaises(ValueError):
            classify(p, MARKS)
        for n in (1000, 512):
            with self.assertRaises(ValueError):
                carrier(h[: n + 1], h[: n + 1])

    def test_independent_oblique_dft(self):
        n = 1024
        h, w = coordinates(0.137, 0.923, n)
        z = waveform(h, w, 256)
        k = np.array([32, 48, 72, 160, 224, 259, 288])
        direct = np.exp(-2j * np.pi * np.outer(k, np.arange(n)) / n) @ z / n
        np.testing.assert_allclose(abs(direct) ** 2, carrier(h, w)[k - 32], atol=2e-13)
        self.assertAlmostEqual(
            float(abs(forward(z) @ forward(z).conj())), float(w.sum()), 10
        )
        # Continuous integral instead of the trapezoid rule for phase.
        t = np.arange(n) / n
        phi = 2 * np.pi * (32 + 256 * 0.53) * t - 256 * (0.923 - 0.137) * np.sin(
            np.pi * t
        )
        self.assertLess(np.max(np.abs(z - np.sqrt(w[:-1]) * np.exp(1j * phi))), 0.00017)

    def test_uniform_area_and_mirror(self):
        for a, b in [(0, 1), (0.16, 0.92), (0.29, 0.74)]:
            h, w = coordinates(a, b, 4096)
            ix = np.arange(4097) >= 4096 * 2 / 3
            self.assertTrue(np.all(np.diff(h) > 0))
            self.assertAlmostEqual(np.average(h, weights=w), (a + b) / 2, 12)
            self.assertAlmostEqual(np.average(h[ix], weights=w[ix]), (a + 7 * b) / 8, 3)
        for bins in [128, 256, 384]:
            h, w = coordinates(0.04, 0.96)
            p = carrier(h, w, bins, zero_pad=4)
            np.testing.assert_allclose(p, p[::-1], rtol=0, atol=1e-12)
            self.assertTrue(classify(p, MARKS)["tied"])

    def test_terminal_fraction(self):
        # Independent 1/4000 arithmetic and a separate quadrature check.
        n = 12288
        visits = passes = 0
        for low in range(9):
            for high in range(94, 101):
                h, w = coordinates(low / 100, high / 100, n)
                w[: 2 * n // 3] = 0
                w[2 * n // 3] /= 2
                q = np.average((h >= 0.7875) & (h < 0.9375), weights=w)
                self.assertAlmostEqual(q, 60 / (high - low), 3)
                self.assertAlmostEqual(
                    np.average(h, weights=w), (low + 7 * high) / 800, 7
                )
                visits += 1
                p = classify(
                    carrier(h[::12], np.where(np.arange(1025) * 3 >= 2048, w[::12], 0)),
                    MARKS,
                )
                self.assertGreater(p["share"][5], 0.5)
                passes += bool(p["ok"] and p["region"] == 5)
        self.assertEqual((visits, passes), (63, 42))


class Scoring(unittest.TestCase):
    def test_every_rational_bin(self):
        rulers = [
            list(map(lambda x: Fraction(str(x)), MARKS)),
            [Fraction(i, 6) for i in range(7)],
            [Fraction(2 * i + 1, 14) for i in range(7)],
        ]
        for markers in rulers:
            edges = [(a + b) / 2 for a, b in zip(markers, markers[1:])]
            y = np.array(markers, float)
            np.testing.assert_array_equal(
                regions(np.array(edges, float), y), np.arange(1, 7)
            )
            for bins in [128, 256, 384]:
                exact = np.array(
                    [
                        sum(Fraction(i, bins) >= e for e in edges)
                        for i in range(bins + 1)
                    ]
                )
                share, peak = split_power(np.eye(bins + 1), y)
                np.testing.assert_array_equal(share.argmax(axis=-1), exact)
                np.testing.assert_array_equal(share, peak)
                for grid in [np.linspace(0, 1, bins + 1), np.arange(bins + 1) / bins]:
                    np.testing.assert_array_equal(regions(grid, y), exact)

    def test_competition(self):
        p = np.zeros(257)
        p[0] = 1
        p[200] = 0.99
        self.assertFalse(classify(p, MARKS)["ok"])
        p[200] = 0.989
        self.assertTrue(classify(p, MARKS)["ok"])
        p[200] = 1
        self.assertTrue(classify(p, MARKS)["tied"])

    def test_ordered_limit_against_all_cuts(self):
        rng = np.random.default_rng(942)
        data = rng.integers(1, 14, size=(260, 3, 10))
        data[0] = np.eye(3, 10) * 10 + 1
        q = data / data.sum(axis=-1, keepdims=True)
        best = np.zeros(len(data))
        peakbest = np.zeros(len(data))
        for i, j in itertools.combinations(range(1, 10), 2):
            m = np.zeros((3, 10), bool)
            m[0, :i] = m[1, i:j] = m[2, j:] = True
            v = (q * m).sum(axis=-1).min(axis=-1)
            eligible = np.all(
                (q < 0.99 * q.max(axis=-1, keepdims=True)) | m, axis=(1, 2)
            )
            best = np.maximum(best, v)
            peakbest = np.maximum(peakbest, v * eligible)
        for f in [1 / 7, 1 / 4, 1 / 3, 0.5]:
            np.testing.assert_array_equal(ordered_limit(q, f, False), best > f + 1e-12)
            np.testing.assert_array_equal(
                ordered_limit(q, f, True), peakbest > f + 1e-12
            )
        for k in (0, 1, 2, 3):
            self.assertAlmostEqual(capacity(q[k])["maxWorstMass"], best[k], 9)

    def test_wasserstein_against_library(self):
        rng = np.random.default_rng(451)
        h = rng.random((4, 7, 257))
        w = rng.random(h.shape)
        p = carrier(h, w, 64)
        q = metrics(h, w, p, MARKS)
        x = np.arange(65) / 64
        for j in range(4):
            for i, mark in enumerate([*MARKS[:6], MARKS[5]]):
                self.assertAlmostEqual(
                    q["distance"][j, i], wasserstein_distance(x, [mark], p[j, i]), 13
                )
            for k, (i, m) in enumerate([(3, 5), (2, 6)]):
                b = (
                    MARKS[5] - MARKS[i] - wasserstein_distance(x, x, p[j, i], p[j, m])
                ) / 2
                self.assertAlmostEqual(q["pairBound"][j, k], max(0, b), 13)

    def test_energy_certificate(self):
        # Sample feasible replacements independently of the optimizer.
        rng = np.random.default_rng(907)
        h, w = coordinates(0.0, 1, 256)
        z = waveform(h, w, 64)
        q, r = masks(256, 64, MARKS, 3)
        for j in (15, 45, 90):
            limit = extremum(z, j, q, r)
            self.assertLessEqual(limit["lower"], limit["upper"])
            x = rng.normal(size=(500, j)) + 1j * rng.normal(size=(500, j))
            x *= np.linalg.norm(z[:j]) / np.linalg.norm(x, axis=1, keepdims=True)
            y = np.tile(z, (len(x), 1))
            y[:, :j] = x
            scores = abs(np.fft.fft(y, axis=1, norm="ortho")) ** 2 @ (q - 0.5 * r)
            self.assertLessEqual(scores.max(), limit["upper"])


class Motion(unittest.TestCase):
    def test_limits_and_silence(self):
        ref = coordinates(0.1, 0.9)
        t = np.linspace(0, 1, 1025)
        for clock in ("cosine", "acceleration", "jerk"):
            q = motion(t, clock)
            self.assertTrue(np.all(np.diff(q) > 0))
            np.testing.assert_allclose(q + q[::-1], 1, atol=1e-13)
            for mode in ("local", "full", "fade", "project", "travel"):
                h, w = render(
                    (*ref, t), np.array([0.35, 0.62]), dict(clock=clock, mode=mode)
                )
                self.assertGreaterEqual(h.min(), 0.35 - 1e-13)
                self.assertLessEqual(h.max(), 0.62 + 1e-13)
                self.assertAlmostEqual(w[0] + w[-1], 0, 12)
                self.assertTrue(np.all(w >= 0))

    def test_reference_profile(self):
        x = json.loads((ROOT / "results/carry-profile.json").read_text(encoding="utf8"))
        self.assertEqual(len(x), 6)
        self.assertEqual(x[0], 1)
        self.assertTrue(np.all(np.diff(x) < 0))
        self.assertGreater(x[-1], 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
