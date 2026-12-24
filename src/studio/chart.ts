import { bound, type Trace } from "./model";
import type { Performance, Pose } from "./score";
import { color } from "./geometry";
import { disc, line, surface, type Surface } from "./figure";
import { omMarks } from "./readings";
import { palette } from "./palette";
type Labels=boolean|"om";

export type ChartMode = "path" | "depth" | "wave" | "pitch";
export const editableLane=(mode:ChartMode)=>mode==="path" || mode==="depth";
const coordinate=(mode:ChartMode)=>mode==="depth" ? "depth" : "y";
const ordinate=(mode:ChartMode,f:Pose)=>mode==="wave" ? (f.ellipse?.area ?? .5+f.wave*.46) : mode==="depth" ? f.depth : f.focus;

function dims(w:number,h:number) {
  const left = 13, width = w-26, top = 11, span = h-top-29;
  return { left,width,top,span,x:(t:number)=>left+width*t, y:(v:number)=>top+span*(1-v) };
}

/** A static drawing also used for side-by-side comparisons. Heights in
 * the path view use identical coordinates for requests and estimates. */
export function plot(canvas:Surface, score:Performance, mode:ChartMode, selected=-1, labels:Labels=true) {
  const {ctx,w,h}=canvas;
  const {x,y,top,width,span,left}=dims(w,h);
  if (span<=0 || width<=0) return;
  const isBody=score.source==="body";
  const onPaper=!!score.parsed.axis;
  const colors=palette();
  const key=coordinate(mode);
  ctx.save();
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle=onPaper ? colors.rule+"2a" : "rgba(186,219,218,.12)";
  ctx.lineWidth=1;
  for(const axis of [0,.25,.5,.75,1]) line(ctx,left,y(axis),w-left,y(axis));
  ctx.font="italic 15px Georgia,serif";
  ctx.textAlign="center";
  let lastLabel=-40;
  if(labels==="om") {
    ctx.fillStyle=onPaper ? colors.ink : "#bce7dc";
    for(const mark of omMarks(score)) ctx.fillText(mark.iast,x(mark.t),h-4);
  }
  for (let i=0;labels!=="om" && i<score.steps.length;i++) {
    const step=score.steps[i];
    const cx=x(step.at);
    if (i && labels) {
      ctx.strokeStyle=onPaper ? colors.rule+"4f" : "rgba(176,204,208,.18)";
      ctx.setLineDash([2,4]);
      line(ctx,x(step.start),top-2,x(step.start),h-6);
      ctx.setLineDash([]);
    }
    if (labels && cx-lastLabel>40) {
      ctx.fillStyle=onPaper ? (selected===i ? colors.accent : colors.ink)
        : selected===i ? "#faf6dc" : color(step.estimate.y,!!score.parsed.spectrum);
      ctx.fillText(step.syllable.iast,cx,h-4,Math.max(26,Math.min(cx,w-cx)*2-3));
      lastLabel=cx;
    }
  }
  const target=new Path2D(), forecast=new Path2D(), band=new Path2D(), osc=new Path2D();
  const pitch = mode==="pitch";
  const times = Math.max(Math.ceil(width),Math.min(18000,score.parsed.timed.length*62));
  const gradient=onPaper ? null : ctx.createLinearGradient(left,0,w-left,0);
  const ink=gradient ?? colors.accent;
  const points:number[]=[];
  const upper:number[]=[];
  let low=Infinity, high=0;
  for(let i=0;i<=times;i++) {
    const t=i/times, f=score.pose(t), px=x(t);
    if (i%Math.ceil(times/100)===0) gradient?.addColorStop(t,color(f.focus,!!f.harmonic));
    const forecastY=ordinate(mode,f);
    target.lineTo(px,y(mode==="depth" ? f.idealDepth:f.ideal));
    if (pitch) {
      const v=Math.log2(f.pitch);
      low=Math.min(low,v);
      high=Math.max(high,v);
      points.push(v);
    } else forecast.lineTo(px,y(forecastY));
    const width=(f.ellipse?.area ?? f.E)*.082;
    band.lineTo(px,y(forecastY+width));
    upper.push(y(forecastY-width));
    osc.lineTo(px,y(forecastY+f.wave*.068));
  }
  if (pitch) {
    const delta=Math.max(.15,high-low);
    points.forEach((v,i)=>forecast.lineTo(x(i/times),y(.5+(v-.5*(low+high))*.82/delta)));
    ctx.font="10px Consolas,monospace";
    ctx.textAlign="left";
    ctx.fillStyle=onPaper ? colors.dim : "#b6cbca";
    ctx.fillText(Math.round(2**high)+" Hz",left+2,top+2);
    ctx.fillText(Math.round(2**low)+" Hz",left+2,top+span+4);
  }
  if (editableLane(mode)) {
    for(let i=times;i>=0;i--) band.lineTo(x(i/times),upper[i]);
    ctx.fillStyle=ink;
    ctx.globalAlpha=.105;
    ctx.fill(band);
    ctx.globalAlpha=.38;
    ctx.strokeStyle=ink;
    ctx.lineWidth=1;
    if(!score.parsed.axis) ctx.stroke(osc);
    ctx.globalAlpha=1;
  }
  ctx.lineJoin="round";
  ctx.lineCap="round";
  ctx.lineWidth=1.85;
  ctx.strokeStyle=ink;
  ctx.stroke(forecast);
  if (isBody && editableLane(mode)) {
    ctx.setLineDash([3,5]);
    ctx.lineWidth=1.25;
    ctx.strokeStyle=onPaper ? colors.target : "#ffeac6c9";
    ctx.stroke(target);
    ctx.setLineDash([]);
    for (const [i,s] of score.steps.entries()) {
      const px=x(s.at), py=y(s.target![key]), shade=onPaper ? colors.target : color(s.target!.y,!!score.parsed.spectrum);
      ctx.strokeStyle=shade;
      line(ctx,px,py,px,y(s.estimate[key]));
      if (selected===i) disc(ctx,px,py,12,onPaper ? colors.target+"20" : shade.replace("rgb(","rgba(").replace(")",",.19)"));
      disc(ctx,px,py,selected===i ? 7.5 : 6.5,shade);
      disc(ctx,px,py,selected===i ? 5.25 : 4.75,onPaper ? colors.paper : "#0c2125");
      if (selected===i) disc(ctx,px,py,2.7,shade);
    }
  }
  ctx.restore();
}

