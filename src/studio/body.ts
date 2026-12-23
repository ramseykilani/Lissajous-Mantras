import { seatedFigure } from "./seated";
import { heightPercent } from "../dom";
import { binCenter, binIndex, GRID, projectNormalizedCoordinate, rebin, quantizationLevel } from "../math/normalized";
import { focusName, mapLabels } from "../render/locations";
import { spectrum } from "../math/curve";
import { bound, pct, quantize } from "./model";
import type { Performance, Pose } from "./score";
import { color } from "./geometry";
import { centersOf, indexAt, nameAt, sharesFor, type CenterMap } from "./centers";

const NS="http://www.w3.org/2000/svg";
export type Resolution = 3 | 7 | 101;
const X = 119;
const top=25, floor=301, span=floor-top;
const height = (y:number) => floor-span*y;

/** An original symmetric seated outline. The heat column and editable
 * targets share one SVG coordinate system at every viewport size. */
function silhouette(current:boolean) {
  if (current) return `<defs>
    <linearGradient id="energy" x1="0" x2="0" y1="1" y2="0"/>
    <radialGradient id="radiance">
      <stop stop-color="#fff7cb"/>
      <stop offset=".25" stop-color="#ffd888" stop-opacity=".6"/>
      <stop offset="1" stop-color="#ffbf63" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <image x="-49" y="0" width="336" height="350" href="${seatedFigure()}"/>
  <rect x="118" y="25" width="2" height="276" fill="url(#energy)"/>
  <g data-guides></g>
  <g data-knots></g>
  <g data-cursor pointer-events="none">
    <ellipse rx="32" ry="33" fill="url(#radiance)"/>
    <circle r="12" stroke="#fff4c8" fill="none"/>
    <circle r="5" fill="#fff9e4"/>
  </g>`;

  const ribs = Array.from({length:10},(_,i)=>{
    const y = 137+8*i;
    return `<path d="M64 ${y+1.1*i} Q88 ${y-17+i*1.4} 119 ${y-i*2}"/>`;
  });
  const folds = Array.from({length:7},(_,i)=>
    `<path d="M${19+i*5} ${310+i*4} Q${47+3*i} ${339+i*3} 119 ${323+i*4}"/>`);
  return `<defs>
    <linearGradient id="skin" x1="0" x2="1" y1="0" y2="0">
      <stop stop-color="#83ddd6" stop-opacity=".015"/>
      <stop offset=".68" stop-color="#93dacf" stop-opacity=".09"/>
      <stop offset="1" stop-color="#88f1da" stop-opacity=".025"/>
    </linearGradient>
    <radialGradient id="aura">
      <stop stop-color="#9cf7dc" stop-opacity=".18"/>
      <stop offset="1" stop-color="#9cf7dc" stop-opacity="0"/>
    </radialGradient>
    <g id="left-side" fill="none" stroke="#9dbfbe" stroke-linecap="round">
      <path stroke-opacity=".54" fill="url(#skin)" d="M119 23 C94 23 87 43 90 63 Q84 60 90 75 Q92 81 95 80 Q97 88 104 94 L102 106 C93 118 64 114 53 132 C45 143 47 161 45 179 L36 226 Q29 253 14 274 Q4 284 13 292 L28 295 Q2 293 4 316 C8 335 28 349 58 351 Q73 352 99 342 L119 345"/>
      <g stroke-opacity=".36">
        <path d="M94 77 Q99 94 119 101 M101 108 Q102 120 118 129 M64 123 Q88 119 113 134"/>
        <path d="M61 146 Q78 188 80 212 Q86 238 68 271 Q82 281 117 289"/>
        <path d="M66 162 Q62 194 56 222 Q54 233 43 250 L26 276 Q41 276 53 269 Q59 265 68 271"/>
        <path d="M29 281 Q55 274 60 269 M14 281 Q38 293 67 278 Q91 273 119 303"/>
        <path d="M28 295 Q53 289 63 285 Q75 285 103 308 Q114 315 119 318 M24 302 Q62 316 119 329"/>
        <path d="M59 132 Q55 196 43 223 Q39 246 18 276 M60 164 Q55 213 40 243"/>
        <path d="M82 224 Q104 211 119 195 M74 259 Q86 248 119 238 M71 264 Q94 259 119 279"/>
      </g>
      <g stroke-opacity=".17" stroke-width=".85">
        ${ribs.join("")}${folds.join("")}
        <path d="M102 35 Q91 57 102 75 Q111 86 119 87 M90 55 Q102 60 107 46 Q112 39 119 39"/>
        <path d="M77 267 Q96 233 90 204 Q82 173 81 146 M110 102 Q97 147 105 213 Q108 263 90 272"/>
      </g>
    </g>
    <linearGradient id="energy" x1="0" x2="0" y1="1" y2="0" />
    <filter id="soft" x="-600%" width="1300%" y="-80%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
  </defs>
  <g fill="none" stroke="#92c7c0" stroke-opacity=".1" stroke-width=".8">
    <circle cx="119" cy="64" r="56"/><circle cx="119" cy="64" r="50" stroke-dasharray="1 3"/>
    <circle cx="119" cy="182" r="111" stroke-dasharray="2 5"/>
    <circle cx="119" cy="182" r="101"/>
    <ellipse cx="119" cy="342" rx="115" ry="21"/>
    <ellipse cx="119" cy="347" rx="85" ry="19" stroke-dasharray="2 4"/>
  </g>
  <ellipse cx="119" cy="186" rx="116" ry="166" fill="url(#aura)"/>
  <use href="#left-side"/><use href="#left-side" transform="translate(238 0) scale(-1 1)"/>
  <rect x="110" y="25" width="18" height="276" rx="9" fill="url(#energy)" opacity=".72" filter="url(#soft)"/>
  <rect x="117" y="25" width="4" height="276" rx="2" fill="url(#energy)"/>
  <g data-guides></g>
  <g data-knots></g>
  <g data-cursor pointer-events="none">
    <ellipse rx="27" ry="18" fill="url(#aura)"/>
    <circle r="11" stroke="#ffe5a2" stroke-opacity=".9" fill="none"/>
    <circle r="4.5" fill="#fff7cc"/>
  </g>`;
}

