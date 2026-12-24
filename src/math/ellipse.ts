import type { ArticulationTarget, ParsedMantra } from "../phonetics/types";
import { SAMPLE_COUNT, unit } from "./normalized";
import { limits, margin, passageTimes } from "./sweep";
import { getTarget } from "../phonetics/registry";
export { ellipseAt } from "./sweep";

/** One scalar controls the aspect of an unrotated, equal-frequency ellipse.
 * Body coordinates are a separate, reversible hypothesis. */
export type BodyAxis = Readonly<{ vertical:number; horizontal:number }>;
// Retained for reading snapshots and checking historical observations only.
export const descending:BodyAxis = {vertical:1,horizontal:0};
export const fullAxis:BodyAxis = {vertical:0,horizontal:1};
// A rehearsal of the belly → chest → head teaching, not measured anatomy.
// The inset landmarks land at heights .179, .540 and .901 on the drawing.
export const chantingAxis:BodyAxis = {vertical:.16,horizontal:.92};
export const flipAxis = (axis:BodyAxis):BodyAxis => ({vertical:axis.horizontal,horizontal:axis.vertical});
/** All new Studio work uses the rising AUM hypothesis. Preserve an old
 * span when reopening it, without changing the stored original. */
export const risingAxis=(axis:BodyAxis):BodyAxis=>axis.vertical<axis.horizontal ? {...axis} : flipAxis(axis);
export function initialAxis(query:URLSearchParams):BodyAxis {
  // The old 16–92% teaching span compressed every mantra. Use the whole
  // coordinate system unless an explicit shorter range has been requested.
  return {...(query.get("range")==="chant" ? chantingAxis : fullAxis)};
}
export const minimumSpan=.05;
export function moveLimit(axis:BodyAxis,end:keyof BodyAxis,value:number):BodyAxis {
  const y=unit(value);
  const limit=end==="vertical" ? Math.min(y,axis.horizontal-minimumSpan) : Math.max(y,axis.vertical+minimumSpan);
  return {...axis,[end]:Number(limit.toFixed(12))};
}
export const heightLimit = .025;
export const audibleLimit = margin;
export const isAxis = (a:BodyAxis) => !!a && [a.vertical,a.horizontal].every(n=>Number.isFinite(n)&&n>=0&&n<=1)
  && Math.abs(a.vertical-a.horizontal)>=minimumSpan-1e-10;

// Pure orthogonal Sanskrit height equation (zero per-letter hardcoding).
// Derived solely from Pāṇini / Śikṣā orthogonal axes:
// - sthāna (s: 0 kaṇṭha → 0.25 tālu → 0.5 mūrdha → 0.75 danta → 1 oṣṭha)
// - ābhyantara prayatna (p: 1 vivṛta → 0.6 īṣat-vivṛta → 0.3 īṣat-spṛṣṭa → 0 spṛṣṭa)
// - anunāsika (nasal: cranial/nasal cavity resonance, 88% → 97.5%)
// - oṣṭhya-vṛtta (lip rounding R: −⅛ per unit R, lengthening the vocal tract)
// - ghoṣa (voicing) and prāṇa (breath/aspiration)
type Gesture = Pick<ArticulationTarget,"s"|"p"|"nasal"|"rounding"|"referenceRounding"|"ghosa"|"prana">;
export const roundingWeight = 1/4;
export function lipAdjustment({referenceRounding=0,rounding=referenceRounding}:Pick<ArticulationTarget,"rounding"|"referenceRounding">) {
  return roundingWeight * (unit(rounding) - unit(referenceRounding));
}
export function orthogonalHeight(gesture:Gesture) {
  const s = unit(gesture.s);
  const p = unit(gesture.p);
  const nasal = unit(gesture.nasal ?? 0);
  const R = unit(gesture.rounding ?? gesture.referenceRounding ?? 0);
  const refR = unit(gesture.referenceRounding ?? 0);
  const ghosa = unit(gesture.ghosa ?? 1);
  const prana = unit(gesture.prana ?? 0);

  // 1. Anunāsika (cranial/nasal chamber): ṅ (88%) → m/ṃ (97.5%)
  if (nasal >= 0.5) return Math.max(heightLimit, Math.min(1 - heightLimit, 0.88 + 0.095 * s));

  // 2. Oral cavity acoustic resonance from sthāna s:
  //    Peaks at hard palate tālu (s = 0.25 → 0.85), drops to deep throat kaṇṭha (s = 0 → 0),
  //    lengthens toward lips oṣṭha (s = 1 → 0.625 unrounded, 0.50 rounded).
  //    Compound kaṇṭha-oṣṭha rounded vowels (o/au: s = 0.5, p = 1, refR = 1) sit halfway (0.375 − 0.125 = 0.25).
  let cavity: number;
  if (s <= 0.25) {
    cavity = 0.85 * Math.pow(s / 0.25, 0.28);
  } else if (p >= 0.99 && refR >= 0.5 && s < 0.9) {
    cavity = 0.375;
  } else {
    cavity = 0.85 - 0.30 * (s - 0.25);
  }

  // 3. Oral closure (prayatna) scales cavity resonance; turbulent breath (prāṇa) & voicelessness lift throat/palate
  const closureScale = p >= 0.99 ? 1 : 0.45 + 0.45 * p;
  const breathLift = p < 0.99 ? 0.68 * prana * (s === 0 ? 1 : 0.22) + 0.06 * (1 - ghosa) : 0;

  // 4. Lip rounding lowers resonance by ⅛ per unit R (u = 50%, [ɯᵝ] = 56.25%, [ɯ] = 62.5%)
  const h = cavity * closureScale + breathLift - (roundingWeight / 2) * R;
  return Math.max(heightLimit, Math.min(1 - heightLimit, h));
}
export function verticality(gesture:Gesture) {
  const h = orthogonalHeight(gesture);
  if (h <= heightLimit) return 1 - margin;
  if (h >= 1 - heightLimit) return margin;
  return (2 * Math.acos(Math.sqrt(h))) / Math.PI;
}

