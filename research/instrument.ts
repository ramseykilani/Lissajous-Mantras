import {carrierFourier} from "../src/math/fourier";
import {centersOf} from "../src/studio/centers";
import {position,lipRatio,slowContact,within,reference,type Curve,type Location,type Dynamics,type Gesture} from "./paths";
import {core,stimulus} from "./probes";
import profile from "./results/carry-profile.json";

export type Apparatus="published"|"cubic"|"local"|"measured";
export type Ruler="studio"|"equal"|"even";
export interface Trial {
  model:Apparatus;
  location:Location;
  motion:Dynamics;
  a:number;
  b:number;
  shared:boolean;
  sixth:"palatal"|"retroflex";
  bins:number;
}

export function landmarks(ruler:Ruler){
  return centersOf("chakras").map((p,i)=>({
    name:ruler==="equal" ? "Band "+(i+1) : p.name,
    y:ruler==="equal" ? (i+.5)/7 : ruler==="even" ? i/6 : p.y
  }));
}
export function borders(guide:ReturnType<typeof landmarks>){
  return [0,...guide.slice(1).map(({y},i)=>Math.round((guide[i].y+y)*5e13)/1e14),1];
}
export function nearest(h:number,limits:number[]){
  let k=0;
  const value=Math.round(h*1e14)/1e14;
  while(k<limits.length-2 && value>=limits[k+1]) k++;
  return k;
}
const tokens=new Map<string,Gesture>();
export function token(text:string){
  let g=tokens.get(text);
  if(!g){
    g=stimulus(text).token;
    if(!g) throw Error("Choose a simple oral onset, vowel and nasal.");
    tokens.set(text,g);
  }
  return g;
}
export function decaying(g:Gesture,local:Curve):Curve {
  const [a,b,c]=g.visits.map(p=>p.t);
  const start=(a+b)/2,end=(b+c)/2;
  const x=[a,start,(start+b)/2,b,(b+end)/2,b+.8*(end-b),c];
  const y=[...profile,0];
  return t=>{
    const base=g.published(t);
    const k=x.findIndex(z=>z>=t);
    const r=k<0 ? 0 : k===0 ? 1 : y[k-1]+(y[k]-y[k-1])*(t-x[k-1])/(x[k]-x[k-1]);
    return {...base,focus:base.focus+r*(local(t).focus-base.focus)};
  };
}
export function derive(text:string,s:Trial):Curve {
  const g=token(text);
  const zone=position(g.initial,s.location);
  const local=within(g,zone,s.motion);
  const f=s.model==="published" ? g.published : s.model==="cubic" ? slowContact(g,3,s.location) :
    s.model==="measured" ? decaying(g,local) : local;
  return s.shared ? t=>{
    const p=f(t);
    return {...p,focus:s.a+(s.b-s.a)*p.focus};
  } : f;
}

/** Extract the curves, including Om, before choosing any display guide. */
export function readings(s:Trial) {
  const words=[...core.slice(0,5),core[s.sixth==="palatal" ? 5 : 6]];
  return [...words.map(text=>derive(text,s)),reference(s.a,s.b)].map(f=>measure(f,s.bins));
}
export function measure(f:Curve,bins=256) {
  const spec=carrierFourier(f,1024,32,bins);
  const path=Array.from({length:1025},(_,i)=>f(i/1024));
  const h=path.map(p=>p.focus);
  const lo=Math.min(...h),hi=Math.max(...h);
  const sum=spec.power.reduce((a,b)=>a+b,0);
  const centroid=spec.power.reduce((a,b,i)=>a+b*spec.heights[i],0)/sum;
  const peaks=spec.power.flatMap((v,i,p)=>v>=.99 && v>=(p[i-1]??0) && v>=(p[i+1]??0) ? [spec.heights[i]]:[]);
  return {f,spec,path,lo,hi,centroid,peaks};
}
export type Reading=ReturnType<typeof measure>;
export function evaluate(row:Reading,guide:Ruler) {
  const limits=borders(landmarks(guide));
  const {power,heights}=row.spec;
  const near=new Set<number>();
  const share=Array<number>(7).fill(0);
  let sum=0;
  power.forEach((v,i)=>{
    const k=nearest(heights[i],limits);
    if(v>=.99) near.add(k);
    share[k]+=v;
    sum+=v;
  });
  const portions=share.map(p=>p/sum);
  return {near:Array.from(near),portion:portions,main:portions.indexOf(Math.max(...portions))};
}
export function agrees(row:Reading,guide:Ruler,expected:number,width:number){
  const {near,portion}=evaluate(row,guide);
  return near.length===1 && near[0]===expected && portion[expected]>.5 && row.hi-row.lo<width-1e-10;
}
export function tableCSV(rows:Reading[],names:string[],s:Trial,guide:Ruler){
  // Only generated labels and numbers, no user input or personal metadata.
  const fields=["sound","model","start_limit","end_limit","shared","guide","spacing","origin","width",
    "ipa_refinement","reverse","margin","mode","clock","common","bins","sample","t","h","area","aspect_v",
    "bin_height","relative_power","teeth_to_lips"];
  const lines=[fields.join(",")];
  rows.forEach(({path,spec},j)=>{
    const {spacing,origin,width,refined,reverse,inset}=s.location;
    const prefix=[names[j],s.model,s.a,s.b,s.shared,guide,spacing,origin,width,refined,reverse,inset,
      s.motion.mode,s.motion.clock,s.motion.common,s.bins];
    path.forEach((p,k)=>{
      lines.push([...prefix,k,k/(path.length-1),p.focus,p.area,p.ellipse.v,
        spec.heights[k]??"",spec.power[k]??"",s.model==="published"?"":lipRatio(s.location)].join(","));
    });
  });
  return lines.join("\r\n")+"\r\n";
}
