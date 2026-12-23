import { describe, expect, it } from "vitest";
import { analyzeField, decode, encode, fourier, inverseFourier, synthesize, turningPair } from "./fourier";
import { aspectCoordinate, ellipseAt, fullSweep, passageTimes, sweepThrough } from "./sweep";
import { defaultDesign } from "../studio/model";
import { perform, remix } from "../studio/score";
import { descending, flipAxis } from "./ellipse";
import { program } from "../studio/tone";
import { getTarget } from "../phonetics/registry";
import { SOUNDS } from "./normalized";
import { verticality } from "./ellipse";

const base=defaultDesign();
const study=(text:string)=>perform({...base,source:"text",text,axis:descending});
const studyOnce=study("ॐ");

describe("The trace and its annotations",()=>{
  it("traverses the same continuous curve with no letters, AUM, OM or phonetic a u m",()=>{
    const bare=sweepThrough([]);
    const scores=["ॐ","AUM","Om","ohm","a u m"].map(study);
    let maxError=0, minArea=1;
    for (let i=0;i<=2000;i++) {
      const t=i/2000;
      const ref=bare(t);
      for(const score of scores) {
        const p=score.pose(t),e=p.ellipse!;
        maxError=Math.max(maxError,Math.abs(e.v-(1-t)),Math.abs(p.focus-(1-t)),Math.abs(e.area-Math.sin(Math.PI*t)),
          Math.abs(e.ax-ref.ax),Math.abs(e.ay-ref.ay));
        if(i && i<2000) minArea=Math.min(minArea,e.area);
      }
    }
    expect(maxError).toBeLessThan(1e-12);
    expect(minArea).toBeGreaterThan(0);
    expect(scores.every(s=>s.heat.every((p,i)=>Math.abs(p-scores[0].heat[i])<1e-12))).toBe(true);
    for(const p of studyOnce.parsed.timed.slice(1,-1)) {
      const v=(t:number)=>studyOnce.pose(t).ellipse!.v;
      expect((v(p.t)-v(p.t-1e-6))/1e-6).toBeCloseTo(-1,8);
      expect((v(p.t+1e-6)-v(p.t))/1e-6).toBeCloseTo(-1,8);
    }
  });
  it("keeps all 3,600 neighboring sound pairs continuous and free of added rests",()=>{
    const values=SOUNDS.map(p=>verticality(getTarget(p.id)));
    expect(values).toHaveLength(60);
    let smallest=1,largestError=0;
    for(const a of values) for(const b of values) {
      const [ta,tb]=passageTimes([a,b]);
      const probe=sweepThrough([{t:ta,v:a},{t:tb,v:b}]);
      largestError=Math.max(largestError,probe(0).area,probe(1).area,
        Math.abs(probe(ta).v-a),Math.abs(probe(tb).v-b));
      const start=probe(0).v;
      const slope=probe(1).v-start;
      for(let j=1;j<64;j++) {
        const t=j/64,frame=probe(t);
        largestError=Math.max(largestError,Math.abs(frame.v-(start+slope*t)));
        smallest=Math.min(smallest,frame.area);
      }
    }
    expect(smallest).toBeGreaterThan(0);
    expect(largestError).toBeLessThan(1e-12);
  });
  it("allows a different vocal range, pitch or duration without touching the motion or mass",()=>{
    const d={...base,axis:descending,source:"text" as const,text:"ॐ"};
    const score=perform({...d,sound:{...d.sound,root:190,seconds:23,range:12}});
    expect(score.heat).toEqual(studyOnce.heat);
    expect(score.pose(.5).pitch).not.toBe(studyOnce.pose(.5).pitch);
    // Pitch glide rises with AUM (low at A, higher at U, highest at M)
    expect(score.pose(.975).pitch).toBeGreaterThan(score.pose(.5).pitch);
    expect(score.pose(.5).pitch).toBeGreaterThan(score.pose(.025).pitch);
    for(let i=0;i<=100;i++) {
      expect(score.pose(i/100).ellipse).toEqual(studyOnce.pose(i/100).ellipse);
      expect(score.pose(i/100).focus).toBe(studyOnce.pose(i/100).focus);
    }
    // Phonetic beat pacing gives long vowels and closing hums more time than quick stops
    const stopPhrase=study("a k ā m");
    const [,pa,pk,paa,pm]=stopPhrase.parsed.timed;
    expect(paa.t-pk.t).toBeGreaterThan(pk.t-pa.t);
    expect(pm.t-paa.t).toBeGreaterThan(pk.t-pa.t);
  });
  it("preserves the path through both directions of the body editor",()=>{
    for(const axis of [descending,flipAxis(descending),{vertical:.2,horizontal:.64}]) {
      const a=perform({...base,source:"text",text:"ॐ",axis});
      const b=perform({...base,source:"body",stops:remix(a),axis});
      for (let i=0;i<=100;i++) {
        expect(a.pose(i/100).ellipse).toEqual(b.pose(i/100).ellipse);
        expect(a.pose(i/100).focus).toBeCloseTo(b.pose(i/100).focus,12);
      }
    }
  });
  it("reverses only at a requested turn and adds no dwell at coincident labels",()=>{
    const values=[.975,.5,.5,.025,.5,.975];
    const times=passageTimes(values);
    expect(times[1]).toBe(times[2]);
    const path=sweepThrough(values.map((v,i)=>({v,t:times[i]})));
    let d=0;
    for(let j=1;j<=1000;j++) d=Math.max(d,Math.abs(path(j/1000).v-path((j-1)/1000).v));
    expect(d).toBeCloseTo(1.95/1000,12);
    expect(path(.5).v).toBeCloseTo(.025,12);
    const repeated=study("a ā u ū m ṃ");
    const stops=remix(repeated);
    const reentered=perform({...base,source:"body",stops,axis:descending});
    for(let j=0;j<=100;j++) {
      expect(reentered.pose(j/100).ellipse!.v).toBeCloseTo(repeated.pose(j/100).ellipse!.v,3);
    }
    expect(repeated.steps.every(s=>s.end>s.start)).toBe(true);
    const frames=program(repeated,base.sound).frames;
    expect(frames.every(f=>[f.frequency,f.amplitude,f.air,...f.partials].every(Number.isFinite))).toBe(true);
  });
  it("can fade anywhere without traveling to a pole",()=>{
    const one=study("u");
    for(const t of [0,.1,.25,.5,.75,.9,1]){
      const p=one.pose(t);
      expect(p.focus).toBe(.5);
      expect(p.ellipse!.area).toBeCloseTo(Math.sin(Math.PI*t)**2,12);
    }
    const partial=study("i u");
    expect(partial.pose(0).ellipse!.area).toBe(0);
    expect(partial.pose(1).ellipse!.area).toBe(0);
    expect(partial.pose(0).focus).toBeLessThan(1);
    expect(partial.pose(1).focus).toBeGreaterThan(0);
    expect(aspectCoordinate(0,0)).toBeUndefined();
    for(const s of [0,.1,.35,.5,.74,.9,1]) {
      const e=ellipseAt(s);
      expect(aspectCoordinate(e.ax,e.ay)).toBeCloseTo(s,12);
      expect(encode(ellipseAt(s,0))).toEqual({re:0,im:0});
    }
  });
});

