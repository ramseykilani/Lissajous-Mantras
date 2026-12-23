
import { TAU } from "../math/curve";
import type { Performance, Pose } from "./score";
import { vowels } from "./sounds";
import { bound, ease, mix, type Sound } from "./model";

export const SAMPLE_RATE = 24000;
const PARTIALS = 24;
const HOP = 120; // 5 ms control rate, linearly interpolated at audio rate

type Color = [number,number,number];
type Tone = {
  frequency: number;
  amplitude: number;
  air: number;
  noiseColor: number;
  support: number;
  partials: number[];
};
export type Program = {
  samples:number;
  root:number;
  space:number;
  frames:Tone[];
  areaGate?:boolean;
};

function formants(id:string, place:number, nasal:number):Color {
  const v = vowels[id];
  if (v) return [v[3],v[4],v[5]];
  if (nasal) return [260,1000-250*place,2180];
  if (id==="ra") return [475,1450,1930];
  if (id==="ya") return [320,2080,2860];
  return [330,1800-780*place,2650];
}

const bell = (x:number) => 1/(1+x*x);

/** The signal is a pacing reference. A fixed guide holds the chosen root.
 * An interpolated three-formant harmonic bank changes vowel color. The
 * fundamental, a fifth, and a low companion form a separate drone layer. */
function tone(f:Pose, color:Color, sound:Sound, seconds:number):Tone {
  const frequency = (f.ellipse || f.harmonic) && !sound.range ? sound.root : f.pitch * (1+.0028*Math.sin(TAU*4.72*seconds)*f.p+.0017*Math.sin(seconds*3.7));
  const breath = f.E*(.115+.85*f.ghosa);
  const amplitude = .32*breath*(.35+.65*f.p+.41*f.nasal);
  const air = f.E*(.09*(1-f.ghosa)+.052*f.prana+.006);
  const partials = new Array<number>(PARTIALS);
  let power = 0;
  for (let k=1;k<=PARTIALS;k++) {
    const hz = frequency*k;
    const shape = .23 + 1.45*bell((hz-color[0])/106) + 1.04*bell((hz-color[1])/152)
      + .57*bell((hz-color[2])/195);
    // Taper the last octave's upper edge before the Nyquist frequency.
    // High roots and a wide glide can otherwise fold partials back down.
    const cutoff=ease((SAMPLE_RATE*.5-hz)/(SAMPLE_RATE*.06));
    const level = cutoff*shape / k**(.82+.44*f.depth+.23*f.nasal) * (k===1 ? 1.25 : 1);
    partials[k-1] = level;
    power += level*level;
  }
  const scale = 1/Math.sqrt(power);
  for (let k=0;k<PARTIALS;k++) partials[k] *= scale;
  return {frequency,amplitude,air,noiseColor:.13+.44*(1-f.s),support:sound.drone*f.E,partials};
}

/** Compile the small transferable control stream. No access to the DOM or
 * Web Audio here. Pitch, syllable boundaries and silence share pose(t). */
export function program(score:Performance, sound:Sound):Program {
  const samples = Math.round(sound.seconds*SAMPLE_RATE);
  const points = score.parsed.timed.map(p=>p.cue===undefined ? p : {...p,t:p.cue});
  const colors = points.map(p=>formants(p.id,p.target.s,p.target.nasal));
  colors[0] = colors[1];
  colors[colors.length-1] = colors[colors.length-2];
  const frames:Tone[] = [];
  let lo = 0;
  for (let i=0; i<=Math.ceil(samples/HOP); i++) {
    const t = Math.min(1,i*HOP/samples);
    while (lo<points.length-2 && points[lo+1].t<t) lo++;
    const f = score.pose(t);
    const u = ease((t-points[lo].t)/(points[lo+1].t-points[lo].t));
    const color = colors[lo].map((v,k)=>mix(v,colors[lo+1][k],u)) as Color;
    // For a diphthong, bend the resonances toward its final vowel before
    // the coda intervenes. The geometry still uses the full vowel target.
    const id = points[lo].id;
    if (id==="au" || id==="ai") {
      const end = vowels[id==="au" ? "u" : "i"];
      const glide = Math.sin(Math.PI*Math.sqrt(u))*.78;
      for (let k=0;k<3;k++) color[k] = mix(color[k],end[3+k] as number,glide);
    }
    frames.push(tone(f,color,sound,t*sound.seconds));
  }
  return {root:sound.root,space:sound.space,samples,frames,areaGate:!!score.parsed.axis};
}

