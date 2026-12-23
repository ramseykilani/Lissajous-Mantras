import type { Reading } from "./listen";
import type { Performance } from "./score";

export type EchoSample = { t:number; hz:number; target:number; delta:number };

export function echoSample(score:Performance,t:number,reading:Reading):EchoSample|undefined {
  if (t<0 || t>1 || !reading.hz || reading.clarity<=.79 || reading.rms<.003) return;
  const f=score.pose(t);
  if (f.E<.12) return;
  return {t,hz:reading.hz,target:f.pitch,delta:12*Math.log2(reading.hz/f.pitch)};
}

function median(numbers:number[]) {
  const sorted=numbers.slice().sort((a,b)=>a-b);
  return (sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2;
}

/** Separate register choice from contour. Transposing a performance by
 * an octave should have no impact on the shape difference. */
export function summarizeEcho(samples:EchoSample[]) {
  if (samples.length<7 || samples.at(-1)!.t-samples[0].t<.12) return;
  const offset=median(samples.map(s=>s.delta));
  const difference=median(samples.map(s=>Math.abs(s.delta-offset)));
  return {offset,difference};
}