export class Chart {
  private canvas:Surface;
  private back:Surface;
  private score?:Performance;
  private selected=0;
  private mode:ChartMode="path";
  private labels:Labels=true;
  private stroke:Trace[]=[];
  private handle=-1;
  private moved=false;
  private drag:"edit"|"draw"|"seek"|null=null;
  private current?:Pose;
  drawing=false;
  select=(_i:number)=>{};
  move=(_index:number,_at:number,_y:number,_first:boolean)=>{};
  seek=(_t:number,_phase:"start"|"move"|"end")=>{};
  commit=(_trace:Trace[])=>{};
  end=()=>{};

  constructor(private element:HTMLCanvasElement) {
    this.canvas=surface(element);
    this.back=this.layer();
    const position=(e:PointerEvent)=>{
      const rect=element.getBoundingClientRect();
      const {left,width,top,span} = dims(rect.width,rect.height);
      const x=e.clientX-rect.left, y=e.clientY-rect.top;
      return { at:bound((x-left)/width), y:bound(1-(y-top)/span),px:x,py:y };
    };
    const hit=(px:number,py:number)=>{
      if (this.score?.source!=="body" || !editableLane(this.mode)) return -1;
      const {x,y}=dims(this.canvas.w,this.canvas.h);
      return this.score.steps.findIndex(s=>Math.hypot(px-x(s.at),py-y(s.target![coordinate(this.mode)]))<=15);
    };
    element.onpointerdown=e=>{
      if (!this.score || e.button!==0 || !e.isPrimary) return;
      const {at,y,px,py}=position(e);
      this.moved=false;
      element.setPointerCapture(e.pointerId);
      this.handle = hit(px,py);
      if (this.drawing) {
        this.drag="draw";
        this.stroke=[{at,y}];
      } else if (this.handle>=0) {
        this.drag="edit";
        this.select(this.handle);
      } else {
        this.drag="seek";
        this.seek(at,"start");
      }
    };
    element.onpointermove=e=>{
      const {at,y,px,py}=position(e);
      element.style.cursor=this.drawing?"crosshair":hit(px,py)>=0?"move":"ew-resize";
      if (!element.hasPointerCapture(e.pointerId)) return;
      if (this.drag==="draw") this.stroke.push({at,y});
      if (this.drag==="edit") this.move(this.handle,at,y,!this.moved);
      if (this.drag==="seek") this.seek(at,"move");
      this.moved=true;
      if (this.current) this.draw(this.current);
    };
    element.onpointerup=element.onpointercancel=element.onlostpointercapture=e=>{
      const drag=this.drag;
      this.drag=null;
      if (!drag) return;
      const trace=this.stroke;
      this.stroke=[];
      if (drag==="draw" && e.type==="pointerup") {
        if (trace.length>1 && trace[0].at>trace.at(-1)!.at) trace.reverse();
        this.commit(trace);
      }
      if (drag==="seek") this.seek(this.current?.t ?? 0,"end");
      this.end();
    };
    new ResizeObserver(()=>{
      this.canvas=surface(element);
      this.back=this.layer();
      if (this.score) this.update(this.score,this.selected,this.mode,this.labels);
      if (this.current) this.draw(this.current);
    }).observe(element);
  }
  private layer() {
    const {w,h,dpr}=this.canvas;
    const temp=document.createElement("canvas");
    temp.width=this.element.width;
    temp.height=this.element.height;
    const ctx=temp.getContext("2d")!;
    ctx.scale(dpr,dpr);
    return {ctx,w,h,dpr};
  }
  update(score:Performance,selected:number,mode:ChartMode,labels:Labels=true) {
    this.score=score;
    this.selected=selected;
    this.mode=mode;
    this.labels=labels;
    plot(this.back,score,mode,selected,labels);
  }
  draw(f:Pose) {
    this.current=f;
    const {ctx,w,h}=this.canvas;
    if (w<26 || h<45 || !this.score) return;
    const {x,y,top,span}=dims(w,h);
    const onPaper=!!this.score.parsed.axis;
    const colors=palette();
    ctx.save();
    ctx.clearRect(0,0,w,h);
    ctx.globalAlpha=this.drawing ? .25 : 1;
    ctx.drawImage(this.back.ctx.canvas,0,0,w,h);
    ctx.globalAlpha=1;
    if (this.drawing) {
      ctx.beginPath();
      for(const p of this.stroke) ctx.lineTo(x(p.at),y(p.y));
      ctx.strokeStyle=onPaper ? colors.target : "#ffdfac";
      ctx.lineWidth=2.3;
      ctx.stroke();
    } else {
      ctx.fillStyle=onPaper ? colors.accent+"07" : "rgba(174,226,214,.033)";
      ctx.fillRect(x(0),top,x(f.t)-x(0),span);
      ctx.strokeStyle=onPaper ? colors.accent+"aa" : "#f7d599ab";
      line(ctx,x(f.t),top-6,x(f.t),top+span+6);
      if (this.mode!=="pitch") {
        const px=x(f.t),py=y(ordinate(this.mode,f));
        if(onPaper) disc(ctx,px,py,5.5,colors.paper);
        else {
          ctx.shadowColor="#ffc176";
          ctx.shadowBlur=8;
        }
        disc(ctx,px,py,3.7,onPaper ? colors.marker : "#ffe1a5");
      }
    }
    ctx.restore();
  }
}
