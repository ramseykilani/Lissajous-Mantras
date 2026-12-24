import { readRun, type ObservationRun } from "./observations";
import { isAxis } from "../math/ellipse";
import { isCenterMap, type CenterMap } from "./centers";
import { defaultView, type View } from "./geometry";
import type { ChartMode } from "./chart";
import type { Resolution } from "./body";
import { fitSeed } from "../math/synthesis";
import { grips } from "../math/somatic";
import { readProfiles, libraryKey, type Profile } from "../profiles";
import { defaultDesign, EDGE, GAP, MAX_STOPS, type Design, type Observation, type Stop } from "./model";
import { readSeed } from "./sounds";

export type Scene=View & {graph:ChartMode;level:Resolution;centers?:CenterMap;omLabels?:boolean};
export const defaultScene:Scene={...defaultView,graph:"path",level:7};
export const classicScene=(p:Profile):Scene=>({...defaultScene,lens:"orbit",angle:p.diagonal ? Math.PI/4:0,
  level:p.resolution as Resolution,graph:"wave"});
export type Imprint = {word:string;y:number;depth:number};
export type Saved = { title:string; when:number; design:Design; phrase:string; take:Imprint[]; scene:Scene };
export type Notebook = { version:2; pieces:Saved[]; reports:Observation[]; runs?:ObservationRun[] };
export const blank = ():Notebook => ({version:2,pieces:[],reports:[]});
export const studioKey = "lissajous.studio.v2";

const num = (x:number,min:number,max:number) => Number.isFinite(x) && x>=min && x<=max;
const str = (s:string,max:number) => typeof s==="string" && s.length<=max;
const date = (x:number) => num(x,0,8.64e15);
function assert(test:unknown):asserts test {
  if (!test) throw new Error("Check the backup format. No entries were imported.");
}

export function validateDesign(d:Design):Design {
  assert(d && ["body","text"].includes(d.source) && str(d.text,600) && typeof d.personal==="boolean");
  assert(d.spectrum===undefined || d.spectrum===true);
  assert(d.axis===undefined || (!d.spectrum && isAxis(d.axis)));
  const v=d.voice;
  assert(v===undefined || v==="relative" || (v && num(v.low,65,649) && num(v.high,v.low+1,650)));
  const { tuning:t, sound:s } = d;
  assert(t && [t.aspiration,t.phase,t.openness].every(x=>num(x,-1,1)) && num(t.connection,0,1));
  assert(s && num(s.seconds,4,32) && num(s.root,80,330) && num(s.range,0,18) && num(s.drone,0,1) && num(s.space,0,1));
  assert(s.rest===undefined || num(s.rest,0,12));
  assert(Array.isArray(d.stops) && d.stops.length>0 && d.stops.length<=MAX_STOPS);
  const stops = d.stops.map((p,i):Stop=>{
    assert(p && num(p.y,0,1) && num(p.depth,0,1) && num(p.weight,.1,1) && grips.includes(p.grip));
    const edge=d.axis ? .001 : EDGE;
    assert(num(p.at,edge-1e-6,1-edge+1e-6) && (!i || p.at-d.stops[i-1].at>=GAP-1e-6));
    assert(p.pin===undefined || (str(p.pin,80) && readSeed(p.pin,false,d.axis)?.word===p.pin));
    return {y:p.y,depth:p.depth,grip:p.grip,weight:p.weight,at:p.at,...(p.pin ? {pin:p.pin}:{})};
  });
  return {
    source:d.source,text:d.text,personal:d.personal,stops,
    ...(d.axis ? {axis:{vertical:d.axis.vertical,horizontal:d.axis.horizontal}} : {}),
    ...(d.spectrum ? {spectrum:true as const} : {}),
    ...(v ? {voice:v==="relative" ? v : {low:v.low,high:v.high}} : {}),
    sound:{seconds:s.seconds,...(s.rest===undefined ? {} : {rest:s.rest}),root:s.root,range:s.range,space:s.space,drone:s.drone},
    tuning:{phase:t.phase,openness:t.openness,aspiration:t.aspiration,connection:t.connection},
  };
}

export function fromClassic(p:Profile):Design {
  const d = defaultDesign();
  d.text=p.text;
  if (p.spectrum) {
    d.spectrum=true;
    // Classic fits a single seed across all points. Preserve that reading
    // instead of solving one new Studio syllable per original point.
    if (p.mode==="body") {
      d.text=fitSeed(p.knots).word;
      d.source="text";
      d.sound.seconds=p.duration;
      return d;
    }
  }
  d.source=p.mode;
  d.sound.seconds=p.duration;
  d.stops=p.knots.map((k,i)=>({...k,at:(i+.5)/p.knots.length,depth:.5}));
  if (p.extended && p.mode==="body") {
    const last = d.stops.at(-1)!;
    while (d.stops.length<3) d.stops.push({...last,weight:last.weight*.9<.1 ? .1:last.weight*.9});
    d.stops.forEach((k,i)=>k.at=(i+.5)/3);
  }
  d.tuning={...d.tuning,...p.tuning};
  return d;
}