function spectrumGuides(heat:number[], resolution:Resolution, gradient:Element, map?:CenterMap) {
  const level = quantizationLevel(resolution);
  const bins = map ? sharesFor(map,heat) : rebin(heat,level);
  const peak = Math.max(1e-12,...bins);
  const continuous = map ? map==="continuous" : level==="continuous";
  const count = map ? centersOf(map).length : level===3 ? 3 : 7;
  const bin=(s:number)=>map ? indexAt(map,s) : binIndex(s,level);
  gradient.innerHTML = Array.from(GRID,s=>{
    const intensity = bins[bin(s)] / peak;
    return `<stop offset="${s}" stop-color="${color(s)}" stop-opacity="${.31+.69*intensity}"/>`;
  }).join("");
  // A separate contour preserves all 256 samples. Width is relative to
  // the largest bin, the number on a discrete node is its absolute share.
  const x = (v:number)=>134 + 56 * v / peak;
  const curve = continuous ? `<path d="M133 301 ${Array.from(bins,(v,i)=>`L${x(v)} ${height(GRID[i])}`).join(" ")} L133 25 Z"
    fill="url(#energy)" stroke="#bfe0dc" stroke-opacity=".74" stroke-width=".65"/>` : "";
  const labels = Array.from({length:count},(_,i)=>{
    const marker=map && centersOf(map)[i];
    const s = marker ? marker.y : continuous ? (i===0 ? 0 : i===6 ? 1 : binCenter(i,7)) : binCenter(i,level);
    const p = projectNormalizedCoordinate(s);
    const c = p.optical.css;
    const name = marker ? marker.name : level===3 ? ["Lower","Middle","Upper"][i] : p.somatic.name;
    const value = bins[bin(s)];
    const strength = value / peak;
    const nm = Math.round(p.optical.nm)+" nm";
    const share = value>0 && value<.005 ? "<1%" : pct(value);
    const tip=marker ? name+(marker.place===name ? "" : " · "+marker.place)+" · Height "+heightPercent(s) : name+" · s = "+s.toFixed(3);
    return `<g transform="translate(119 ${height(s)})" data-height="${s}">
      <title>${tip} · ${p.optical.nm.toFixed(1)} nm · ${(100*value).toFixed(2)}%</title>
      <path d="M10 0 H${map ? 156 : 75}" stroke="#a4c0bd" stroke-opacity=".32" stroke-dasharray="2 3"/>
      <circle r="${continuous?2:4+2*strength}" fill="${c}" stroke="#f6fbe6" stroke-opacity=".54" stroke-width=".65"/>
      ${continuous?"":`<circle r="${9+4*strength}" stroke="${c}" fill="none" opacity="${.28+.64*strength}"/>
        <rect x="15" y="-2.5" width="${56*strength}" height="5" rx="2.5" fill="${c}"/>
        <text class="point-percent" x="16" y="-7" font-size="11.5" fill="#cbded7">${share.replace("<","&lt;")}</text>`}
      <text class="point-name" x="${map ? 231 : 151}" y="-2" text-anchor="end" fill="#e2edeb" font-size="13.5">${name}</text>
      <text class="point-wavelength" x="${map ? 231 : 151}" y="11" text-anchor="end" fill="#a8bfbe" font-size="11.5">${nm}</text>
      ${map==="dantian" ? `<text class="point-place" x="${map ? 231 : 151}" y="13" text-anchor="end" fill="#a8bfbe" font-size="12">${marker!.place}</text>` : ""}
    </g>`;
  }).join("");
  return curve+labels;
}

