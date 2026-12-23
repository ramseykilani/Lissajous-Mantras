import { ellipseAt } from "./sweep";

/** Unitless Fourier maps. A time coordinate of 1 is one whole traversal.
 * No microphone, voice, alphabet, anatomy, or physical seconds enter. */
export type Complex={re:number;im:number};
export type Component={frequency:number;amplitude:number;phase:number};

export const turningPair:readonly Component[]=[
  {frequency:0,amplitude:.5,phase:0},
  {frequency:1,amplitude:.5,phase:Math.PI},
];
const tau=2*Math.PI;

/** Change coordinates from two time samples to the two *assumed* modes,
 * 0 and +1 turns per pass. Both complex measurements constrain both terms.
 * This cannot identify unknown frequencies or reconstruct arbitrary paths. */
export function fitTurningPair(a:{t:number;z:Complex},b:{t:number;z:Complex}) {
  const phase=(t:number)=>({re:Math.cos(tau*t),im:Math.sin(tau*t)});
  const u=phase(a.t),v=phase(b.t);
  const dx=v.re-u.re,dy=v.im-u.im,den=dx*dx+dy*dy;
  if(!(den>1e-16)) throw new RangeError("Choose two distinct phases of the pass.");
  const x=b.z.re-a.z.re,y=b.z.im-a.z.im;
  const turning={re:(x*dx+y*dy)/den,im:(y*dx-x*dy)/den};
  const fixed={re:a.z.re-turning.re*u.re+turning.im*u.im,
    im:a.z.im-turning.re*u.im-turning.im*u.re};
  return {fixed,turning,at(t:number) {
    const q=phase(t);
    return {re:fixed.re+turning.re*q.re-turning.im*q.im,
      im:fixed.im+turning.re*q.im+turning.im*q.re};
  }};
}

/** Reconstruct with the fitted coefficients. Frequency order breaks the
 * amplitude tie so the one-term experiment keeps only the fixed term. */
export function pairSamples(fit:ReturnType<typeof fitTurningPair>,count:number,keep=2,phase=true) {
  const terms=[fit.fixed,fit.turning].slice(0,keep).map(({re,im},frequency)=>({
    frequency,amplitude:Math.hypot(re,im),phase:phase ? Math.atan2(im,re) : 0,
  }));
  return Array.from({length:count},(_,i)=>synthesize(terms,i/count));
}

export function rmsError(samples:readonly Complex[],restored:readonly Complex[]) {
  if(!samples.length || restored.length!==samples.length) throw new RangeError("Use matching sample grids.");
  return Math.sqrt(restored.reduce((acc,z,i)=>acc+(z.re-samples[i].re)**2+(z.im-samples[i].im)**2,0)/samples.length);
}

/** Inverse transform of a finite sum of spectral lines. Frequency is
 * measured in turns per traversal. Phase is in radians. */
export function synthesize(points:readonly Component[],time:number):Complex {
  let re=0,im=0;
  for (const {frequency,amplitude,phase} of points) {
    const angle=tau*frequency*time+phase;
    re+=amplitude*Math.cos(angle);
    im+=amplitude*Math.sin(angle);
  }
  return {re,im};
}

/** A proposed encoding of the continuous state. Magnitude carries area
 * and the angle carries aspect. All zero-area limits go to one origin. */
export function encode({v,area}:{v:number;area:number}):Complex {
  if(!area) return {re:0,im:0};
  const angle=Math.PI*(.5-v);
  return {re:area*Math.cos(angle),im:area*Math.sin(angle)};
}
export function decode({re,im}:Complex) {
  const area=Math.hypot(re,im);
  // Near an exact cancellation, phase is undefined. A partial sum may
  // also lie outside the half-plane occupied by the modeled shapes.
  if(area<1e-13) return {area:0,v:null};
  return {area,v:re<0 ? null : .5-Math.atan2(im,re)/Math.PI};
}

/** Only interpret a reconstruction as an ellipse when it satisfies the
 * radius constraint. Dropping terms or phase need not preserve it. */
export function recoverEllipse(value:Complex) {
  const {area,v}=decode(value);
  if(area===0) return {kind:"empty"} as const;
  if(v===null || !(v>0 && v<1)) return {kind:"outside"} as const;
  const capacity=Math.sin(Math.PI*v);
  if(area>capacity+1e-11) return {kind:"outside"} as const;
  const shape=ellipseAt(v,Math.sqrt(area/capacity));
  return {kind:"filled",shape} as const;
}

/** Normalized forward DFT and its inverse on an open-ended sampling
 * grid j/N. Do not count the shared closing sample twice. */
function transform(samples:readonly Complex[],inverse:boolean):Complex[] {
  const n=samples.length;
  if(n<2 || (n&(n-1))!==0) throw new RangeError("Use a power of two samples.");
  const z=samples.map(p=>({...p}));
  for(let i=1,j=0;i<n;i++) {
    let bit=n>>1;
    while(j&bit) {j^=bit;bit>>=1;}
    j^=bit;
    if(i<j) [z[i],z[j]]=[z[j],z[i]];
  }
  for(let size=2;size<=n;size*=2) {
    for(let k=0;k<size/2;k++) {
      const angle=(inverse ? tau : -tau)*k/size, c=Math.cos(angle),s=Math.sin(angle);
      for(let i=k;i<n;i+=size) {
        const a=z[i],b=z[i+size/2];
        const re=c*b.re-s*b.im, im=s*b.re+c*b.im;
        b.re=a.re-re; b.im=a.im-im;
        a.re+=re; a.im+=im;
      }
    }
  }
  if(!inverse) for(const p of z) {p.re/=n;p.im/=n;}
  return z;
}

export const fourier=(samples:readonly Complex[])=>transform(samples,false);
export const inverseFourier=(coefficients:readonly Complex[])=>transform(coefficients,true);

export function analyzeField(sample:(t:number)=>{v:number;area:number},count=256) {
  const samples=Array.from({length:count},(_,i)=>encode(sample(i/count)));
  const spectrum=fourier(samples);
  const ranked=spectrum.map(({re,im},i)=>({
    index:i,frequency:i<=count/2 ? i : i-count,
    normalized:i/count,amplitude:Math.hypot(re,im),phase:Math.atan2(im,re)
  })).sort((a,b)=>b.amplitude-a.amplitude || a.index-b.index);
  const significant=ranked.filter(p=>p.amplitude>1e-12).length;
  function reconstruct(keep=count,withPhase=true) {
    const selected=ranked.slice(0,keep);
    const coeffs=spectrum.map(()=>({re:0,im:0}));
    for(const p of selected) coeffs[p.index]=withPhase ? spectrum[p.index] : {re:p.amplitude,im:0};
    const restored=inverseFourier(coeffs);
    const rms=rmsError(samples,restored);
    return {restored,rms};
  }
  return {samples,spectrum,ranked,significant,reconstruct};
}
