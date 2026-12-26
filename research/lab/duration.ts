import {durationCurve,durations,verdict,durationCSV,type DurationCurve} from "../hum";
import {type Ruler} from "../instrument";

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const select=el<HTMLSelectElement>("durationPick");
const range=el<HTMLInputElement>("duration");
const fmt=(v:number)=>(v*100).toFixed(1).replace(/\.0$/,"")+"%";
const coord=(v:number)=>v.toFixed(3);
type Params={a:number;b:number;bins:number;guide:Ruler;scores:boolean[];sound:string};
let model:Params;
let chart:DurationCurve;
let last="";
let lines="";
const axis=(fraction:number)=>(fraction-.05)*500/.95;
const pos=(x:number)=>150*(1-x);
const path=(attr:string,d:string)=>`<path ${attr} d="M${d}"/>`;

function draw(curve:DurationCurve){
  const requests=[curve.at(.05)];
  for(let i=52;i<=1024;i++)requests.push(curve.at(i/1024));
  const series=(key:"area"|"power"|"crown")=>requests.map(x=>coord(axis(x.fraction))+","+coord(pos(x[key]))).join("L");
  const grid=[0,.25,.5,.75,1].map(y=>`<path d="M0,${pos(y)}h500" stroke="${y===.5?"#ad997b":"#e0d5bf"}" stroke-width="${y===.5?1.4:1}"/>`).join("");
  return grid+path('stroke="#867253" stroke-width="1.5" stroke-dasharray="5 4"',series("area"))+
    path('stroke="var(--red)" stroke-width="1.8"',series("crown"))+
    path('stroke="var(--green)" stroke-width="2.4"',series("power"));
}
function flag(id:string,b:boolean){
  const item=el(id);
  item.dataset.ok=String(b);
  item.textContent=b?"Conditional match":"Miss";
}
function update(){
  if(!model||!chart)return;
  const {scores,sound}=model;
  const preset=durations.find(x=>x.key===select.value);
  const d=preset?.fraction??Number(range.value)/1000;
  const {v,lower,separate,combined,strict}=verdict(scores,chart,d);
  const sixth=chart.marks[5].name,seventh=chart.marks[6].name;
  const x=coord(axis(d));
  const points=[v.power,v.crown].map((y,i)=>`<ellipse cx="${x}" cy="${coord(pos(y))}" rx="3.25" ry="3.75" fill="${i?"var(--red)":"var(--green)"}" stroke="var(--paper)" stroke-width="1.5"/>`).join("");
  el("durationChart").innerHTML=lines+`<line x1="${x}" x2="${x}" y1="0" y2="150" stroke="#5c5147" stroke-width="1.3"/>${points}`;
  el("durationValue").textContent="M · "+fmt(d);
  range.setAttribute("aria-valuetext",fmt(d)+" of the pass");
  el("humPower").textContent=sixth+" power";
  el("lastPower").textContent=seventh+" power";
  el("humArea").textContent=sixth+" area";
  el("durationLine").textContent=`Power in ${sixth} ${fmt(v.power)} · ${seventh} ${fmt(v.crown)}. Area in ${sixth} ${fmt(v.area)}.`;
  el("lowerSummary").textContent=`${lower} of 5 lower sweeps pass. Om ${chart.seventh?"crosses all seven regions.":"misses at least one region."}`;
  el("separateTitle").textContent=`${sound} at ${sixth}`;
  flag("separateFlag",separate);
  el("separateReason").textContent=`The separate short sweep ${scores[5]?"passes":"misses"} the ${sixth} test. Om ${model.b>chart.edges[6]?"enters":"does not enter"} ${seventh}.`;
  el("combinedTitle").textContent=`Om through ${sixth} to ${seventh}`;
  flag("combinedFlag",combined);
  const detail=strict?"The stricter peak test passes too.":v.peak?"The leading bins are in "+sixth+".":"The leading bins do not all fall in "+sixth+".";
  el("combinedReason").textContent=`The final portion begins at ${fmt(v.start)}. Its area center is ${fmt(v.center)}, ${v.inRegion?"inside":"outside"} ${sixth}. ${detail}`;
}
export function showDuration(p:Params){
  model=p;
  if(!el<HTMLDetailsElement>("timing").open)return;
  const id=[p.a,p.b,p.bins,p.guide].join("/");
  if(id!==last){
    last=id;
    chart=durationCurve(p.a,p.b,p.bins,p.guide);
    lines=draw(chart);
  }
  update();
}
select.innerHTML=durations.map(x=>`<option value="${x.key}">${x.label} · ${fmt(x.fraction)}</option>`).join("")+'<option value="custom">Custom duration</option>';
select.addEventListener("input",()=>{
  const preset=durations.find(x=>x.key===select.value);
  if(preset)range.value=String(Math.round(preset.fraction*1000));
  update();
});
range.addEventListener("input",()=>{select.value="custom";update()});
el("timing").addEventListener("toggle",()=>{if(model)showDuration(model)});
el("durationCSV").addEventListener("click",()=>{
  const data=durationCSV(chart,model.a,model.b,model.bins,model.guide);
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));
  link.download="om-duration-"+model.guide+".csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
});
