import {showDuration} from "./duration";
import {panels,limitsSummary,tailReport} from "./panels";
import {inkReady,paintArea} from "../../src/studio/ink";
import {seatedFigure} from "../../src/studio/seated";
import {lightAt} from "../../src/studio/light";
import {ipa} from "../../src/phonetics/notation";
import {oral,core,stimulus} from "../probes";
import {placeScale,lipRatio,baseLocation,baseDynamics,type Dynamics,type Location} from "../paths";
import {agrees,borders,derive,evaluate,landmarks,measure,nearest,readings,tableCSV,token,
        type Apparatus,type Reading,type Ruler,type Trial} from "../instrument";

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const input=(id:string)=>el<HTMLInputElement>(id);
const share=(n:number)=>n>0&&n<.005?"<1%":n<1&&n>.995?">99%":pct(n,0);
const pct=(n:number,d=1)=>(n*100).toFixed(d).replace(/\.0$/,"")+"%";
const coord=(n:number)=>n.toFixed(2);
const height=(h:number)=>coord(100*(1-h));
const horizontal=(h:number)=>coord(4+92*h);
const pathString=(points:string[])=>"M"+points.join("L");
const gradient=Array.from({length:49},(_,i)=>
  `<stop stop-color="${lightAt(i/48).color}" offset="${i/48}"/>`).join("");
const portrait=seatedFigure();
portrait.setAttribute("viewBox","-38 2 314 332");
portrait.insertAdjacentHTML("beforeend",`<g id="stations"></g><g id="eye"><circle r="8" fill="#fff"/>
  <circle id="pigment" r="5.8"/></g>`);
el("portrait").append(portrait);
const canvas=el<HTMLCanvasElement>("shape");
const ctx=canvas.getContext("2d")!;
const pp=(v:string)=>v.normalize("NFC").replaceAll("̃","◌̃");
const state:Trial={model:"local",location:{...baseLocation},motion:{...baseDynamics},a:0,b:1,shared:false,
  sixth:"palatal",bins:256};
let guide:Ruler="studio",view="power",chosen=6,t=.5;
let active:Reading[]=[],playing=false,last=0,raf=0;
let pick:Reading|undefined,control="";
let names:string[]=[],phonemes:string[]=[];
const pronunciations=new Map<string,string>();
let inventoryDirty=true;
let needPaint=false;
const note:Record<Apparatus,string>={
  published:"Every seed returns to the same vowel and hum. Watch the full excursion, even when its tallest peak is near the base.",
  cubic:"Slowing down near contact can move the tallest peak. The tongue recordings gave little support for this timing.",
  local:"The initial articulation sets a small interval for the whole syllable. This is a hypothesis about attention, with no measured body coordinates.",
  measured:"The initial gesture fades into Studio’s shared path. The decay comes from a French speaker’s movements. Its use here is experimental."
};

function tract(scores:boolean[]){
  const published=state.model==="published";
  el("tract").hidden=published;
  if(published)return;
  const scale=placeScale(state.location),selected=state.location.spacing;
  const gap=lipRatio(state.location);
  const on=pct(gap);
  input("gap").value=String(Math.round(1000*gap));
  input("gap").setAttribute("aria-valuetext",on);
  el("gapNumber").textContent=on;
  el("tractLine").innerHTML=scale.slice(1).map((x,i)=>
    `<i style="width:${100*(x-scale[i])}%"></i>`).join("");
  const cause={
    ordinal:"Giving each of the four place intervals the same width puts",
    arc:"Measuring along the drawing puts",
    horizontal:"Measuring across the drawing puts",
    closure:"The distance from the front of the hard palate to the lip at closure puts",
    vowel:"The estimated incisor-to-lip length during /a/ puts",
    custom:"Your common spacing puts"
  }[selected];
  el("tractInfo").textContent=cause+" "+on+" of the scale between teeth and lips.";
  el("gapPresets").querySelectorAll("button").forEach(k=>k.setAttribute("aria-pressed",String(k.value===selected)));
  const result=scores.slice(0,5).filter(Boolean).length;
  const fractions=active.slice(0,2).map((x,i)=>names[i]+" "+pct(evaluate(x,guide).portion[i]));
  el("tractHits").textContent=`${result} of 5 lower sweeps pass · Target power · ${fractions.join(" · ")}`;
}