function checkCapacity(book:Notebook) {
  if (book.pieces.length>500 || book.reports.length>1500 || (book.runs?.length ?? 0)>1000) {
    throw new Error("Library limit reached. Back up your library before making space.");
  }
}
export function readNotebook(raw:string):Notebook {
  const book:Notebook = JSON.parse(raw);
  assert(book && book.version===2 && Array.isArray(book.pieces) && Array.isArray(book.reports));
  assert(book.runs===undefined || Array.isArray(book.runs));
  checkCapacity(book);
  const pieces = book.pieces.map(p=>{
    assert(p && str(p.title,80) && date(p.when) && str(p.phrase,1200));
    const design=validateDesign(p.design);
    assert(Array.isArray(p.take) && p.take.length>0 && p.take.length<=1200);
    if (design.source==="body") assert(p.take.length===design.stops.length);
    const take=p.take.map(item=>{
      assert(item && str(item.word,1200) && num(item.y,0,1) && num(item.depth,0,1));
      if (design.source==="body") assert(readSeed(item.word,false,design.axis)?.word===item.word);
      return {word:item.word,y:item.y,depth:item.depth};
    });
    const v=p.scene===undefined ? defaultScene:p.scene;
    assert(v && ["path","depth","wave","pitch"].includes(v.graph) && [3,7,101].includes(v.level));
    assert(["orbit","weave","space","fourier"].includes(v.lens) && (v.angle===0 || v.angle===Math.PI/4));
    assert(num(v.tilt,-1.5,1.5) && num(v.yaw,-1e6,1e6));
    assert(v.centers===undefined || isCenterMap(v.centers));
    assert(v.omLabels===undefined || typeof v.omLabels==="boolean");
    assert(v.fixedInk===undefined || typeof v.fixedInk==="boolean");
    const scene:Scene={lens:v.lens,tilt:v.tilt,yaw:v.yaw,angle:v.angle,graph:v.graph,level:v.level};
    if(v.centers!==undefined) scene.centers=v.centers;
    if(v.omLabels!==undefined) scene.omLabels=v.omLabels;
    if(v.fixedInk!==undefined) scene.fixedInk=v.fixedInk;
    return {title:p.title,when:p.when,phrase:p.phrase,design,take,scene};
  });
  const reports = book.reports.map(p=>{
    assert(p && date(p.when) && str(p.word,80) && readSeed(p.word)?.word===p.word && str(p.note,300));
    assert(num(p.y,0,1) && num(p.depth,0,1) && ["clear","faint","none"].includes(p.clarity));
    const clean:Observation={when:p.when,word:p.word,y:p.y,depth:p.depth,clarity:p.clarity,note:p.note};
    assert(p.spectrum===undefined || p.spectrum===true);
    if (p.spectrum) clean.spectrum=true;
    if (p.check!==undefined) {
      const c=p.check;
      assert(c && c.base && c.personal && typeof c.repeated==="boolean");
      for (const v of [c.base,c.personal]) assert(num(v.y,0,1) && num(v.depth,0,1));
      clean.check={base:{y:c.base.y,depth:c.base.depth},
        personal:{y:c.personal.y,depth:c.personal.depth},repeated:c.repeated};
    }
    if (p.outcome!==undefined) {
      assert(p.outcome && grips.includes(p.outcome.grip) && ["hit","blunt","released"].includes(p.outcome.value));
      clean.outcome={grip:p.outcome.grip,value:p.outcome.value};
    }
    return clean;
  });
  return {version:2,pieces,reports,...(book.runs?.length ? {runs:book.runs.map(readRun)} : {})};
}

/** Additive, idempotent import. Validate the entire batch before saving. */
export function merge(a:Notebook,b:Notebook):Notebook {
  function appendNew<T>(current:T[],batch:T[]) {
    const seen=new Set(current.map(e=>JSON.stringify(e)));
    const result=current.slice();
    for (const entry of batch) {
      const key=JSON.stringify(entry);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(entry);
    }
    return result;
  }
  // Canonical field order gives equivalent JSON objects the same key,
  // including an in-memory take merged with a copy from disk.
  const current=readNotebook(JSON.stringify(a));
  const batch=readNotebook(JSON.stringify(b));
  const result:Notebook={version:2,
    pieces:appendNew(current.pieces,batch.pieces),reports:appendNew(current.reports,batch.reports),
    ...(current.runs || batch.runs ? {runs:appendNew(current.runs ?? [],batch.runs ?? [])} : {}),
  };
  checkCapacity(result);
  return result;
}

/** A stale tab must not silently overwrite new feedback from another tab. */
export class Library {
  data = blank();
  private revision:string|null = null;
  private readable=false;
  read() {
    this.readable=false;
    const raw=localStorage.getItem(studioKey);
    this.data=raw ? readNotebook(raw) : blank();
    this.revision=raw;
    this.readable=true;
  }
  change(fn:(next:Notebook)=>void) {
    if (!this.readable) throw new Error("Library is unavailable. Download your composition to keep a copy.");
    if (localStorage.getItem(studioKey)!==this.revision) {
      this.read();
      throw new Error("This library changed in another tab. Reopen it and try again.");
    }
    const next=structuredClone(this.data);
    fn(next);
    const checked=readNotebook(JSON.stringify(next));
    const raw=JSON.stringify(checked);
    localStorage.setItem(studioKey,raw);
    this.revision=raw;
    this.data=checked;
  }
  classic() {
    return readProfiles(localStorage.getItem(libraryKey) ?? "[]");
  }
}
