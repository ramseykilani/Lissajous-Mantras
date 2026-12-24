import { bodyAt, labelTimes, setEllipseTiming, shapeMass, verticality } from "../math/ellipse";
import { decompose } from "../math/decomposition";
import { pitchForCoordinate, soundCoordinate } from "../math/normalized";
import { position, spectrum, trackFor, type Frame } from "../math/curve";
import { parseMantra } from "../phonetics/parse";
import { namedRecitation } from "../phonetics/recitations";
import type { ParsedMantra, TimedTarget } from "../phonetics/types";
import { solve, type Plan } from "./inverse";
import { axisPredictor, learn, syllabify, type Estimate, type Predictor, type Unit, type Syllable } from "./sounds";
import { bound, ease, mix, simplify, stop, EDGE, GAP, MAX_STOPS, type Design, type Observation, type Stop } from "./model";

export type Step = Unit & { axis?: Design["axis"]; at:number; start:number; end:number; estimate:Estimate; target?:Stop };
export type Pose = Frame & {
  depth: number;
  ideal: number;
  idealDepth: number;
  pitch: number;
  index: number;
  wave: number;
};
export type Performance = {
  parsed: ParsedMantra;
  steps: Step[];
  plan?: Plan;
  pose(t:number): Pose;
  heat: number[];
  meanDistance: number;
  source: Design["source"];
};

/** A straight requested path has the same clock as its sweep. Earlier
 * editions and the independent depth lane retain cosine interpolation. */
export function lane(times: number[], values: number[],linear=false) {
  return (t:number) => {
    if (t <= times[0]) return values[0];
    let lo=0, hi=times.length-1;
    if (t >= times[hi]) return values[hi];
    while (hi-lo > 1) {
      const middle = (hi+lo)>>1;
      if (times[middle] <= t) lo=middle;
      else hi=middle;
    }
    const u=(t-times[lo])/(times[hi]-times[lo]);
    return mix(values[lo],values[hi],linear ? u : ease(u));
  };
}

export function voiceRange(sound: Design["sound"]) {
  const factor = 2 ** (sound.range / 24);
  return { low:sound.root / factor, high:sound.root * factor };
}

export function pitchAt(height:number, design: Design) {
  if (design.spectrum && design.sound.range) return pitchForCoordinate(height, voiceRange(design.sound));
  return design.sound.root * 2**((height-.5)*design.sound.range/12);
}

function fresh(score: ParsedMantra) {
  return { ...score, timed:score.timed.map(p=>({...p,target:{...p.target}})) };
}

function timedSeeds(words: Syllable[]) {
  const parsed = fresh(parseMantra(words.map(w=>w.word).join(" ")));
  let first = 1;
  const units = words.map(syllable => {
    const start = first;
    first += syllable.ids.length;
    return { syllable, first:start, last:first-1, nucleus:start+syllable.peak };
  });
  if (first !== parsed.timed.length-1) throw new Error("Seed boundary mismatch");
  return { parsed, units };
}

/** Warp the attack and release independently. Every vowel peak lands
 * exactly on its time pin. No breath boundary or adjacent pin is moved. */
function fitTiming(points: TimedTarget[], step:Step) {
  const {first,last,nucleus,at,start,end,target} = step;
  if (!target) return;
  const heavy = target.grip === "Heavy";
  const buzzing = target.grip === "Unsettled";
  const attack = .58 + (heavy ? .26 : .04) - .09*target.weight;
  const tail = buzzing ? .46 : .63 + .13*target.weight;
  const t0 = points[first].t, tc = points[nucleus].t, t1 = points[last].t;
  for (let i=first;i<=last;i++) {
    const p = points[i];
    if (i < nucleus) p.t = at - (at-start)*attack*(tc-p.t)/(tc-t0);
    else if (i > nucleus) p.t = at + (end-at)*tail*(p.t-tc)/(t1-tc);
    else p.t = at;
  }
}

function assign(step:Step, index:number, timed:TimedTarget[], depths:number[], tuning:Design["tuning"]) {
  const { first,last,nucleus,estimate,syllable:s,target } = step;
  fitTiming(timed,step);
  for (let i=first; i<=last; i++) {
    const p = timed[i];
    p.knot = index;
    const center = i === nucleus;
    const offset = center ? 0 : s.spectrum
      ? (p.id === "unknown" ? .5 : soundCoordinate(p.id)) - s.y
      : (i<nucleus ? s.entry : s.exit)-s.y;
    p.focus = step.axis ? bodyAt(verticality(p.target),step.axis) : bound(estimate.y + offset);
    depths[i] = bound(estimate.depth+(center ? 0 : i<nucleus ? -.055 : .055));
    if (target) {
      const a = p.target;
      a.E *= (.61+.39*target.weight)*(center ? 1 : .84);
      if (step.axis) continue;
      if (!s.spectrum) a.phi += .55*tuning.phase + .24*(target.depth-.5);
      a.p = bound(a.p+.28*tuning.openness);
      a.prana = bound(a.prana+.55*tuning.aspiration);
    }
  }
}

/** Every Sanskrit Om uses the same A–U–M sweep, whether standalone or
 * opening a phrase. Explicit phonetic /om/ remains available for comparison. */
