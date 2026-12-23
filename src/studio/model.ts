import type { BodyAxis } from "../math/ellipse";
import { margin } from "../math/sweep";
import { DEFAULT_VOICE, binCenter, projectNormalizedCoordinate, type VoiceRange } from "../math/normalized";
import type { Knot, Tuning } from "../math/somatic";
import { neutral } from "../math/somatic";

export const MAX_STOPS = 7;
export const EDGE = .06;
export const GAP = .075;
export const bound = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
export const mix = (a: number, b: number, x: number) => a + (b - a) * x;
export const ease = (u: number) => .5 - .5 * Math.cos(Math.PI * bound(u));
export const quantize = (x: number) => Math.round(1000 * x) / 1000;
export const pct = (x: number) => Math.round(x * 100) + "%";

export type Stop = Knot & {
  /** Time of the nucleus, as a fraction of the sounding phrase. */
  at: number;
  /** From near the surface (0) to deep inside (1). */
  depth: number;
  /** Canonical Devanagari of a manually chosen syllable. */
  pin?: string;
};

export type Design = {
  axis?: BodyAxis;
  /** Missing in Classic imports and earlier Studio notebooks. */
  spectrum?: true;
  /** Optional independent reference interval for measured (input) pitch. */
  voice?: VoiceRange | "relative";
  source: "body" | "text";
  text: string;
  stops: Stop[];
  tuning: Tuning & { connection: number };
  sound: Sound;
  personal: boolean;
};

export function inputRange(design: Design) {
  return (!design.axis && !design.spectrum) || design.voice==="relative" ? undefined : design.voice ?? DEFAULT_VOICE;
}

export const defaultRest=1;
export const restOf=(sound:Pick<Sound,"rest">)=>sound.rest ?? defaultRest;
export type Sound = {
  /** Seconds of silence between passes, outside normalized phrase time. */
  rest?: number;
  seconds: number;
  root: number;
  range: number;
  drone: number;
  space: number;
};

export const outcomeLabel={hit:"Hit the knot",blunt:"Too blunt",released:"Released"} as const;
export type Outcome={grip:Knot["grip"];value:keyof typeof outcomeLabel};
type Coordinate = {y:number;depth:number};
/** Capture both estimates before a five-sound check can train the map.
 * The observations from one saved check share the same timestamp. */
export type Check = { base:Coordinate; personal:Coordinate; repeated:boolean };
export type Observation = {
  spectrum?: true;
  when: number;
  word: string;
  y: number;
  depth: number;
  clarity: "clear" | "faint" | "none";
  note: string;
  outcome?:Outcome;
  check?:Check;
};

export function stop(at: number, y: number, grip: Knot["grip"] = "Tight", depth = .5, weight = .7): Stop {
  return { at, y, grip, depth, weight };
}

export const patterns:{name:string;stops:Stop[];example?:string}[] = [
  { name: "Rising current", example:"rise", stops: [stop(.17,.17,"Heavy",.72,.8), stop(.5,.54,"Tight",.53,.9), stop(.83,.87,"Unsettled",.32,.65)] },
  { name: "Return to earth", stops: [stop(.16,.88,"Tight",.24), stop(.46,.57,"Tight",.52,.92), stop(.82,.15,"Unsettled",.83,.84)] },
  { name: "Heart opening", stops: [stop(.18,.49,"Tight",.82,.56), stop(.51,.62,"Tight",.44,1), stop(.81,.51,"Unsettled",.34)] },
  { name: "Single point", example:"single", stops: [stop(.5,.55,"Tight",.55,.8)] },
  { name: "Seven centers", stops: Array.from({ length: 7 }, (_,i) =>
    stop(quantize((i+.5)/7),binCenter(i,7),i<2 ? "Heavy" : i<5 ? "Tight" : "Unsettled",.75-.08*i)) },
  { name: "Ebb and flow", stops: [stop(.1,.22,"Heavy"),stop(.3,.62,"Tight"),stop(.51,.39,"Unsettled"),stop(.69,.82,"Heavy"),stop(.89,.18,"Unsettled")] },
  { name:"Surface to deep", example:"depth", stops:[.12,.51,.9].map((depth,i)=>stop([.16,.5,.84][i],.54,"Tight",depth,.85)) },
  { name:"Three Aums", example:"aum", stops:[.16,.5,.84].map(at=>({...stop(at,at,"Unsettled",.5,.8),pin:"ॐ"})) },
];

export const defaultDesign = (): Design => ({
  source: "body",
  text: "ॐ",
  stops: structuredClone(patterns[0].stops),
  tuning: { ...neutral, connection: .48 },
  sound: { seconds: 10, rest: defaultRest, root: 130.81, range: 7, drone: .26, space: .23 },
  personal: true,
});

export const region = (y: number) => projectNormalizedCoordinate(y).somatic.name;
export const depthLabel = (d: number) => d < .34 ? "Surface" : d > .66 ? "Deep" : "Middle";
export const gripLabel = { Tight: "Tight", Heavy: "Heavy", Unsettled: "Buzzing" } as const;

export const neutralMap = { ...neutral, connection: .48 };
// Round inward, since a text nucleus or Classic import may be exactly 1/6
// of a cycle and the editor ordinarily steps in thousandths.
export function timingBounds(stops:Stop[],i:number) {
  const min=i===0 ? Math.min(EDGE,stops[i].at) : Math.ceil((stops[i-1].at+GAP)*1000-1e-8)/1000;
  const max=i===stops.length-1 ? Math.max(1-EDGE,stops[i].at) : Math.floor((stops[i+1].at-GAP)*1000+1e-8)/1000;
  return max>=min ? {min,max} : {min:stops[i].at,max:stops[i].at};
}

