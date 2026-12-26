/** Partial Fourier sums of a fixed ascending pass, measured on its original
 * full-pass frequency grid. This module scores alternate readings in the lab.
 * Neither a reading nor a display guide enters the generated trajectory.
 */
import {reference} from "./paths";
import {landmarks,borders,nearest,type Ruler} from "./instrument";

const N=1024;
const C=Float64Array.from({length:N},(_,i)=>Math.cos(2*Math.PI*i/N));
const S=Float64Array.from({length:N},(_,i)=>Math.sin(2*Math.PI*i/N));
export const durations=[
  {key:"third",label:"Equal thirds",fraction:1/3},
  {key:"aruna",label:"Aruna · voice estimate",fraction:25/64},
  {key:"dutta",label:"Dutta · voice estimate",fraction:27/64},
  {key:"eleven",label:"3 + 3 + 5",fraction:5/11},
  {key:"half",label:"Equal halves",fraction:.5},
  {key:"twoThirds",label:"5 + 10",fraction:2/3},
  {key:"whole",label:"Whole pass",fraction:1}
] as const;

export function durationCurve(a:number,b:number,bins:number,guide:Ruler) {
  if(!Number.isInteger(bins)||bins<8||bins+32>=N/2)throw new RangeError("Unsupported resolution");
  const f=reference(a,b);
  const marks=landmarks(guide),edges=borders(marks);
  const map=Array.from({length:bins+1},(_,j)=>nearest(j/bins,edges));
  const re=new Float64Array(bins+1),im=new Float64Array(bins+1);
  const brow=new Float64Array(N+1),crown=new Float64Array(N+1);
  const distinct=new Uint8Array(N+1);
  // Set the unknown global phase at the last sample to zero. The 32-cycle
  // carrier offset cancels against the contribution of the same DFT offset.
  // Each new time point adds one Fourier row, leaving earlier sums untouched.
  let phi=0,next=0;
  for(let i=N-1;i>=0;i--){
    const {focus,area}=f(i/N);
    if(i<N-1)phi-=Math.PI*bins*(focus+next)/N;
    next=focus;
    const x=Math.sqrt(area)*Math.cos(phi),y=Math.sqrt(area)*Math.sin(phi);
    let total=0,inside=0,outside=0;
    for(let j=0;j<=bins;j++){
      const m=(i*j)&(N-1);
      re[j]+=x*C[m]+y*S[m]; im[j]+=y*C[m]-x*S[m];
      const p=re[j]*re[j]+im[j]*im[j];
      total+=p;
      if(map[j]===5){brow[N-i]+=p;inside=Math.max(inside,p)}
      else{
        outside=Math.max(outside,p);
        if(map[j]===6)crown[N-i]+=p;
      }
    }
    brow[N-i]/=total;crown[N-i]/=total;
    distinct[N-i]=Number(outside<.99*inside);
  }
  const seventh=a<edges[1] && b>edges[6];
  function at(fraction:number){
    if(!(fraction>=1/N&&fraction<=1))throw new RangeError("Keep at least one sample");
    // Compute the original mask condition exactly, including boundary samples.
    const count=N-Math.ceil(N*(1-fraction));
    const start=f(1-fraction).focus;
    const center=(start+b)*.5;
    const overlap=(k:number)=>Math.max(0,Math.min(b,edges[k+1])-Math.max(start,edges[k]));
    const area=overlap(5)/(b-start);
    const power=brow[count];
    const inRegion=nearest(center,edges)===5;
    const peak=Boolean(distinct[count]);
    const match=seventh&&inRegion&&area>.5&&power>.5;
    return {fraction,count,start,center,area,power,crown:crown[count],peak,inRegion,match};
  }
  return {seventh,at,marks,edges};
}
export type DurationCurve=ReturnType<typeof durationCurve>;

export function verdict(scores:boolean[],curve:DurationCurve,fraction:number){
  if(scores.length!==6)throw new RangeError("Expected the five lower probes and a sixth comparison");
  const v=curve.at(fraction);
  const lower=scores.slice(0,5).filter(Boolean).length;
  return {v,lower,separate:lower===5&&scores[5]&&curve.seventh,
    combined:lower===5&&v.match,strict:lower===5&&v.match&&v.peak};
}

export function durationCSV(curve:DurationCurve,a:number,b:number,bins:number,guide:Ruler){
  const lines=["guide,low,high,intervals,fraction,samples,first_height,area_center,area_region6,power_region6,power_region7,all_near_peaks_region6,visits_all_regions"];
  for(let i=1;i<=N;i++){
    const v=curve.at(i/N);
    lines.push([guide,a,b,bins,v.fraction,v.count,v.start,v.center,v.area,v.power,v.crown,v.peak,curve.seventh].join(","));
  }
  return lines.join("\r\n")+"\r\n";
}
