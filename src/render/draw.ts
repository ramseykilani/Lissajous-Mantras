import { drawEllipse } from "./ellipse.js";
import { opticalProjection } from "../math/optics.js";
import { position, TAU, trackFor, type Frame } from "../math/curve.js";
import type { ParsedMantra } from "../phonetics/types.js";

export const styleFor = trackFor;
export function sampleMantraShape(parsed: ParsedMantra, {t=.5,samples=384,angle=Math.PI/4} = {}) {
  const frame = trackFor(parsed)(t);
  return Array.from({length:samples+1}, (_,i) => position(frame, TAU*i/samples, angle));
}

type Ctx = CanvasRenderingContext2D;

// The underlying paths are static over a playback cycle. Cache them at
// display size, leaving the playhead and stroke treatments free to change.
type PlotCache = {
  score: ParsedMantra;
  key: string;
  paths: Path2D[];
};
const plots = new WeakMap<Ctx,PlotCache>();
function pathsFor(ctx:Ctx, score:ParsedMantra, key:string, build:()=>Path2D[]) {
  const cached = plots.get(ctx);
  if (cached?.score === score && cached.key === key) return cached.paths;
  const paths = build();
  plots.set(ctx,{score,key,paths});
  return paths;
}

function dot(ctx: Ctx, x: number, y: number, radius: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x,y,radius,0,TAU);
  ctx.fill();
}

function graticule(ctx: Ctx, r: number) {
  ctx.save();
  ctx.strokeStyle = "#979cd72b";
  for (let i=1; i<=4; i++) {
    ctx.setLineDash(i === 4 ? [] : [2,5]);
    ctx.beginPath();
    ctx.arc(0,0,r*i/4,0,TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.beginPath();
  for (let i=0; i<120; i++) {
    ctx.moveTo(0,r);
    ctx.lineTo(0,r + (i%10===0 ? 8 : 3));
    ctx.rotate(TAU/120);
  }
  ctx.strokeStyle = "#bcc4fd55";
  ctx.stroke();
  ctx.beginPath();
  for (let i=0; i<4; i++) {
    ctx.moveTo(0,0);
    ctx.lineTo(0,r+12);
    ctx.rotate(Math.PI/2);
  }
  ctx.strokeStyle = "#979cd731";
  ctx.stroke();
  ctx.restore();
}

export function drawOrbit(ctx: Ctx, w:number, h:number, parsed:ParsedMantra, f:Frame, angle:number) {
  if (f.ellipse) return drawEllipse(ctx,w,h,f);
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.translate(w/2,h/2);
  const r = Math.min(w,h)*.43;
  const scale = r*(parsed.spectrum ? .74 : .91);
  graticule(ctx,r);
  const gradient = ctx.createLinearGradient(-r*.65,r*.75,r*.65,-r*.75);
  gradient.addColorStop(0,"#77f8ec");
  gradient.addColorStop(.5,"#96bcff");
  gradient.addColorStop(1,"#e8a8ff");
  ctx.strokeStyle = parsed.spectrum ? opticalProjection(f.focus).css : gradient;
  ctx.lineJoin = "round";
  // Ghost contours of the whole utterance give context even in silence.
  const ghosts = pathsFor(ctx,parsed,`orbit-${angle}-${scale}`,() =>
    Array.from({length:26}, (_,i) => {
      const path = new Path2D();
      for (const p of sampleMantraShape(parsed,{t:(i+1)/27,samples:128,angle})) {
        path.lineTo(p.x*scale,-p.y*scale);
      }
      return path;
    })
  );
  ghosts.forEach((path,i) => {
    ctx.globalAlpha = .075 + .18*Math.exp(-Math.abs((i+1)/27-f.t)*16);
    ctx.stroke(path);
  });
  ctx.globalAlpha = .75 + f.ghosa*.25;
  ctx.beginPath();
  for (const p of sampleMantraShape(parsed,{t:f.t,angle})) ctx.lineTo(p.x*scale,-p.y*scale);
  ctx.shadowBlur = 8 + f.ghosa*8;
  ctx.shadowColor = "#8cbdff";
  ctx.lineWidth = 1.35 + f.ghosa*1.25;
  ctx.stroke();
  if (f.prana > .01) {
    ctx.globalAlpha = f.prana*.2;
    ctx.lineWidth = 11;
    ctx.stroke();
  }
  const point = position(f,f.theta,angle);
  ctx.globalAlpha = 1;
  ctx.shadowColor = "#ffdca6";
  dot(ctx,point.x*scale,-point.y*scale,4,"#ffe2b0");
  ctx.restore();
}

export type Strip = "wave" | "aspect" | "off";
const value = (f:Frame, mode:Strip) => mode === "wave" ? position(f).wave : 4*Math.atan2(f.ay,f.ax)/Math.PI-1;
export function drawStrip(ctx:Ctx, w:number, h:number, parsed:ParsedMantra, f:Frame, mode:Strip) {
  ctx.clearRect(0,0,w,h);
  if (mode === "off") return;
  const mid = (h-18)/2, y = (pt:Frame) => mid - value(pt, mode)*(mid-5);
  const track = trackFor(parsed);
  const x = f.t*w;
  ctx.save();
  ctx.strokeStyle = "#979cd738";
  ctx.beginPath();
  ctx.moveTo(0,mid);
  ctx.lineTo(w,mid);
  ctx.stroke();
  ctx.font = "italic 14px Georgia, serif";
  ctx.textAlign = "center";
  let last = -25;
  parsed.timed.slice(1,-1).forEach((pt,i) => {
    const center = Math.max(9, Math.min(w-9, pt.t*w));
    if (center-last > 19) {
      ctx.fillStyle = f.active === pt ? "#ffe2b0" : "#b7bbd3";
      ctx.fillText(pt.iast,center,h-3);
      last = center;
    }
    if (!i) return;
    const div = (pt.t+parsed.timed[i].t)/2*w;
    ctx.setLineDash([2,4]);
    ctx.beginPath();
    ctx.moveTo(div,0);
    ctx.lineTo(div,h);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  const gradient = ctx.createLinearGradient(0,0,w,0);
  gradient.addColorStop(0,"#75e5dc");
  gradient.addColorStop(f.t,"#c6baff");
  gradient.addColorStop(f.t,"#777ba6");
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.7;
  const [wave] = pathsFor(ctx,parsed,`${mode}-${w}-${h}`,() => {
    const path = new Path2D();
    const steps = Math.max(Math.ceil(w),parsed.timed.length*72);
    for (let i=0; i<=steps; i++) path.lineTo(i/steps*w,y(track(i/steps)));
    return [path];
  });
  ctx.stroke(wave);
  ctx.strokeStyle = "#ffe2b0ad";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x,0);
  ctx.lineTo(x,h-17);
  ctx.stroke();
  dot(ctx,x,y(f),3.8,"#ffe2b0");
  ctx.restore();
}