/** Body height follows the Lissajous oscillator's horizontal energy share
 * r_x² = cos²(πs/2) = (1 + cos(πs))/2 (so vertical energy share is sin²(πs/2)).
 * For standalone AUM (s(t) = 1 − t), h(t) = (1 − cos(πt))/2 is a quarter-wavelength
 * shifted half-sine whose derivative dh/dt = (π/2) sin(πt) cancels area = sin(πt),
 * yielding a flat white stationary-phase Fourier spectrum across all chakras. */
export function bodyAt(v:number, axis:BodyAxis) {
  const s = unit(v);
  const vy = s === .5 ? .5 : Math.sin(Math.PI * s / 2) ** 2;
  return axis.horizontal + (axis.vertical - axis.horizontal) * vy;
}
export function verticalityAt(height:number, axis:BodyAxis) {
  if (!isAxis(axis)) throw new RangeError("Choose two distinct body positions");
  const vy = unit((height - axis.horizontal) / (axis.vertical - axis.horizontal));
  return vy === .5 ? .5 : (2 * Math.asin(Math.sqrt(vy))) / Math.PI;
}

export function shapeName(v:number) {
  if (v===1 || v===0) return "No area";
  if (Math.abs(v-.5)<1e-9) return "Circle";
  return v>.5 ? "Tall oval" : "Wide oval";
}

/** Sanskrit ābhyantara prayatna (openness), anunāsika (nasal resonance) and
 * ghoṣa (voicing) set the vocal-tract radius ρ ∈ [0.35, 1]. Open vowels
 * (vivṛta) and sustained nasals (anunāsika) hold full radius 1.0, preserving
 * standalone A–U–M identically; stops (spṛṣṭa) and approximants constrict
 * smoothly in proportion to their closure. */
export function prayatnaRadius(target: Pick<ArticulationTarget, "p" | "nasal" | "ghosa">) {
  if (target.p >= 0.99 || target.nasal >= 0.5) return 1;
  return Math.max(0.35, Math.min(1, 0.35 + 0.55 * unit(target.p) + 0.10 * unit(target.ghosa)));
}

type Landmark = {id:string;v:number;t?:number;r?:number};
type Visit = {v:number;t:number;r?:number;index?:number;glide?:string};
export function glideEnds(id:string) {
  if(id!=="ai" && id!=="au") return;
  return ["a",id==="ai" ? "i" : "u"];
}

/** The Sanskrit ai / au are each one nucleus with moving articulators.
 * Add the approach and release of the vowel to the continuous path while
 * retaining ONE labeled midpoint and, in inverse mode, one time pin.
 * Intermediate visits travel at constant angular speed between pins. */
export function articulationPath(points:readonly Landmark[]):Visit[] {
  const path:Visit[]=[];
  const vowel=(id:string)=>({v:verticality(getTarget(id)),t:NaN,r:1,glide:id});
  for(const [index,p] of points.entries()) {
    const ends=glideEnds(p.id);
    if(ends) path.push(vowel(ends[0]));
    path.push({v:p.v,t:p.t ?? NaN,...(p.r!==undefined ? {r:p.r} : {}),index});
    if(ends) path.push(vowel(ends[1]));
  }
  if(!path.length || path.every(p=>Number.isFinite(p.t))) return path;
  const values=path.map(p=>p.v);
  if(points.every(p=>p.t===undefined)) {
    const times=passageTimes(values);
    path.forEach((p,i)=>p.t=times[i]);
    return path;
  }
  const {from,to}=limits(values);
  const visits:Visit[]=[{v:from,t:0},...path,{v:to,t:1}];
  let start=0;
  for(let end=1;end<visits.length;end++) {
    if(!Number.isFinite(visits[end].t)) continue;
    if(end>start+1) {
      const distances=[0];
      for(let i=start+1;i<=end;i++) distances.push(distances.at(-1)!+Math.abs(visits[i].v-visits[i-1].v));
      const total=distances.at(-1)!;
      const a=visits[start].t,b=visits[end].t;
      for(let i=start+1;i<end;i++) {
        const u=total ? distances[i-start]/total : (i-start)/(end-start);
        visits[i].t=u===1 ? b : a+(b-a)*u;
      }
    }
    start=end;
  }
  return path;
}

