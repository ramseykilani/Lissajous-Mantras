import { coordinateForPitch, type VoiceRange } from "../math/normalized";
import { bound, mix, quantize, simplify, type Trace } from "./model";

export type Reading = {
  /** Seconds relative to the beginning of the clip. */
  time:number;
  hz:number;
  rms:number;
  clarity:number;
  brightness:number;
  /** RMS-like relative magnitudes, low to high. */
  spectrum:number[];
};

const N = 1024;
const RATE = 12000;

/** Small radix-2 FFT of a Hann-windowed analysis frame. Return independent
 * bands for display and a centroid for timbre. These are microphone/audio
 * measurements, never a measurement of a person's internal sensations. */
export function analyzeBands(block:Float32Array) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i=0,j=0;i<N;i++) {
    re[j] = block[i]*(.5-.5*Math.cos(2*Math.PI*i/(N-1)));
    let bit = N>>1;
    while (j&bit) { j ^= bit; bit >>= 1; }
    j ^= bit;
  }
  for (let size=2;size<=N;size*=2) {
    const half = size/2;
    for (let k=0;k<half;k++) {
      const angle = -2*Math.PI*k/size;
      const c=Math.cos(angle), s=Math.sin(angle);
      for (let j=k;j<N;j+=size) {
        const p = j+half;
        const x = c*re[p]-s*im[p], y = c*im[p]+s*re[p];
        re[p] = re[j]-x;
        im[p] = im[j]-y;
        re[j] += x;
        im[j] += y;
      }
    }
  }
  const spectrum = Array<number>(32).fill(0);
  let sum=0, moment=0;
  for (let k=4;k<N/2;k++) {
    const hz = k*RATE/N, mag = Math.hypot(re[k],im[k])/N;
    const band = Math.floor(32*Math.log2(1+hz/80)/Math.log2(1+RATE/160));
    spectrum[band] += mag*mag;
    sum += mag;
    moment += mag*hz;
  }
  const brightness = sum ? moment/sum : 0;
  return { brightness,spectrum:spectrum.map(x=>Math.sqrt(x)) };
}

/** Resample a short window, remove DC, then find the earliest strong
 * periodic minimum of a normalized difference function. Interpolate the
 * trough so pitch isn't quantized to integer lag. Below the noise/clarity
 * gates the result is unvoiced, not a very low note. */
export function measure(data:Float32Array, sampleRate:number, time=0, offset=0):Reading {
  const block = new Float32Array(N);
  let mean=0, power=0;
  const ratio = sampleRate/RATE;
  const width = Math.max(1,Math.floor(ratio));
  for (let i=0;i<N;i++) {
    const start = offset + i*ratio, index = Math.floor(start);
    let v=0;
    for (let j=0;j<width;j++) v+=mix(data[index+j] ?? 0,data[index+j+1] ?? 0,start-index);
    mean += block[i] = v/width;
  }
  mean /= N;
  for (let i=0;i<N;i++) power+=(block[i]-=mean)**2;
  const rms = Math.sqrt(power/N);
  const {brightness,spectrum} = analyzeBands(block);
  const base = {time,rms,brightness,spectrum};
  if (rms < .0025) return {...base,hz:0,clarity:0};
  const start = Math.floor(RATE/650), end = Math.ceil(RATE/65);
  const diff = new Float64Array(end+2);
  let total=0;
  for (let lag=1;lag<=end+1;lag++) {
    let error=0;
    for (let j=0;j<N-end-1;j++) error += (block[j]-block[j+lag])**2;
    total += error;
    diff[lag] = total ? lag*error/total : 1;
  }
  let best = start;
  for (let k=start;k<=end;k++) {
    if (diff[k]<diff[best]) best=k;
    if (diff[k]<.16 && diff[k]<=diff[k-1] && diff[k]<=diff[k+1]) {
      best=k;
      break;
    }
  }
  const a=diff[best-1], b=diff[best], c=diff[best+1];
  const lag = best + bound((a-c)/(2*(a-2*b+c)||1),-.5,.5);
  const clarity = bound(1-b);
  return {...base, hz:clarity>.79 ? RATE/lag : 0, clarity};
}

