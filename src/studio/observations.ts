import { articulationPath, bodyAt, chantingAxis, fullAxis, isAxis, verticality, type BodyAxis } from "../math/ellipse";
import { unit } from "../math/normalized";
import { passageTimes, sweepThrough } from "../math/sweep";
import { getTarget } from "../phonetics/registry";
import { parseMantra } from "../phonetics/parse";
import { parseDevanagari } from "../phonetics/devanagari";
import { japaneseMu, tibetanMani } from "../phonetics/recitations";
import type { Performance } from "./score";

export type Mark = number | "none" | "skip";
export type Landmark = { id:string; v:number; t?:number; target?:number; felt:Mark };
export type ObservationRun = {
  rule:"ellipse-1"|"sweep-2"|"sweep-3"; when:number; axis:BodyAxis; text:string; note:string;
  points:Landmark[];
  mode?:"mental"|"voiced";
  trace?:number[];
  wholeNone?:true;
};

export function newRun(score:Performance, targets?:readonly number[]):ObservationRun {
  const {axis,timed,label}=score.parsed;
  if (!axis || score.parsed.unknown.length) throw new Error("Check the spelling before testing.");
  if (targets && targets.length!==timed.length-2) throw new Error("A fitted sequence needs one target per sound.");
  const points:Landmark[]=timed.slice(1,-1).map((p,i)=>{
    // Sampling 1 - .975 produces a number just above .025 and can turn
    // a silent limit into a second radius fade when replayed.
    const v=verticality(p.target);
    const step=score.steps[p.knot!];
    const target=targets?.[i] ?? (step.nucleus===i+1 ? step.target?.y : undefined);
    return {id:p.id,v,t:p.t,...(target===undefined ? {} : {target}),felt:"skip"};
  });
  return {rule:"sweep-3",when:Date.now(),axis:{...axis},text:label,note:"",points};
}

export function isAum(run:ObservationRun) {
  return run.points.map(p=>p.id).join(" ")==="a u ma" && Math.abs(run.points[1].v-.5)<1e-10;
}

/** A and M determine an affine map, leaving the U observation unused.
 * Never silently fit the hypothesis to the same observations being scored. */
export function suggestedAxis(run:ObservationRun):BodyAxis|undefined {
  if(!isAum(run)) return;
  const [a,,m]=run.points;
  if(typeof a.felt!=="number" || typeof m.felt!=="number") return;
  const va=Math.sin(Math.PI*a.v/2)**2, vm=Math.sin(Math.PI*m.v/2)**2;
  const slope=(a.felt-m.felt)/(va-vm);
  const intercept=m.felt-slope*vm;
  const proposal={vertical:unit(intercept+slope),horizontal:unit(intercept)};
  return isAxis(proposal) && proposal.vertical<proposal.horizontal ? proposal : undefined;
}

export function observationStats(runs:ObservationRun[]) {
  let count=0,none=0,skipped=0,onTarget=0;
  let current=0,middle=0,goal=0;
  for(const {points,axis} of runs) {
    for(const p of points) {
      if (p.felt==="skip") {skipped++; continue;}
      if (p.felt==="none") {none++;continue;}
      count++;
      current+=Math.abs(p.felt-bodyAt(p.v,axis));
      // A narrow custom range should have to beat a constant guess
      // inside the same range, even if the entire range is near one end.
      middle+=Math.abs(p.felt-bodyAt(.5,axis));
      if(p.target!==undefined) {
        onTarget++;
        goal+=Math.abs(p.felt-p.target);
      }
    }
  }
  return {count,none,skipped,onTarget,
    current:count ? current/count : null,
    middle:count ? middle/count : null,goal:onTarget ? goal/onTarget : null};
}

// Keep a freehand observation independent of letter positions. The full
// horizontal stroke spans one pass. Resampling removes pointer event rate
// from the comparison and preserves the two drawn boundaries.
export const intervals=128;
type Sample={at:number;y:number};
export function normalizeStroke(stroke:readonly Sample[]):number[] {
  const path:Sample[]=[];
  for(const p of stroke) {
    if(!Number.isFinite(p.at) || !Number.isFinite(p.y)) continue;
    const at=unit(p.at);
    while(path.length && path.at(-1)!.at>=at) path.pop();
    path.push({at,y:unit(p.y)});
  }
  if(path.length<2) return [];
  const width=path.at(-1)!.at-path[0].at;
  let i=1;
  return Array.from({length:intervals+1},(_,j)=>{
    const t=path[0].at+width*j/intervals;
    while(i<path.length-1 && path[i].at<t) i++;
    const a=path[i-1],b=path[i];
    return unit(a.y+(b.y-a.y)*(t-a.at)/(b.at-a.at));
  });
}

export function trialPath(run:ObservationRun) {
  if(run.rule==="sweep-3") return sweepThrough(articulationPath(run.points));
  const automatic=passageTimes(run.points.map(p=>p.v));
  return sweepThrough(run.points.map((p,i)=>({v:p.v,t:p.t ?? automatic[i]})));
}

/** Uniform midpoint quadrature. No body prediction is assigned to either
 * zero-area instant. A drawing represents one trial, not 128 trials. */
export function traceStats(run:ObservationRun) {
  if(run.trace?.length!==intervals+1) throw new Error("A complete drawing is required.");
  const path=trialPath(run);
  let current=0,middle=0;
  const center=bodyAt(.5,run.axis);
  for(let j=0;j<intervals;j++) {
    const y=(run.trace[j]+run.trace[j+1])/2;
    const {v}=path((j+.5)/intervals);
    current+=Math.abs(y-bodyAt(v,run.axis));
    middle+=Math.abs(y-center);
  }
  return {current:current/intervals,middle:middle/intervals};
}

