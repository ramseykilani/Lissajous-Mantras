// Rebuild all numerical inputs from the working Studio parser and equations.
// Run with node_modules/.bin/vite-node research/export.mjs.
import {existsSync,mkdirSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {execFileSync} from "node:child_process";
import {build} from "esbuild";
import {carrierFourier} from "../src/math/fourier.ts";
import {centersOf} from "../src/studio/centers.ts";
import {all,core,oral,stimulus} from "./probes.ts";
import {reference,within,position,slowContact,spaces,origins,widths,clocks,modes,baseLocation,baseDynamics} from "./paths.ts";

// Use the actual archived code for the old, explicitly calibrated comparison.
// Build only the necessary math modules, in memory. No checkout or writes to git.
async function oldStudio(){
  const rev="c75bd4fed06e9e844cbde44f44ee44e67173ee68";
  // The portable source archive includes this matching subset so a clean
  // unpack can reproduce the historical comparison without any Git history.
  const archived=join(process.cwd(),"research","historical",rev);
  const git=path=>existsSync(archived) ? readFileSync(join(archived,path),"utf8") :
    execFileSync("git",["show",rev+":"+path],{encoding:"utf8"});
  const result=await build({
    stdin:{contents:`export * from './src/math/sweep'
export * from './src/math/ellipse'
export * from './src/phonetics/registry'`,resolveDir:process.cwd()},
    loader:{".csv":"text"},format:"esm",write:false,bundle:true,plugins:[{
      name:"archived-math",
      setup(build){
        build.onLoad({filter:/\.ts$/},args=>{
          const path=args.path.replaceAll("\\","/").split("/src/")[1];
          if(!path || !/^(math|phonetics)\/[a-zA-Z]+\.ts$/.test(path))throw Error(args.path);
          return {contents:git("src/"+path),loader:"ts"};
        });
      }
    }]
  });
  const url="data:text/javascript;base64,"+Buffer.from(result.outputFiles[0].contents).toString("base64");
  return import(/* @vite-ignore */ url);
}
const old=await oldStudio();
const cache=process.env.STUDIO_PHYSICS_DATA || join(tmpdir(),"Studio-physics-20261224");
mkdirSync(cache,{recursive:true});
const probes=all.map(stimulus);
const principal=core.map(k=>probes.find(p=>p.text===k));
const rows=probes.filter(p=>p.token && oral.includes(p.text));
const places=[];
for(const spacing in spaces) for(const refined of [true,false]) for(const origin of origins)
for(const reverse of [false,true]) for(const inset of [true,false]) for(const width of widths){
  const config={spacing,refined,origin,reverse,inset,width};
  places.push({config,cells:principal.map(p=>position(p.token.initial,config))});
}
function historic(p){
  const parsed={...p.parsed,timed:p.parsed.timed.map(m=>({...m,target:old.getTarget(m.id)}))};
  old.setEllipseTiming(parsed,old.fullAxis);
  const f=old.sweepThrough(old.trajectoryVisits(parsed));
  return t=>{
    const e=f(t);
    return {focus:old.bodyAt(e.v,old.fullAxis),area:e.area,ellipse:e};
  };
}
const dynamics=modes.flatMap(mode=>(["travel","project"].includes(mode)?["cosine"]:clocks)
  .map(clock=>({mode,clock,common:0})));
const n=4096;
function trace(f){
  const frames=Array.from({length:n+1},(_,j)=>f(j/n));
  return {height:frames.map(x=>x.focus),area:frames.map(x=>x.area)};
}
const results=principal.map(p=>({
  text:p.text,phones:p.phones,times:p.token.visits.map(m=>m.t),live:trace(p.live),old:trace(historic(p)),
  cubic:trace(slowContact(p.token)),distance:trace(slowContact(p.token,1)),
  travel:Array.from({length:n+1},(_,j)=>p.token.travel(j/n)),
  reference:position(p.token.initial,baseLocation)
}));
function spectrum(f){
  const a=carrierFourier(f);
  return {power:a.power,energy:a.bandEnergy};
}
const checks=principal.map(p=>{
  const z=position(p.token.initial,baseLocation);
  return [spectrum(p.live),spectrum(slowContact(p.token)),...dynamics.map(d=>spectrum(within(p.token,z,d)))];
});
const baseline=probes.map(p=>{
  const z=p.token && oral.includes(p.text) ? position(p.token.initial,baseLocation) : undefined;
  return {text:p.text,phones:p.phones,ids:p.parsed.timed.slice(1,-1).map(k=>k.id),
    live:spectrum(p.live),local:z && spectrum(within(p.token,z,baseDynamics)),cell:z};
});
const named=stimulus("ॐ");
const ref=reference();
const mismatch=Array.from({length:n+1},(_,i)=>i/n).filter(t=>{
  const a=ref(t),b=named.live(t);
  return a.focus!==b.focus || a.area!==b.area || a.ellipse.v!==b.ellipse.v;
});
if(mismatch.length) throw Error("Om mismatch "+mismatch[0]);
const out={n,centers:centersOf("chakras"),places,results,dynamics,checks,baseline,om:spectrum(ref)};
const path=join(cache,"studio.json");
writeFileSync(path,JSON.stringify(out));
console.log(path,places.length,"positions x",dynamics.length,"gestures",rows.length,"oral contrasts");
console.table(baseline.map(({text,phones,ids,cell})=>({text,phones:phones.join(" "),ids:ids.join(" "),local:!!cell})));
