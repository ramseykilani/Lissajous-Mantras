import { position, spectrum, trackFor } from "../math/curve";
import { synthesizeMantraFromKnots } from "../math/somatic";
import { parseMantra } from "../phonetics/parse";
import type { Profile } from "../profiles";
import type { Design, Stop } from "./model";
import type { Scene } from "./storage";
import { lane, pitchAt, type Performance, type Step } from "./score";
import { syllabify } from "./sounds";

export function classicKnots(stops:Stop[]) {
  return stops.length<=3 ? stops : [stops[0],stops[Math.floor(stops.length/2)],stops.at(-1)!];
}

/** Export the same input that A uses. Strip Studio-only fields and the
 * inactive draft so the file can be shared without unrelated content. */
export function classicProfile(design:Design,scene:Scene):Profile {
  const body=design.source==="body";
  const {phase,openness,aspiration}=design.tuning;
  return {
    mode:design.source,text:body ? "ॐ":design.text,
    knots:body ? classicKnots(design.stops).map(({y,grip,weight})=>({y,grip,weight})) :
      [{y:.55,grip:"Tight",weight:.8}],
    extended:false,tuning:body ? {phase,openness,aspiration}:{phase:0,openness:0,aspiration:0},
    feedback:-1,duration:Math.min(24,Math.round(design.sound.seconds)),
    resolution:scene.level,diagonal:scene.angle!==0,
  };
}

/** Feed the old engine the same input. Retain its own timings, focus,
 * intensity, and phase. Only the depth and pitch controls are adapters
 * for playing both results through the same Studio instrument. */
export function reference(design:Design):Performance {
  const body=design.source==="body";
  const targets=classicKnots(design.stops);
  const parsed=body ? synthesizeMantraFromKnots(targets,design.tuning).parsed : parseMantra(design.text);
  const track=trackFor(parsed);
  const {timed}=parsed;
  const units=syllabify(parsed);
  const steps:Step[]=units.map((u,i)=>{
    const at=timed[u.nucleus].t;
    const start=i===0 ? 0 : (timed[u.first].t+timed[u.first-1].t)/2;
    const end=i===units.length-1 ? 1 : (timed[u.last].t+timed[u.last+1].t)/2;
    return {...u,at,start,end,target:body ? targets[i] : undefined,
      estimate:{y:track(at).focus,depth:.5,support:0,avoidance:0}};
  });
  const height=lane(steps.map(s=>s.at),steps.map(s=>s.target?.y ?? s.estimate.y));
  const index=new Map(steps.flatMap((s,i)=>timed.slice(s.first,s.last+1).map(point=>[point,i] as const)));
  const pose=(t:number)=>{
    const f=track(t);
    return {...f,index:index.get(f.active) ?? 0,ideal:body ? height(t) : f.focus,
      depth:.5,idealDepth:.5,pitch:pitchAt(f.focus,design),wave:position(f).wave};
  };
  return {parsed,steps,pose,heat:spectrum(parsed,101),meanDistance:0,source:design.source};
}