export function readChant(text:string) {
  const word=text.trim();
  if(/^(?:ॐ|ओम्|ओं|ओँ|a[ –-]?u[ –-]?[mṃṁ]|oh?[mṃṁ])[.!।॥]*$/iu.test(word.normalize("NFC"))) return "ॐ";
  const title=namedRecitation(text);
  if(title) return title.label;
  if(/[\/\[\]]/.test(word)) return text;
  const om=/[\u0900-\u097f]/u.test(text) ? "ॐ" : "aum";
  return text.replace(/(^|[\s.,|'-])(?:oh?m|o[ṃṁ])(?=$|[\s.,|'-])/giu,"$1"+om);
}

export function perform(design:Design, reports:Observation[]=[], predictor?:Predictor):Performance {
  const predict = design.axis ? axisPredictor(design.axis) : predictor ?? learn(design.personal ? reports : [],design.spectrum);
  const body = design.source === "body";
  const plan = body ? solve(design.stops,design.tuning,predict) : undefined;
  let parsed:ParsedMantra, units:Unit[];
  if (plan) {
    ({parsed,units} = timedSeeds(plan.path.map(m=>m.sound)));
  } else {
    parsed = fresh(parseMantra(design.axis ? readChant(design.text) : design.text));
    if (design.axis) parsed.axis=design.axis;
    if (design.spectrum) parsed.spectrum = true;
    units = syllabify(parsed);
  }
  if (design.spectrum) parsed.spectrum = true;
  if (design.axis) setEllipseTiming(parsed,design.axis,body);
  const timed = parsed.timed;
  const times = units.map((unit,i) => body ? design.stops[i].at : timed[unit.nucleus].t);
  const steps: Step[] = units.map((unit,i) => {
    const at = times[i];
    const start = i === 0 ? 0 : body ? (times[i-1]+at)/2 : (timed[unit.first-1].t+timed[unit.first].t)/2;
    const end = i === times.length-1 ? 1 : body ? (times[i+1]+at)/2 : (timed[unit.last].t+timed[unit.last+1].t)/2;
    return { ...unit, axis:design.axis, at,start,end, estimate:predict(unit.syllable),target:body ? design.stops[i] : undefined };
  });
  const depths:number[] = [];
  steps.forEach((step,i)=>assign(step,i,timed,depths,design.tuning));
  if (design.axis) labelTimes(parsed);
  // Solo cuts, separators and karaoke use the same midpoint rule as the
  // trajectory's active phoneme, after the attack and coda have been fit.
  for (let i=1;i<steps.length;i++) {
    const first=steps[i].first;
    const a=timed[first-1], b=timed[first];
    steps[i-1].end=steps[i].start=((a.cue ?? a.t)+(b.cue ?? b.t))/2;
  }
  depths[0] = depths[1];
  depths[timed.length-1] = depths[timed.length-2];
  const height = lane(times,steps.map(s => s.target?.y ?? s.estimate.y),!!design.axis);
  const targetDepth=lane(times,steps.map(s=>s.target?.depth ?? s.estimate.depth));
  const depth = lane(timed.map(p=>p.cue ?? p.t),depths);
  const track = trackFor(parsed);
  function pose(t:number):Pose {
    const f = track(t);
    const index = f.active.knot ?? 0;
    const z=depth(t);
    return { ...f, ideal:body ? height(t) : f.focus, idealDepth:body ? targetDepth(t):z, index, depth:z,
      pitch:pitchAt(f.ellipse ? 1-f.ellipse.v : f.focus,design), wave:position(f).wave };
  }
  const meanDistance = steps.reduce((sum,s) => sum + (s.target ? Math.abs(s.target.y-s.estimate.y) : 0),0)/steps.length;
  return { parsed,steps,plan,pose,heat:parsed.axis ? shapeMass(track) : parsed.spectrum ? Array.from(decompose(parsed).spatial) : spectrum(parsed,101),meanDistance,source:design.source };
}

/** Turn an arbitrary text into an editable path. Preserve all nuclei when
 * they fit, otherwise approximate the contour by its most salient bends. */
export function remix(score:Performance): Stop[] {
  // A-U-M is one syllable but three different coordinates. Preserve
  // phoneme order through the inverse handoff, including the final hum.
  const anchors = (score.parsed.axis || score.parsed.spectrum) ? score.parsed.timed.slice(1,-1).map(pt=>{
    const f=score.pose(pt.t);
    return stop(pt.t,f.focus,f.nasal ? "Unsettled" : f.prana>.7 ? "Heavy" : "Tight",f.depth,bound(f.E,.1,1));
  }) : score.steps.map(({syllable:s,at,estimate:p}) =>
    stop(at,p.y,s.aspiration>.7 ? "Heavy" : s.coda==="ma" ? "Unsettled" : "Tight",p.depth));
  if (score.parsed.axis && (anchors.length>MAX_STOPS || anchors.some((s,i)=>i && s.at-anchors[i-1].at<GAP))) {
    // Coincident annotations must never acquire their own stretches of time.
    // Preserve the actual path through the bends that the editor can hold.
    return simplify(anchors,MAX_STOPS,true);
  }
  if (anchors.length > MAX_STOPS) {
    const left=anchors[0].at,right=anchors.at(-1)!.at;
    return simplify(anchors.map(s=>({...s,at:mix(EDGE,1-EDGE,(s.at-left)/(right-left))})));
  }
  const leftEdge = score.parsed.axis ? .001 : EDGE;
  const crowded = anchors.some((s,i) => s.at < leftEdge || s.at>1-leftEdge || (i>0 && s.at-anchors[i-1].at < GAP));
  return anchors.map((s,i)=>({...s,at:crowded ? (i+.5)/anchors.length : s.at}));
}
