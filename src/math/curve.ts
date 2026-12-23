import { bodyAt, trajectoryVisits } from "./ellipse.js";
import { ellipseAt, sweepThrough } from "./sweep.js";
import type { ArticulationTarget, ParsedMantra, TimedTarget } from "../phonetics/types.js";
import { harmonics, soundCoordinate } from "./normalized.js";
import { clamp, projectedCenters } from "./somatic.js";

export const DEFAULT_VIEW_ROTATION = Math.PI / 4;
export const TAU = 2 * Math.PI;

export function axesFor(s: number, p: number) {
  return { ax: s + .16 * (1-s) * p, ay: 1 - s * (1-p) };
}

export type Frame = ArticulationTarget & {
  t: number; ax: number; ay: number; theta: number; focus: number;
  active: TimedTarget;
  ellipse?: ReturnType<typeof ellipseAt>;
  harmonic?: ReturnType<typeof harmonics> & { phaseX: number; phaseY: number };
};

export const ramp = (u: number) => (1 - Math.cos(Math.PI * clamp(u))) / 2;

/** Shared by live animation and numerical integration. The shorter style
 * ramp is flat for the first and last fifth of each interval. */
export function envelope(left: TimedTarget, right: TimedTarget, blend:number, style:number) {
  const a = left.target, b = right.target;
  const nasal = a.nasal + blend * (b.nasal - a.nasal);
  const ghosa = a.ghosa + style * (b.ghosa - a.ghosa);
  const prana = a.prana + style * (b.prana - a.prana);
  const damping = right.id === "silence" ? a.nasal : nasal;
  const E = (a.E + blend * (b.E - a.E)) * (1 - .19*damping) * (1 - .12*(1-ghosa) + .08*prana);
  return { E, ghosa, prana, nasal };
}

export const cycleCount = (score: ParsedMantra) => score.axis ? 5 : Math.max(5, 2*(score.timed.length-2));

/** Studio samples a continuous geometric path. The articulation clock
 * only supplies a reading and guide characteristics. Historical modes
 * keep their own raised-cosine calculation. */
export function buildTrajectory(parsed: ParsedMantra) {
  const pts = parsed.timed;
  const axis=parsed.axis;
  const path=axis ? sweepThrough(trajectoryVisits(parsed)) : undefined;
  const times=pts.map(p=>p.cue ?? p.t);
  const focus = axis ? pts.map(p=>p.focus ?? 0) : parsed.spectrum
    ? pts.map(p => p.focus ?? (p.id === "unknown" || p.id === "silence" ? .5 : soundCoordinate(p.id)))
    : projectedCenters(pts);
  focus[0]=focus[1];
  focus[pts.length-1]=focus[pts.length-2];
  // Integral of the raised-cosine coordinate through each knot. Using the
  // instantaneous rate times total elapsed time would introduce pitch jumps.
  const areas = [0];
  for (let i = 1; i < pts.length; i++) {
    areas.push(areas[i-1] + .5 * (focus[i-1] + focus[i]) * (pts[i].t - pts[i-1].t));
  }
  const cycles = cycleCount(parsed);
  return (time: number): Frame => {
    const t = clamp(time);
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) {
      const mid = (hi + lo) >> 1;
      if (times[mid] <= t) lo = mid;
      else hi = mid;
    }
    const left = pts[lo], right = pts[hi];
    const a = left.target, b = right.target;
    const u = (t-times[lo]) / (times[hi]-times[lo]);
    const blend = axis ? u : ramp(u);
    const style = axis ? u : ramp((u-.2)/.6);
    const mix = (key: keyof Omit<ArticulationTarget,"rounding"|"referenceRounding">, f = blend) => a[key] + f * (b[key]-a[key]);
    const { E, ghosa, prana, nasal } = envelope(left,right,blend,style);
    const s = mix("s"), p = mix("p");
    const active = left.id === "silence" || (u >= .5 && right.id !== "silence") ? right : left;
    if (axis && path) {
      const ellipse=path(t);
      const {v}=ellipse;
      // Area sets the power envelope. The articulation can attenuate it.
      const level=left.id==="silence" ? b.E : right.id==="silence" ? a.E : mix("E");
      return {t,s,p,ellipse,active,focus:bodyAt(v,axis),ax:ellipse.ax,ay:ellipse.ay,
        E:Math.sqrt(ellipse.area)*level,phi:0,delta:Math.PI/2,theta:TAU*cycles*t,
        ghosa,prana,nasal,beats:mix("beats")};
    }
    const axes = axesFor(s,p);
    // Vowels sharing a place get a fine adjustment from their phase
    // offset. Keep the reference A and U unchanged.
    const detail = Math.max(-.25,Math.min(.25,mix("phi") - .12*s));
    const ax = axes.ax * (1 - .28*detail*p);
    const ay = axes.ay * (1 - .10*detail*p);
    const phi = mix("phi") + s*Math.PI/2 + .58*prana - .24*nasal;
    const location = focus[lo] + blend*(focus[hi]-focus[lo]);
    if (parsed.spectrum) {
      const h = harmonics(location);
      const integral = areas[lo] + focus[lo]*(t-left.t) +
        (focus[hi]-focus[lo])*(right.t-left.t)*.5*(u-Math.sin(Math.PI*u)/Math.PI);
      const phaseX = TAU*cycles*(t+2*integral);
      const phaseY = TAU*cycles*(3*t-2*integral);
      return { t, s,p,E, phi:h.phase, ax:h.ax, ay:h.ay, ghosa,prana,nasal,delta:0,beats:mix("beats"),
        theta:Math.PI, focus:location, active, harmonic:{...h,phaseX,phaseY} };
    }
    return {t, s,p,E,phi,ax,ay,ghosa,prana,nasal,delta:mix("delta"),beats:mix("beats"),
      theta: TAU*cycles*t, focus: location, active};
  };
}

