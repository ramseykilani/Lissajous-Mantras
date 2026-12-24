import { opticalProjection } from "../math/optics";
import { position, TAU } from "../math/curve";
import { bound } from "./model";
import type { Pose } from "./score";

export type View = { lens:"weave"|"orbit"|"space"|"fourier"; tilt:number; yaw:number; angle:number; fixedInk?:boolean };
export const defaultView:View = {lens:"weave",tilt:-.28,yaw:.75,angle:Math.PI/4};

export type Point = {x:number; y:number; depth:number};

/** Same orbit samples in three coordinate systems. Orbit keeps the axes
 * fixed. Weave rotates the local basis once per phrase, with a small
 * depth-dependent torsion. Space exposes time on a third axis. */
export function project(f:Pose, theta:number, view:View):Point {
  const twist = TAU*f.t + .85*(f.depth-.5);
  const {x,y} = position(f,theta,view.angle+(view.lens==="orbit" ? 0 : twist));
  if (view.lens!=="space") return {x,y,depth:0};
  const z = (f.t-.5)*1.85;
  const cy=Math.cos(view.yaw), sy=Math.sin(view.yaw);
  const cx=Math.cos(view.tilt), sx=Math.sin(view.tilt);
  const a=x*cy+z*sy, b=z*cy-x*sy;
  const v=y*cx-b*sx;
  const depth=y*sx+b*cx;
  const perspective = .8/(1-depth*.12);
  return {x:a*perspective,y:v*perspective,depth};
}

/** Continuous color key shared by the orbit, body locations, and score. */
const palette = [
  [192,142,243],[148,174,252],[93,216,226],[108,232,193],
  [201,225,137],[255,194,105],[255,148,117],
];
export function color(y:number, spectral=true) {
  if (spectral) return opticalProjection(bound(y)).css;
  const k = bound(y)*6;
  const i = Math.min(5,Math.floor(k));
  const rgb = palette[i].map((c,j)=>Math.round(c+(palette[i+1][j]-c)*(k-i)));
  return "rgb("+rgb.join(",")+")";
}
