import { GRID, SAMPLE_COUNT, SOUNDS, unit } from "./normalized.js";

type Vector = Float64Array;
export function dot(a: Vector, b: Vector) {
  let value = 0;
  for (let i = 0; i < a.length; i++) value += a[i] * b[i];
  return value;
}

export function gaussian(s: number, width: number) {
  const center = unit(s);
  if (!(width > 0 && Number.isFinite(width))) throw new RangeError("Positive width required");
  const values = GRID.map(x => Math.exp(-.5 * ((x - center) / width) ** 2));
  const norm = Math.sqrt(dot(values, values));
  if (!norm) throw new RangeError("Width too small for grid");
  return values.map(v => v / norm);
}

function gram(rows: Vector[]) {
  return rows.map(a => Float64Array.from(rows, b => dot(a, b)));
}

/**
 * Symmetric (Löwdin) orthogonalization, without choosing a privileged letter.
 * Rows of the polar factor Q = (GGᵀ)^(-1/2) G retain localized signed tails.
 * Iterate X ← (3I − XXᵀ)X / 2, starting below unit spectral norm.
 */
function polar(rows: Vector[]) {
  const upper = Math.max(...gram(rows).map(row => row.reduce((s, v) => s + Math.abs(v), 0)));
  let x = rows.map(row => row.map(v => v / Math.sqrt(upper)));
  for (let iteration = 0; iteration < 30; iteration++) {
    const error = gram(x);
    let worst = 0;
    for (let i = 0; i < error.length; i++) {
      error[i][i] -= 1;
      for (const r of error[i]) worst = Math.max(worst, Math.abs(r));
    }
    if (worst < 1e-12) return x;
    const updated = x.map(row => row.slice());
    for (let i = 0; i < x.length; i++) {
      const dst = updated[i];
      for (let k = 0; k < x.length; k++) {
        const factor = -.5 * error[i][k], src = x[k];
        for (let j = 0; j < SAMPLE_COUNT; j++) dst[j] += factor * src[j];
      }
    }
    x = updated;
  }
  throw new Error("Sanskrit basis did not converge");
}

// A finite interval has two distinct endpoints. Use reflected boundaries
// (orthonormal DCT-II) instead of connecting crown back to root periodically.
let modes: Vector[] | undefined;
export function cosineTransform(samples: Vector) {
  if (samples.length !== SAMPLE_COUNT) throw new RangeError("Expected a 256-point field");
  modes ??= Array.from(GRID, (_, k) => GRID.map((_, j) =>
    Math.sqrt((k ? 2 : 1) / SAMPLE_COUNT) * Math.cos(Math.PI * (j + .5) * k / SAMPLE_COUNT)));
  return Float64Array.from(modes, row => dot(row, samples));
}

function makeBasis() {
  const widths = SOUNDS.map(({ s, openness, prana, nasal }, i) => {
    const gap = Math.min(s - (SOUNDS[i - 1]?.s ?? -1), (SOUNDS[i + 1]?.s ?? 2) - s);
    // Precision is an explicit model parameter. Stops are narrower than
    // released vowels, aspiration broadens the pre-orthogonalized kernel.
    return gap * (.48 + .14 * openness + .055 * prana - .025 * nasal);
  });
  const vectors = polar(SOUNDS.map(({ s }, i) => gaussian(s, widths[i])));
  return vectors.map((psi, i) => {
    const modes = cosineTransform(psi);
    return { ...SOUNDS[i], sigma: widths[i], psi, modes };
  });
}

let basis: ReturnType<typeof makeBasis> | undefined;
export function phonemeBasis() {
  return basis ??= makeBasis();
}

/** Adjacent states are in quadrature. Coefficients have squared magnitudes
 * (1-u, u) so energy is continuous and exactly conserved in transit. */
export function bracket(input: number) {
  const s = unit(input);
  let lo = 0, hi = SOUNDS.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (SOUNDS[mid].s <= s) lo = mid;
    else hi = mid;
  }
  const u = (s - SOUNDS[lo].s) / (SOUNDS[hi].s - SOUNDS[lo].s);
  return { lo, hi, u };
}

/** The complex field Ψ at an instant, including the carrier phase.
 * ψ_i is sampled with unit discrete L² norm, so each |Ψ_j|² is a mass. */
export function fieldAt(s: number, amplitude = 1, phase = 0) {
  const states = phonemeBasis(), { lo, hi, u } = bracket(s);
  const even = states[lo % 2 ? hi : lo].psi, odd = states[lo % 2 ? lo : hi].psi;
  const a = amplitude * Math.sqrt(lo % 2 ? u : 1 - u);
  const b = amplitude * Math.sqrt(lo % 2 ? 1 - u : u);
  const c = Math.cos(phase), d = Math.sin(phase);
  return { real: GRID.map((_, j) => c * a * even[j] - d * b * odd[j]),
    imag: GRID.map((_, j) => d * a * even[j] + c * b * odd[j]) };
}

/** Inner products with the orthonormal rows. A finite family spans only
 * part of R^256. Unrepresented energy belongs in the residual. */
export function projectAmplitude(target: Vector) {
  if (target.length !== SAMPLE_COUNT) throw new RangeError("Expected a 256-point target");
  const coefficients = Float64Array.from(phonemeBasis(), state => dot(target, state.psi));
  return { coefficients, residual: Math.max(0, dot(target, target) - dot(coefficients, coefficients)) };
}
