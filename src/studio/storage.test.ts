import examples from "../../examples/compare.json?raw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { libraryKey, readProfiles, type Profile } from "../profiles";
import { defaultDesign, GAP, patterns, stop, timingBounds, type Observation } from "./model";
import { perform, remix } from "./score";
import { blank, defaultScene, fromClassic, Library, merge, readNotebook, studioKey, validateDesign } from "./storage";
import { capture, decodeBackup, replay } from "./takes";
import { synthesizeMantraFromKnots } from "../math/somatic";
import { classicProfile, reference } from "./reference";
import { program } from "./tone";
import { readSeed } from "./sounds";

const classic:Profile={
  mode:"body",text:"ॐ",knots:[{grip:"Heavy",weight:.1,y:.62}],duration:24,diagonal:true,
  tuning:{phase:-1,openness:.25,aspiration:-.6},feedback:1,extended:true,resolution:101,
};
const report:Observation={word:"श्रीं",note:"only mine",when:12,clarity:"clear",y:.15,depth:.86};
const d=defaultDesign();
d.text="unpublished draft";
d.stops[1].pin=report.word;
const learned=perform(d,[report]);
const saved=capture(d,learned,"First take",32);
const book={...blank(),pieces:[saved],reports:[report]};

describe("private library and replay",()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it("stores the performed sound while keeping hidden drafts and personal notes out of a single take",()=>{
    const raw=JSON.stringify({...blank(),pieces:[saved]});
    expect(raw).not.toContain(report.note);
    expect(raw).not.toContain(d.text);
    const restored=readNotebook(raw).pieces[0];
    expect(restored.title).toBe("First take");
    expect(restored.design.stops.filter(s=>s.pin)).toHaveLength(1);
    expect(perform(restored.design).steps[1].estimate.y).not.toBeCloseTo(learned.steps[1].estimate.y);
    const frozen=replay(restored);
    expect(frozen.parsed.label).toBe(learned.parsed.label);
    expect(program(frozen,d.sound)).toEqual(program(learned,d.sound));
    expect(restored.design.stops.filter(s=>s.pin)).toHaveLength(1);
  });
  it("keeps text scores reproducible without including their hidden body path",()=>{
    const text={...d,source:"text" as const,text:"ॐ श्रीं श्रीं गं"};
    const score=perform(text,[report]);
    const entry=capture(text,score,"Text",100);
    expect(entry.design.stops.some(k=>k.pin)).toBe(false);
    const copy=replay(readNotebook(JSON.stringify({...blank(),pieces:[entry]})).pieces[0]);
    expect(copy.parsed.timed).toEqual(score.parsed.timed);
    expect(copy.pose(.33)).toEqual(score.pose(.33));
  });
  it("accepts only canonical controls and complete batches, dropping extra data",()=>{
    const raw=JSON.stringify({...book,opaque:"extra",reports:[{...report,unknown:"extra"}]});
    expect(JSON.stringify(readNotebook(raw))).not.toContain("extra");
    for (const malformed of [
      {...book,version:1}, {...book,reports:[report,{...report,y:null}]},
      {...book,reports:[{...report,word:"bad word"}]},
      {...book,pieces:[{...saved,when:-1}]}, {...book,pieces:[{...saved,take:[]}]},
      {...book,pieces:[{...saved,take:saved.take.map(s=>({...s,depth:4}))}]},
      {...book,pieces:[{...saved,design:{...d,sound:{...d.sound,root:2010}}}]},
      {...book,pieces:[{...saved,design:{...d,stops:[stop(.3,.2),stop(.31,.8)]}}]},
    ]) expect(()=>readNotebook(JSON.stringify(malformed))).toThrow();
    expect(()=>validateDesign({...d,stops:[{...stop(.5,.5),pin:"a b"}]})).toThrow();
    expect(()=>validateDesign({...d,stops:[stop(.5,NaN)]})).toThrow();
  });
  it("round trips grip outcomes and rejects unrecognized choices",()=>{
    const outcome={value:"released",grip:"Heavy"};
    const raw=JSON.stringify({...book,reports:[{...report,outcome}]});
    expect(readNotebook(raw).reports[0].outcome).toEqual(outcome);
    expect(()=>readNotebook(raw.replace("released","unavailable"))).toThrow();
    expect(()=>readNotebook(raw.replace('"grip":"Heavy"}}','"grip":"lighter"}}'))).toThrow();
  });
  it("exports each active path as a Classic profile with the same spelling as the reference side",()=>{
    for (const pattern of patterns) {
      const design={...d,stops:pattern.stops,sound:{...d.sound,seconds:32}};
      const entry=classicProfile(design,{...defaultScene,level:101,angle:0});
      const raw=JSON.stringify([entry]);
      const [p]=readProfiles(raw);
      expect(entry).toEqual(p);
      expect(raw).not.toContain(d.text);
      expect(p.duration).toBe(24);
      expect(p.resolution).toBe(101);
      expect(p.diagonal).toBe(false);
      expect(synthesizeMantraFromKnots(p.knots,p.tuning,p.extended).parsed.label).toBe(reference(design).parsed.label);
    }
    const text=classicProfile({...d,source:"text",text:"aum"},defaultScene);
    const [p]=readProfiles(JSON.stringify([text]));
    expect(p.text).toBe("aum");
    expect(p.knots).toHaveLength(1);
    expect(p.knots[0].y).toBe(.55);
    expect(p.feedback).toBe(-1);
    expect(p.duration).toBe(10);
  });
  it("accepts the supplied comparison studies in both engines with matching inputs",()=>{
    const old=readProfiles(examples);
    const translated=decodeBackup(examples);
    expect(old.length).toBe(3);
    expect(translated.reports.length).toBe(0);
    for (const [i,p] of old.entries()) {
      const copy=translated.pieces[i];
      expect(copy.design.source).toBe(p.mode);
      expect(copy.design.sound.seconds).toBe(p.duration);
      expect(copy.scene.level).toBe(p.resolution);
      expect(copy.scene.angle).toBe(p.diagonal ? Math.PI/4:0);
      if (p.mode==="text") expect(copy.design.text).toBe(p.text);
      else expect(copy.design.stops.map(({y,grip,weight})=>({y,grip,weight}))).toEqual(p.knots);
      expect(replay(copy).parsed.romanization).toBe(copy.phrase);
    }
  });
  it("translates Classic copies and imports both formats additively and idempotently",()=>{
    const raw=JSON.stringify([classic]);
    const imported=decodeBackup(raw);
    expect(imported.pieces[0].design.stops).toHaveLength(3);
    expect(imported.pieces[0].design.sound.seconds).toBe(24);
    expect(validateDesign(fromClassic(classic)).tuning.phase).toBe(-1);
    expect(classic.knots).toHaveLength(1);
    const studio=decodeBackup(JSON.stringify(book));
    const mixed=merge(studio,imported);
    expect(merge(merge(mixed,decodeBackup(raw)),studio)).toEqual(mixed);
    expect(mixed.reports).toEqual([report]);
    expect(mixed.pieces).toHaveLength(2);
    expect(()=>decodeBackup(JSON.stringify([classic,{...classic,knots:[]}]))).toThrow();
  });
  it("preserves existing duplicate saves and appends each new item only once",()=>{
    const current=readNotebook(JSON.stringify({...book,pieces:[saved,saved]}));
    const extra=decodeBackup(examples).pieces[0];
    const result=merge(current,{...book,pieces:[saved,extra,extra]});
    expect(result.pieces).toEqual([...current.pieces,extra]);
    expect(result.reports).toEqual(current.reports);
  });
  it("does not overwrite Classic, a stale tab or an unreadable library",()=>{
    const storage=new Map([[libraryKey,JSON.stringify([classic])]]);
    const getItem=vi.fn((k:string)=>storage.get(k) ?? null);
    vi.stubGlobal("localStorage",{getItem,setItem:(k:string,v:string)=>storage.set(k,v)});
    const a=new Library(),b=new Library();
    a.read(); b.read();
    a.change(next=>next.pieces.push(saved));
    expect(getItem).not.toHaveBeenCalledWith(libraryKey);
    expect(()=>b.change(next=>next.reports.push(report))).toThrow(/another tab/);
    expect(b.data.pieces).toHaveLength(1);
    expect(storage.get(libraryKey)).toBe(JSON.stringify([classic]));
    storage.set(studioKey,"not JSON");
    expect(()=>a.read()).toThrow();
    expect(()=>a.change(data=>data.pieces.push(saved))).toThrow();
    expect(storage.get(studioKey)).toBe("not JSON");
  });
  it("retains the last good in-memory data on quota errors",()=>{
    vi.stubGlobal("localStorage",{getItem:()=>null,setItem:()=>{throw new Error("quota");}});
    const l=new Library();
    l.read();
    expect(()=>l.change(b=>b.pieces.push(saved))).toThrow(/quota/);
    expect(l.data).toEqual(blank());
  });
});

