import {tails} from "../tails";
import {landmarks,type Ruler} from "../instrument";
import {candidate,cell,conditions,possibilities,type Filter} from "../limits";
import data from "../results/evidence.json";
import comparison from "../results/geometry.json";

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const count=(n:number)=>n.toLocaleString("en-US");
const canvas=el<HTMLCanvasElement>("placements");
const pen=canvas.getContext("2d")!;
const select=el<HTMLSelectElement>("condition");
const size=canvas.width/96;
const dial=()=>select.value as Filter;
let low=0,high=100;
let filter:Filter|undefined;
let matches=possibilities;
const marker=(i:number,j:number)=>[size*(i+.5),size*(100-j+.5)] as const;

export function limitsSummary(a:number,b:number){
  low=a;high=b;
  const key=dial();
  const current=candidate(low,high);
  const passed=conditions[key].test(current);
  if(filter!==key){
    filter=key;
    matches=possibilities.filter(conditions[key].test);
    const n=matches.length;
    el("rangeCount").textContent=count(n)+" of "+count(possibilities.length)+" pairs";
    el("rangeReason").textContent=conditions[key].text;
    const fields=[
      ["Enter Brow",matches.filter(p=>p.entersBrow).length],
      ["Enter Crown",matches.filter(p=>p.entersCrown).length],
      ["Visit all seven",matches.filter(p=>p.allSeven).length],
    ];
    el("rangeCounts").innerHTML=fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${count(+v)} / ${count(n)}</dd></div>`).join("");
  }
  el("rangeChoice").textContent=`${low}–${high}% · ${passed?"meets":"outside"} this condition`;
  canvas.setAttribute("aria-label",`Current range ${low} to ${high} percent. Arrows change the start or end by one percent. Use the Low and High sliders for the same adjustment.`);
  pen.clearRect(0,0,canvas.width,canvas.height);
  for(const p of possibilities){
    pen.fillStyle=conditions[key].test(p)?"#246358":"#e5d9c5";
    pen.fillRect(p.low*size,(100-p.high)*size,size-1,size-1);
  }
  const [x,y]=marker(low,high);
  for(const [r,c]of [[10,"#fff9f0"],[7,"#a33e25"]] as const){
    pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fillStyle=c;pen.fill();
  }
  const dot=el("rangeDot");
  dot.style.left=x/canvas.width*100+"%";
  dot.style.top=y/canvas.height*100+"%";
}
export function panels(onChange:(start:number,end:number)=>void){
  for(const [key,{title}]of Object.entries(conditions))select.add(new Option(title,key));
  select.addEventListener("change",()=>limitsSummary(low,high));
  canvas.addEventListener("click",e=>{
    const r=canvas.getBoundingClientRect();
    const p=cell((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    onChange(p.low,p.high);
  });
  canvas.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    e.preventDefault();
    const x=low+Number(e.key==="ArrowRight")-Number(e.key==="ArrowLeft");
    const y=high+Number(e.key==="ArrowUp")-Number(e.key==="ArrowDown");
    if(x>=0 && y<=100 && y-x>=5)onChange(x,y);
  });
  for(const [id,d]of [["prevPair",-1],["nextPair",1]]as const){
    el(id).addEventListener("click",()=>{
      const j=matches.findIndex(p=>p.low===low && p.high===high);
      const p=matches[(j===-1 ? (d===1?0:matches.length-1) : (j+d+matches.length)%matches.length)];
      onChange(p.low,p.high);
    });
  }
  const width=data.isolated.relativeDiameter;
  const row=(tag:string,k:number)=>{
    const n=width[k];
    return `<div class="ratio"><span>${tag}<small>${data.isolated.counts[k]}×</small></span>
      <span class="bar"><i style="width:${n*50}%"></i></span><b>${n.toFixed(2)}</b></div>`;
  };
  el("sounds").innerHTML=data.isolated.labels.map((tag,k)=>row(tag[0].toUpperCase()+tag.slice(1),k)).join("");
  const all=comparison.guide.studio.distinct;
  const contact=data.contactValidation.aum.differences["m-a"];
  const label=(v:number)=>v.toFixed(1);
  el("searchCount").textContent=`${all.five} of ${count(all.n)}`;
  el("controlCount").textContent=`${comparison.bounds.allResolutions} also passed the finer frequency checks. No setting passed with Śaṃ or Ṣaṃ added at Brow.`;
  el("ratioDelta").textContent=`+${label(contact.mean[1][0])} dB`;
  el("deltaCI").textContent=`The 95% interval was +${label(contact.bounds[0][1][0])} to +${label(contact.bounds[1][1][0])} dB across ${data.contactValidation.speakers} other speakers. The two sensors cannot locate the start or end on a seven-region map.`;
}


// See DIRECT.md. Cutting the spectrum never alters the drawing.
let previousTail="";
export function tailReport(a:number,b:number,bins:number,guide:Ruler) {
  if(!el<HTMLDetailsElement>("timing").open)return;
  const key=[a,b,bins,guide].join("/");
  if(previousTail===key)return;
  previousTail=key;
  const rows=tails(a,b,bins,guide);
  const fmt=(x:number)=>x>0&&x<.0005?"<0.1%":x<1&&x>.9995?">99.9%":(x*100).toFixed(1)+"%";
  const marks=landmarks(guide);
  const first=marks[5].name,second=marks[6].name;
  const headers=["Portion","Time in "+first,"Area in "+first,first+" power",second+" power","Peak region"];
  el("tailGuide").textContent=guide==="equal"?"Equal bands":guide==="even"?"Even markers":"Studio markers";
  el("tailHead").innerHTML=headers.map(x=>`<th scope="col">${x}</th>`).join("");
  el("tailLimits").textContent=`${Math.round(100*a)}–${Math.round(100*b)}% · ${bins} intervals`;
  const mid=(rows[1].start+b)/2;
  el("thirdCenter").textContent=`The area-weighted center of the last third is ${fmt(mid)}. The ${first} marker is at ${fmt(marks[5].y)}.`;
  el("tailRows").innerHTML=rows.map(({label,cut,elapsed,area,mass,near})=>`<tr>
    <th scope="row">${label}<small>${Math.round(100*(1-cut))}% of pass</small></th>
    <td data-column="${headers[1]}">${fmt(elapsed[5])}</td>
    <td data-column="${headers[2]}">${fmt(area[5])}</td>
    <td data-column="${headers[3]}" class="emphasis">${fmt(mass[5])}</td>
    <td data-column="${headers[4]}">${fmt(mass[6])}</td>
    <td data-column="Peak region">${near.map(i=>marks[i].name).join(" / ")}</td></tr>`).join("");
}
