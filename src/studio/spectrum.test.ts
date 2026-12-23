import { readProfiles } from "../profiles";
import { fromClassic } from "./storage";
import { transcribe, type Reading } from "./listen";
import { program } from "./tone";
import { describe, expect, it } from "vitest";
import { codaIds, fitSeed, nucleusIds, onsetIds, targetDistribution } from "../math/synthesis";
import { SOUNDS, soundCoordinate as s } from "../math/normalized";
import { parseMantra } from "../phonetics/parse";
import { capture, replay } from "./takes";
import { inputRange, appendPoint, defaultDesign, patterns, stop, type Design, type Observation } from "./model";
import { readNotebook } from "./storage";
import { learn, inventory, readSeed } from "./sounds";
import { perform, remix } from "./score";
import { coverage } from "./calibration";

const studio = (): Design => ({ ...defaultDesign(), spectrum:true });
const knots = (...ids: string[]) => ids.map((id,i) => stop((i+.5)/ids.length,s(id)));
describe("ordered inverse synthesis", () => {
  it("finds every isolated sound and round-trips its canonical spelling", () => {
    for (const sound of SOUNDS) {
      const solution=fitSeed(knots(sound.id));
      expect(solution.states[0].id).toBe(sound.id);
      expect(solution.parsed.timed.map(p=>p.id)).toEqual(["silence",sound.id,"silence"]);
    }
  });
  it("keeps an entire A–U–M when turned into a path and refitted", () => {
    const d=studio();
    const score=perform({...d,source:"text",text:"ॐ"});
    const path=remix(score);
    expect(path.length).toBe(3);
    expect(fitSeed(path).word).toBe("ॐ");
  });
  it("recovers every permissible pair and triple from its ordered base coordinates", () => {
    const spellings = new Set<string>();
    function check(...ids:string[]) {
      const result = fitSeed(knots(...ids));
      const forward = result.parsed.timed.slice(1,-1).map(p=>p.id);
      if (forward.join(" ") !== ids.join(" ") || result.rms > 1e-12) {
        throw new Error(`Expected ${ids} from ordered positions, got ${result.word} (${forward}) at RMS ${result.rms}`);
      }
      spellings.add(result.word);
    }
    for (const v of nucleusIds) {
      for (const n of codaIds) check(v,n);
      for (const c of onsetIds) {
        check(c,v);
        for (const n of codaIds) check(c,v,n);
      }
    }
    check("a","u","ma");
    expect(spellings.size).toBe(560 + 2857);
  }, 30000);
  it("preserves tap order and timing even after the last time slot is filled", () => {
    const points=[stop(.94,.02)];
    for (let j=1;j<7;j++) {
      expect(appendPoint(points,j/10)).toBe(j);
      for (let i=1;i<points.length;i++) {
        expect(points[i].at-points[i-1].at).toBeGreaterThanOrEqual(.075-1e-6);
        expect(points[i].y).toBe(i/10);
      }
    }
    expect(points[0].at).toBeGreaterThan(.059);
    expect(appendPoint(points,1)).toBe(-1);
  });
  it("recovers known basis targets for all slot counts", () => {
    for (const ids of [["uu"],["a"],["ai"],["bha","uu"],["o","ma"],["ra","aa","ma"],["a","u","ma"],["sha","i","anusvara"]]) {
      const solution = fitSeed(knots(...ids));
      expect(solution.states.map(p=>p.id)).toEqual(ids);
      expect(solution.rms).toBeLessThan(1e-12);
      expect(solution.parsed.timed.slice(1,-1).map(p=>p.id)).toEqual(ids);
      expect(solution.analysis.coherence).toBeGreaterThanOrEqual(0);
      expect(solution.analysis.coherence).toBeLessThanOrEqual(1);
    }
  });
  it("distinguishes routes with identical total density, discloses impossible fits", () => {
    const points=knots("ba","a","ma");
    const up = fitSeed(points), down = fitSeed(points.reverse());
    expect(up.word).not.toBe(down.word);
    expect(down.rms).toBeGreaterThan(.3);
    expect(Math.max(...up.target.spatial.map((v,i)=>Math.abs(v-down.target.spatial[i])))).toBeLessThan(1e-14);
    expect(up.tested).toBeGreaterThan(2700);
    expect(()=>fitSeed([])).toThrow();
    expect(()=>fitSeed(knots("a","u","a","ma"))).toThrow();
  });
  it("weights intensity as squared amplitude and leaves unrepresented mass in a residual", () => {
    const target=targetDistribution([{y:.31,weight:1},{y:.618,weight:.5}]);
    expect(target.ordered[0].mass).toBeCloseTo(.8);
    expect(target.spatial.reduce((a,b)=>a+b)).toBeCloseTo(1,12);
    expect(target.projection.residual).toBeGreaterThan(0);
    expect(target.projection.residual).toBeLessThan(1);
  });
});

