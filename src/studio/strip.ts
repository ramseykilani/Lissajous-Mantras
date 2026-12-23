import { el, heightPercent } from "../dom";
import { TAU } from "../math/curve";
import type { TimedTarget } from "../phonetics/types";
import { color, project } from "./geometry";
import type { Performance, Pose } from "./score";
import type { Studio } from "./studio";
import { landmarks, omCue } from "./readings";
import { esc } from "./ui";

const cues:Record<string,string> = {
  a:"Open jaw", aa:"Open wide", u:"Round lips", uu:"Hold oo", ma:"Hum", na:"Tongue tip",
  anusvara:"Nasal hum", i:"Lift tongue", ii:"Hold ee", ai:"Glide to ee", au:"Glide to oo",
  e:"Lift tongue", ecandra:"Open slightly", o:"Round lips", ocandra:"Round lips",
  sha:"Soft sh", sa:"Soft hiss", ssa:"Curl tongue", visarga:"Breathe out", ha:"Soft breath",
  ra:"Tap tongue", la:"Lift tongue", nga:"Hum ng", va:"Lower lip near teeth", ya:"Glide",
  ka:"Lift tongue back", kha:"Release k with air", ga:"Voice at tongue back", gha:"Breathy g",
  ca:"Palatal release", cha:"Release with air", ja:"Voiced palatal", jha:"Breathy release", nya:"Palatal nasal",
  tta:"Curl tongue back", ttha:"Curl, then puff", dda:"Voice with tip back", ddha:"Breathy release", nna:"Curl tip and hum",
  ta:"Tip at teeth", tha:"Tip at teeth, puff", da:"Voice at teeth", dha:"Breathy release",
  pa:"Release the lips", pha:"Lips, then puff", ba:"Voice at lips", bha:"Breathy b",
  fa:"Air past lip and teeth", za:"Voiced hiss", khha:"Air at tongue back", ghha:"Voiced friction",
};
export function describeSound(point:TimedTarget) {
  const {id,target}=point;
  if(point.articulation) return point.articulation;
  if (cues[id]) return cues[id];
  if (target.nasal) return "Nasal sound";
  if (target.prana) return "Puff of air";
  if (target.p===1) return "Vowel";
  if (target.p===0) return target.s===1 ? "Close lips" : "Brief stop";
  return target.ghosa ? "Voiced" : "Soft breath";
}

/** Describe the interval being crossed. Reserving a single letter for an
 * actual landmark avoids labeling a visibly changing shape as a fixed U. */
export function passageLabel(timed:readonly TimedTarget[],f:Pose) {
  if(!f.ellipse) return f.active.iast;
  if(!f.ellipse.area) return "";
  let lo=0,hi=timed.length-1;
  while(hi-lo>1) {
    const mid=(lo+hi)>>1;
    if(timed[mid].t<=f.t) lo=mid;
    else hi=mid;
  }
  const a=timed[lo],b=timed[hi];
  if(Math.abs(f.active.t-f.t)<1e-8 || !lo || hi===timed.length-1 || a.iast===b.iast) return f.active.iast;
  return a.iast+" → "+b.iast;
}

/** The axis view draws the path first. Earlier views retain one preview
 * button for each phonetic target. */