describe("A Fourier representation in normalized time",()=>{
  it("synthesizes the entire AUM field from two components without letters",()=>{
    let error=0;
    for(let i=0;i<=4096;i++) {
      const t=i/4096;
      const actual=synthesize(turningPair,t),expected=encode(fullSweep(t));
      const {area,v}=decode(actual);
      error=Math.max(error,Math.hypot(actual.re-expected.re,actual.im-expected.im),
        Math.abs(area-Math.sin(Math.PI*t)),i && i<4096 ? Math.abs(v!-(1-t)) : 0);
      if(i===0 || i===4096) expect(v).toBeNull();
    }
    expect(error).toBeLessThan(1e-12);
  });
  it("recovers area and position with phase and detects phase loss",()=>{
    const ref=analyzeField(fullSweep);
    expect(ref.significant).toBe(2);
    expect(ref.spectrum[0].re).toBeCloseTo(.5,13);
    expect(ref.spectrum[1].re).toBeCloseTo(-.5,13);
    expect(ref.reconstruct(2).rms).toBeLessThan(1e-13);
    expect(ref.reconstruct(2,false).rms).toBeGreaterThan(.9);
    for(const word of ["ॐ","aim","śrīṃ","a u m u a","aum namaḥ śivāya","m","a ā u ū m"]) {
      const score=study(word);
      const a=analyzeField(t=>score.pose(t).ellipse!);
      const {restored,rms}=a.reconstruct();
      expect(rms).toBeLessThan(1e-12);
      const power=restored.reduce((n,z)=>n+z.re**2+z.im**2,0)/restored.length;
      expect(a.ranked.reduce((n,k)=>n+k.amplitude**2,0)).toBeCloseTo(power,12);
      for(const i of [1,57,128,223,249]) {
        const e=score.pose(i/restored.length).ellipse!,q=decode(restored[i]);
        expect(q.area).toBeCloseTo(e.area,12);
        expect(q.v).toBeCloseTo(e.v,9);
      }
    }
    expect(()=>fourier([])).toThrow();
    expect(()=>inverseFourier([{re:1,im:0}])).toThrow();
  });
});
