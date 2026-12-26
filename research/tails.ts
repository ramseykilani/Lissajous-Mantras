import {carrierFourier} from "../src/math/fourier";
import {borders,landmarks,nearest,type Ruler} from "./instrument";
import {reference} from "./paths";

// Later readings are *conditional* spectra, retaining the original time axis.
// Cutting a signal changes its spectrum. Nothing here goes into Studio's path.
export const timings=[
  {label:"Whole Om",cut:0},
  {label:"Equal thirds",cut:2/3},
  {label:"3 + 3 + 5",cut:6/11},
  {label:"Equal halves",cut:.5},
  {label:"5 + 10",cut:1/3}
] as const;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));


export function tails(a:number,b:number,bins:number,guide:Ruler="studio") {
  const edges=borders(landmarks(guide));
  const f=reference(a,b);
  const axis=(v:number)=>clamp((v-a)/(b-a));
  const t=(h:number)=>Math.acos(1-2*axis(h))/Math.PI;
  // Height samples and oscillator phase are shared at all four cuts.
  const poses=Array.from({length:1024},(_,i)=>f(i/1024));
  return timings.map(({label,cut})=>{
    const {power,heights}=carrierFourier(u=>{
      const pose=poses[Math.round(u*1024)];
      return {focus:pose.focus,area:u>=cut?pose.area:0};
    },1024,32,bins);
    const total=power.reduce((x,y)=>x+y,0);
    const mass=Array<number>(7).fill(0);
    const near=new Set<number>();
    power.forEach((p,i)=>{
      const k=nearest(heights[i],edges);
      mass[k]+=p/total;
      if(p>=.99)near.add(k);
    });
    const start=f(cut).focus;
    const duration=edges.map(h=>clamp((t(h)-cut)/(1-cut)));
    // Integral of sin(πt) over a part of the sweep is proportional to its height range.
    const exposure=edges.map(h=>clamp((h-start)/(b-start)));
    const elapsed=duration.slice(1).map((h,j)=>h-duration[j]);
    const area=exposure.slice(1).map((h,j)=>h-exposure[j]);
    return {label,cut,start,elapsed,area,mass,near:Array.from(near)};
  });
}