function renderPlate(){
  const marks=landmarks(guide),limits=borders(marks);
  const grid=marks.map(({y})=>`<b class="rule" style="top:${height(y)}%"></b>`).join("");
  const axis=marks.map(({y,name})=>`<span style="top:${height(y)}%">${name}</span>`).join("");
  const metrics=active.map(row=>evaluate(row,guide));
  const labels=active.map((row,i)=>{
    const r=metrics[i];
    const near=r.near.map(k=>marks[k].name).join(" / ");
    const annotation=i===6 ? "Both endpoints are free" : "Proposed region "+marks[i].name;
    const summary=`${names[i]}. ${annotation}. Motion ${pct(row.lo)} to ${pct(row.hi)}. Strongest region or tie, ${near}.`;
    const color=`url(#scale-${i})`;
    let trace="";
    if(view==="power"){
      const pts=row.spec.power.map((p,k)=>`${horizontal(p)},${height(row.spec.heights[k])}`);
      trace=`<path class="fill" fill="${color}" d="M4,100L${pts.join("L")}L4,0Z"/>
        <path class="curve edge" stroke="${color}" d="${pathString(pts)}"/>`;
    }else if(view==="share"){
      trace=r.portion.map((v,k)=>`<rect x="4" y="${height(limits[k+1])}" height="${coord((limits[k+1]-limits[k])*100)}"
        width="${coord(92*v)}" fill="${lightAt(marks[k].y).color}" opacity=".8"/>`).join("");
    }else{
      const pts=row.path.filter((_,j)=>j%4===0).map((p,k)=>`${horizontal(k/256)},${height(p.focus)}`);
      trace=`<path class="curve trail" stroke="${color}" d="${pathString(pts)}"/>`;
    }
    const target=i===6 ? "" : `<div class="target" style="top:${height(marks[i].y)}%"></div>`;
    return `<button data-id="${i}" class="lane" aria-label="${summary}" aria-pressed="${i===chosen}">
      <strong>${names[i]}</strong><div class="frame">${grid}${target}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="scale-${i}" x1="0" y1="100" x2="0" y2="0" gradientUnits="userSpaceOnUse">${gradient}</linearGradient></defs>
        ${trace}</svg><i class="traveler"></i></div>
      <span class="read">${view==="path" ? pct(row.hi-row.lo,0) : i===6 ? "—" : share(r.portion[i])}</span></button>`;
  }).join("");
  const focus=document.activeElement?.getAttribute("data-id");
  el("plot").innerHTML=`<div class="axis"><div></div><div class="frame">${axis}</div>
    <span class="read">${view==="path" ? "Span" : "Share"}</span></div>${labels}`;
  if(focus) el("plot").querySelector<HTMLButtonElement>(`[data-id="${focus}"]`)?.focus({preventScroll:true});
  const scores=active.slice(0,6).map((r,i)=>agrees(r,guide,i,state.b-state.a));
  tract(scores);
  showDuration({a:state.a,b:state.b,bins:state.bins,guide,scores,sound:names[5]});
  const six=scores[5] ? "passes" : "misses";
  const visited=marks.filter((_,k)=>state.b>limits[k] && state.a<limits[k+1]).length;
  el("tally").innerHTML=`${scores.filter(Boolean).length} of 6 short sweeps pass · ${names[5]} ${six} ${marks[5].name}<br>Om crosses ${visited} of 7 regions`;
  el("legend").textContent=view==="path" ? "Time runs left to right. Figures below show total span. Dashes mark proposed centers." :
    (view==="share" ? "Bar length shows each region’s share of power." : "Wider means stronger, scaled to each sound’s peak.")+
    " Dashes mark proposed centers. Figures below show power in that region. Om has no fixed target here.";
  el("stations").innerHTML=marks.map(({y})=>`<circle cx="119" cy="${301-276*y}" r="3.3"
    stroke="#fff9ee" stroke-width="1.3" fill="${lightAt(y).color}" />`).join("");
}
function scrub(){
  const row=pick??active[chosen],p=row.f(t);
  const {area,ellipse,focus}=p;
  el("eye").setAttribute("transform",`translate(119 ${301-276*focus})`);
  el("eye").style.visibility=area>0 ? "visible":"hidden";
  el("pigment").setAttribute("fill",lightAt(focus).color);
  paintArea(ctx,canvas.width,canvas.height,ellipse,focus);
  el("height").textContent=area>0 ? "Height "+pct(focus) : "Rest";
  input("phase").value=String(Math.round(1000*t));
  el("time").textContent=pct(t,0);
  const v=document.getElementById("cursor");
  if(v){
    v.setAttribute("transform",`translate(${3+t*294} ${68-64*focus})`);
    v.style.visibility=area>0?"visible":"hidden";
  }
  el("plot").querySelectorAll<HTMLElement>(".traveler").forEach((dot,i)=>{
    const p=active[i].f(t);
    dot.style.top=height(p.focus)+"%";
    dot.style.left=view==="path"?(7+.86*(4+92*t))+"%":"5%";
    dot.hidden=!p.area;
  });
}
function inspect(){
  const r=pick??active[chosen],om=!pick&&chosen===6;
  const {portion,near,main}=evaluate(r,guide);
  const centers=landmarks(guide);
  const at=(k:number)=>centers[k].name;
  el("activeName").textContent=control||names[chosen];
  el("ipa").textContent=control ? pp(token(control).initial.phone??ipa[token(control).initial.id]??"") : phonemes[chosen];
  el("plot").querySelectorAll<HTMLButtonElement>(".lane").forEach((x,i)=>x.setAttribute("aria-pressed",String(i===chosen&&!pick)));
  const frames=r.path.filter((_,i)=>i%4===0);
  const line=frames.map(({focus},j)=>coord(3+294*j/256)+","+coord(68-64*focus));
  el("line").innerHTML=`<path fill="none" stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke"
    d="${pathString(line)}"/><g id="cursor"><circle r="4.1" fill="#a94125"/></g>`;
  const high=r.peaks.map(h=>pct(h)).join(" · ");
  const largest=near.map(at).join(" / ");
  const rows=[
    ["Motion",pct(r.lo)+" – "+pct(r.hi)],
    [r.peaks.length>1 ? "Sampled peaks" : "Sampled peak",high],
    ...(om ? [[at(5)+" / "+at(6),pct(portion[5])+" / "+pct(portion[6])]] :
      [["Peak region",largest]]),
    ["Most power",at(main)+" · "+pct(portion[main])],
  ];
  el("numbers").innerHTML=rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  el("others").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.value===control)));
  scrub();
}
function animate(now:number){
  if(!playing)return;
  if(last) t=Math.min(1,t+Math.min(80,now-last)/7200);
  last=now;
  scrub();
  if(t>=1) t=0;
  raf=requestAnimationFrame(animate);
}
function play(on:boolean){
  playing=on;
  cancelAnimationFrame(raf);
  el("play").setAttribute("aria-label",on?"Pause":"Play");
  el("play").querySelector("path")!.setAttribute("d",on?"M4 2H8V18H4ZM12 2H16V18H12Z":"M5 2 18 10 5 18Z");
  last=0;
  if(playing) raf=requestAnimationFrame(animate);
}