export function trajectoryVisits(parsed:ParsedMantra) {
  return articulationPath(parsed.timed.slice(1,-1).map(p=>({id:p.id,v:verticality(p.target),t:p.t,r:prayatnaRadius(p.target)})));
}

const longSweepVowels = new Set(["aa","ii","uu","rii","lii","e","o","ai","au"]);
function isPureAumSweep(points:ParsedMantra["timed"]) {
  if (points.length !== 5) return false;
  const ids = points.slice(1,-1).map(p=>p.id).join(" ");
  return (ids === "a u ma" || ids === "ma u a") &&
    points.every(p=>p.target.rounding===p.target.referenceRounding);
}

/** Natural chanted/imagined duration weights for landmarks beyond standalone AUM.
 * Sustained vowels and closing hums carry the rhythm; brief stops stay quick. */
function sweepBeats(points:ParsedMantra["timed"], i:number) {
  const pt = points[i];
  if (pt.id === "silence") return 0.45;
  const t = pt.target;
  if (t.p === 1) return longSweepVowels.has(pt.id) ? 2.0 : 1.15;
  if (t.nasal) {
    const next = points[i+1];
    const followedByVowel = next && next.id !== "silence" && next.target.p === 1;
    return followedByVowel ? (points.length === 4 ? 0.65 : 0.55) : 1.5;
  }
  if (t.p === 0) return t.prana > 0.5 ? 0.35 : 0.25;
  const next = points[i+1];
  const isFinal = !next || next.id === "silence";
  return isFinal || t.prana > 0.5 ? 0.55 : 0.45;
}

/** A stop placed by the user has its own clock, fitted later in the score.
 * Standalone AUM (and its exact time-reverse M-U-A) preserves constant-speed
 * fullSweep timing; all other phrases follow natural phonetic beat pacing. */
export function setEllipseTiming(parsed:ParsedMantra,axis:BodyAxis,pinned=false) {
  if (!isAxis(axis)) throw new RangeError("Invalid body axis");
  parsed.axis=axis;
  const points=parsed.timed;
  if(pinned) points.forEach((p,i)=>p.t=i/(points.length-1));
  else if(isPureAumSweep(points)) {
    const motion=articulationPath(points.slice(1,-1).map(p=>({id:p.id,v:verticality(p.target)})));
    points[0].t=0;
    for(const p of motion) if(p.index!==undefined) points[p.index+1].t=p.t;
    points.at(-1)!.t=1;
  } else {
    const weights = points.map((_,i)=>sweepBeats(points,i));
    let total = 0;
    points[0].t = 0;
    for(let i=1;i<points.length;i++) {
      total += (weights[i-1] + weights[i]) / 2;
      points[i].t = total;
    }
    for(let i=1;i<points.length;i++) points[i].t /= total;
    points.at(-1)!.t = 1;
  }
}

/** Split a shared landmark's neighboring pronunciation window among its
 * readings without adding artificial width to the geometric trajectory. */
export function labelTimes(parsed:ParsedMantra) {
  const pts=parsed.timed;
  for(let i=1;i<pts.length-1;) {
    let j=i+1;
    while(j<pts.length-1 && pts[j].t===pts[i].t) j++;
    if(j>i+1) {
      const a=(pts[i-1].t+pts[i].t)/2,b=(pts[i].t+pts[j].t)/2;
      for(let k=i;k<j;k++) pts[k].cue=a+(b-a)*(k-i+.5)/(j-i);
    }
    i=j;
  }
}

export function shapeMass(track:(t:number)=>{focus:number;ellipse?:{area:number}}) {
  const bins=new Float64Array(SAMPLE_COUNT);
  let total=0;
  // One regular clock, independent of the number and spacing of labels.
  const count=8192;
  for(let j=0;j<count;j++) {
    const f=track((j+.5)/count), w=f.ellipse!.area;
    const x=unit(f.focus)*(bins.length-1), k=Math.floor(x);
    bins[k]+=w*(1-(x-k));
    if(k+1<bins.length) bins[k+1]+=w*(x-k);
    total+=w;
  }
  return Array.from(bins,x=>total ? x/total : 0);
}
