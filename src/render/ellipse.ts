import type { Frame } from "../math/curve";
import type { ellipseAt } from "../math/sweep";

type Area=Pick<ReturnType<typeof ellipseAt>,"ax"|"ay"|"area">;
// A uniform field keeps changes in apparent brightness out of the experiment.
export const areaInk="#8adbc4";

/** Paint only the interior. No marker, edge stroke, glow, or axis
 * survives the loss of area. The two ends have identical pixels. */
export function paintArea(ctx:CanvasRenderingContext2D,w:number,h:number,shape:Area,solid=false) {
  ctx.save();
  ctx.clearRect(0,0,w,h);
  if(solid) {
    ctx.fillStyle="#081518";
    ctx.fillRect(0,0,w,h);
  }
  if(shape.area>0 && shape.ax>0 && shape.ay>0) {
    const r=.435*Math.min(w,h);
    ctx.translate(w/2,h/2);
    ctx.scale(r*shape.ax,r*shape.ay);
    ctx.beginPath();
    ctx.arc(0,0,1,0,2*Math.PI);
    ctx.fillStyle=areaInk;
    ctx.fill();
  }
  ctx.restore();
}

export function drawEllipse(ctx:CanvasRenderingContext2D,w:number,h:number,f:Frame,solid=false) {
  paintArea(ctx,w,h,f.ellipse!,solid);
}
