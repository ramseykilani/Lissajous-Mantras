import { areaInk, paper, type paintArea as paintMask } from "../render/ellipse";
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

type PatternCache={side:number; width:number; height:number; pattern:CanvasPattern};
const washBrushes = new WeakMap<CanvasRenderingContext2D, PatternCache>();
const grainBrushes = new WeakMap<CanvasRenderingContext2D, PatternCache>();

/** Coat a color field with the same paper texture as the player. */
export function applyGrain(ctx:CanvasRenderingContext2D) {
  if(!grain) return;
  const {width,height}=ctx.canvas;
  const scale=Math.max(width/grain.width,height/grain.height);
  const w=width/scale,h=height/scale;
  ctx.drawImage(grain,(grain.width-w)/2,(grain.height-h)/2,w,h,0,0,width,height);
}

/** Center a stationary texture on the drawing. Scale the neutral grain to
 * the same pixel grid as the original wash once per size. Sampling the full
 * image directly on small canvases changes the appearance of the fibers. */
function brush(ctx:CanvasRenderingContext2D,side:number,fixedInk:boolean) {
  const source=fixedInk ? wash : grain;
  if(!source || !side) return;
  const brushes=fixedInk ? washBrushes : grainBrushes;
  const entry=brushes.get(ctx);
  const {width,height}=ctx.canvas;
  if(entry?.side===side && entry.width===width && entry.height===height) return entry.pattern;

  let tile=source;
  if(!fixedInk) {
    const {a,b}=ctx.getTransform();
    const size=Math.max(1,Math.ceil(side*Math.hypot(a,b)));
    if(size<source.width) {
      tile=document.createElement("canvas");
      tile.width=tile.height=size;
      const layer=tile.getContext("2d");
      if(!layer) return;
      applyGrain(layer);
    }
  }
  const pattern=ctx.createPattern(tile,"repeat");
  if(!pattern) return;
  const scale=side/tile.width;
  pattern.setTransform(new DOMMatrix([scale,0,0,scale,-side/2,-side/2]));
  brushes.set(ctx,{side,width,height,pattern});
  return pattern;
}

/** Fill the current path on a cleared canvas. The grain preserves the
 * fill's antialiased edge, with a small margin around the path bounds. */
export function fillWashPath(ctx:CanvasRenderingContext2D,side:number,height:number,fixedInk:boolean,
  minX:number,minY:number,maxX:number,maxY:number) {
  const texture=brush(ctx,side,fixedInk);
  ctx.fillStyle=fixedInk ? texture ?? areaInk : lightAt(height).color;
  ctx.fill();
  if(!fixedInk && texture) {
    ctx.globalCompositeOperation="source-atop";
    ctx.fillStyle=texture;
    ctx.fillRect(minX-2,minY-2,maxX-minX+4,maxY-minY+4);
  }
}

export function fillWashEllipse(ctx:CanvasRenderingContext2D,side:number,height:number,fixedInk:boolean,rx:number,ry:number) {
  ctx.beginPath();
  ctx.ellipse(0,0,rx,ry,0,0,2*Math.PI);
  fillWashPath(ctx,side,height,fixedInk,-rx,-ry,rx,ry);
}

export function paintArea(ctx:CanvasRenderingContext2D,w:number,h:number,shape:Parameters<typeof paintMask>[3],
  height:number,fixedInk=false,solid=false,background=paper) {
  ctx.save();
  ctx.clearRect(0,0,w,h);
  if(shape.area>0 && shape.ax>0 && shape.ay>0) {
    const side=Math.min(w,h), r=.435*side;
    ctx.save();
    ctx.translate(w/2,h/2);
    fillWashEllipse(ctx,side,height,fixedInk,r*shape.ax,r*shape.ay);
    ctx.restore();
  }
  if(solid) {
    ctx.globalCompositeOperation="destination-over";
    ctx.fillStyle=background;
    ctx.fillRect(0,0,w,h);
  }
  ctx.restore();
}
