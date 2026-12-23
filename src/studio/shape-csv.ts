import { shapeName, trajectoryVisits, verticality } from "../math/ellipse";
import { ipa } from "../phonetics/notation";
import type { TimedTarget } from "../phonetics/types";
import { visibleLight } from "../math/optics";
import { encode } from "../math/fourier";
import type { Performance } from "./score";

// Keep a regular grid for plotting, plus every landmark and the exact
// silence boundaries. Only the model is exported, never a person's notes.
export function shapeCSV(score:Performance, seconds:number) {
  const {axis,timed}=score.parsed;
  if (!axis) throw new Error("Shape data requires a body axis.");
  const pins=new Map<number,TimedTarget[]>();
  for(const point of timed.slice(1,-1)) {
    const group=pins.get(point.t) ?? [];
    group.push(point);
    pins.set(point.t,group);
  }
  const times=new Set(Array.from({length:257},(_,i)=>i/256));
  for(const t of pins.keys()) times.add(t);
  const edges=new Map<number,string>();
  for(const p of trajectoryVisits(score.parsed)) if(p.glide) {
    times.add(p.t);
    edges.set(p.t,p.glide);
  }
  const rows=["t,seconds,landmark_id,nearest_sound_id,shape,v,radius_x,radius_y,relative_area,signal_level,wave,height,target_height,vertical_limit,horizontal_limit,field_real,field_imaginary,s,glide_edge,landmark_ipa,lip_rounding,base_rounding,lip_shift_s,light_thz,wavelength_nm"];
  for(const t of Array.from(times).sort((a,b)=>a-b)) {
    const f=score.pose(t), {v,area}=f.ellipse!;
    const step=score.steps[f.index];
    // A requested position is a discrete target at its pin. No invented
    // observations between targets, and silence has no felt prediction.
    const target=step?.at===t ? step.target?.y : undefined;
    const {re,im}=encode({v,area});
    const light=area ? visibleLight(f.focus) : undefined;
    const group=pins.get(t);
    const values=(select:(p:TimedTarget)=>string|number|undefined)=>group?.map(select).join(" ");
    rows.push([t,t*seconds,values(p=>p.id),area ? f.active.id : undefined,area ? shapeName(v) : "No area",
      area ? v : undefined,area ? f.ax : undefined,area ? f.ay : undefined,area,f.E,f.wave,
      area ? f.focus : undefined,target,axis.vertical,axis.horizontal,re,im,area ? v : undefined,edges.get(t),
      values(p=>p.phone ?? ipa[p.id]),values(p=>p.target.rounding),values(p=>p.target.referenceRounding),
      values(({target:g})=>verticality(g)-verticality({...g,rounding:g.referenceRounding})),light?.thz,light?.nm]
      .map(x=>typeof x==="number" ? Number(x.toPrecision(13)) : x).join(","));
  }
  return rows.join("\r\n")+"\r\n";
}
