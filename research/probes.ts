import {fullAxis} from "../src/math/ellipse";
import {defaultDesign} from "../src/studio/model";
import {perform} from "../src/studio/score";
import {ipa} from "../src/phonetics/notation";
import {gesture,type Curve} from "./paths";

// These are stimulus lists, kept apart from the geometry and scoring code.
export const core="ल व र य ह श ष".split(" ").map(c=>c+"ं");
export const oral=Array.from("कखगघचछजझटठडढतथदधपफबभयरलवशषसह").map(c=>c+"ं");
export const nasal=Array.from("ङञणनम").map(c=>c+"ं");
export const other=["अं","आं","इं","ईं","उं","ऊं","ऋं","ॠं","ऌं","ॡं","एं","ऐं","ओं","औं","अः","क्षं"];
export const all=[...oral,...nasal,...other];
export function read(text:string){
  return perform({...defaultDesign(),text,source:"text",personal:false,axis:fullAxis});
}
export function stimulus(text:string) {
  const performance=read(text);
  const {parsed}=performance;
  const phones=parsed.timed.slice(1,-1).map(p=>p.phone ?? ipa[p.id] ?? p.id);
  const live:Curve=t=>{
    const {focus,ellipse}=performance.pose(t);
    if(!ellipse) throw Error("Expected an ellipse");
    return {focus,ellipse,area:ellipse.area};
  };
  let token;
  try { token=gesture(parsed); } catch(e) {
    if(oral.includes(text)) throw e;
  }
  return {text,phones,parsed,live,token};
}