/** Deterministic PCM. Generate all harmonics using a sine recurrence.
 * Early reflections decay inside the phrase. Gate the last few milliseconds
 * to keep rest, solo and repeated-loop boundaries click-free. */
export function render(program:Program) {
  const {samples,frames,root,space} = program;

  const pcm = new Float32Array(samples);
  const partials = new Float64Array(PARTIALS), increments = new Float64Array(PARTIALS);
  let carrier=0, noise=0, smooth=0, seed=46173;
  const rad = TAU/SAMPLE_RATE;
  for (let i=0;i<samples;i+=HOP) {
    const frame = i/HOP;
    const a=frames[frame], b=frames[frame+1];
    const size = Math.min(samples-i,HOP);
    for (let k=0;k<PARTIALS;k++) {
      partials[k] = a.amplitude*a.partials[k];
      increments[k] = (b.amplitude*b.partials[k]-partials[k])/size;
    }
    for (let j=0;j<size;j++) {
      const q = j/size, n = i+j;
      const cos2 = 2*Math.cos(carrier);
      let prev=0, cur=Math.sin(carrier), voice=0;
      for (let k=0;k<PARTIALS;k++) {
        voice += cur*partials[k];
        partials[k] += increments[k];
        const next = cos2*cur-prev;
        prev = cur;
        cur = next;
      }
      carrier += rad*mix(a.frequency,b.frequency,q);
      if (carrier>=TAU) carrier-=TAU;
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      noise += mix(a.noiseColor,b.noiseColor,q)*(seed/2147483648-1-noise);
      smooth += .105*(noise-smooth);
      const air = (noise-smooth)*mix(a.air,b.air,q);
      const phase = rad*n*root;
      const drone = .146*mix(a.support,b.support,q)*
        (.42*Math.sin(phase*.5)+.8*Math.sin(phase)+.33*Math.sin(phase*1.5)+.21*Math.sin(phase*2.003));
      const reflections = space*((n>=1193 ? .29*pcm[n-1193] : 0) + (n>=2131 ? .21*pcm[n-2131] : 0)
        + (n>=3581 ? .16*pcm[n-3581] : 0));
      const gain = bound(Math.min(n/310,(samples-1-n)/1450));
      // A closed area mutes even the room return. The player adds the quiet interval after this pass.
      const tail=program.areaGate ? bound(150*mix(a.amplitude+a.air,b.amplitude+b.air,q)) : 1;
      pcm[n] = gain*Math.tanh((voice+air+drone+reflections*tail)*.88);
    }
  }
  return pcm;
}

export function wav(pcm:Float32Array, rounds=1, restSeconds=0):ArrayBuffer {
  const gap = Math.round(restSeconds*SAMPLE_RATE);
  const samples = pcm.length*rounds + gap*(rounds-1);
  const bytes = new ArrayBuffer(44+2*samples);
  const view = new DataView(bytes);
  const word = (p:number,s:string) => [...s].forEach((c,i)=>view.setUint8(p+i,c.charCodeAt(0)));
  word(0,"RIFF");
  view.setUint32(4,bytes.byteLength-8,true);
  word(8,"WAVEfmt ");
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,1,true);
  view.setUint32(24,SAMPLE_RATE,true);
  view.setUint32(28,SAMPLE_RATE*2,true);
  view.setUint16(32,2,true);
  view.setUint16(34,16,true);
  word(36,"data");
  view.setUint32(40,samples*2,true);
  for (let r=0;r<rounds;r++) {
    const offset = 44 + 2*r*(pcm.length+gap);
    for (let i=0;i<pcm.length;i++) view.setInt16(offset+2*i,Math.round(bound(pcm[i],-1,1)*32767),true);
  }
  return bytes;
}
