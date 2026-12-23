import { binCenter, binIndex, GRID, projectNormalizedCoordinate, quantizationLevel, rebin } from "../math/normalized.js";
import { decompose } from "../math/decomposition.js";
import { opticalProjection } from "../math/optics.js";
import { mapLabels } from "./locations.js";
import { el, pressed } from "../dom.js";
import { attention, spectrum, type Frame } from "../math/curve.js";
import { clamp, type Knot } from "../math/somatic.js";
import type { ParsedMantra } from "../phonetics/types.js";

const map = el("map"), spine = el("spine");
const ribs = document.getElementById("ribs")!;
for (let i=0; i<9; i++) {
  const line = document.createElementNS("http://www.w3.org/2000/svg","path");
  const y = 152+i*9;
  line.setAttribute("d",`M48 ${y+5} Q74 ${y-12+i*3} 100 ${y-3*i}`);
  ribs.append(line);
}

export function wireMap(place: (height: number, index?: number) => void) {
  let dragging: number | undefined;
  const height = (e:PointerEvent) => {
    const rect = spine.getBoundingClientRect();
    return Math.round(1000*clamp((rect.bottom-e.clientY)/rect.height))/1000;
  };
  map.onpointerdown = e => {
    if (!map.classList.contains("editable") || e.button !== 0) return;
    const marker = (e.target as Element).closest("button");
    if (marker) {
      dragging = Number(marker.dataset.index);
      map.setPointerCapture(e.pointerId);
    } else place(height(e));
  };
  map.onpointermove = e => {
    if (dragging !== undefined && map.hasPointerCapture(e.pointerId)) place(height(e),dragging);
  };
  map.onlostpointercapture = () => { dragging = undefined; };
  map.onpointerup = map.onpointercancel = () => { dragging = undefined; };
}

export function updateMap(parsed:ParsedMantra, resolution:number, knots:Knot[], index:number, select:(i:number)=>void) {
  const view = parsed.spectrum ? decompose(parsed) : undefined;
  const level = quantizationLevel(resolution);
  const weights = view ? Array.from(rebin(view.spatial,level)) : spectrum(parsed,resolution);
  const peak = Math.max(.00001,...weights);
  const labels = mapLabels(view && resolution>7 ? 7 : resolution);
  map.classList.toggle("spectral",!!view);
  const continuous = resolution > 7;
  map.classList.toggle("editable",!!knots.length);
  const heat = view ? Array.from(GRID,s=>opticalProjection(s).css) : weights.map(w => `hsl(${255-78*w} 70% ${24+47*w}%)`);
  el("heat").style.background = `linear-gradient(to top,${heat.join(",")})`;
  if (view) {
    const outline = Array.from(GRID,s=>
      `${5+95*weights[binIndex(s,level)]/peak}% ${100*(1-s)}%`).join(",");
    el("heat").style.clipPath=`polygon(0 100%,${outline},0 0)`;
    const power = rebin(view.fourier,level), max=Math.max(...power,1e-12);
    const bars=Array.from(power,(v,i)=>{
      const h=60*v/max, w=512/power.length;
      return `<rect x="${w*i}" y="${60-h}" width="${w*(continuous?1:.91)}" height="${h}" fill="currentColor"><title>${continuous?"Mode "+i:"Band "+(i+1)} · ${(100*v).toFixed(2)}%</title></rect>`;
    }).join("");
    el("classic-fourier").innerHTML=`<svg viewBox="0 0 512 62" preserveAspectRatio="none" aria-label="Spatial power in ${power.length} bins">${bars}</svg>
      ${continuous?"256 modes · peak "+(100*max).toFixed(2)+"%" : Array.from(power,v=>(100*v).toFixed(1)+"%").join(" · ")}`;
  } else el("heat").style.clipPath="";
  const dots = labels.map((label,i) => {
    const node = document.createElement("div");
    node.className = "node";
    const y = !view ? i/(labels.length-1) : !continuous ? binCenter(i,level) :
      i===0 ? 0 : i===6 ? 1 : binCenter(i,7);
    node.style.bottom = y*100+"%";
    node.style.setProperty("--strength",continuous ? "0" : String(.22+.78*weights[i]));
    const name = document.createElement("span");
    name.textContent = label;
    if (view) {
      const p=projectNormalizedCoordinate(y);
      const value=weights[binIndex(y,level)];
      name.textContent=(level===3 ? label : p.somatic.name)+(continuous ? "" : " "+Math.round(value*100)+"%");
      const small=document.createElement("small");
      small.textContent=Math.round(p.optical.nm)+" nm";
      name.append(small);
      node.style.setProperty("--strength", String(continuous ? .75 : .35+.65*value/peak));
      node.style.setProperty("--spectral",p.optical.css);
    }
    node.append(document.createElement("i"),name);
    return {node,y};
  });
  el("nodes").replaceChildren(...dots.map(d => d.node));
  el("markers").replaceChildren(...knots.map(({y},i) => {
    const btn = document.createElement("button");
    btn.dataset.index = String(i);
    btn.textContent = String(i+1);
    btn.setAttribute("aria-label",`Select knot ${i+1}`);
    btn.style.bottom = y*100+"%";
    // Alternate sides when knots coincide, including on small screens.
    const nearby = knots.slice(0,i).filter(k => Math.abs(k.y-y)<.13).length;
    btn.style.left = [-18, 13, 41][nearby]+"px";
    pressed(btn,i===index);
    btn.onclick = () => select(i);
    btn.onpointerdown = () => select(i);
    return btn;
  }));
  el("map-note").textContent = knots.length ? (knots.length < 3 ? "Tap to add · drag to adjust" : "Drag a knot or tap to move it") : "Brightness estimates focus over one cycle";
  const cursor = el("cursor");
  return (frame:Frame) => {
    cursor.style.bottom = frame.focus*100+"%";
    cursor.style.opacity = String(frame.E);
    if (view) {
      const p=projectNormalizedCoordinate(frame.focus);
      const text=`${p.somatic.name} · ${Math.round(p.optical.nm)} nm · ${Math.round(view.coherence*100)}% coherence`;
      if (el("map-note").textContent!==text) el("map-note").textContent=text;
    }
    dots.forEach(({node,y},i) => node.classList.toggle("lit",view ?
      frame.E>.22 && binIndex(frame.focus,continuous?7:level)===i : attention(frame,y,.48/(labels.length-1))>.22));
  };
}
