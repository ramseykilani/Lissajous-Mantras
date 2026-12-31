import { el, heightPercent } from "../dom";
import { TAU } from "../math/curve";
import type { TimedTarget } from "../phonetics/types";
import { color, project } from "./geometry";
import { lightAt, lightLabel } from "./light";
import type { Performance, Pose } from "./score";
import type { Studio } from "./studio";
import { canReadOm, landmarks, omCue } from "./readings";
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

// Key the stroke by vertical height, never by left-to-right elapsed time.
// A reversal retraces the same colors. Each open player needs its own SVG id.
let trackId=0;
const stops=Array.from({length:81},(_,i)=>{
  const h=i/80;
  return '<stop offset="'+h+'" stop-color="'+lightAt(h).color+'"/>';
}).join("");

/** Both the main player and timed practice draw the same path. Only the
 * main player takes pointer and keyboard input. The letters are a separate
 * layer so changing the notation cannot alter the path or the clock. */
export function sweepTrack(rail:HTMLElement,hold?:(point:TimedTarget)=>void) {
  rail.classList.add("sweep-track");
  const id="height-scale-"+(++trackId);
  rail.innerHTML=`<div aria-hidden="true" class="sweep-scale"><span></span><span></span><span>0</span></div>
    <svg class="sweep-path" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="100" y2="0">${stops}</linearGradient>
      </defs>
      <path d="M0 0H1000M0 50H1000M0 100H1000" class="ticks"/>
      <path class="sweep-curve"/>
    </svg>
    <div class="sweep-labels"></div><i class="sweep-dot" hidden></i>`;
  const overlays=rail.querySelector<HTMLElement>(".sweep-labels")!;
  const dot=rail.querySelector<HTMLElement>(".sweep-dot")!;
  const line=rail.querySelector<SVGPathElement>(".sweep-curve")!;
  const scale=rail.querySelector(".sweep-scale")!.children;
  const labels=new Map<TimedTarget,HTMLElement>();
  let current:HTMLElement|undefined;
  let marks:TimedTarget[]=[];
  let heightPlot=true,om=false,fixedInk=false;
  const ordinate=(f:Pose)=>heightPlot ? f.focus : f.ellipse!.v;

  function labelRoom() {
    const width=rail.clientWidth,height=rail.clientHeight;
    if(!width) return;
    const placed:{x:number;y:number}[]=[];
    // In a long verse even well-spaced letters can sit over the next turn
    // of the curve. Keep outer labels, with the rest available on inspection.
    const crowded=labels.size>8 && width<labels.size*16;
    for(const b of labels.values()){
      const x=parseFloat(b.style.left)*width/100,y=parseFloat(b.style.top)*height/100;
      const dense=(crowded && Math.min(y,height-y)>8) ||
        placed.some(a=>Math.abs(a.x-x)<40 && Math.abs(a.y-y)<27);
      b.classList.toggle("compact",dense);
      if(!dense) placed.push({x,y});
    }
  }
  const resize=new ResizeObserver(labelRoom);
  resize.observe(rail);
  function update(score:Performance,asOm:boolean,asHeight=true,fixed=false) {
    fixedInk=fixed;
    line.style.stroke=asHeight && !fixedInk ? "url(#"+id+")" : "";
    marks=landmarks(score,asOm);
    om=asOm;
    heightPlot=asHeight;
    labels.clear();
    rail.classList.toggle("aum",canReadOm(score));
    rail.classList.toggle("many",marks.length>3);
    rail.classList.toggle("height-plot",heightPlot);
    rail.setAttribute("aria-label",heightPlot ? "Predicted body height through the phrase" : "Shape position through the phrase");
    scale[0].textContent="1";
    scale[1].textContent=heightPlot ? "0.5" : "s";
    const at=(t:number)=>ordinate(score.pose(t));
    const coordinates=score.parsed.timed.map(p=>p.t);
    line.setAttribute("d",coordinates.map((t,i)=>(i?"L":"M")+(1000*t).toFixed(5)+" "+(100*(1-at(t))).toFixed(5)).join(" "));
    overlays.replaceChildren(...marks.map((p,i)=>{
      const b=document.createElement(hold ? "button" : "span");
      const v=at(p.t);
      b.style.left=p.t*100+"%";
      b.style.top=(1-v)*100+"%";
      b.className="landmark"+(v>.5?" upper":"");
      b.innerHTML=`<span>${esc(p.iast)}</span>`;
      labels.set(p,b);
      if(!hold) return b;
      b.title=`${p.iast} · ${describeSound(p)} · ${heightPlot ? heightPercent(v)+" up" : "s = "+v.toFixed(3)}`;
      if(heightPlot && !fixedInk) b.title+=" · "+lightLabel(lightAt(v));
      b.setAttribute("aria-label","Inspect "+b.title);
      b.onclick=()=>hold(p);
      b.tabIndex=i===0 || marks.length<=8 ? 0 : -1;
      b.onkeydown=e=>{
        const k=e.key==="ArrowRight"?i+1:e.key==="ArrowLeft"?i-1:e.key==="Home"?0:e.key==="End"?marks.length-1:-1;
        if(k<0 || k>=marks.length) return;
        e.preventDefault();
        hold(marks[k]);
        labels.get(marks[k])?.focus({preventScroll:true});
      };
      return b;
    }));
    current=labels.get(marks[0]);
    labelRoom();
  }
  let dotHidden=true, dotColor="", ariaActive:HTMLElement|undefined;
  function paint(f:Pose) {
    const hide=!f.ellipse?.area;
    if(dotHidden!==hide) dot.hidden=dotHidden=hide;
    if(!hide) {
      const c=fixedInk ? "" : lightAt(f.focus).color;
      if(dotColor!==c) dot.style.backgroundColor=dotColor=c;
    }
    dot.style.left=(100*f.t)+"%";
    dot.style.top=(100*(1-ordinate(f)))+"%";
    const active=om ? omCue(f.t,marks).active : f.active;
    const over=labels.get(active);
    if(current && current!==over) {
      if(ariaActive===current) { current.removeAttribute("aria-current"); ariaActive=undefined; }
      if(hold && labels.size>8) current.tabIndex=-1;
    }
    current=over;
    if(over) {
      const isAt=!!(f.ellipse?.area && Math.abs(active.t-f.t)<1e-8);
      if(isAt && ariaActive!==over) { over.setAttribute("aria-current","true"); ariaActive=over; }
      else if(!isAt && ariaActive===over) { over.removeAttribute("aria-current"); ariaActive=undefined; }
      if(hold && over.tabIndex!==0) over.tabIndex=0;
    }
  }
  return {update,paint,dispose:()=>resize.disconnect()};
}

