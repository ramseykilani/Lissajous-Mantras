import { button, el, heightPercent, input } from "../dom";
import { bodyAt } from "../math/ellipse";
import { bound, simplify, type Trace } from "./model";
import { intervals, normalizeStroke, traceStats, trialPath, type ObservationRun } from "./observations";
import type { Studio } from "./studio";
import { display, esc, fader, icon } from "./ui";

const plot=(points:Trace[])=>points.map(({at,y},i)=>(i ? "L" : "M")+
  (at*400).toFixed(3)+" "+((1-y)*240).toFixed(3)).join(" ");
const series=(values:number[])=>values.map((y,i)=>({at:i/(values.length-1),y}));
const graph=(lines:string,interactive=false)=>`<div class="felt-graph${interactive ? " editable":""}">
  <span>Crown</span><span>Base</span>
  <div id="felt-page">
    <svg viewBox="0 0 400 240" preserveAspectRatio="none" role="img" aria-label="${interactive ? "Draw a path from left to right" : "Felt and predicted positions over one pass"}">
      <path class="felt-grid" d="M0 60H400M0 120H400M0 180H400M100 0V240M200 0V240M300 0V240"/>
      ${lines}
    </svg>
  </div>
  <div class="ft-axis"><span>Start</span><span>End</span></div>
</div>`;

/** Capture only the person's drawing. Do not construct or display the
 * predicted trace until the person explicitly asks to compare. */
export function drawTrial(app:Studio,run:ObservationRun,title:string,reveal:()=>void,alternate:()=>void) {
  app.show("What moved?",`
    <div class="row"><strong class="trial-word">${esc(title)}</strong><button id="clear-trace" class="plain">Clear</button></div>
    <p>Draw one stroke from left to right. Higher means closer to your crown. The width of your stroke covers one whole pass.</p>
    ${graph('<path class="felt-line" id="felt-ink"/>',true)}
    <details><summary>Enter heights instead ${icon("down")}</summary>
      ${fader("trace-height","Height",0,1,.005)}
      <div class="row"><button id="add-height">Add height</button><small id="height-count"></small></div>
      <small>Two or more heights are spaced evenly through the pass.</small>
    </details>
    <label class="stack">Notes (optional)<textarea id="trace-note" maxlength="600" rows="2" placeholder="What did you notice?">${esc(run.note)}</textarea></label>
    <button class="accent" id="compare-trace" disabled>Compare predictions ${icon("right")}</button>
    <div class="row"><button id="no-trace">No sensation</button><button id="by-letter" class="plain">Mark individual sounds</button></div>
  `,"quiet-panel");
  const page=el("felt-page"),drawn=el("felt-ink");
  const compare=button("compare-trace");
  let stroke:Trace[]=[],heights:number[]=[],pointer:number|undefined;
  const show=()=>{
    drawn.setAttribute("d",plot(stroke));
    compare.disabled=stroke.length<2 || stroke.at(-1)!.at-stroke[0].at<.035 || pointer!==undefined;
    el("height-count").textContent=heights.map(heightPercent).join(" · ");
    button("clear-trace").disabled=!(stroke.length || heights.length);
  };
  const clear=()=>{stroke=[];heights=[];show();};
  const add=(e:PointerEvent)=>{
    const rect=page.getBoundingClientRect();
    const at=bound((e.clientX-rect.left)/rect.width),y=bound(1-(e.clientY-rect.top)/rect.height);
    while(stroke.length && stroke.at(-1)!.at>=at) stroke.pop();
    stroke.push({at,y});
    show();
  };
  page.onpointerdown=e=>{
    if(pointer!==undefined || !e.isPrimary || e.button!==0) return;
    e.preventDefault();
    pointer=e.pointerId;
    page.setPointerCapture(pointer);
    clear();
    add(e);
  };
  page.onpointermove=e=>{if(e.pointerId===pointer) add(e);};
  page.onpointerup=e=>{
    if(e.pointerId!==pointer) return;
    add(e);
    pointer=undefined;
    show();
  };
  page.onlostpointercapture=page.onpointercancel=e=>{
    if(e.pointerId===pointer) {pointer=undefined;clear();}
  };
  button("clear-trace").onclick=clear;
  const height=input("trace-height");
  const updateHeight=()=>display("trace-height",Number(height.value),heightPercent(Number(height.value)));
  height.oninput=updateHeight;
  updateHeight();
  button("add-height").onclick=()=>{
    heights.push(Number(height.value));
    stroke=heights.length>1 ? series(heights) : [];
    show();
  };
  const note=()=>{run.note=el<HTMLTextAreaElement>("trace-note").value.trim();};
  compare.onclick=()=>{
    const trace=normalizeStroke(stroke);
    if(!trace.length) return;
    run.trace=trace;
    note();
    reveal();
  };
  button("no-trace").onclick=()=>{
    run.wholeNone=true;
    note();
    reveal();
  };
  button("by-letter").onclick=()=>{note();alternate();};
  show();
}

export function traceResult(run:ObservationRun) {
  const path=trialPath(run);
  // Leave the two zero-area instants off the comparison.
  const predicted=Array.from({length:intervals},(_,j)=>{
    const at=(j+.5)/intervals;
    return {at,y:bodyAt(path(at).v,run.axis)};
  });
  return `<div class="ft-key trace-key"><span>Felt</span><span>Prediction</span></div>
    ${graph(`<path class="model-line" d="${plot(predicted)}"/>
      <path class="felt-line" d="${plot(series(run.trace!))}"/>`)}
    ${traceSummary([run])}`;
}

export function traceSummary(runs:ObservationRun[]) {
  const scores=runs.map(traceStats);
  const mean=(key:keyof ReturnType<typeof traceStats>)=>
    (100*scores.reduce((sum,s)=>sum+s[key],0)/scores.length).toFixed(1)+" pt";
  return `<div class="observation-stats trace-stats">
    <div><small>Prediction</small><strong>${mean("current")}</strong></div>
    <div><small>Fixed midpoint</small><strong>${mean("middle")}</strong></div>
  </div><small>Mean absolute gap in percentage points across the full path. Smaller is closer. Each drawing counts once.</small>`;
}

export function traceStops(run:ObservationRun) {
  return simplify(series(run.trace!),undefined,true);
}
