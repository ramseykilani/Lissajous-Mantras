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

type PatternCache = { side: number; pattern: CanvasPattern };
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

function cachedPattern(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | undefined,
  side: number,
  map: WeakMap<CanvasRenderingContext2D, PatternCache>,
): CanvasPattern | undefined {
  if (!source || !side) return undefined;
  let entry = map.get(ctx);
  if (!entry) {
    const pattern = ctx.createPattern(source, "repeat");
    if (!pattern) return undefined;
    entry = { side: -1, pattern };
    map.set(ctx, entry);
  }
  if (entry.side !== side) {
    const scale = side / source.width;
    entry.pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, -side / 2, -side / 2]));
    entry.side = side;
  }
  return entry.pattern;
}

export function washBrush(ctx: CanvasRenderingContext2D, side: number) {
  return cachedPattern(ctx, wash, side, washBrushes);
}

export function grainBrush(ctx: CanvasRenderingContext2D, side: number) {
  return cachedPattern(ctx, grain, side, grainBrushes);
}

/** The three lenses center the wash on the drawing surface. Its scale
 * depends on the canvas, never on the radii of the live ellipse. */
export function pigment(ctx:CanvasRenderingContext2D,side:number,height:number,fixedInk=false) {
  const dye=fixedInk ? undefined : lightAt(height).color;
  if(!wash || !grain || !side) return dye ?? areaInk;
  if(!dye) return washBrush(ctx, side) ?? areaInk;
  return dye;
}

/** Fill a centered shape on a cleared canvas with exact edge coverage and
 * stationary paper grain, avoiding per-frame offscreen canvas re-uploads. */
export function fillCenteredWash(
  ctx: CanvasRenderingContext2D,
  side: number,
  height: number,
  fixedInk: boolean,
  fillShape: () => void,
  bx: number,
  by: number,
  bw: number,
  bh: number,
) {
  if (fixedInk) {
    ctx.fillStyle = washBrush(ctx, side) ?? areaInk;
    fillShape();
    return;
  }
  ctx.fillStyle = lightAt(height).color;
  fillShape();
  const gp = grainBrush(ctx, side);
  if (gp) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = gp;
    ctx.fillRect(bx, by, bw, bh);
  }
}

export function paintArea(ctx:CanvasRenderingContext2D,w:number,h:number,shape:Parameters<typeof paintMask>[3],
  height:number,fixedInk=false,solid=false,background="#fbf3e6") {
  ctx.save();
  ctx.clearRect(0,0,w,h);
  if (shape.area > 0 && shape.ax > 0 && shape.ay > 0) {
    const side = Math.min(w, h);
    const r = .435 * side;
    const rx = r * shape.ax, ry = r * shape.ay;
    ctx.translate(w / 2, h / 2);
    fillCenteredWash(
      ctx,
      side,
      height,
      fixedInk,
      () => {
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
        ctx.fill();
      },
      -rx - 2,
      -ry - 2,
      rx * 2 + 4,
      ry * 2 + 4,
    );
    if (solid) {
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = background;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
  } else if (solid) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}
