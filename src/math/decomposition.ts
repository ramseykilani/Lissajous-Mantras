import type { ParsedMantra } from "../phonetics/types.js";
import { bracket, dot, phonemeBasis } from "./basis.js";
import { envelope, ramp, trackFor } from "./curve.js";
import { GRID, SAMPLE_COUNT, SOUNDS, unit } from "./normalized.js";

/** Exact temporal cosine moments for the same piecewise raised cosines
 * as the renderer. Long phrases cannot alias into the low motion modes. */
function motionContinuity(t: number[], values: number[]) {
  let mean = 0;
  for (let i = 1; i < t.length; i++) mean += (t[i]-t[i-1]) * (values[i]+values[i-1]) / 2;
  let variance = 0;
  const moments = [0,0];
  for (let i = 1; i < t.length; i++) {
    const start = t[i-1], length = t[i]-start;
    const m = (values[i-1]+values[i])/2 - mean, d = (values[i-1]-values[i])/2;
    variance += length * (m*m + .5*d*d);
    for (const k of [1,2]) {
      const phase = Math.PI*k*start, w = Math.PI*k*length;
      // ∫₀¹ cos(phase+v·u) du, stable even for a whole half-wave.
      const average = (v:number)=>Math.cos(phase+v/2)*(Math.abs(v)<1e-10 ? 1 : Math.sin(v/2)/(v/2));
      moments[k-1] += length * (m*average(w) + .5*d*(average(w-Math.PI)+average(w+Math.PI)));
    }
  }
  return variance<1e-20 ? 1 : unit(2*(moments[0]**2+moments[1]**2)/variance);
}

// Positive nodes and weights of 10-point Gauss–Legendre quadrature on [-1,1].
const rule = [
  [.1488743389816312,.2955242247147529], [.4333953941292472,.2692667193099963],
  [.6794095682990244,.2190863625159820], [.8650633666889845,.1494513491505806],
  [.9739065285171717,.0666713443086881],
].flatMap(([x,w])=>[[x,w],[-x,w]]);

/** Time-integrated spatial mass and Fourier power use the same quadrature.
 * In the real spatial and DCT bases, adjacent states have a relative phase
 * of π/2. Thus the cross term of |Ψ|² vanishes pointwise in both bases.
 * Integrate |c_i|² once instead of allocating a field at every instant. */
function integrate(parsed: ParsedMantra) {
  const track = trackFor(parsed);
  const occupancy = new Float64Array(SOUNDS.length);
  const times = parsed.timed.map(p => p.t);
  const coordinates = times.map(t => track(t).focus);
  for (let i = 1; i < times.length; i++) {
    const dt = times[i] - times[i-1];
    const a = coordinates[i-1], b = coordinates[i];
    // Split at each basis crossing and both shoulders of the style ramp.
    // On each subinterval the two active atoms are fixed.
    const edges = [0,.2,.5,.8,1];
    for (const atom of SOUNDS) {
      if (atom.s <= Math.min(a,b) || atom.s >= Math.max(a,b)) continue;
      edges.push(Math.acos(1 - 2 * unit((atom.s-a)/(b-a))) / Math.PI);
    }
    edges.sort((x,y)=>x-y);
    for (let k=1;k<edges.length;k++) {
      const mid=(edges[k]+edges[k-1])/2, radius=edges[k]-mid;
      if (!radius) continue;
      const {lo,hi}=bracket(a+ramp(mid)*(b-a));
      const gap=SOUNDS[hi].s-SOUNDS[lo].s;
      for (const [node,weight] of rule) {
        const t=mid+radius*node, blend=ramp(t);
        const u=unit((a+blend*(b-a)-SOUNDS[lo].s)/gap);
        const {E}=envelope(parsed.timed[i-1],parsed.timed[i],blend,ramp((t-.2)/.6));
        const mass=E*E*dt*radius*weight;
        occupancy[lo]+=mass*(1-u);
        occupancy[hi]+=mass*u;
      }
    }
  }
  const total = occupancy.reduce((a, b) => a + b, 0);
  const energy = new Float64Array(SAMPLE_COUNT), power = new Float64Array(SAMPLE_COUNT);
  const basis = phonemeBasis();
  for (let i = 0; i < occupancy.length; i++) {
    if (!occupancy[i]) continue;
    const { psi, modes } = basis[i];
    for (let j = 0; j < SAMPLE_COUNT; j++) {
      energy[j] += occupancy[i] * psi[j] ** 2;
      power[j] += occupancy[i] * modes[j] ** 2;
    }
  }
  // Keep the raw integrals for reproducibility. Only normalize their views.
  const spatial = energy.map(m => total ? m / total : 0);
  const fourier = power.map(m => total ? m / total : 0);
  const center = dot(GRID, spatial);
  const variance = spatial.reduce((sum, p, j) => sum + p * (GRID[j] - center) ** 2, 0);
  // A uniform unit interval has variance 1/12. Continuity measures the
  // fraction of trajectory variation in the first two non-constant modes.
  const focus = total ? unit(1 - Math.sqrt(12 * variance)) : 0;
  const continuity = total ? motionContinuity(times,coordinates) : 0;
  const coherence = 1 - (1 - focus) * (1 - continuity);
  return { energy, power, total, spatial, fourier, occupancy, center, focus, continuity, coherence };
}
export type Decomposition = ReturnType<typeof integrate>;
const analyses = new WeakMap<ParsedMantra, Decomposition>();
export function decompose(parsed: ParsedMantra) {
  let result = analyses.get(parsed);
  if (!result) {
    result = integrate(parsed);
    analyses.set(parsed, result);
  }
  return result;
}
