import { el, heightPercent } from "../dom";
import { bound, pct } from "./model";

/** Avoid a jump in the width of the readout at every integer during a pass. */
export function livePercent(value:number,playing:boolean) {
  return playing && value>0 && value<.9995 ? (Math.round(value*1000)/10).toFixed(1)+"%" : heightPercent(value);
}

const paths:Record<string,string> = {
  search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
  menu:"M3 8h18M3 16h18",
  moon:"M20.8 14A9.2 9.2 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z",
  sun:"M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  plot:"M3 4v16h18M6 14l5-6 4 3 6-7",
  wash:"M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0C19 10 15 7 12 2ZM8.5 15q.4 3 3.5 3.5",
  landscape:"M2 19 9 7l7 12H2ZM13 14l3-5 6 10h-6M19 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  guide:"M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  practice:"M5 12a7 7 0 0 1 14 0q0 3 2 5H3q2-2 2-5M10 20q2 3 4 0M12 5V3",
  journal:"M5 3h15v18H5zM9 3v18M3 7h3m-3 5h3m-3 5h3",
  path:"M5 5c0 3-4 3-4 0s4-3 4 0M23 19c0 3-4 3-4 0s4-3 4 0M5 5h10a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h10",
  type:"M4 7V4h16v3M12 4v16m-4 0h8",
  mic:"M9 5a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 1 0 14 0v-1M12 18v4m-4 0h8",
  compare:"M12 2v20M8 5H3v14h5M16 5h5v14h-5M8 12H3m13 0h5",
  book:"M4 4v16M9 4v16m5-15 5 15m-4-6 4-1",
  external:"M6 18 18 6M7 6h11v11",
  help:"M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.1",
  up:"m6 15 6-6 6 6",down:"m6 9 6 6 6-6",right:"m9 5 7 7-7 7",left:"m15 5-7 7 7 7",
  undo:"M9 5 3 11l6 6M3 11h11q7 0 7 8",redo:"m15 5 6 6-6 6M21 11H10q-7 0-7 8",
  route:"M2 18Q6 5 12 12t10-7M16 5h6v6",
  plus:"M5 12h14M12 5v14", minus:"M5 12h14", close:"M5 5l14 14M5 19 19 5",
  adjust:"M3 7h4m5 0h9M3 17h10m5 0h3M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
  bookmark:"M6 3h12v18l-6-4-6 4z",
  download:"M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6",
  math:"M4 20c1 2 3 2 4-2l3-12q1-4 4-3M6 10h8m0 4 6 6m-6 0 6-6",
  expand:"M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
  pin:"M4.5 10a7.5 7.5 0 1 1 15 0c0 5-7.5 12-7.5 12S4.5 15 4.5 10ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  pen:"M4 15 16 3q2-2 4 0t0 4L8 19l-6 2Zm10-10 4 4M13 21h8",
  loop:"m16 2 4 4-4 4M4 11v-1a4 4 0 0 1 4-4h12m-12 8-4 4 4 4m12-9v1a4 4 0 0 1-4 4H4",
  restart:"M3 11a9 9 0 1 1 2 7M3 4v7h7",
  play:"M6 4 20 12 6 20Z",pause:"M6 4h3v16H6zM15 4h3v16h-3z",
  muted:"M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6",
  sound:"M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q6 7 0 14",
  lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3",
  unlock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 7v3",
  check:"m4 12 5 5L21 5", star:"M12 2q0 10-10 10 10 0 10 10 0-10 10-10-10 0-10-10Z",
  music:"M9 18a3 3 0 1 1-3-3h3V6l11-3v12a3 3 0 1 1-3-3h3",
  delete:"M4 6h16M7 6v15h10V6m-7 4v7m4-7v7M9 6V3h6v3",
  stop:"M6 6h12v12H6z",
};

export const icon = (id:string) => `<svg aria-hidden="true" viewBox="0 0 24 24" class="glyph"><path d="${paths[id]}"/></svg>`;
export function icons(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>("[data-icon]").forEach(node=>{
    node.insertAdjacentHTML("afterbegin",icon(node.dataset.icon!));
    delete node.dataset.icon;
  });
}

export function esc(value:string) {
  return value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    .replaceAll('"',"&quot;").replaceAll("'","&#39;");
}

export const select = (id:string) => el<HTMLSelectElement>(id);
const rangePct = new WeakMap<HTMLInputElement, string>();
export function range(node:HTMLInputElement, value:number) {
  node.value=String(value);
  const min=Number(node.min);
  const p=pct(bound((value-min)/(Number(node.max)-min || 1)));
  if (rangePct.get(node)!==p) {
    rangePct.set(node,p);
    node.style.setProperty("--value",p);
  }
}
export function fader(id:string,label:string,min:number,max:number,step:number) {
  return `<label class="fader">${label}<input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><span id="${id}-value"></span></label>`;
}
export function display(id:string,value:number,text=pct(value)) {
  const control=el<HTMLInputElement>(id);
  range(control,value);
  el(id+"-value").textContent=text;
  control.setAttribute("aria-valuetext",text);
}
let timer=0;
export function toast(text:string) {
  const node=el("toast");
  const panel=el<HTMLDialogElement>("panel");
  (panel.open ? panel : document.body).append(node);
  node.textContent=text;
  node.hidden=false;
  clearTimeout(timer);
  timer=window.setTimeout(()=>node.hidden=true,3400);
}

export function noteName(hz:number) {
  const midi=Math.round(69+12*Math.log2(hz/440));
  return ["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"][midi%12]+(Math.floor(midi/12)-1);
}
export const seconds = (n:number) => n.toFixed(1)+"s";
export const stamp = (when:number) => new Date(when).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
