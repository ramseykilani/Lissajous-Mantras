import { areaInk, paintArea as paintMask } from "../render/ellipse";
import cinnabar from "./art/cinnabar.jpg";
import { lightAt } from "./light";

// Keep both the original vermilion and a neutral, translucent impression
// of its pools and fibers. Only the pigment underneath the latter changes.
let wash:HTMLCanvasElement|undefined, grain:HTMLCanvasElement|undefined;
async function loadInk() {
  if(typeof Image==="undefined") return;
  const source=new Image();
  source.src=cinnabar;
  try { await source.decode(); }
  catch { return; } // A flat fill still follows the light scale.
  const paper=document.createElement("canvas");
  paper.width=source.naturalWidth;
  paper.height=source.naturalHeight;
  const ctx=paper.getContext("2d");
  if(!ctx) return;
  ctx.filter="saturate(.8)";
  ctx.drawImage(source,0,0);
  wash=paper;

  // Sample once on load. The darkest areas deepen the pigment and the
  // brightest show the warm paper. No pixel readback during playback.
  const relief=document.createElement("canvas");
  relief.width=paper.width;
  relief.height=paper.height;
  const layer=relief.getContext("2d");
  if(!layer) return;
  const image=ctx.getImageData(0,0,paper.width,paper.height);
  const pixels=image.data;
  for(let i=0;i<pixels.length;i+=4) {
    const value=.4*pixels[i]+.55*pixels[i+1]+.05*pixels[i+2]-122;
    pixels[i]=value<0 ? 31 : 255;
    pixels[i+1]=value<0 ? 15 : 232;
    pixels[i+2]=value<0 ? 26 : 175;
    pixels[i+3]=Math.abs(value)*(value<0 ? 2 : 1.62);
  }
  layer.putImageData(image,0,0);
  grain=relief;
}
export const inkReady=loadInk();

type Brush={side:number; dye?:string; pattern?:CanvasPattern; surface?:HTMLCanvasElement};
const brushes=new WeakMap<CanvasRenderingContext2D,Brush>();

/** Coat a color field with the same paper texture as the player. */
export function applyGrain(ctx:CanvasRenderingContext2D) {
  if(!grain) return;
  const {width,height}=ctx.canvas;
  const scale=Math.max(width/grain.width,height/grain.height);
  const w=width/scale,h=height/scale;
  ctx.drawImage(grain,(grain.width-w)/2,(grain.height-h)/2,w,h,0,0,width,height);
}

/** The three lenses center the wash on the drawing surface. Its scale
 * depends on the canvas, never on the radii of the live ellipse. */
export function pigment(ctx:CanvasRenderingContext2D,side:number,height:number,fixedInk=false) {
  const dye=fixedInk ? undefined : lightAt(height).color;
  if(!wash || !grain || !side) return dye ?? areaInk;
  let brush=brushes.get(ctx);
  if(brush?.side===side && brush.dye===dye && brush.pattern) return brush.pattern;
  if(!brush || brush.side!==side) {
    brush={side};
    brushes.set(ctx,brush);
  }
  let paper=wash;
  if(dye) {
    if(!brush.surface) {
      brush.surface=document.createElement("canvas");
      const {a,b}=ctx.getTransform(), scale=Math.hypot(a,b);
      brush.surface.width=brush.surface.height=Math.max(1,Math.min(wash.width,Math.ceil(side*scale)));
    }
    paper=brush.surface;
    const layer=paper.getContext("2d");
    if(!layer) return dye;
    layer.fillStyle=dye;
    layer.fillRect(0,0,paper.width,paper.height);
    applyGrain(layer);
  }
  // Composite before applying the mask so even edge coverage stays exact.
  const pattern=ctx.createPattern(paper,"repeat");
  if(!pattern) return dye ?? areaInk;
  const scale=side/paper.width;
  pattern.setTransform(new DOMMatrix([scale,0,0,scale,-side/2,-side/2]));
  brush.dye=dye;
  brush.pattern=pattern;
  return pattern;
}

export function paintArea(ctx:CanvasRenderingContext2D,w:number,h:number,shape:Parameters<typeof paintMask>[3],
  height:number,fixedInk=false,solid=false,background?:string) {
  paintMask(ctx,w,h,shape,solid,shape.area ? pigment(ctx,Math.min(w,h),height,fixedInk) : areaInk,background);
}