const tracks = new WeakMap<ParsedMantra, ReturnType<typeof buildTrajectory>>();
export function trackFor(parsed: ParsedMantra) {
  let track = tracks.get(parsed);
  if (!track) {
    track = buildTrajectory(parsed);
    tracks.set(parsed, track);
  }
  return track;
}

/** The moving point uses θ(t). The instantaneous orbit uses θ ∈ [0,2π].
 * Projection onto the diagonal gives a single wave even for axial lines. */
export function position(f: Frame, theta = f.theta, angle = DEFAULT_VIEW_ROTATION) {
  if (f.ellipse) {
    const x=f.ax*Math.sin(theta), y=f.ay*Math.cos(theta);
    return {x,y,wave:f.E*(x+y)};
  }
  if (f.harmonic) {
    const h = f.harmonic;
    // Freeze the local rates for two carrier periods centered at the dot.
    // Fractional ratios need not close at either end of this window.
    const tau = 2 * (theta - f.theta);
    const x = f.E * h.ax * Math.sin(h.phaseX + h.x * tau + h.phase);
    const y = f.E * h.ay * Math.sin(h.phaseY + h.y * tau);
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x:x*c-y*s, y:x*s+y*c, wave:(x+y)*Math.SQRT1_2 };
  }
  const z = theta + f.phi;
  const x = f.E * (f.ax * Math.sin(z) + .045*(1-f.ghosa)*Math.sin(8*z));
  const y = f.E * f.ay * (Math.sin(z + f.delta) + .085*(1-f.ghosa)*Math.sin(9*z));
  const c = Math.cos(angle), s = Math.sin(angle);
  return { x: x*c - y*s, y: x*s + y*c, wave: (x+y)*Math.SQRT1_2 };
}

/** Energy-weighted Gaussian projection, normalized over the whole breath.
 * The same kernel returns the instantaneous intensity at each display node. */
export function attention(f: Frame, y: number, width = .066) {
  return f.E ** 2 * Math.exp(-.5*((f.focus-y)/width)**2);
}

export function spectrum(parsed: ParsedMantra, bins: number) {
  const track = trackFor(parsed);
  const samples = Math.max(240, parsed.timed.length * 12);
  const weights = Array<number>(bins).fill(0);
  for (let i = 0; i < samples; i++) {
    const f = track((i+.5)/samples);
    for (let j = 0; j < bins; j++) {
      weights[j] += attention(f, j/(bins-1), Math.max(.066,.42/(bins-1)));
    }
  }
  const peak = Math.max(...weights, .00001);
  return weights.map(w => w/peak);
}
