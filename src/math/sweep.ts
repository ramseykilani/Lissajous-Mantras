/** A continuous path in the first quadrant of the (width, height) plane.
 * Neither sound names, body regions, nor a pitch table enter this module. */
export type SweepPoint={t:number;v:number;r?:number};
/** Angle inset corresponding to 2.5% horizontal energy share r_x² = sin²(π(1−s)/2). */
export const margin=(2*Math.asin(Math.sqrt(.025)))/Math.PI;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const halfSine=(u:number)=>.5-.5*Math.cos(Math.PI*u);

/** v is the bounded version of height / width. A point has no measurable
 * aspect, even though the path passing through it still has a coordinate. */
export function aspectCoordinate(x:number,y:number) {
  return x===0 && y===0 ? undefined : 2*Math.atan2(Math.abs(y),Math.abs(x))/Math.PI;
}

export function ellipseAt(value:number,radius=1) {
  const v=clamp(value), angle=Math.PI*v/2, size=clamp(radius);
  const ax=size*(v===1 ? 0 : v===.5 ? Math.SQRT1_2 : Math.cos(angle));
  const ay=size*(v===.5 ? Math.SQRT1_2 : Math.sin(angle));
  // Divide π·ax·ay by the area π/2 of the largest circle.
  const area=v===.5 ? size*size : 2*ax*ay;
  return {v,ax,ay,area};
}

/** The complete, unmarked sweep. Its speed along the unit arc is π/2.
 * It is also the result for any ordered set of marks on that same arc. */
export const fullSweep=(time:number)=>ellipseAt(1-clamp(time));

/** Continue the incoming and outgoing direction by the same small margin
 * used for the outer marks. A partial sweep need not visit either pole.
 * With no change of aspect, let the radius open and close in place. */
export function limits(values:readonly number[]) {
  const first=values[0],last=values[values.length-1];
  const next=values.find(v=>v!==first);
  if(next===undefined) return {from:first,to:last,steady:true};
  let k=values.length-2;
  while(values[k]===last) k--;
  // An old observation may have saved an interpolated position a few
  // ulps inside a silent limit. Avoid applying an extra fade on replay.
  const snap=(v:number)=>v<1e-12 ? 0 : v>1-1e-12 ? 1 : v;
  return {from:snap(first+Math.sign(first-next)*margin),
    to:snap(last+Math.sign(last-values[k])*margin),steady:false};
}

/** Time is cumulative angular distance / total angular distance. Equal
 * neighbors are coincident landmarks, never extra time at that location. */
export function passageTimes(values:readonly number[]) {
  if(!values.length) return [];
  const {from,to,steady}=limits(values);
  if(steady) return values.map((_,i)=>(i+1)/(values.length+1));
  let previous=from, total=0;
  const distances=values.map(v=>{
    total+=Math.abs(previous-v);
    previous=v;
    return total;
  });
  total+=Math.abs(previous-to);
  return distances.map(d=>d/total);
}

/** Build the path separately from the reading of it. Standalone full pole-to-pole
 * sweeps (A–U–M and its exact reverse) preserve constant angular speed and the
 * exact 2-term Fourier pair. All other paths connect landmarks smoothly with a
 * shifted half-sine between turning points and monotone cubic Hermite tangents
 * through monotonic runs, preventing sharp corners and overshoot. */
export function sweepThrough(marks:readonly SweepPoint[]) {
  if(!marks.length) return fullSweep;
  const {from,to,steady}=limits(marks.map(m=>m.v));
  if(steady) return (time:number)=>{
    const t=clamp(time);
    const r=marks[0].r ?? 1;
    return ellipseAt(from,t===0 || t===1 ? 0 : r*Math.sin(Math.PI*t));
  };
  const first=marks[0],last=marks[marks.length-1];
  const rawKnots:{t:number;v:number;r:number}[]=[{t:0,v:from,r:first.r ?? 1}];
  for (const raw of [...marks,{t:1,v:to,r:last.r ?? 1}]) {
    const p={t:raw.t,v:raw.v,r:raw.r ?? 1};
    const b=rawKnots[rawKnots.length-1];
    if(b.t===p.t && b.v===p.v) {
      b.r=Math.max(b.r,p.r);
      continue;
    }
    if(p.t<=b.t) throw new RangeError("A path needs ordered times.");
    rawKnots.push(p);
  }
  const unitRadius=rawKnots.every(k=>Math.abs(k.r-1)<1e-14);
  const linearFull=unitRadius && ((from===1 && to===0) || (from===0 && to===1)) &&
    rawKnots.every(k=>Math.abs(k.v-(from+(to-from)*k.t))<1e-12);
  if(linearFull) return from===1 ? fullSweep : (time:number)=>ellipseAt(clamp(time));
  const knots=rawKnots;

  // Fritsch–Butland monotone tangents: zero slope at endpoints and turning
  // points; smooth weighted harmonic slope through strictly monotonic runs.
  const n=knots.length;
  const dt=Array.from({length:n-1},(_,i)=>knots[i+1].t-knots[i].t);
  const d=Array.from({length:n-1},(_,i)=>(knots[i+1].v-knots[i].v)/dt[i]);
  const slope=new Float64Array(n);
  for(let i=1;i<n-1;i++) {
    if(d[i-1]*d[i]<=0) { slope[i]=0; continue; }
    const w1=2*dt[i]+dt[i-1], w2=dt[i]+2*dt[i-1];
    slope[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);
  }

  return (time:number)=>{
    const t=clamp(time);
    let lo=0,hi=n-1;
    while(hi-lo>1) {
      const mid=(lo+hi)>>1;
      if(knots[mid].t<=t) lo=mid;
      else hi=mid;
    }
    const a=knots[lo],b=knots[hi],h=dt[lo];
    const u=(t-a.t)/h;
    let v:number;
    if(t===1) {
      v=to;
    } else if(slope[lo]===0 && slope[hi]===0) {
      v=a.v+(b.v-a.v)*halfSine(u);
    } else {
      const u2=u*u, u3=u2*u;
      v=(2*u3-3*u2+1)*a.v+(u3-2*u2+u)*h*slope[lo]+(-2*u3+3*u2)*b.v+(u3-u2)*h*slope[hi];
    }
    const r=a.r===b.r ? a.r : a.r+(b.r-a.r)*halfSine(u);
    // When an end is inside the spectrum, close its area by shrinking at
    // that end instead of inventing a journey to the top or bottom.
    let size=1;
    if(from>0 && from<1 && t<first.t) size=Math.sin(Math.PI/2*t/first.t);
    if(to>0 && to<1 && t>last.t) size=Math.sin(Math.PI/2*(1-t)/(1-last.t));
    return ellipseAt(v,size*r);
  };
}