export class Spine {
  private svg: SVGSVGElement;
  private cursor!:SVGGElement;
  private markers:Element[]=[];
  private nearest=-1;
  private pressed?:number;
  private moves = false;
  private current?: Performance;
  private active = 0;
  private resolution:Resolution = 7;
  private map?:CenterMap;
  private offset=0;
  onMove = (_index:number, _y:number, _first:boolean)=>{};
  onAdd = (_y:number)=>{};
  onSelect = (_index:number)=>{};
  onEnd = ()=>{};

  constructor(container:HTMLElement) {
    this.svg = document.createElementNS(NS,"svg");
    container.replaceChildren(this.svg);
    const coordinate=(e:PointerEvent)=>{
      const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(this.svg.getScreenCTM()!.inverse());
      return (floor-point.y)/span;
    };
    this.svg.onpointerdown = e => {
      if (e.button!==0 || !e.isPrimary || this.current?.source!=="body") return;
      const marker=(e.target as Element).closest<SVGGElement>("[data-stop]");
      if (marker) {
        this.pressed=Number(marker.dataset.stop);
        this.offset=this.current.steps[this.pressed].target!.y-coordinate(e);
        this.moves=false;
        this.svg.setPointerCapture(e.pointerId);
        this.onSelect(this.pressed);
      } else this.onAdd(quantize(bound(coordinate(e))));
    };
    this.svg.onpointermove = e => {
      if (this.pressed===undefined || !this.svg.hasPointerCapture(e.pointerId)) return;
      this.onMove(this.pressed,quantize(bound(coordinate(e)+this.offset)),!this.moves);
      this.moves=true;
    };
    this.svg.onpointercancel=this.svg.onpointerup=this.svg.onlostpointercapture=()=>{
      if (this.pressed!==undefined) {
        this.onEnd();
        this.pressed=undefined;
      }
    };
  }