function inventory(){
  if(!el<HTMLDetailsElement>("inventory").open || !inventoryDirty)return;
  inventoryDirty=false;
  const focus=el("others").contains(document.activeElement) ? (document.activeElement as HTMLButtonElement).value : "";
  el("others").innerHTML=oral.map(text=>{
    const {initial}=token(text);
    const r=measure(derive(text,state),state.bins);
    const label=pp(initial.phone ?? ipa[initial.id]);
    return `<button value="${text}" aria-pressed="${control===text}"><span>${text} <small>/${label}/</small></span>
      <b>${pct(r.lo,0)} – ${pct(r.hi,0)}</b><i><u style="left:${r.lo*100}%;width:${(r.hi-r.lo)*100}%"></u></i></button>`;
  }).join("");
  if(focus)el("others").querySelector<HTMLButtonElement>(`[value="${focus}"]`)?.focus({preventScroll:true});
}
function toolbar(){
  const a=Math.round(state.a*100),b=Math.round(state.b*100);
  limitsSummary(a,b);
  tailReport(state.a,state.b,state.bins,guide);
  for(const [id,selected]of [["models",state.model],["views",view],["spans",a+","+b]]){
    el(id).querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x.value===selected)));
  }
  const marks=landmarks(guide);
  const label=(h:number)=>marks[nearest(Number(h.toFixed(12)),borders(marks))].name;
  const voice=(q:number)=>state.a+(state.b-state.a)*q;
  el("note").textContent=note[state.model];
  el("rangeNote").textContent=[["A",.025],["U",.5],["M",.975]].map(([letter,k])=>
    `${letter} ${pct(voice(+k))}`).join(" · ")+`. M is in ${label(voice(.975))}. The shape vanishes in ${label(state.b)}.`;
  el("startValue").textContent=a+"%";
  el("endValue").textContent=b+"%";
  input("start").value=String(a);
  input("end").value=String(b);
  el("mixValue").textContent=state.model==="local"?pct(state.motion.common,0):"—";
  const isPublished=state.model==="published";
  const local=state.model==="local",experimental=local||state.model==="measured";
  const dis=(key:string,flag:boolean)=>input(key).disabled=flag;
  for(const key of ["spacing","origin","refined","inset","reverse"])dis(key,isPublished);
  dis("width",!experimental);
  dis("mode",!experimental);
  const measured=state.model==="measured";
  for(const option of el<HTMLSelectElement>("mode").options){
    option.disabled=measured&&["full","fade"].includes(option.value);
    if(option.value==="local")option.text=measured?"Local height · Studio area":"Local aspect";
  }
  dis("clock",!experimental||["project","travel"].includes(state.motion.mode));
  dis("mix",!local);
}
function refresh(recompute=true){
  names=["Laṃ","Vaṃ","Raṃ","Yaṃ","Haṃ",state.sixth==="palatal"?"Śaṃ":"Ṣaṃ","Om"];
  phonemes=[...core.slice(0,5),core[state.sixth==="palatal"?5:6],"ॐ"].map(text=>{
    if(!pronunciations.has(text))pronunciations.set(text,"/"+pp(stimulus(text).phones.join(" "))+"/");
    return pronunciations.get(text)!;
  });
  if(recompute){
    active=readings(state);
    if(control) pick=measure(derive(control,state),state.bins);
    inventoryDirty=true;
  }
  toolbar();
  renderPlate();
  inspect();
  inventory();
}

