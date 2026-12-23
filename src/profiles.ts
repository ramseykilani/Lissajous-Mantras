import { grips, type Knot, type Tuning } from "./math/somatic.js";

export type Profile = {
  spectrum?: true;
  mode: "body" | "text";
  text: string;
  knots: Knot[];
  extended: boolean;
  tuning: Tuning;
  feedback: number;
  duration: number;
  resolution: number;
  diagonal: boolean;
};
export const libraryKey = "lissajous.library.v1";
const inRange = (value: number, min: number, max: number) => Number.isFinite(value) && value >= min && value <= max;
function valid(p: Profile) {
  return p && (p.spectrum===undefined || p.spectrum===true) && ["body","text"].includes(p.mode) && typeof p.text === "string" && p.text.length <= 600 &&
    Array.isArray(p.knots) && p.knots.length >= 1 && p.knots.length <= 3 &&
    p.knots.every(k => k && grips.includes(k.grip) && inRange(k.weight,.1,1) && inRange(k.y,0,1)) &&
    typeof p.extended === "boolean" && typeof p.diagonal === "boolean" && p.tuning &&
    [p.tuning.phase,p.tuning.openness,p.tuning.aspiration].every(x => inRange(x,-1,1)) &&
    [-1,0,1,2].includes(p.feedback) && [3,7,101].includes(p.resolution) &&
    Number.isInteger(p.duration) && inRange(p.duration,4,24);
}

/** Reject a bad batch before writing anything. Reconstruct only known fields. */
export function readProfiles(json: string): Profile[] {
  const items: Profile[] = JSON.parse(json);
  if (!Array.isArray(items) || !items.every(valid)) throw new Error("Invalid library");
  return items.map(({mode,text,knots,extended,tuning,feedback,duration,resolution,diagonal,spectrum}) => ({
    ...(spectrum ? {spectrum:true as const} : {}),
    mode, text, knots:knots.map(({y,weight,grip}) => ({y,weight,grip})), extended,
    tuning:{phase:tuning.phase, openness:tuning.openness, aspiration:tuning.aspiration},
    feedback,duration,resolution,diagonal,
  }));
}