export function scan(data:Float32Array, sampleRate:number) {
  const readings:Reading[] = [];
  const stride = Math.round(sampleRate*.046);
  if (!(sampleRate>=8000 && sampleRate<=384000)) throw new Error("Unsupported sample rate");
  const size = Math.ceil(N*sampleRate/RATE);
  const length = Math.min(data.length,14*sampleRate);
  for (let i=0;i+size<=length;i+=stride) {
    readings.push(measure(data,sampleRate,(i+size/2)/sampleRate,i));
  }
  return readings;
}

function quantile(series:number[],fraction:number) {
  const sorted = [...series].sort((a,b)=>a-b);
  return sorted[Math.round(fraction*(sorted.length-1))];
}

/** A relative melodic contour becomes a proposed body path. The user
 * can edit every point. Pitch → height, level → intensity, brightness →
 * surface/depth. Median smoothing removes isolated octave slips. */
export function transcribe(readings:Reading[], fixed?:VoiceRange) {
  const cutoff = Math.max(.003,quantile(readings.map(r=>r.rms),.9)*.105);
  const voiced = readings.filter(r=>r.hz>0 && r.rms>=cutoff && r.clarity>.79);
  if (voiced.length<7) return null;
  const first = voiced[0].time;
  const duration = voiced.at(-1)!.time-first;
  if (duration<.3) return null;
  const notes = voiced.map((_,i)=>quantile(voiced.slice(Math.max(0,i-2),i+3).map(p=>Math.log2(p.hz)),.5));
  const bottom=quantile(notes,.06), top=quantile(notes,.94);
  const center=(bottom+top)/2;
  const range=bound(Math.round(12*(top-bottom)/.84),4,18);
  const interval = fixed ?? {low:2**(center-range/24),high:2**(center+range/24)};
  const clipped = notes.filter(n=>n<Math.log2(interval.low)-1e-10 || n>Math.log2(interval.high)+1e-10).length;
  const crest = quantile(voiced.map(r=>r.rms),.96);
  const trace:Trace[] = voiced.map((r,i)=>({
    at:.09+.82*(r.time-first)/duration,
    y:coordinateForPitch(2**notes[i],interval),
    weight:bound(Math.sqrt(r.rms/crest),.1,1),
    depth:bound(1-(r.brightness-150)/2200,.12,.94),
  }));
  const stops = simplify(trace);
  // A held tone is a seed, not a two-note excursion caused by endpoints.
  if (top-bottom<.06) {
    stops.splice(1);
    stops[0].at=.5;
    stops[0].y=fixed ? quantize(coordinateForPitch(2**quantile(notes,.5),fixed)) : .5;
    stops[0].grip="Unsettled";
    stops[0].depth=quantize(quantile(trace.map(p=>p.depth!),.5));
    stops[0].weight=quantize(quantile(trace.map(p=>p.weight!),.5));
  }
  return {trace,stops,clipped,interval,root:bound(Math.round(2**center),80,330),range,duration,voiced:voiced.length};
}

/** Deterministic demonstration, generated and analyzed through the same
 * pipeline as the microphone. Never touches an audio device. */
export function exampleHum() {
  const rate=24000;
  const samples = new Float32Array(4*rate);
  let phase=0;
  for (let i=0;i<samples.length;i++) {
    const t=i/samples.length;
    const freq = 153-31*Math.cos(2*Math.PI*t)+9*Math.sin(4*Math.PI*t);
    phase += 2*Math.PI*freq/rate;
    samples[i] = .23*Math.sin(Math.PI*t)*(Math.sin(phase)+.26*Math.sin(2*phase)+.12*Math.sin(3*phase));
  }
  return scan(samples,rate);
}
