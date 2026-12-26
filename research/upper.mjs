// Additional source readings and timing exercises, independent of the local-cell transform.
import {writeFileSync,mkdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {bodyAt,fullAxis,trajectoryVisits} from "../src/math/ellipse.ts";
import {sweepThrough} from "../src/math/sweep.ts";
import {stimulus,core,oral} from "./probes.ts";
import {measure} from "./instrument.ts";

const stems=core.map(s=>s[0]);
const words=[...stems,"क्ष","उ","ऊ","अ","इ"].flatMap(v=>["ं","ँ","म्"].map(m=>v+m));
const rows=[...new Set([...words,...oral,"ॐ","ओं","ओम्"])].map(word=>{
  const p=stimulus(word);
  const marks=trajectoryVisits(p.parsed);
  const profiles={};
  // Normalized times are centers of consecutive duration slots, including a
  // closing slot. The signal still interpolates continuously through marks.
  const groups=p.parsed.timed.slice(1,-1);
  const timing=(c,n)=>{
    const units=groups.map(m=>m.target.p>=.99?1:m.target.nasal?0:c);
    const before=units.reduce((a,b)=>a+b,0);
    const weights=units.map(x=>x===0?n:(1-n)*x/before);
    let t=0;
    const changed=marks.map((p,i)=>{
      t+=weights[i];
      return {...p,t:t-weights[i]/2};
    });
    const motion=sweepThrough(changed);
    return t=>{
      const ellipse=motion(t);
      return {ellipse,focus:bodyAt(ellipse.v,fullAxis),area:ellipse.area};
    };
  };
  function add(name,f){
    const z=measure(f);
    profiles[name]={power:z.spec.power,lo:z.lo,hi:z.hi,centroid:z.centroid};
    if((word==="क्षं" && name==="studio") || ["उँ","ऊं","अं","इं"].includes(word)){
      profiles[name].h=z.path.map(x=>x.focus);
      profiles[name].area=z.path.map(x=>x.area);
    }
  }
  add("studio",p.live);
  const open=groups.filter(m=>m.target.p>=.99);
  const nasal=groups.filter(m=>m.target.nasal);
  if(open.length===1 && nasal.length===1 && groups.at(-1).target.nasal && groups.length===marks.length){
    for(const c of [.25,.5,1])for(const n of [1/3,.5,2/3]){
      if(groups.length===2&&c!==.5)continue;
      add(c+"/"+n.toFixed(3),timing(c,n));
    }
  }
  return {word,phones:p.phones,ids:groups.map(m=>m.id),times:marks.map(k=>k.t),profiles};
});
const cache=process.env.STUDIO_PHYSICS_DATA || join(tmpdir(),"Studio-physics-20261224");
mkdirSync(cache,{recursive:true});
writeFileSync(join(cache,"upper.json"),JSON.stringify(rows));
console.log(rows.length,"readings",rows.reduce((n,v)=>n+Object.keys(v.profiles).length,0),"trials");
for(const r of rows.filter(v=>["क्षं","उँ","उं","उम्","हं","हँ","हम्","ॐ"].includes(v.word))){
  console.log(r.word,r.phones,r.ids,r.profiles.studio.lo,r.profiles.studio.hi);
}