/** Keep the chronology of taps. Append without disturbing earlier time
 * pins if there is room. Otherwise compress the old span just enough
 * to leave a final gap, preserving order and minimum separation. */
export function appendPoint(stops:Stop[],y?:number) {
  if (stops.length>=MAX_STOPS) return -1;
  const last=stops.at(-1)!;
  const proposed=quantize(Math.min(1-EDGE,last.at+.24));
  const at=Math.max(EDGE+stops.length*GAP,proposed);
  for (let i=stops.length-1;i>=0;i--) {
    const limit=at-(stops.length-i)*GAP;
    if (stops[i].at>limit) stops[i].at=quantize(limit);
  }
  stops.push(stop(at,quantize(bound(y ?? last.y+.14))));
  return stops.length-1;
}

/** Insert in the largest gap. At capacity, the longest gap among six
 * between-knot and two end intervals must still admit one more point. */
export function insert(stops: Stop[], y?: number) {
  if (stops.length >= MAX_STOPS) return -1;
  const ends = [EDGE-GAP,...stops.map(s => s.at),1-EDGE+GAP];
  let index = 0;
  for (let i=1;i<ends.length-1;i++) {
    if (ends[i+1]-ends[i] > ends[index+1]-ends[index]+1e-6) index = i;
  }
  const at = quantize((ends[index]+ends[index+1])/2);
  const value = y ?? (index === 0 ? stops[0].y-.14 : index === stops.length ? stops.at(-1)!.y+.14 :
    (stops[index-1].y+stops[index].y)/2);
  stops.splice(index,0,stop(at,quantize(bound(value))));
  return index;
}

export type Trace = { at: number; y: number; depth?: number; weight?: number; grip?: Knot["grip"] };

/** Time-ordered, error-driven polyline reduction. Backtracking overwrites
 * earlier pen samples. Preserve start, end and the largest meaningful bends. */
export function simplify(samples: Trace[], limit = MAX_STOPS, linear=false): Stop[] {
  const path: Trace[] = [];
  for (const s of samples) {
    if (!Number.isFinite(s.at) || !Number.isFinite(s.y)) continue;
    // Clamping each sample to an inset would collapse the first few
    // readings onto a single time, losing the actual starting height.
    const at = linear ? bound(s.at) : quantize(bound(s.at,EDGE,1-EDGE));
    while (path.length && path.at(-1)!.at >= at) path.pop();
    path.push({ ...s, at, y: quantize(bound(s.y)) });
  }
  if (!path.length) return [];
  if(linear) {
    const first=path[0].at,last=path.at(-1)!.at;
    const lo=bound(first,margin,1-margin),hi=bound(last,margin,1-margin);
    for (const p of path) {
      p.at=quantize(last===first ? lo : mix(lo,hi,(p.at-first)/(last-first)));
    }
  }
  const chosen = [0];
  if (limit > 1 && path.at(-1)!.at-path[0].at >= GAP-1e-6) chosen.push(path.length-1);
  while (chosen.length < limit) {
    let best = 0;
    let winner = -1, slot = -1;
    for (let j=1;j<chosen.length;j++) {
      const a = path[chosen[j-1]], b = path[chosen[j]];
      for (let i=chosen[j-1]+1;i<chosen[j];i++) {
        const p = path[i];
        if (Math.min(p.at-a.at,b.at-p.at) < GAP-1e-6) continue;
        const u = (p.at-a.at)/(b.at-a.at);
        const error = Math.abs(p.y-mix(a.y,b.y,linear ? u : ease(u))) + .24*Math.abs((p.depth ?? .5)-mix(a.depth ?? .5,b.depth ?? .5,u));
        // At comparable error, split the longer interval first. Repeated
        // motifs should not spend all seven knots on the first few beats.
        const priority=error*Math.sqrt(b.at-a.at);
        if (error>.048 && priority>best) {
          best = priority;
          winner = i;
          slot = j;
        }
      }
    }
    if (winner < 0) break;
    chosen.splice(slot,0,winner);
  }
  return chosen.map((i,j) => {
    const p = path[i];
    const delta = path[chosen[j+1] ?? i].y-p.y;
    const grip = p.grip ?? (delta > .12 ? "Heavy" : j === chosen.length-1 ? "Unsettled" : "Tight");
    return stop(p.at,p.y,grip,quantize(bound(p.depth ?? .5)),quantize(bound(p.weight ?? .72,.1,1)));
  });
}

/** Apply a freehand depth pass to an existing rhythm. Outside a partial
 * stroke, keep the original depth. A tap edits the nearest knot. */
export function sculptDepth(stops:Stop[],trace:Trace[]) {
  const sampled:Trace[]=[];
  for (const p of trace) {
    if (!Number.isFinite(p.at) || !Number.isFinite(p.y)) continue;
    while (sampled.length && sampled.at(-1)!.at>=p.at) sampled.pop();
    sampled.push(p);
  }
  const next=structuredClone(stops);
  if (!sampled.length) return next;
  let touched=false;
  for (const s of next) {
    if (s.at<sampled[0].at || s.at>sampled.at(-1)!.at) continue;
    const j=sampled.findIndex(p=>p.at>=s.at);
    const a=sampled[Math.max(0,j-1)],b=sampled[j];
    const u=(s.at-a.at)/(b.at-a.at || 1);
    s.depth=quantize(bound(mix(a.y,b.y,u)));
    touched=true;
  }
  if (!touched) {
    const p=sampled.at(-1)!;
    const nearest=next.reduce((a,b)=>Math.abs(a.at-p.at)<=Math.abs(b.at-p.at) ? a:b);
    nearest.depth=quantize(bound(p.y));
  }
  return next;
}
