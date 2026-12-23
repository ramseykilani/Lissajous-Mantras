import { paper } from "../render/ellipse";
import { paintArea, pigment } from "./ink";
import { TAU } from "../math/curve";
import { color, project, type View } from "./geometry";
import type { Performance, Pose } from "./score";

type Context = CanvasRenderingContext2D;
export type Surface = { ctx:Context; w:number; h:number; dpr:number };

export function surface(canvas: HTMLCanvasElement, scale = Math.min(2,window.devicePixelRatio || 1)): Surface {
  const {width:w,height:h} = canvas.getBoundingClientRect();
  const ctx=canvas.getContext("2d")!;
  canvas.width = Math.round(w*scale);
  canvas.height = Math.round(h*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
  return {ctx,w,h,dpr:scale};
}
export function disc(ctx:Context,x:number,y:number,r:number,fill:string) {
  ctx.fillStyle=fill;
  ctx.beginPath();
  ctx.arc(x,y,r,0,TAU);
  ctx.fill();
}
export function line(ctx:Context,x:number,y:number,x2:number,y2:number) {
  ctx.beginPath();
  ctx.moveTo(x,y);
  ctx.lineTo(x2,y2);
  ctx.stroke();
}
function guide(ctx:Context, radius:number) {
  ctx.save();
  ctx.lineWidth=1;
  ctx.strokeStyle="rgba(159,208,203,.115)";
  ctx.setLineDash([1,5]);
  for (const r of [.27,.52,.77]) {
    ctx.beginPath();
    ctx.arc(0,0,radius*r,0,TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(0,0,radius,0,TAU);
  ctx.stroke();
  ctx.strokeStyle="rgba(159,208,203,.07)";
  for(let i=0;i<8;i++) {
    line(ctx,0,0,0,radius);
    ctx.rotate(TAU/8);
  }
  for(let i=0;i<120;i++) {
    ctx.strokeStyle=i%10===0 ? "#7c9898" : "#345053";
    line(ctx,0,radius+3,0,radius+(i%10===0 ? 8 : 4));
    ctx.rotate(TAU/120);
  }
  ctx.restore();
}
// Unequal frequencies can fill both diagonals even at a single instant.
// Bound √(Aₓ²+Aᵧ²) after rotation. Include perspective in the 3D margin.
function drawingScale(score:Performance, view:View, radius:number) {
  if (score.parsed.axis) return radius*(view.lens==="space" ? .69 : .95);
  return radius * (score.parsed.spectrum ? (view.lens==="space" ? .65 : .746) : .947);
}

function path(f:Pose, view:View, radius:number, samples:number) {
  const p = new Path2D();
  for(let j=0;j<=samples;j++) {
    const v = project(f,j*TAU/samples,view);
    p.lineTo(radius*v.x,-radius*v.y);
  }
  return p;
}

/** Render the full score once per change of size, view or performance.
 * The highlight and playhead use the exact live pose, not a nearest ring. */
function background(score:Performance, view:View, canvas:Surface, radius:number) {
  const {w,h,dpr} = canvas;
  const layer = document.createElement("canvas");
  layer.width=Math.round(w*dpr);
  layer.height=Math.round(h*dpr);
  const ctx = layer.getContext("2d")!;
  ctx.scale(dpr,dpr);
  ctx.translate(w/2,h/2);
  const ink=!!score.parsed.axis;
  if(!ink) guide(ctx,radius);
  const scale = drawingScale(score,view,radius);
  // In Trail and 3D, leave white space between the traces on paper.
  // Only the backdrop is sampled. The filled shape uses the live pose.
  const count = ink ? Math.min(65,Math.max(21,Math.round(radius/5))) :
    view.lens==="orbit" ? 38 : score.parsed.spectrum ? 90 : 142;
  const rings = Array.from({length:count},(_,i)=>{
    const t=(i+.5)/count;
    const f=score.pose(t);
    const trace=path(f,view,scale,184);
    return {trace,t,color:ink ? "#665342" : color(f.focus,!!f.harmonic),depth:project(f,0,view).depth,E:f.ellipse ? Math.sqrt(f.ellipse.area) : f.E};
  });
  if (view.lens==="space") rings.sort((a,b)=>a.depth-b.depth);
  if(!ink) ctx.globalCompositeOperation="lighter";
  ctx.lineJoin="round";
  for (const ring of rings) {
    const fade = (score.parsed.spectrum ? .36 : 1)*Math.min(1,ring.E*2)*(view.lens==="orbit" ? .42 : 1);
    ctx.strokeStyle=ring.color;
    if(!ink) {
      ctx.lineWidth=5;
      ctx.globalAlpha=.018*fade;
      ctx.stroke(ring.trace);
    }
    ctx.lineWidth=ink ? 1 : .78;
    ctx.globalAlpha=(ink ? .72 : .34+.095*ring.depth)*fade;
    ctx.stroke(ring.trace);
  }
  // A gold thread follows the moving point (θ = 2πNt), joining all
  // instantaneous orbits along the traversal of the utterance.
  if (view.lens!=="orbit") {
    const thread = new Path2D();
    const steps = Math.min(8000,Math.max(1024,score.parsed.timed.length*100));
    for (let i=0;i<=steps;i++) {
      const f=score.pose(i/steps);
      const p=project(f,f.theta,view);
      thread.lineTo(scale*p.x,-scale*p.y);
    }
    ctx.lineWidth=.72;
    ctx.strokeStyle=ink ? "#6c4234" : "#ffe5ac";
    ctx.globalAlpha=score.parsed.spectrum ? .135 : .26;
    ctx.stroke(thread);
  }
  return {layer,rings};
}

type Back = ReturnType<typeof background> & {score:Performance; key:string};
const cache = new WeakMap<Context,Back>();

export function figure(canvas:Surface,score:Performance,f:Pose,view:View,solid=false) {
  const {ctx,w,h,dpr}=canvas;
  if (w<4 || h<4) return;
  if (f.ellipse && (view.lens==="orbit" || !f.ellipse.area)) return paintArea(ctx,w,h,f.ellipse,f.focus,view.fixedInk,solid);
  const r=Math.min(w,h)*.448;
  const scale=drawingScale(score,view,r);
  const key = [w,h,dpr,view.lens,view.yaw,view.tilt,view.angle].join(",");
  let back=cache.get(ctx);
  if (!back || back.key!==key || back.score!==score) {
    back={...background(score,view,canvas,r),key,score};
    cache.set(ctx,back);
  }
  ctx.save();
  ctx.clearRect(0,0,w,h);
  if (solid) {
    ctx.fillStyle=f.ellipse ? paper : "#081518";
    ctx.fillRect(0,0,w,h);
  }
  ctx.globalAlpha=f.ellipse ? .35*Math.sqrt(f.ellipse.area) : 1;
  ctx.drawImage(back.layer,0,0,w,h);
  ctx.globalAlpha=1;
  ctx.translate(w/2,h/2);
  if (f.ellipse) {
    const current=path(f,view,scale,330);
    ctx.fillStyle=pigment(ctx,Math.min(w,h),f.focus,view.fixedInk);
    ctx.fill(current);
    ctx.restore();
    return;
  }
  ctx.lineJoin="round";
  ctx.lineCap="round";
  ctx.globalCompositeOperation="lighter";
  for(const ring of back.rings) {
    const distance = Math.abs(ring.t-f.t);
    if (distance>.058) continue;
    ctx.strokeStyle=ring.color;
    ctx.globalAlpha=(score.parsed.spectrum ? .28 : .48)*(1-distance/.058)**2*Math.min(1,ring.E*3);
    ctx.lineWidth=1.25;
    ctx.stroke(ring.trace);
  }
  ctx.globalAlpha=1;
  const current=path(f,view,scale,330);
  ctx.strokeStyle=color(f.focus,!!f.harmonic);
  ctx.shadowColor=color(f.focus,!!f.harmonic);
  ctx.shadowBlur=12*dpr;
  ctx.lineWidth=2+3*f.prana;
  ctx.globalAlpha=.54;
  ctx.stroke(current);
  ctx.globalAlpha=.86;
  ctx.shadowBlur=3*dpr;
  ctx.strokeStyle="#fff7d6";
  ctx.lineWidth=1.2+f.ghosa*.45;
  ctx.stroke(current);
  ctx.shadowColor="#ffc87c";
  ctx.shadowBlur=12*dpr;
  const p=project(f,f.theta,view);
  ctx.globalCompositeOperation="source-over";
  ctx.globalAlpha=1;
  disc(ctx,p.x*scale,-p.y*scale,7,"#ffcb7675");
  disc(ctx,p.x*scale,-p.y*scale,3.7,"#fff3cd");
  ctx.restore();
}
