/**
 * Controlled alternatives to one final labial hum. See physics/SUFFIX.md.
 * Use the parser's marks, Studio equations and full carrier. Every trial gives
 * the seven consonants the same reading and timing rule. No fitted heights.
 */
import {writeFileSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
import {bodyAt,fullAxis,trajectoryVisits,verticality} from "../src/math/ellipse.ts";
import {sweepThrough} from "../src/math/sweep.ts";
import {core,stimulus} from "./probes.ts";
import {measure,evaluate} from "./instrument.ts";

const cache=process.env.STUDIO_PHYSICS_DATA || join(tmpdir(),"Studio-physics-20261224");
const styles=["studio","equal","even"];
const timings=[{original:true}];
for (const consonant of [.25,.5,1]) for (const ending of [1/3,.5,2/3]) timings.push({consonant,ending});
const cases=[], unique=new Map(), results=[];
const spans=[128,256,384];
const printed=new Set();
const round=x=>Number(x.toFixed(12));

function marks(input,V,early,timing){
  const group=input.parsed.timed.slice(1,-1);
  const visits=trajectoryVisits(input.parsed).map(m=>({...m}));
  assert.equal(visits.length,3);
  assert.equal(group.length,3);
  assert.equal(group[1].target.p,1);
  assert.ok(group[2].target.nasal);
  assert.ok(!group[0].target.nasal);
  // The nasal weight is a control in the model's own 0..1 coordinates.
  // This is not a conversion from the physical area of a velar opening.
  visits[1].v=verticality({...group[1].target,nasal:early});
  if (!timing.original){
    const {consonant,ending}=timing;
    const length=V==="" ? 1 : 2;
    const first=(1-ending)*consonant/(consonant+length);
    visits[0].t=first/2;
    visits[1].t=(first+1-ending)/2;
    visits[2].t=1-ending/2;
  }
  return visits;
}
function compare(v,b){
  const path=sweepThrough(v);
  const row=measure(t=>{
    const ellipse=path(t);
    return {ellipse,focus:bodyAt(ellipse.v,fullAxis),area:ellipse.area};
  },b);
  const groups=styles.map(key=>{
    const {near,portion,main}=evaluate(row,key);
    return {near,portion:portion.map(round),main};
  });
  return {lo:round(row.lo),hi:round(row.hi),mean:round(row.centroid),groups};
}
const sources={};
for(const V of ["","ा"]) for(const ending of ["ं","म्","न्","ण्","ञ्","ङ्"]){
  const words=core.map(s=>s[0]+V+ending);
  const probe=words.map(stimulus);
  sources[words[0]]=probe.map((p,k)=>[words[k],p.phones]);
  for(const early of [0,.25,.5,.75,1]) for(const timing of timings){
    const group=probe.map(p=>marks(p,V,early,timing));
    const key=JSON.stringify(group.map(set=>set.map(({t,v,r})=>[round(t),round(v),round(r)])));
    if(!unique.has(key)){
      const id=results.length;
      unique.set(key,id);
      results.push(spans.map(b=>group.map(v=>compare(v,b))));
      if(!printed.has(ending)){
        console.log(ending,probe[0].phones,group[0].map(x=>[x.t,bodyAt(x.v,fullAxis)]));
        printed.add(ending);
      }
    }
    cases.push({example:words[0],ending,long:Boolean(V),early,timing,id:unique.get(key)});
    if(!V&&ending==="ं"&&timing.original&&!early){
      const refs=probe.map(p=>measure(p.live,256));
      for(let i=0;i<7;i++){
        const a=results.at(-1)[1][i];
        assert.ok(Math.abs(refs[i].centroid-a.mean)<1e-10);
        assert.ok(Math.abs(refs[i].lo-a.lo)<1e-10);
      }
    }
  }
}
assert.equal(cases.length,600);
const summary=[];
for(const [j,guide] of styles.entries())for(const [k,b] of spans.entries()){
  for(const [count,ids] of Object.entries({five:[0,1,2,3,4],palatal:[0,1,2,3,4,5],retroflex:[0,1,2,3,4,6]})){
    const rows=results.map(r=>{
      const trial=ids.map(i=>r[k][i]);
      const groups=trial.map(t=>t.groups[j]);
      const spans=trial.map(t=>t.hi-t.lo);
      const masses=groups.map((v,i)=>v.portion[i]);
      const peaks=groups.map((v,i)=>v.near.length===1 && v.near[0]===i);
      return {
        worst:Math.min(...masses),
        broadest:Math.max(...spans),
        peaks:peaks.filter(Boolean).length,
        majority:masses.filter(x=>x>.5).length,
        joint:masses.filter((x,i)=>x>.5 && peaks[i] && spans[i]<1-1e-10).length,
        ordered:trial.every((v,i)=>!i || v.mean>trial[i-1].mean),
      };
    });
    const max=x=>Math.max(...rows.map(r=>r[x]));
    const row={guide,b,count,n:rows.length,bestWorst:max("worst"),narrowestMax:Math.min(...rows.map(v=>v.broadest)),
      maxPeaks:max("peaks"),maxMajority:max("majority"),maxJoint:max("joint"),
      all:rows.filter(x=>x.joint===ids.length).length,ordered:rows.filter(x=>x.ordered).length};
    summary.push(row);
    if(count==="five")console.log(row);
  }
}
mkdirSync(cache,{recursive:true});
writeFileSync(join(cache,"coda.json"),JSON.stringify({styles,spans,cases,sources,summary,results})+"\n");
console.log(cases.length,"conditions",results.length,"distinct sets of marks");