describe("round-trip edits",()=>{
  it("never accepts a custom pin that cannot be parsed a second time",()=>{
    for (const input of ["ṝ","śrīṃ","/kʰɐ/","ॐ","ऽ","ॹ","घ्".repeat(39)+"ग","k".repeat(71)+"a","a'."]) {
      const seed=readSeed(input);
      if (!seed) continue;
      expect(readSeed(seed.word)?.ids,input).toEqual(seed.ids);
      expect(()=>validateDesign({...d,stops:[{...stop(.3,.7),pin:seed.word}]})).not.toThrow();
    }
  });
  it("keeps timing bounds legal for Classic and remixed phrases",()=>{
    const shapes=[...patterns.map(p=>p.stops),fromClassic(classic).stops];
    for (const text of ["ॐ नमः शिवाय","श्रीं ह्रीं क्लीं","aum namaḥ","i u a o ṛ ī ā"]) {
      shapes.push(remix(perform({...d,source:"text",text})));
    }
    for (const stops of shapes) for (let i=0;i<stops.length;i++) {
      const {min,max}=timingBounds(stops,i);
      expect(min).toBeLessThanOrEqual(max);
      for (const at of [min,max]) {
        const copy=stops.map((s,j)=>j===i ? {...s,at} : s);
        expect(copy.every((k,j)=>!j || k.at-copy[j-1].at>=GAP-1e-6)).toBe(true);
        expect(()=>validateDesign({...d,stops:copy})).not.toThrow();
      }
    }
  });
});
