import { projectNormalizedCoordinate } from "./math/normalized.js";
import { button, el, input, pressed } from "./dom.js";
import { Drone } from "./audio.js";
import { cycleCount, trackFor, type Frame } from "./math/curve.js";
import { drawOrbit, drawStrip, type Strip } from "./render/draw.js";
import { exportGif } from "./render/gif.js";
import type { ParsedMantra } from "./phonetics/types.js";
import { locate, loop } from "./studio/sequence";

function surface(id:string) {
  const canvas = el<HTMLCanvasElement>(id);
  const ctx = canvas.getContext("2d")!;
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = rect.width, h = rect.height;
  canvas.width = Math.round(w*dpr);
  canvas.height = Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return {ctx,w,h};
}
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const graph = el<HTMLSelectElement>("strip"), duration = input("anim-duration"), timeline = input("timeline");
const math = el<HTMLDialogElement>("math");
let playing = !reduced, scrubbing = false, audio = false, drone:Drone|undefined;
let context:AudioContext|undefined;
let orbit = surface("curve"), strip = surface("wave");
let seconds = reduced ? 24 : 10, t = reduced ? .5 : .32, angle = Math.PI/4;
let parsed:ParsedMantra, onFrame:(f:Frame)=>void;
let last = performance.now(), raf = 0;
let restLeft=0;

function draw() {
  const f = trackFor(parsed)(t);
  if(restLeft) orbit.ctx.clearRect(0,0,orbit.w,orbit.h);
  else drawOrbit(orbit.ctx,orbit.w,orbit.h,parsed,f,angle);
  drawStrip(strip.ctx,strip.w,strip.h,parsed,f,graph.value as Strip);
  if (!scrubbing) timeline.value = String(t);
  const fixed = (n:number) => n.toFixed(3);
  el("clock").textContent = restLeft ? "Rest "+(Math.ceil(restLeft*10)/10).toFixed(1)+" s" : (t*seconds).toFixed(1)+" s  /  "+seconds+" s";
  el("sound").textContent = f.E < .05 ? "·" : f.active.iast;
  const rates=f.harmonic;
  el("formula-x").textContent = rates ? `X = ${fixed(f.E*f.ax)} sin(θₓ + ${fixed(rates.x)}τ + φ)` : `X = ${fixed(f.E*f.ax)} sin(z)${f.ghosa < 1 ? " + "+fixed(.045*f.E*(1-f.ghosa))+" sin(8z)" : ""}`;
  el("formula-y").textContent = rates ? `Y = ${fixed(f.E*f.ay)} sin(θᵧ + ${fixed(rates.y)}τ)` : `Y = ${fixed(f.E*f.ay)} [cos(z)${f.ghosa < 1 ? " + "+fixed(.085*(1-f.ghosa))+" sin(9z)" : ""}]`;
  if (math.open) {
    el("math-title").textContent = parsed.label+" · "+parsed.romanization+" /"+parsed.ipa+"/";
    el("parameters").textContent = [
      `t = ${fixed(t)}   N = ${cycleCount(parsed)}   α = ${angle ? "π/4" : "0"}`,
      `Aₓ = ${fixed(f.ax)}   Aᵧ = ${fixed(f.ay)}   E = ${fixed(f.E)}`,
      rates ? `φ = ${fixed(f.phi)}   s = ${fixed(f.focus)}   ${projectNormalizedCoordinate(f.focus).optical.nm.toFixed(1)} nm` :
      `φ = ${fixed(f.phi)}   δ = π/2   g = ${fixed(f.ghosa)}`,
      `place = ${fixed(f.s)}   p = ${fixed(f.p)}   h = ${fixed(f.prana)}   n = ${fixed(f.nasal)}`,
    ].join("\n");
  }
  drone?.update(f, audio && !restLeft && playing && !scrubbing && !document.hidden);
  onFrame(f);
}

function tick(now:number) {
  if (playing && !scrubbing && !document.hidden) {
    const elapsed=t*seconds+(restLeft ? loop.rest-restLeft : 0)+Math.max(0,now-last)/1000;
    const moment=locate(loop,seconds,elapsed);
    t=moment.t;
    restLeft=moment.segment==="rest" ? moment.left : 0;
    raf = requestAnimationFrame(tick);
  }
  last = now;
  draw();
}
function redraw() {
  // Resize and visibility can fire before the first score during a reload.
  if (!parsed) return;
  cancelAnimationFrame(raf);
  last = performance.now();
  tick(last);
}
function play(value:boolean) {
  playing = value;
  button("play-pause").textContent = playing ? "Ⅱ  Pause" : "▶  Play";
  button("play-pause").setAttribute("aria-label", playing ? "Pause" : "Play");
  redraw();
}
export function setScore(score:ParsedMantra, update:(frame:Frame)=>void, restart:boolean) {
  parsed = score;
  onFrame = update;
  if (restart) {restLeft=0; t=playing ? 0 : score.timed[1].t;}
  play(playing);
}
export function pauseForComparison() {
  const resume = playing;
  play(false);
  return () => play(resume && !document.hidden);
}
export function settings() { return {duration:seconds, diagonal:angle !== 0}; }
export function configure(length:number, diagonal:boolean) {
  duration.value = String(seconds = length);
  el("anim-duration-out").textContent = seconds+"s";
  angle = diagonal ? Math.PI/4 : 0;
  pressed(button("diagonal"),diagonal);
  pressed(button("axis"),!diagonal);
  if (parsed) redraw();
}
configure(seconds,true);
button("diagonal").onclick = () => configure(seconds,true);
button("axis").onclick = () => configure(seconds,false);
duration.oninput = () => configure(Number(duration.value),angle !== 0);
button("export-btn").onclick = () => exportGif(parsed,angle,seconds);
button("equations").onclick = () => { math.showModal(); draw(); };
button("play-pause").onclick = () => play(!playing);
button("reset").onclick = () => { restLeft=0; t=0; play(true); };
button("audio").onclick = async () => {
  try {
    context ??= new AudioContext();
    drone ??= new Drone(context);
    await context.resume();
    audio = !audio;
    pressed(button("audio"),audio);
    play(playing || audio);
  } catch {
    button("audio").textContent = "Audio unavailable";
    button("audio").disabled = true;
  }
};
timeline.oninput = () => { scrubbing = true; restLeft=0; t = Number(timeline.value); redraw(); };
timeline.onchange = timeline.onpointercancel = timeline.onblur = () => { scrubbing = false; redraw(); };
document.addEventListener("visibilitychange",redraw);
graph.onchange = () => {
  timeline.parentElement!.classList.toggle("off",graph.value==="off");
  redraw();
};
const resize = new ResizeObserver(() => {
  orbit = surface("curve");
  strip = surface("wave");
  redraw();
});
resize.observe(el("curve"));
resize.observe(el("wave"));