/** The axis view draws the path first. Earlier views retain one preview
 * button for each phonetic target. */
export function soundStrip(app:Studio) {
  const row=el("phone-strip");
  let previous:Performance|undefined, lastView="";
  let current:HTMLButtonElement|undefined;
  const buttons=new Map<TimedTarget,HTMLButtonElement>();
  function hold(point:TimedTarget) {
    app.player.pause();
    if (app.selected!==point.knot) app.select(point.knot ?? 0,false);
    app.seek(point.t);
  }

  const rail=el("sweep"),track=sweepTrack(rail,hold);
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
  function refresh() {
    if(app.graphs && !app.design.axis) return;
    const heightPlot=app.heightPlot;
    const {score,view}=app;
    const key=score.parsed.axis ? [app.omLabels,heightPlot,!!app.view.fixedInk].join(",") :
      [view.lens,view.angle,view.yaw,view.tilt].join(",");
    if (score===previous && key===lastView) return;
    previous=score;
    lastView=key;
    current=undefined;
    buttons.clear();
    const points=score.parsed.timed.slice(1,-1);
    if(score.parsed.axis) {
      row.replaceChildren();
      track.update(score,app.omLabels,heightPlot,app.view.fixedInk);
      return;
    }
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
    if(f.ellipse) return track.paint(f);
    if(app.graphs) return;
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