function schedule(){
  if(needPaint)return;
  needPaint=true;
  requestAnimationFrame(()=>{needPaint=false;refresh();});
}
function update(trigger:string){
  let a=Number(input("start").value),b=Number(input("end").value);
  if(b-a<5){
    if(trigger==="start") a=b-5;
    else b=a+5;
  }
  state.a=a/100;
  state.b=b/100;
  state.shared=input("shared").checked;
  state.bins=Number(input("bins").value);
  state.sixth=input("sixth").value as Trial["sixth"];
  if(trigger==="gap")input("spacing").value="custom";
  state.location={
    lipFraction:Number(input("gap").value)/1000,
    spacing:input("spacing").value as Location["spacing"],
    origin:input("origin").value as Location["origin"],
    width:input("width").value as Location["width"],
    refined:input("refined").checked,reverse:input("reverse").checked,inset:input("inset").checked
  };
  if(state.model==="measured" && ["full","fade"].includes(input("mode").value))input("mode").value="local";
  state.motion={
    mode:input("mode").value as Dynamics["mode"],
    clock:input("clock").value as Dynamics["clock"],
    common:state.model==="local"?Number(input("mix").value)/100:0
  };
  guide=input("guide").value as Ruler;
  schedule();
}
panels((a,b)=>{input("start").value=String(a);input("end").value=String(b);update("atlas")});
document.querySelectorAll<HTMLInputElement>("input,select").forEach(k=>{
  if(["condition","duration","durationPick"].includes(k.id))return;
  k.addEventListener("input",()=>{
    if(k.id==="phase"){play(false);t=Number(k.value)/1000;scrub();return}
    if(k.id==="guide"){guide=k.value as Ruler;refresh(false);return}
    update(k.id);
  });
});
el("plot").addEventListener("click",event=>{
  const b=(event.target as Element).closest<HTMLButtonElement>(".lane");
  if(!b)return;
  chosen=Number(b.dataset.id);pick=undefined;control="";
  inspect();
});
el("others").addEventListener("click",event=>{
  const b=(event.target as Element).closest<HTMLButtonElement>("button");
  if(!b)return;
  control=b.value;pick=measure(derive(control,state),state.bins);
  inspect();el("sheet").scrollIntoView({block:"nearest"});
});
el("timing").addEventListener("toggle",()=>tailReport(state.a,state.b,state.bins,guide));
el("inventory").addEventListener("toggle",inventory);
el("play").addEventListener("click",()=>play(!playing));
for(const id of ["models","views","spans"]){
  el(id).querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
    if(id==="models") state.model=b.value as Apparatus;
    if(id==="views"){view=b.value;refresh(false);return}
    if(id==="spans"){
      const [a,z]=b.value.split(",");
      input("start").value=a;input("end").value=z;
    }
    update(id);
  }));
}
el("gapPresets").querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{
  input("spacing").value=button.value;
  update("spacing");
}));
el("reset").addEventListener("click",()=>{
  document.querySelectorAll("select").forEach(x=>{
    x.selectedIndex=Array.from(x.options).findIndex(k=>k.defaultSelected);
    if(x.selectedIndex<0)x.selectedIndex=0;
  });
  document.querySelectorAll("input").forEach(x=>{
    if(x.type==="checkbox")x.checked=x.defaultChecked;
    else x.value=x.defaultValue;
  });
  chosen=6;t=.5;control="";pick=undefined;
  state.model="local";view="power";play(false);update("reset");
});
el("save").addEventListener("click",()=>{
  const data=tableCSV(active,names,state,guide);
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob(["\uFEFF"+data],{type:"text/csv;charset=utf-8"}));
  link.download=`sweeps-${state.model}-${Math.round(state.a*100)}-${Math.round(state.b*100)}.csv`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
});
for(const link of document.querySelectorAll<HTMLAnchorElement>('a[href="#assumptions"]')){
  link.addEventListener("click",()=>el<HTMLDetailsElement>("assumptions").open=true);
}
for(const link of document.querySelectorAll<HTMLAnchorElement>('a[href="#timing"]')){
  link.addEventListener("click",()=>el<HTMLDetailsElement>("timing").open=true);
}
window.addEventListener("pagehide",()=>play(false));
document.addEventListener("visibilitychange",()=>{if(document.hidden)play(false)});
refresh();
void inkReady.then(scrub);