/** Compare the same reports to both versions of the lip term. Sound
 * marks use only affected positions. For unpinned drawings, recompute the
 * complete pass at the same angular pacing rule, including coincident
 * gestures that split or merge when the lip term is switched off. */
export function roundingComparison(runs:readonly ObservationRun[],kind:"drawing"|"marks") {
  let count=0,refined=0,base=0;
  for(const run of runs) {
    if(run.rule!=="sweep-3" || run.wholeNone || !!run.trace!==(kind==="drawing")) continue;
    const plain=run.points.map(p=>({...p,v:verticality(getTarget(p.id)),t:undefined}));
    const changed=(i:number)=>Math.abs(plain[i].v-run.points[i].v)>1e-10;
    if(kind==="drawing") {
      if(!plain.some((_,i)=>changed(i)) || plain.some(p=>p.target!==undefined)) continue;
      refined+=traceStats(run).current;
      base+=traceStats({...run,points:plain}).current;
      count++;
    } else {
      run.points.forEach((p,i)=>{
        if(!changed(i) || typeof p.felt!=="number") return;
        refined+=Math.abs(p.felt-bodyAt(p.v,run.axis));
        base+=Math.abs(p.felt-bodyAt(plain[i].v,run.axis));
        count++;
      });
    }
  }
  return count ? {count,refined:refined/count,base:base/count} : undefined;
}

/** Score the same reports against fixed alternatives without fitting them.
 * Each drawing is one report. Sound marks are pooled separately. */
export function rangeComparison(runs:readonly ObservationRun[],kind:"drawing"|"marks") {
  const selected=runs.filter(run=>run.rule!=="ellipse-1" && !run.wholeNone && !!run.trace===(kind==="drawing"));
  const count=kind==="drawing" ? selected.length : observationStats(selected).count;
  if(!count) return;
  const rows=[chantingAxis,fullAxis].map(axis=>{
    const candidates=selected.map(run=>({...run,axis}));
    if(kind==="marks") {
      const {current,middle}=observationStats(candidates);
      return {axis,up:current!,fixed:middle!};
    }
    const trials=candidates.map(traceStats);
    const mean=(key:keyof ReturnType<typeof traceStats>)=>trials.reduce((sum,x)=>sum+x[key],0)/count;
    return {axis,up:mean("current"),fixed:mean("middle")};
  });
  return {count,rows};
}

export function readRun(run:ObservationRun):ObservationRun {
  function requireValid(ok:unknown):asserts ok {
    if(!ok) throw new Error("Check the format of the saved observations.");
  }
  const inside=(v:number)=>Number.isFinite(v) && v>=0 && v<=1;
  requireValid(run && (run.rule==="ellipse-1" || run.rule==="sweep-2" || run.rule==="sweep-3") && Number.isFinite(run.when) && run.when>=0 && run.when<=8.64e15);
  requireValid(typeof run.text==="string" && run.text.length>0 && run.text.length<=2400 && isAxis(run.axis));
  requireValid(typeof run.note==="string" && run.note.length<=600 && Array.isArray(run.points));
  const parsed=parseMantra(run.text);
  // Older reports stored literal Sanskrit positions, including ṃ before g
  // and the plain u used for 無. Validate against their historical geometry.
  const current=run.rule==="sweep-3";
  const literal=!current && run.text!==japaneseMu && run.text!==tibetanMani ? parseDevanagari(run.text) : undefined;
  const ids=literal?.ids ?? parsed.timed.map(p=>p.id);
  requireValid(parsed.label===run.text && !(literal ?? parsed).unknown.length && run.points.length===ids.length-2);
  requireValid(run.mode===undefined || run.mode==="mental" || run.mode==="voiced");
  const timed=run.rule!=="ellipse-1";
  requireValid(run.wholeNone===undefined || run.wholeNone===true && timed && run.trace===undefined);
  if(run.trace!==undefined) requireValid(timed && Array.isArray(run.trace) &&
    run.trace.length===intervals+1 && run.trace.every(inside));
  const points=run.points.map((p,i)=>{
    const target=current ? parsed.timed[i+1].target : getTarget(ids[i+1]);
    requireValid(p && p.id===ids[i+1] && inside(p.v) && Math.abs(p.v-verticality(target))<1e-10);
    requireValid(p.felt==="none" || p.felt==="skip" || inside(p.felt));
    requireValid(p.target===undefined || inside(p.target));
    if(timed) {
      const last=run.points[i-1];
      requireValid(typeof p.t==="number" && p.t>0 && p.t<1 && (!last ||
        p.t>last.t! || (p.t===last.t && p.v===last.v)));
    }
    return {id:p.id,v:p.v,...(timed ? {t:p.t} : {}),...(p.target===undefined ? {} : {target:p.target}),felt:p.felt};
  });
  requireValid(run.trace || run.wholeNone ? points.every(p=>p.felt==="skip") : points.some(p=>p.felt!=="skip"));
  return {rule:run.rule,when:run.when,axis:{vertical:run.axis.vertical,horizontal:run.axis.horizontal},
    text:run.text,note:run.note,points,...(run.mode ? {mode:run.mode} : {}),...(run.trace ? {trace:[...run.trace]} : {}),...(run.wholeNone ? {wholeNone:true as const} : {})};
}
