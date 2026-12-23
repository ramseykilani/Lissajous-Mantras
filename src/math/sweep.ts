/** A continuous path in the first quadrant of the (width, height) plane.
 * Neither sound names, body regions, nor a pitch table enter this module. */
export type SweepPoint={t:number;v:number};
export const margin=.025;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));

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

/** Build the path separately from the reading of it. Keep only changes
 * of direction or speed. Extra observations on the same line have no
 * effect on the sampled geometry, area, or position. */
export function sweepThrough(marks:readonly SweepPoint[]) {
  if(!marks.length) return fullSweep;
  const {from,to,steady}=limits(marks.map(m=>m.v));
  if(steady) return (time:number)=>{
    const t=clamp(time);
    return ellipseAt(from,t===0 || t===1 ? 0 : Math.sin(Math.PI*t));
  };
  const first=marks[0],last=marks[marks.length-1];
  const knots:SweepPoint[]=[{t:0,v:from}];
  for (const p of [...marks,{t:1,v:to}]) {
    const b=knots[knots.length-1],a=knots[knots.length-2];
    if(b.t===p.t && b.v===p.v) continue;
    if(p.t<=b.t) throw new RangeError("A path needs ordered times.");
    if(a && Math.abs((p.t-b.t)*(b.v-a.v)-(b.t-a.t)*(p.v-b.v))<1e-14) knots.pop();
    knots.push(p);
  }
  if(knots.length===2 && from===1 && to===0) return fullSweep;
  return (time:number)=>{
    const t=clamp(time);
    let lo=0,hi=knots.length-1;
    while(hi-lo>1) {
      const mid=(lo+hi)>>1;
      if(knots[mid].t<=t) lo=mid;
      else hi=mid;
    }
    const a=knots[lo],b=knots[hi];
    const u=(t-a.t)/(b.t-a.t);
    const v=t===1 ? to : a.v+(b.v-a.v)*u;
    // When an end is inside the spectrum, close its area by shrinking at
    // that end instead of inventing a journey to the top or bottom.
    let size=1;
    if(from>0 && from<1 && t<first.t) size=Math.sin(Math.PI/2*t/first.t);
    if(to>0 && to<1 && t>last.t) size=Math.sin(Math.PI/2*(1-t)/(1-last.t));
    return ellipseAt(v,size);
  };
}
