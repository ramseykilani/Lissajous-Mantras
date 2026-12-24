import { heightPercent } from "../dom";
import { carrierFourier, type CarrierSpectrum } from "../math/fourier";
import { appearanceChanges } from "./appearance";
import type { Spine } from "./body";
import { centersOf, nameAt, type CenterMap } from "./centers";
import { surface } from "./figure";
import { applyGrain, inkReady } from "./ink";
import { lightAt } from "./light";
import { palette } from "./palette";
import type { Performance, Pose } from "./score";

const cache=new WeakMap<Performance,CarrierSpectrum>();

export function carrierOf(score:Performance) {
  let spec=cache.get(score);
  if (!spec) {
    spec=carrierFourier(t=>{
      const p=score.pose(t);
      if (p.ellipse) {
        const e=p.ellipse;
        const r2=e.ax*e.ax+e.ay*e.ay;
        const pole=Math.pow(Math.max(0,Math.sin(Math.PI*e.v)),.75);
        return {focus:p.focus,area:r2*pole};
      }
      return {focus:p.focus,area:p.E*p.E};
    });
    cache.set(score,spec);
  }
  return spec;
}

export function peakLabel(spec:CarrierSpectrum,map:CenterMap) {
  const peak=spec.peaks[0];
  if (!peak) return "No distinct peak";
  const height=heightPercent(peak.h);
  return "Peak at "+height+" of body height"+(map==="continuous" ? "" : ", near "+nameAt(map,peak.h));
}

// A single, stationary plate for one complete pass. Sample the same pigment
// ramp as the moving oval. Only the hairline above it moves during playback.
const ramp=Array.from({length:65},(_,i)=>lightAt(i/64).color);

export class CarrierView {
  private readonly canvas:HTMLCanvasElement;
  private readonly mark=document.createElement("i");
  private readonly resize=new ResizeObserver(()=>this.paint());
  private spec?:CarrierSpectrum;
  private map:CenterMap="chakras";
  private fixed=false;
  private focus?:number;
  private crown=0;
  private span=0;

  constructor(private host:HTMLElement,private spine?:Spine,private caption?:HTMLElement) {
    this.canvas=host.querySelector("canvas")!;
    this.mark.hidden=true;
    host.append(this.mark);
    this.resize.observe(host);
    if (spine) this.resize.observe(spine.svg);
    appearanceChanges.addEventListener("change",this.paint);
    void inkReady.then(()=>{if(host.isConnected) this.paint();});
  }

  dispose() {
    this.resize.disconnect();
    appearanceChanges.removeEventListener("change",this.paint);
  }

  update(score:Performance,map:CenterMap,fixed=false) {
    const spec=score.parsed.axis ? carrierOf(score) : undefined;
    if (spec===this.spec && map===this.map && fixed===this.fixed) return;
    this.spec=spec;
    this.map=map;
    this.fixed=fixed;
    if (spec && this.caption) {
      const hint="Carrier spectrum · "+peakLabel(spec,map);
      this.caption.title=hint;
      this.caption.setAttribute("aria-label","Spectrum · "+peakLabel(spec,map));
      this.host.title=hint;
    }
    this.paint();
  }

  private paint=()=>{
    if (!this.spec) return;
    const bounds=this.host.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const axis=this.spine?.screenAxis();
    const {ctx,w,h}=surface(this.canvas);
    this.crown=axis ? axis.crown-bounds.top : 0;
    this.span=axis ? axis.root-axis.crown : h;
    if (this.span<=0) return;
    const y=(u:number)=>this.crown+(1-u)*this.span;
    const paper=palette();
    const pigment=ctx.createLinearGradient(0,y(0),0,y(1));
    ramp.forEach((color,i)=>pigment.addColorStop(i/(ramp.length-1),color));
    const ink=this.fixed ? paper.accent : pigment;
    const inset=this.spine ? 8 : 1;
    const x=(p:number)=>inset+p*(w-2*inset);
    const {power,heights}=this.spec;

    ctx.strokeStyle=paper.rule;
    ctx.lineWidth=1;
    ctx.globalAlpha=.25;
    ctx.beginPath();
    ctx.moveTo(x(0),y(0));
    ctx.lineTo(x(0),y(1));
    ctx.stroke();
    ctx.setLineDash([1,4]);
    ctx.beginPath();
    for (const guide of centersOf(this.map)) {
      ctx.moveTo(x(0),y(guide.y));
      ctx.lineTo(x(1),y(guide.y));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Preserve every bin, including narrow peaks. Draw the contour separately
    // so that the closing edges of the wash never look like signal.
    const line=new Path2D();
    power.forEach((p,i)=>line.lineTo(x(p),y(heights[i])));
    const fill=new Path2D(line);
    fill.lineTo(x(0),y(1));
    fill.lineTo(x(0),y(0));
    fill.closePath();
    ctx.save();
    ctx.clip(fill);
    ctx.globalAlpha=.22;
    ctx.fillStyle=ink;
    ctx.fillRect(0,0,w,h);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=.52;
    applyGrain(ctx);
    ctx.restore();
    ctx.globalAlpha=.94;
    ctx.strokeStyle=ink;
    ctx.lineWidth=w<120 ? 1.3 : 1.65;
    ctx.lineJoin="round";
    ctx.stroke(line);
    this.place(this.focus);
  };

  place(height?:number) {
    this.focus=height;
    const hidden=height===undefined || this.span<=0;
    if (this.mark.hidden!==hidden) this.mark.hidden=hidden;
    if (height!==undefined) this.mark.style.transform="translateY("+(this.crown+(1-height)*this.span)+"px)";
  }

  draw(f:Pose,resting:boolean) {
    if (this.spec) this.place(resting || !f.ellipse?.area ? undefined : f.focus);
  }
}
