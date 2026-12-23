import { readProfiles } from "../profiles";
import type { Design } from "./model";
import type { Predictor } from "./sounds";
import { perform, type Performance } from "./score";
import { defaultScene, classicScene, fromClassic, readNotebook, type Notebook, type Saved } from "./storage";

/** A take holds only the active design and the realized syllables. Exclude
 * inactive drafts, private notes, microphone samples and training examples. */
export function capture(design:Design,score:Performance,title:string,when=Date.now(),scene=defaultScene):Saved {
  const clean=structuredClone(design);
  if (clean.source==="body") clean.text="ॐ";
  else clean.stops=[{y:.5,at:.5,grip:"Tight",weight:.7,depth:.5}];
  return {
    title:title.trim().slice(0,80) || "Untitled",when,
    phrase:score.parsed.romanization.slice(0,1200),
    design:clean,scene:{...scene},
    take:score.steps.map(({syllable,estimate})=>({word:syllable.word,y:estimate.y,depth:estimate.depth})),
  };
}

/** Rebuild the saved sound even if the listener has retrained the map.
 * Opening it for editing instead re-runs the design against today's map. */
export function replay(piece:Saved) {
  const design=structuredClone(piece.design);
  if (design.source==="body") design.stops.forEach((k,i)=>k.pin=piece.take[i].word);
  const positions=new Map(piece.take.map(s=>[s.word,s]));
  const predict: Predictor = sound=>{
    const p=positions.get(sound.word) ?? sound;
    return { y:p.y,depth:p.depth,support:0,avoidance:0 };
  };
  if (design.spectrum) predict.spectrum = true;
  return perform(design,[],predict);
}

export function decodeBackup(raw:string):Notebook {
  if (!raw.trimStart().startsWith("[")) return readNotebook(raw);
  const profiles=readProfiles(raw);
  if (profiles.length>500) throw new Error("Too many Classic profiles");
  const pieces=profiles.map((profile,i)=>{
    const d=fromClassic(profile);
    d.personal=false;
    // Classic has no timestamps. Use a stable sentinel to deduplicate imports.
    return capture(d,perform(d),"Classic "+(i+1),0,classicScene(profile));
  });
  return readNotebook(JSON.stringify({version:2,pieces,reports:[]}));
}
