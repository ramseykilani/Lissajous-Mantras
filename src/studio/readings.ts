import { verticality } from "../math/ellipse";
import { getTarget } from "../phonetics/registry";
import type { TimedTarget } from "../phonetics/types";
import type { Performance } from "./score";

/** A shorter notation is possible on the complete automatic AUM path.
 * Deliberately exclude literal /om/, body edits and longer phrases. */
export function canReadOm(score:Performance) {
  const {axis,timed,unknown}=score.parsed;
  return !!axis && score.source==="text" && !unknown.length && timed.length===5 &&
    timed[1].id==="a" && timed[2].id==="u" && timed[3].id==="ma" &&
    timed.every(p=>p.target.rounding===p.target.referenceRounding);
}

export function omMarks(score:Performance):[TimedTarget,TimedTarget] {
  if(!canReadOm(score)) throw new Error("Choose a complete AUM sweep.");
  const target=getTarget("o"), t=1-verticality(target);
  return [{id:"o",iast:"o",target,t,knot:score.parsed.timed[2].knot},score.parsed.timed[3]];
}
export function landmarks(score:Performance,om:boolean) {
  return om ? omMarks(score) : score.parsed.timed.slice(1,-1);
}
export function omCue(t:number,points:readonly TimedTarget[]) {
  const [o,m]=points;
  const active=t<(o.t+m.t)/2 ? o : m;
  const label=t<=o.t+1e-8 ? "o" : t>=m.t-1e-8 ? "m" : "o → m";
  const detail=t<=o.t+1e-8 ? "Open and round" : t>=m.t-1e-8 ? "Hum" : "Close gently";
  return {active,label,detail};
}