export function soundStrip(app:Studio) {
  const row=el("phone-strip");
  let previous:Performance|undefined, lastView="";
  let current:HTMLButtonElement|undefined;
  const buttons=new Map<TimedTarget,HTMLButtonElement>();
  let marks:TimedTarget[]=[];
  function hold(point:TimedTarget) {
    app.player.pause();
    if (app.selected!==point.knot) app.select(point.knot ?? 0,false);
    app.seek(point.t);
  }

  // Draw the trajectory from the continuous model, then place annotations
  // on it. Toggling annotations never rebuilds the score or touches time.
  const rail=el("sweep"), overlays=el("sweep-labels"), dot=el("sweep-dot");
  const line=el("sweep-curve");
  const scale=rail.querySelector(".sweep-scale")!.children;
  let heightPlot=false;
  const ordinate=(f:Pose)=>heightPlot ? f.focus : f.ellipse!.v;
  const scrubAt=(e:PointerEvent)=>{
    const box=rail.getBoundingClientRect();
    const t=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width));
    if (app.solo && (t<app.step.start || t>app.step.end)) app.toggleSolo();
    app.seek(t);
  };
  let resume=false;
  rail.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || (e.target as Element).closest("button")) return;
    e.preventDefault();
    rail.setPointerCapture(e.pointerId);
    resume=app.player.playing;
    app.player.pause();
    scrubAt(e);
  };
  rail.onpointermove=e=>{if(rail.hasPointerCapture(e.pointerId)) scrubAt(e);};
  rail.onlostpointercapture=()=>{
    if(resume && !document.hidden && !app.open) app.player.start();
    resume=false;
    app.plotUpdate();
  };
  function labelRoom() {
    const width=rail.clientWidth;
    if(!width) return;
    const placed:{x:number;y:number}[]=[];
    for(const b of overlays.querySelectorAll<HTMLButtonElement>("button")){
      const x=parseFloat(b.style.left)*width/100,y=parseFloat(b.style.top)*rail.clientHeight/100;
      const dense=placed.some(a=>Math.abs(a.x-x)<40 && Math.abs(a.y-y)<27);
      b.classList.toggle("compact",dense);
      if(!dense) placed.push({x,y});
    }
  }
  new ResizeObserver(labelRoom).observe(rail);
  function drawSweep(points:TimedTarget[]) {
    rail.classList.toggle("height-plot",heightPlot);
    rail.setAttribute("aria-label",heightPlot ? "Predicted body height through the phrase" : "Shape position through the phrase");
    scale[0].textContent=heightPlot ? "100" : "1";
    scale[1].textContent=heightPlot ? "%" : "s";
    const at=(t:number)=>ordinate(app.score.pose(t));
    const coordinates=[0,...points.map(p=>p.t),1];
    line.setAttribute("d",coordinates.map((t,i)=>(i?"L":"M")+(1000*t).toFixed(5)+" "+(100*(1-at(t))).toFixed(5)).join(" "));
    overlays.replaceChildren(...points.map((p,i)=>{
      const b=document.createElement("button");
      const v=at(p.t);
      b.style.left=p.t*100+"%";
      b.style.top=(1-v)*100+"%";
      b.className="landmark"+(p.t>.90?" near-end":"")+(v>.5?" upper":"");
      b.innerHTML=`<span>${esc(p.iast)}</span>`;
      b.title=`${p.iast} · ${describeSound(p)} · ${heightPlot ? heightPercent(v)+" up" : "s = "+v.toFixed(3)}`;
      b.setAttribute("aria-label","Inspect "+b.title);
      b.onclick=()=>hold(p);
      b.tabIndex=i===0 || points.length<=8 ? 0 : -1;
      b.onkeydown=e=>{
        const k=e.key==="ArrowRight"?i+1:e.key==="ArrowLeft"?i-1:e.key==="Home"?0:e.key==="End"?points.length-1:-1;
        if(k<0 || k>=points.length) return;
        e.preventDefault();
        hold(points[k]);
        buttons.get(points[k])?.focus({preventScroll:true});
      };
      buttons.set(p,b);
      return b;
    }));
    current=buttons.get(points[0]);
    labelRoom();
  }
  function refresh(asHeight=heightPlot) {
    if (app.graphs) return;
    heightPlot=asHeight;
    const {score,view}=app;
    const key=[view.lens,view.angle,view.yaw,view.tilt,app.omLabels,heightPlot].join(",");
    if (score===previous && key===lastView) return;
    previous=score;
    lastView=key;
    current=undefined;
    buttons.clear();
    const points=score.parsed.timed.slice(1,-1);
    if(score.parsed.axis) {
      row.replaceChildren();
      marks=landmarks(score,app.omLabels);
      drawSweep(marks);
      return;
    }
    overlays.replaceChildren();
    row.classList.toggle("many",points.length>5);
    row.classList.toggle("few",points.length<=3);
    row.replaceChildren(...points.map((point,i)=>{
      const b=document.createElement("button");
      const f=score.pose(point.t);
      const start=i ? (points[i-1].t+point.t)/2 : 0;
      const end=i===points.length-1 ? 1 : (point.t+points[i+1].t)/2;
      b.style.flexGrow=String((end-start)*points.length);
      b.style.setProperty("--shade",f.ellipse ? "#95e6d0" : color(f.focus,!!f.harmonic));
      const name=describeSound(point);
      let glyph="";
      if (points.length<=5) {
        const path=Array.from({length:65},(_,n)=>{
          const p=project(f,n*TAU/64,view);
          const radius=17;
          return (n?"L":"M")+(p.x*radius).toFixed(2)+","+(-p.y*radius).toFixed(2);
        }).join("");
        glyph=`<svg aria-hidden="true" viewBox="-24 -24 48 48"><path d="${path}"/></svg>`;
      }
      b.innerHTML=`${glyph}<span>${esc(point.iast)}</span><small>${name}</small>`;
      b.title="Hold "+point.iast+" · "+name;
      b.setAttribute("aria-label",b.title);
      b.onclick=()=>hold(point);
      b.onkeydown=e=>{
        let next=i;
        if (e.key==="ArrowRight") next=Math.min(i+1,points.length-1);
        else if (e.key==="ArrowLeft") next=Math.max(i-1,0);
        else if (e.key==="Home") next=0;
        else if (e.key==="End") next=points.length-1;
        else return;
        e.preventDefault();
        hold(points[next]);
        buttons.get(points[next])?.focus({preventScroll:true});
      };
      b.tabIndex=points.length>8 ? -1 : 0;
      if (i===0 && points.length>8) {current=b;b.tabIndex=0;}
      buttons.set(point,b);
      return b;
    }));
  }
  function paint(f:Pose) {
    if (app.graphs) return;
    if (f.ellipse) {
      dot.hidden=!f.ellipse.area;
      dot.style.left=(100*f.t)+"%";
      dot.style.top=(100*(1-ordinate(f)))+"%";
      const active=app.omLabels ? omCue(f.t,marks).active : f.active;
      const over=buttons.get(active);
      if(current && current!==over) {
        current.removeAttribute("aria-current");
        if(buttons.size>8) current.tabIndex=-1;
      }
      current=over;
      if(over) {
        if(f.ellipse.area && Math.abs(active.t-f.t)<1e-8) over.setAttribute("aria-current","true");
        else over.removeAttribute("aria-current");
        over.tabIndex=0;
      }
      return;
    }
    const next=buttons.get(f.active);
    if (!next || current===next && current.hasAttribute("aria-current")) return;
    current?.removeAttribute("aria-current");
    if (current && buttons.size>8) current.tabIndex=-1;
    current=next;
    next.tabIndex=0;
    next.setAttribute("aria-current","true");
    // Scroll only this row. Avoid stealing page position or keyboard focus.
    if (row.scrollWidth>row.clientWidth) {
      const left=next.offsetLeft-row.offsetLeft, right=left+next.offsetWidth;
      if (left<row.scrollLeft || right>row.scrollLeft+row.clientWidth) {
        row.scrollLeft=Math.max(0,(left+right-row.clientWidth)/2);
      }
    }
  }
  return {refresh,paint};
}
