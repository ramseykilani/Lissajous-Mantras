import type { Frame } from "../math/curve";
import type { ellipseAt } from "../math/sweep";

type Area=Pick<ReturnType<typeof ellipseAt>,"ax"|"ay"|"area">;
// Markers and the fallback fill share one pigment color.
export const areaInk="#cb5136";
export const paper="#fbf3e6";

/** Paint only the interior. No marker, edge stroke, glow, or axis
 * survives the loss of area. The two ends have identical pixels. */
export function paintArea(ctx:CanvasRenderingContext2D,w:number,h:number,shape:Area,solid=false,ink:string|CanvasPattern=areaInk,background=paper) {
  ctx.save();
  ctx.clearRect(0,0,w,h);
  if(solid) {
    ctx.fillStyle=background;
    ctx.fillRect(0,0,w,h);
  }
  if(shape.area>0 && shape.ax>0 && shape.ay>0) {
    const r=.435*Math.min(w,h);
    ctx.translate(w/2,h/2);
    ctx.beginPath();
    ctx.ellipse(0,0,r*shape.ax,r*shape.ay,0,0,2*Math.PI);
    ctx.fillStyle=ink;
    ctx.fill();
  }
  ctx.restore();
}

export function drawEllipse(ctx:CanvasRenderingContext2D,w:number,h:number,f:Frame,solid=false) {
  paintArea(ctx,w,h,f.ellipse!,solid);
}