  update(score:Performance, selected:number, resolution:Resolution, map?:CenterMap) {
    if (score===this.current && this.active===selected && this.resolution===resolution && this.map===map) return;
    if (!this.current || !!map!==!!this.map) {
      this.svg.setAttribute("viewBox",map ? "-35 4 390 345" : "0 0 276 377");
      this.svg.innerHTML=silhouette(!!map);
      this.cursor=this.svg.querySelector<SVGGElement>("[data-cursor]")!;
    }
    this.current=score;
    this.map=map;
    this.svg.dataset.map=map ?? "";
    this.active=selected;
    this.resolution=resolution;
    this.svg.classList.toggle("editable",score.source==="body");
    const labels=mapLabels(resolution);
    const gradient = this.svg.querySelector("#energy")!;
    if ((score.parsed.axis || score.parsed.spectrum)) {
      const a=score.parsed.axis;
      const limits=a ? `<path class="range-span" d="M108 ${height(a.vertical)}h-5V${height(a.horizontal)}h5" stroke="#c5e0d7" stroke-width="1" fill="none" opacity=".59"><title>Body limits · ${heightPercent(a.vertical)} → ${heightPercent(a.horizontal)}</title></path>` : "";
      this.svg.querySelector("[data-guides]")!.innerHTML=limits+spectrumGuides(score.heat,resolution,gradient,map);
    } else {
      // Reproject with a wider kernel at coarse resolutions. A narrow
      // peak halfway between two nodes must still illuminate that region.
      const count=resolution;
      const heat=count===101 ? score.heat : spectrum(score.parsed,count);
      const heatAt=(y:number)=>heat[Math.round(y*(count-1))];
      gradient.innerHTML=Array.from({length:count},(_,i)=>{
        const y=i/(count-1);
        return `<stop offset="${y}" stop-color="${color(y,false)}" stop-opacity="${.21+.79*heatAt(y)}"/>`;
      }).join("");
      this.svg.querySelector("[data-guides]")!.innerHTML = labels.map((label,i)=>{
        const y = i/(labels.length-1);
        const strength = heatAt(y);
        return `<g transform="translate(119 ${height(y)})">
          <path d="M10 0 H76" stroke="#9ec0bd" stroke-opacity=".32" stroke-width=".9" stroke-dasharray="2 3"/>
          <circle r="${resolution===101 ? 2 : 4+2*strength}" fill="${color(y,false)}" opacity="${.32+.68*strength}"/>
          <circle r="${resolution===101 ? 3 : 10+4*strength}" stroke="${color(y,false)}" fill="none" opacity="${.15+.54*strength}"/>
          <text x="151" y="4" text-anchor="end" fill="#bbcdcc" font-size="12.5">${label}</text>
        </g>`;
      }).join("");
    }
    this.markers=Array.from(this.svg.querySelectorAll("[data-height]"));
    this.nearest=-1;
    // Allocate the first non-colliding column for each marker. For dense
    // groups fan out vertically too, keeping the leader at the exact target.
    const placements: {x:number;y:number}[]=[];
    this.svg.querySelector("[data-knots]")!.innerHTML=score.steps.map(({target,estimate},i)=>{
      if (!target) return "";
      const y=height(target.y);
      let px=84,py=y;
      for (let k=0;k<12;k++) {
        px = 84-32*(k%3);
        py = y+Math.floor(k/3)*(y<170 ? 32 : -32);
        if (!placements.some(p=>Math.hypot(px-p.x,py-p.y)<30)) break;
      }
      placements.push({x:px,y:py});
      const c=color(target.y,!!(score.parsed.axis || score.parsed.spectrum));
      return `<g data-stop="${i}" style="cursor:grab">
        <title>${i+1} · ${map ? nameAt(map,target.y) : score.parsed.spectrum ? projectNormalizedCoordinate(target.y).somatic.name : focusName(target.y,resolution)} · ${score.parsed.axis ? heightPercent(target.y) : pct(target.y)}</title>
        <path d="M${px} ${py} L106 ${y} H116" stroke="${c}" opacity=".9" stroke-dasharray="2 2" fill="none"/>
        <circle cx="119" cy="${y}" r="7.5" stroke="${c}" stroke-width="1.6" fill="none"/>
        <circle cx="119" cy="${height(estimate.y)}" r="3.3" fill="#ffdda1"/>
        <circle cx="${px}" cy="${py}" r="16" fill="transparent"/>
        <circle cx="${px}" cy="${py}" r="12" fill="${i===selected?((score.parsed.axis || score.parsed.spectrum)?"#375057":c):"#0c2328"}" stroke="${c}" stroke-width="1.5"/>
        <text x="${px}" y="${py+4.3}" text-anchor="middle" font-size="13" font-weight="600" fill="${i===selected && !(score.parsed.axis || score.parsed.spectrum)?"#0b171b":"#fff"}">${i+1}</text>
      </g>`;
    }).join("");
  }

  draw(f:Pose) {
    const nearest=this.map && this.map!=="continuous" && f.ellipse?.area ? indexAt(this.map,f.focus) : -1;
    if(nearest!==this.nearest) {
      this.markers[this.nearest]?.classList.remove("nearest");
      this.markers[nearest]?.classList.add("nearest");
      this.nearest=nearest;
    }
    this.cursor.style.display=f.ellipse && !f.ellipse.area ? "none" : "";
    this.cursor.setAttribute("transform",`translate(${X} ${height(f.focus)})`);
    this.cursor.setAttribute("opacity",String(Math.min((f.ellipse ? Math.sqrt(f.ellipse.area) : f.E)*1.5,1)));
    this.cursor.querySelector("ellipse")!.setAttribute("rx",String(22+52*(1-f.depth)));
    this.cursor.querySelector("circle")!.setAttribute("r",String(8+11*(1-f.depth)));
  }
}