describe("spectrum Studio", () => {
  it("tracks individual phonemes across spellings and honors a fixed guide pitch", () => {
    const d=studio();
    d.source="text";
    d.sound.range=0;
    for (const text of ["ॐ","om","aim","aiṃ","oṃ","amen","kṛṣṇa","śāntiḥ"]) {
      d.text=text;
      const p=perform(d);
      for(const pt of p.parsed.timed.slice(1,-1)) {
        const pose=p.pose(pt.t);
        expect(pose.focus).toBeCloseTo(s(pt.id),12);
        expect(pose.pitch).toBe(d.sound.root);
        expect(pose.harmonic).toBeTruthy();
      }
      expect(p.heat.length).toBe(256);
    }
    expect(perform({...d,text:"om",spectrum:undefined}).pose(.8).harmonic).toBeUndefined();
  });
  it("does not mix observations between models, even for the same spelling", () => {
    const old=readSeed("om")!, next=readSeed("om",true)!;
    const report:Observation={word:old.word,when:1,note:"",y:.99,depth:.99,clarity:"clear"};
    const recent:Observation={...report,spectrum:true};
    expect(learn([report],true)(next).y).toBe(next.y);
    expect(learn([recent])(old).y).toBe(old.y);
    expect(learn([report,recent],true)(next).y).toBeCloseTo((.99+next.y)/2,12);
    expect(coverage([],true).every(x=>x.spectrum)).toBe(true);
  });
  it("round-trips normalized candidates including retroflex and dental vowels", () => {
    const pool=inventory(true);
    expect(pool.length).toBeGreaterThan(1800);
    expect(new Set(pool.map(x=>x.word)).size).toBe(pool.length);
    for (const candidate of pool) {
      expect(parseMantra(candidate.word).timed.slice(1,-1).map(p=>p.id)).toEqual(candidate.ids);
      expect(candidate.y).toBe(s(candidate.vowel));
    }
    expect(SOUNDS.filter(x=>x.nasal).every(x=>x.s>=.8)).toBe(true);
  });
  it("solves and restores every preset without changing saved sound or coordinates", () => {
    const d=studio();
    for(const pattern of patterns) {
      d.stops=pattern.stops;
      const p=perform(d);
      const saved=capture(d,p,"Spectrum");
      const data=readNotebook(JSON.stringify({version:2,reports:[],pieces:[saved]}));
      const restored=replay(data.pieces[0]);
      expect(restored.parsed.spectrum).toBe(true);
      expect(restored.parsed.romanization).toBe(p.parsed.romanization);
      expect(restored.heat).toEqual(p.heat);
      expect(restored.pose(.567)).toEqual(p.pose(.567));
    }
  });
});

describe("independent pitch and articulation", () => {
  const held=(hz:number):Reading[]=>Array.from({length:16},(_,i)=>({
    hz,time:.04*i,rms:.1,clarity:.99,brightness:420,spectrum:Array(32).fill(0),
  }));
  it("uses the same logarithmic input interval across takes and signals clipping", () => {
    const limits={low:100,high:400};
    for(const [hz,y] of [[100,0],[200,.5],[400,1]]) {
      expect(transcribe(held(hz),limits)!.stops[0].y).toBeCloseTo(y);
      expect(transcribe(held(hz))!.stops[0].y).toBe(.5);
    }
    expect(transcribe(held(510),limits)!.clipped).toBe(16);
    expect(transcribe(held(200),limits)!.clipped).toBe(0);
  });
  it("keeps the guide oscillator fixed while articulatory positions vary", () => {
    const d=studio();
    d.source="text";
    d.sound.range=0;
    const score=perform(d);
    expect(new Set(program(score,d.sound).frames.map(f=>f.frequency))).toEqual(new Set([d.sound.root]));
    expect(score.heat).toEqual(perform({...d,sound:{...d.sound,root:260}}).heat);
  });
  it("reads old Classic profiles, and preserves a Classic spectrum fit on import",()=>{
    const profile={mode:"body",text:"ॐ",knots:knots("a","u","ma"),extended:false,
      tuning:{phase:0,openness:0,aspiration:0},feedback:-1,duration:10,resolution:101,diagonal:true};
    const [a,b]=readProfiles(JSON.stringify([profile,{...profile,spectrum:true}]));
    expect(a.spectrum).toBeUndefined();
    expect(b.spectrum).toBe(true);
    expect(perform(fromClassic(b)).parsed.romanization).toBe("aum");
    expect(perform(fromClassic(b)).parsed.spectrum).toBe(true);
    expect(()=>readProfiles(JSON.stringify([{...profile,spectrum:"yes"}]))).toThrow();
  });
  it("retains explicit input limits and rejects invalid notebook ranges", () => {
    const d={...studio(),voice:{low:85,high:415}};
    const piece=capture(d,perform(d),"Voice");
    const read=()=>readNotebook(JSON.stringify({version:2,reports:[],pieces:[piece]}));
    expect(read().pieces[0].design.voice).toEqual(d.voice);
    expect(inputRange(studio())).toEqual({low:100,high:200});
    piece.design.voice="relative";
    expect(inputRange(read().pieces[0].design)).toBeUndefined();
    piece.design.voice={low:450,high:415};
    expect(read).toThrow();
  });
});
