import { palette } from "./palette";
import { fillCenteredWash, paintArea } from "./ink";
import { TAU } from "../math/curve";
import { analyzeField, encode } from "../math/fourier";
import { color, project, type View } from "./geometry";
import type { Performance, Pose } from "./score";

type Context = CanvasRenderingContext2D;
export type Surface = { ctx:Context; w:number; h:number; dpr:number };

const ELLIPSE_3D_SAMPLES = 128;
const SIN_128 = new Float64Array(ELLIPSE_3D_SAMPLES + 1);
const COS_128 = new Float64Array(ELLIPSE_3D_SAMPLES + 1);
for (let i = 0; i <= ELLIPSE_3D_SAMPLES; i++) {
  const a = (i * TAU) / ELLIPSE_3D_SAMPLES;
  SIN_128[i] = Math.sin(a);
  COS_128[i] = Math.cos(a);
}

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

/** Fast 3D-projected ellipse path using hoisted view trig and a precomputed unit circle. */
function traceEllipse3D(
  ctx: Context,
  f: Pose,
  scale: number,
  cy: number,
  sy: number,
  cx: number,
  sx: number,
) {
  const z = (f.t - .5) * 1.85;
  const zsy = z * sy, zcy = z * cy;
  const ax = f.ax, ay = f.ay;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  ctx.beginPath();
  for (let j = 0; j <= ELLIPSE_3D_SAMPLES; j++) {
    const x = ax * SIN_128[j];
    const y = ay * COS_128[j];
    const a = x * cy + zsy;
    const b = zcy - x * sy;
    const v = y * cx - b * sx;
    const depth = y * sx + b * cx;
    const p = (.8 / (1 - depth * .12)) * scale;
    const px = a * p, py = -v * p;
    if (j === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  ctx.closePath();
  return { minX, minY, maxX, maxY };
}

type ThreadSamples = { x: Float64Array; y: Float64Array; t: Float64Array; len: number };
const threadCache = new WeakMap<Performance, ThreadSamples>();
const ringPoseCache = new WeakMap<Performance, Map<number, Pose[]>>();

function getRingPoses(score: Performance, count: number): Pose[] {
  let byCount = ringPoseCache.get(score);
  if (!byCount) { byCount = new Map(); ringPoseCache.set(score, byCount); }
  let poses = byCount.get(count);
  if (!poses) {
    poses = Array.from({ length: count }, (_, i) => score.pose((i + .5) / count));
    byCount.set(count, poses);
  }
  return poses;
}

function getEllipseThread(score: Performance): ThreadSamples {
  let cached = threadCache.get(score);
  if (cached) return cached;
  const steps = Math.min(2048, Math.max(512, score.parsed.timed.length * 48));
  const len = steps + 1;
  const x = new Float64Array(len), y = new Float64Array(len), t = new Float64Array(len);
  for (let i = 0; i <= steps; i++) {
    const f = score.pose(i / steps);
    x[i] = f.ax * Math.sin(f.theta);
    y[i] = f.ay * Math.cos(f.theta);
    t[i] = f.t;
  }
  cached = { x, y, t, len };
  threadCache.set(score, cached);
  return cached;
}

/** Render the full score once per change of size, view or performance.
 * The highlight and playhead use the exact live pose, not a nearest ring. */
function background(score:Performance, view:View, canvas:Surface, radius:number, colors:ReturnType<typeof palette>, reuse?:HTMLCanvasElement) {
  const {w,h,dpr} = canvas;
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  const layer = reuse ?? document.createElement("canvas");
  if (layer.width !== pw || layer.height !== ph) {
    layer.width = pw;
    layer.height = ph;
  }
  const ctx = layer.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w/2,h/2);
  const ink=!!score.parsed.axis;
  if(!ink) guide(ctx,radius);
  const scale = drawingScale(score,view,radius);
  // In Trail and 3D, leave white space between the traces on paper.
  // Only the backdrop is sampled. The filled shape uses the live pose.
  const count = ink ? Math.min(65,Math.max(21,Math.round(radius/5))) :
    view.lens==="orbit" ? 38 : score.parsed.spectrum ? 90 : 142;

  if (ink) {
    const poses = getRingPoses(score, count);
    const isSpace = view.lens === "space";
    const cy = isSpace ? Math.cos(view.yaw) : 1;
    const sy = isSpace ? Math.sin(view.yaw) : 0;
    const cx = isSpace ? Math.cos(view.tilt) : 1;
    const sx = isSpace ? Math.sin(view.tilt) : 0;
    ctx.lineJoin = "round";
    ctx.strokeStyle = colors.trace;
    ctx.lineWidth = 1;
    if (isSpace) {
      const order = poses.map((f, i) => {
        const z = (f.t - .5) * 1.85;
        const depth = f.ay * sx + z * cy * cx;
        return { f, depth, i };
      }).sort((a, b) => a.depth - b.depth);
      for (const { f } of order) {
        const E = Math.sqrt(f.ellipse!.area);
        if (E <= 0) continue;
        ctx.globalAlpha = .72 * Math.min(1, E * 2);
        traceEllipse3D(ctx, f, scale, cy, sy, cx, sx);
        ctx.stroke();
      }
    } else {
      for (const f of poses) {
        const E = Math.sqrt(f.ellipse!.area);
        if (E <= 0) continue;
        ctx.globalAlpha = .72 * Math.min(1, E * 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, scale * f.ax, scale * f.ay, 0, 0, TAU);
        ctx.stroke();
      }
    }
    if (view.lens !== "orbit") {
      const th = getEllipseThread(score);
      ctx.beginPath();
      if (isSpace) {
        for (let i = 0; i < th.len; i++) {
          const x = th.x[i], y = th.y[i], z = (th.t[i] - .5) * 1.85;
          const a = x * cy + z * sy, b = z * cy - x * sy;
          const v = y * cx - b * sx, depth = y * sx + b * cx;
          const p = (.8 / (1 - depth * .12)) * scale;
          if (i === 0) ctx.moveTo(a * p, -v * p);
          else ctx.lineTo(a * p, -v * p);
        }
      } else {
        for (let i = 0; i < th.len; i++) {
          if (i === 0) ctx.moveTo(scale * th.x[i], -scale * th.y[i]);
          else ctx.lineTo(scale * th.x[i], -scale * th.y[i]);
        }
      }
      ctx.lineWidth = .72;
      ctx.strokeStyle = colors.thread;
      ctx.globalAlpha = .26;
      ctx.stroke();
    }
    return { layer, rings: [] as { trace: Path2D; t: number; color: string; depth: number; E: number }[] };
  }

  const rings = Array.from({length:count},(_,i)=>{
    const t=(i+.5)/count;
    const f=score.pose(t);
    const trace=path(f,view,scale,184);
    return {trace,t,color:color(f.focus,!!f.harmonic),depth:project(f,0,view).depth,E:f.E};
  });
  if (view.lens==="space") rings.sort((a,b)=>a.depth-b.depth);
  ctx.globalCompositeOperation="lighter";
  ctx.lineJoin="round";
  for (const ring of rings) {
    const fade = (score.parsed.spectrum ? .36 : 1)*Math.min(1,ring.E*2)*(view.lens==="orbit" ? .42 : 1);
    ctx.strokeStyle=ring.color;
    ctx.lineWidth=5;
    ctx.globalAlpha=.018*fade;
    ctx.stroke(ring.trace);
    ctx.lineWidth=.78;
    ctx.globalAlpha=(.34+.095*ring.depth)*fade;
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
    ctx.strokeStyle="#ffe5ac";
    ctx.globalAlpha=score.parsed.spectrum ? .135 : .26;
    ctx.stroke(thread);
  }
  return {layer,rings};
}

type Back = ReturnType<typeof background> & {score:Performance; key:string};
const cache = new WeakMap<Context,Back>();

type FourierView = {
  samples: {re:number; im:number}[];
  epicycles: {frequency:number; amplitude:number; phase:number}[];
  bars: {frequency:number; amplitude:number; phase:number}[];
  significant: number;
  exactPair: boolean;
  maxAmp: number;
};
const fourierCache = new WeakMap<Performance,FourierView>();

type FourierBackdrop = {
  layer: HTMLCanvasElement;
  score: Performance;
  key: string;
  compact: boolean;
  short: boolean;
  topH: number;
  splitX: number;
  botY: number;
  ox: number;
  oy: number;
  planeR: number;
  barTop: number;
  barBottom: number;
  barH: number;
  left: number;
  step: number;
};
const fourierBackdropCache = new WeakMap<Context, FourierBackdrop>();

function getFourier(score:Performance):FourierView {
  let cached=fourierCache.get(score);
  if (cached) return cached;
  const data=analyzeField(t=>score.pose(t).ellipse!,256);
  const epicycles=data.ranked.filter(p=>p.amplitude>1e-4).slice(0,16);
  const bars=data.ranked.filter(p=>p.amplitude>1e-3).slice(0,9).sort((a,b)=>a.frequency-b.frequency);
  const exactPair=data.significant===2 &&
    Math.hypot(data.spectrum[0].re-.5,data.spectrum[0].im)<1e-12 &&
    Math.hypot(data.spectrum[1].re+.5,data.spectrum[1].im)<1e-12;
  const maxAmp=Math.max(.5,...bars.map(b=>b.amplitude));
  cached={samples:data.samples,epicycles,bars,significant:data.significant,exactPair,maxAmp};
  fourierCache.set(score,cached);
  return cached;
}

function getFourierBackdrop(
  ctx: Context,
  w: number,
  h: number,
  dpr: number,
  score: Performance,
  data: FourierView,
  solid: boolean,
  colors: ReturnType<typeof palette>,
): FourierBackdrop {
  const key = [w, h, dpr, solid ? 1 : 0, colors.paper].join(",");
  const existing = fourierBackdropCache.get(ctx);
  if (existing && existing.score === score && existing.key === key) return existing;

  const layer = existing?.layer ?? document.createElement("canvas");
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  if (layer.width !== pw || layer.height !== ph) {
    layer.width = pw;
    layer.height = ph;
  }
  const bctx = layer.getContext("2d")!;
  bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bctx.clearRect(0, 0, w, h);
  if (solid) {
    bctx.fillStyle = colors.paper;
    bctx.fillRect(0, 0, w, h);
  }

  const compact = w < 340 || h < 280;
  const short = h < 210;
  const topH = Math.max(48, short ? h - 55 : Math.round(h * .65));
  const splitX = Math.round(w * .44);
  const botY = topH + 4;

  // Subtle panel dividers
  bctx.strokeStyle = colors.rule + "1c";
  bctx.lineWidth = 1;
  line(bctx, splitX, 12, splitX, topH - 8);
  line(bctx, 12, botY, w - 12, botY);

  // Panel captions
  bctx.fillStyle = colors.dim;
  bctx.font = `${compact ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  bctx.textBaseline = "top";
  bctx.textAlign = "left";
  bctx.fillText("SHAPE", 12, 10);
  bctx.fillText("COMPLEX PHASE z(t)", splitX + 12, 10);

  // Complex phase plane static guides + trajectory
  const rx0 = splitX + 10, rx1 = w - 12, rw = rx1 - rx0;
  const ry0 = short ? 22 : 26, ry1 = topH - (short ? 4 : 12), rh = ry1 - ry0;
  const ox = rx0 + rw * .24, oy = ry0 + rh * .5;
  const planeR = Math.max(12, Math.min((rx1 - ox) * .86, rh * .43));

  bctx.strokeStyle = colors.rule + "40";
  bctx.lineWidth = 1;
  line(bctx, rx0 + 4, oy, rx1 - 2, oy);
  line(bctx, ox, ry0 + 2, ox, ry1 - 2);
  bctx.beginPath();
  bctx.arc(ox, oy, planeR, -Math.PI / 2, Math.PI / 2);
  bctx.stroke();
  bctx.save();
  bctx.setLineDash([2, 4]);
  bctx.beginPath();
  bctx.arc(ox, oy, planeR * .5, -Math.PI / 2, Math.PI / 2);
  bctx.stroke();
  bctx.restore();

  if (!compact) {
    bctx.fillStyle = colors.dim;
    bctx.font = "9px ui-monospace, SFMono-Regular, Menlo, monospace";
    bctx.textAlign = "left";
    bctx.textBaseline = "bottom";
    bctx.fillText("wide", ox + 5, oy - planeR + 4);
    bctx.textBaseline = "top";
    bctx.fillText("tall", ox + 5, oy + planeR - 4);
    bctx.textBaseline = "middle";
    bctx.textAlign = "right";
    bctx.fillText("circle", rx1, oy - 8);
  }

  bctx.beginPath();
  data.samples.forEach((p, i) => {
    const x = ox + p.re * planeR, y = oy - p.im * planeR;
    if (i === 0) bctx.moveTo(x, y); else bctx.lineTo(x, y);
  });
  bctx.closePath();
  bctx.strokeStyle = colors.phase + "94";
  bctx.lineWidth = 1.4;
  bctx.stroke();

  // Bottom strip static captions, baseline, bars, and labels
  bctx.fillStyle = colors.dim;
  bctx.font = `${compact ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  bctx.textBaseline = "top";
  bctx.textAlign = "left";
  bctx.fillText(
    data.exactPair ? (compact ? "2 EXACT TERMS" : "HARMONICS · 2 EXACT TERMS") : `HARMONICS · ${data.significant} ACTIVE`,
    12, botY + 7
  );
  bctx.textAlign = "right";
  bctx.fillStyle = data.exactPair ? colors.phase + "e0" : colors.dim;
  bctx.fillText(data.exactPair ? "z(t) = ½ − ½ e^(2πit)" : "turns / pass", w - 12, botY + 7);

  const bars = data.bars;
  const barTop = botY + (short ? 22 : compact ? 24 : 28);
  const barBottom = h - (short ? 14 : compact ? 18 : 22);
  const barH = Math.max(12, barBottom - barTop);
  const left = 18, right = w - 18;
  const count = Math.max(1, bars.length);
  const step = (right - left) / count;
  const barW = Math.min(34, Math.max(8, step * .52));

  bctx.strokeStyle = colors.rule + "24";
  bctx.lineWidth = 1;
  line(bctx, left, barBottom, right, barBottom);

  bctx.font = `${compact ? 9 : 10}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  bctx.textAlign = "center";
  bctx.textBaseline = "top";
  const pr = compact ? 3.5 : 4.5;
  for (let idx = 0; idx < bars.length; idx++) {
    const b = bars[idx];
    const cx = left + (idx + .5) * step;
    const bh = Math.max(2, (b.amplitude / data.maxAmp) * barH);
    const by = barBottom - bh;
    const fill = b.frequency === 0 ? colors.phase : b.frequency === 1 ? colors.accent : colors.phase + "9e";
    bctx.fillStyle = fill;
    bctx.globalAlpha = .86;
    bctx.fillRect(cx - barW / 2, by, barW, bh);
    bctx.globalAlpha = 1;

    const pyPhase = Math.max(barTop - 4, by - pr - 3);
    bctx.beginPath();
    bctx.arc(cx, pyPhase, pr, 0, TAU);
    bctx.strokeStyle = colors.rule + "47";
    bctx.lineWidth = 1;
    bctx.stroke();

    bctx.fillStyle = colors.ink;
    bctx.fillText(b.frequency > 0 ? "+" + b.frequency : String(b.frequency), cx, barBottom + 4);
  }

  const next: FourierBackdrop = { layer, score, key, compact, short, topH, splitX, botY, ox, oy, planeR, barTop, barBottom, barH, left, step };
  fourierBackdropCache.set(ctx, next);
  return next;
}

/** Synchronized live Frequency view: filled oval on the left, rotating complex
 * Fourier epicycles z(t) = area·exp(iπ(½−s)) on the right, and harmonic bars
 * across the bottom. At zero area the oval vanishes and vectors cancel at 0. */
function drawLiveFourier(ctx:Context,w:number,h:number,dpr:number,score:Performance,f:Pose,solid:boolean,colors:ReturnType<typeof palette>,fixedInk=false) {
  const shape=f.ellipse!;
  const data=getFourier(score);
  const bg=getFourierBackdrop(ctx,w,h,dpr,score,data,solid,colors);
  const {compact,short,topH,splitX,ox,oy,planeR,barTop,barBottom,barH,left,step}=bg;

  ctx.save();
  ctx.clearRect(0,0,w,h);

  // 1. Left panel: live filled oval first on clean canvas so source-atop grain stays exact
  if (shape.area>0 && shape.ax>0 && shape.ay>0) {
    const ovalR=Math.max(0,Math.min((splitX-22)*.44,(topH-(short ? 20 : 34))*.44));
    const rx=ovalR*shape.ax, ry=ovalR*shape.ay;
    ctx.save();
    ctx.translate(splitX*.5,topH*(short ? .59 : .53));
    fillCenteredWash(
      ctx,
      ovalR*2,
      f.focus,
      fixedInk,
      ()=>{
        ctx.beginPath();
        ctx.ellipse(0,0,rx,ry,0,0,TAU);
        ctx.fill();
      },
      -rx-2,
      -ry-2,
      rx*2+4,
      ry*2+4,
    );
    ctx.restore();
  }

  // Composite cached static panel, guides, trajectory, bars, and labels behind the oval
  ctx.globalCompositeOperation="destination-over";
  ctx.drawImage(bg.layer,0,0,w,h);
  ctx.globalCompositeOperation="source-over";

  // 2. Right panel: tip-to-tail rotating Fourier epicycles at instant f.t
  let px=0, py=0;
  for (let i=0;i<data.epicycles.length;i++) {
    const {frequency,amplitude,phase}=data.epicycles[i];
    const angle=TAU*frequency*f.t+phase;
    const nx=px+amplitude*Math.cos(angle), ny=py+amplitude*Math.sin(angle);
    const sx=ox+px*planeR, sy=oy-py*planeR;
    const ex=ox+nx*planeR, ey=oy-ny*planeR;
    const rad=amplitude*planeR;
    if (frequency!==0 && rad>=2) {
      ctx.beginPath();
      ctx.arc(sx,sy,rad,0,TAU);
      ctx.strokeStyle=i<=1 ? colors.accent+"33" : colors.phase+"1f";
      ctx.lineWidth=1;
      ctx.stroke();
    }
    ctx.strokeStyle=frequency===0 ? colors.phase : i===1 ? colors.accent : colors.accent+"8c";
    ctx.lineWidth=i<=1 ? 1.8 : 1.1;
    line(ctx,sx,sy,ex,ey);
    if (i<=2) disc(ctx,ex,ey,2,frequency===0 ? colors.phase : colors.accent);
    px=nx; py=ny;
  }

  // Exact live point z(t)
  const z=encode(shape);
  const zx=ox+z.re*planeR, zy=oy-z.im*planeR;
  if (shape.area>0) {
    disc(ctx,zx,zy,6.5,colors.accent+"47");
    disc(ctx,zx,zy,3.5,colors.accent);
  } else {
    ctx.beginPath();
    ctx.arc(ox,oy,4,0,TAU);
    ctx.strokeStyle=colors.accent+"a6";
    ctx.lineWidth=1.2;
    ctx.stroke();
  }

  // 3. Bottom strip: live spinning phase needles above each bar
  const bars=data.bars;
  const pr=compact ? 3.5 : 4.5;
  ctx.lineWidth=1.3;
  for (let idx=0;idx<bars.length;idx++) {
    const b=bars[idx];
    const cx=left+(idx+.5)*step;
    const bh=Math.max(2,(b.amplitude/data.maxAmp)*barH);
    const by=barBottom-bh;
    const pyPhase=Math.max(barTop-4,by-pr-3);
    const ang=TAU*b.frequency*f.t+b.phase;
    ctx.strokeStyle=b.frequency===0 ? colors.phase : b.frequency===1 ? colors.accent : colors.phase+"9e";
    line(ctx,cx,pyPhase,cx+Math.cos(ang)*pr,pyPhase-Math.sin(ang)*pr);
  }

  ctx.restore();
}

export function figure(canvas:Surface,score:Performance,f:Pose,view:View,solid=false,colors=palette()) {
  const {ctx,w,h,dpr}=canvas;
  if (w<4 || h<4) return;
  if (f.ellipse && view.lens==="fourier") return drawLiveFourier(ctx,w,h,dpr,score,f,solid,colors,view.fixedInk);
  if (f.ellipse && (view.lens==="orbit" || !f.ellipse.area)) return paintArea(ctx,w,h,f.ellipse,f.focus,view.fixedInk,solid,colors.paper);
  const r=Math.min(w,h)*.448;
  const scale=drawingScale(score,view,r);
  const key = [w,h,dpr,view.lens,view.yaw,view.tilt,view.angle,colors.paper].join(",");
  let back=cache.get(ctx);
  if (!back || back.key!==key || back.score!==score) {
    back={...background(score,view,canvas,r,colors,back?.layer),key,score};
    cache.set(ctx,back);
  }
  ctx.save();
  ctx.clearRect(0,0,w,h);
  if (f.ellipse) {
    // Draw the live filled oval first on a clean canvas so source-atop grain
    // matches exact edge coverage, then composite the backdrop behind it.
    ctx.save();
    ctx.translate(w/2,h/2);
    const side=Math.min(w,h);
    if (view.lens==="space") {
      const cy=Math.cos(view.yaw), sy=Math.sin(view.yaw);
      const cx=Math.cos(view.tilt), sx=Math.sin(view.tilt);
      const box=traceEllipse3D(ctx,f,scale,cy,sy,cx,sx);
      fillCenteredWash(
        ctx,
        side,
        f.focus,
        !!view.fixedInk,
        ()=>ctx.fill(),
        box.minX-2,
        box.minY-2,
        box.maxX-box.minX+4,
        box.maxY-box.minY+4,
      );
    } else {
      const rx=scale*f.ax, ry=scale*f.ay;
      fillCenteredWash(
        ctx,
        side,
        f.focus,
        !!view.fixedInk,
        ()=>{
          ctx.beginPath();
          ctx.ellipse(0,0,rx,ry,0,0,TAU);
          ctx.fill();
        },
        -rx-2,
        -ry-2,
        rx*2+4,
        ry*2+4,
      );
    }
    ctx.restore();
    ctx.globalCompositeOperation="destination-over";
    ctx.globalAlpha=.35*Math.sqrt(f.ellipse.area);
    ctx.drawImage(back.layer,0,0,w,h);
    if (solid) {
      ctx.globalAlpha=1;
      ctx.fillStyle=colors.paper;
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
    return;
  }
  if (solid) {
    ctx.fillStyle="#081518";
    ctx.fillRect(0,0,w,h);
  }
  ctx.drawImage(back.layer,0,0,w,h);
  ctx.translate(w/2,h/2);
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
