/** Independent experimental coordinate transform. No words, body landmarks or
 * scoring rules enter these functions. See SWEEPS.md for assumptions. */
import fractions from "./results/tract-fractions.json";
import {bodyAt, fullAxis, heightLimit, trajectoryVisits, verticalityAt} from "../src/math/ellipse";
import {ellipseAt, fullSweep, limits, sweepThrough} from "../src/math/sweep";
import {ipa} from "../src/phonetics/notation";
import {S_DANTA, S_KANTHA, S_MURDHA, S_OSHTHA, S_TALU} from "../src/phonetics/registry";
import type {ParsedMantra, TimedTarget} from "../src/phonetics/types";

export type Sample = {ellipse:ReturnType<typeof ellipseAt>; area:number; focus:number};
export type Curve = (t:number)=>Sample;
const clamp = (x:number)=>Math.min(1,Math.max(0,x));
const half = (t:number)=>.5-.5*Math.cos(Math.PI*t);
const lerp = (a:number,b:number,x:number)=>a+(b-a)*x;
function sample(ellipse:Sample["ellipse"],focus=bodyAt(ellipse.v,fullAxis)):Sample {
  return {ellipse,focus,area:ellipse.area};
}

/** Same rising shape for every span. Height changes independently of aspect. */
export function reference(a=0,b=1):Curve {
  if(!(0<=a && a<b && b<=1)) throw new RangeError("Choose ascending limits in [0, 1].");
  return t=>{
    const e=fullSweep(t);
    return sample(e,a===0 && b===1 ? undefined : lerp(a,b,bodyAt(e.v,fullAxis)));
  };
}

const sites = [S_KANTHA,S_TALU,S_MURDHA,S_DANTA,S_OSHTHA];
// Rough centers of the five colored vowel classes in the owner's illustration.
// These are pixels in a drawing. Consonants using them are an extrapolation.
const marks = [[1124,1083],[1260,821],[1587,730],[1939,786],[2033,918]];
const d = [0];
for(let i=1;i<marks.length;i++){
  d.push(d[i-1]+Math.hypot(marks[i][0]-marks[i-1][0],marks[i][1]-marks[i-1][1]));
}
export const spaces = {
  ordinal:sites, arc:d.map(x=>x/d[4]), horizontal:marks.map(([x])=>(x-marks[0][0])/(marks[4][0]-marks[0][0])),
};
export const origins = ["throat","palatal","retroflex","dental","labial","labiodental","studio"] as const;
export const widths = ["bisect","nearest","fixed"] as const;
export type Location = {
  spacing:keyof typeof spaces|"vowel"|"closure"|"custom";
  lipFraction?:number; refined:boolean; reverse:boolean; inset:boolean;
  origin:typeof origins[number]; width:typeof widths[number];
};
export const baseLocation:Location = {
  spacing:"ordinal",refined:true,reverse:false,inset:true,origin:"dental",width:"bisect"
};
export const clocks = ["cosine","acceleration","jerk"] as const;
export const modes = ["local","fade","full","project","travel"] as const;
export type Dynamics = {
  mode:typeof modes[number]; clock:typeof clocks[number]; common:number;
};
export const baseDynamics:Dynamics={mode:"local",clock:"cosine",common:0};
export type Cell={from:number;to:number;site:number};
function labiodental(p:TimedTarget){
  return /^[ʋvf]/u.test(p.phone ?? ipa[p.id]);
}
// These additional sensitivities keep three equal posterior steps. The
// measured fraction is a single anatomical constraint, not a complete tract.
export function placeScale({spacing,lipFraction}:Location):number[]{
  if(spacing==="arc"||spacing==="ordinal"||spacing==="horizontal") return spaces[spacing];
  const q=spacing==="custom"?lipFraction:fractions[spacing];
  if(q===undefined || !Number.isFinite(q) || q<=0 || q>=1) throw RangeError("Invalid lip fraction");
  return [0,(1-q)/3,2*(1-q)/3,1-q,1];
}
export function lipRatio(location:Location):number{
  return 1-placeScale(location)[3];
}
export function position(p:TimedTarget,opts:Location):Cell {
  const {refined,origin,width,inset,reverse}=opts;
  const x=placeScale(opts);
  const between=(x[3]+x[4])/2;
  const all=[...x,between];
  const inventory=refined ? all : x;
  const source=refined && labiodental(p) ? between : x[sites.indexOf(p.target.s)];
  if(!Number.isFinite(source)) throw Error("Outside the five source places");
  function project(s:number) {
    const q=origin==="studio" ? s/2 : Math.abs(s-all[origins.indexOf(origin)]);
    return reverse ? 1-q : q;
  }
  const unique=inventory.map(project).sort((a,b)=>a-b).filter((v,i,a)=>!i || v-a[i-1]>1e-10);
  const c=project(source);
  const i=unique.findIndex(z=>Math.abs(z-c)<1e-10);
  const left=i ? c-unique[i-1] : unique[1]-c;
  const right=i<unique.length-1 ? unique[i+1]-c : c-unique[i-1];
  // Fixed is one original ordinal step. Nearest uses the closer gap on both sides.
  const w=width==="fixed" ? 1/(sites.length-1) : Math.min(left,right);
  const q=(u:number)=>inset ? heightLimit+(1-2*heightLimit)*clamp(u) : clamp(u);
  return {
    site:q(c),from:q(c-(width==="bisect" ? left : w)/2),to:q(c+(width==="bisect" ? right : w)/2),
  };
}
function progress(t:number,clock:Dynamics["clock"]){
  if(clock==="cosine") return half(t);
  return clamp(clock==="acceleration" ? t*t*(3-2*t) : t*t*t*(10+t*(-15+6*t)));
}

/** Only single oral constriction → simple open vowel → nasal is in scope. */
export function gesture(parsed:ParsedMantra) {
  const phones=parsed.timed.slice(1,-1);
  const visits=trajectoryVisits(parsed);
  if(phones.length!==3 || visits.length!==3 || phones[0].target.nasal || phones[0].target.p>=1 ||
    phones[1].target.p!==1 || !phones[2].target.nasal || visits.some((m,i)=>m.index!==i))
    throw Error("Requires a single initial oral constriction, simple vowel and final nasal");
  const path=sweepThrough(visits);
  const published:Curve=t=>sample(path(t));
  const {from,to}=limits(visits.map(m=>m.v));
  const knots=[{v:from,t:0},...visits,{v:to,t:1}];
  const distance=[0];
  for(let i=1;i<knots.length;i++) distance.push(distance[i-1]+Math.abs(knots[i].v-knots[i-1].v));
  const total=distance.at(-1)!;
  function travel(t:number){
    if(t>=1) return 1;
    if(!total) return half(t);
    const i=knots.findIndex(m=>m.t>t)-1;
    return clamp((distance[i]+Math.abs(path(t).v-knots[i].v))/total);
  }
  return {initial:phones[0],visits,published,travel};
}
export type Gesture=ReturnType<typeof gesture>;

/** Local motion and the pass's common component are separable. "common" moves
 * focus only. The selected carrier always uses the area of the displayed ellipse. */
export function within(g:Gesture,cell:Cell,opts:Dynamics):Curve {
  const {mode,clock,common}=opts;
  if(!(common>=0 && common<=1)) throw Error("Invalid mixing fraction");
  return t=>{
    const live=g.published(t);
    const u=mode==="project" ? live.focus : mode==="travel" ? g.travel(t) : progress(t,clock);
    const h=lerp(cell.from,cell.to,u);
    const r=t===0 || t===1 ? 0 : Math.sin(Math.PI*t);
    const e=mode==="project" || mode==="travel" ? live.ellipse :
      mode==="full" ? ellipseAt(verticalityAt(u,fullAxis)) :
      ellipseAt(verticalityAt(h,fullAxis),mode==="fade" ? r*r : r);
    return sample(e,lerp(h,live.focus,common));
  };
}

/** Earlier, answer-aware experiment. A negative control for local motion. */
export function slowContact(g:Gesture,power=3,location=baseLocation):Curve {
  const marks=g.visits.map(m=>({...m}));
  marks[0].v=verticalityAt(position(g.initial,location).site,fullAxis);
  const path=sweepThrough(marks);
  const a=marks[0].t,b=marks[1].t;
  return t=>sample(path(t<a ? a*(1-(1-t/a)**power) :
    t<b ? a+(b-a)*((t-a)/(b-a))**power : t));
}
