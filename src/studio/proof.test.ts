import { describe, expect, it } from "vitest";
import { DEFAULT_VIEW_ROTATION, position, trackFor } from "../math/curve";
import { synthesizeMantraFromKnots } from "../math/somatic";
import { parseMantra } from "../phonetics/parse";
import { echoSample, summarizeEcho } from "./echo";
import { defaultView, project } from "./geometry";
import { match, solve, transition } from "./inverse";
import { exampleHum } from "./listen";
import { defaultDesign, patterns, stop } from "./model";
import { reference } from "./reference";
import { perform } from "./score";
import { inventory, learn } from "./sounds";

describe("complete phrase search",()=>{
  it("matches every forced option when enumerating all 705,600 two-sound paths",()=>{
    const tuning={phase:.3,aspiration:-.55,openness:.5,connection:1};
    const stops=[stop(.3,.92,"Tight",.03),stop(.375,.042,"Heavy",.85)];
    const predict=learn([]);
    const [first,second]=stops.map(k=>inventory().map(s=>match(k,s,predict,tuning)));
    const a=first.map(()=>Infinity),b=second.map(()=>Infinity);
    for (const [i,left] of first.entries()) for (const [j,right] of second.entries()) {
      const total=left.local+right.local+transition(left,right,stops[0],stops[1],1);
      a[i]=Math.min(a[i],total);
      b[j]=Math.min(b[j],total);
    }
    const plan=solve(stops,tuning,predict);
    expect(plan.cost).toBeCloseTo(Math.min(...a),10);
    for (const [i,values] of [a,b].entries()) {
      const ranks=new Map(plan.options[i].map(o=>[o.sound.word,o.total]));
      expect(ranks.size).toBe(840);
      expect(values.every((value,j)=>Math.abs(value-ranks.get(first[j].sound.word)!)<1e-9)).toBe(true);
    }
  });
  it("includes both neighboring costs for every pinned position in a seven-step path",()=>{
    const d=defaultDesign();
    const stops=patterns[4].stops;
    const predict=learn([]);
    const plan=solve(stops,d.tuning,predict);
    for (const [i,row] of plan.options.entries()) {
      const option=row[100+i*80];
      const forced=solve(stops.map((s,j)=>i===j ? {...s,pin:option.sound.word}:s),d.tuning,predict);
      expect(forced.cost).toBeCloseTo(option.total,9);
    }
  });
});

describe("time and geometry",()=>{
  it("keeps native Classic trajectory and spellings intact for all comparison modes",()=>{
    const d=defaultDesign();
    for (const pattern of patterns) {
      d.stops=pattern.stops;
      const raw=d.stops.length<=3 ? d.stops : [d.stops[0],d.stops[Math.floor(d.stops.length/2)],d.stops.at(-1)!];
      const classic=synthesizeMantraFromKnots(raw,d.tuning).parsed;
      const a=reference(d);
      expect(a.parsed).toEqual(classic);
      for (const t of [0,.12,.28,.5,.76,.94,1]) {
        const {focus,phi,theta,E}=trackFor(classic)(t);
        expect(a.pose(t)).toMatchObject({focus,phi,theta,E});
      }
    }
    d.source="text";
    d.text="ॐ नमः शिवाय";
    const original=trackFor(parseMantra(d.text))(.52);
    expect(reference(d).pose(.52).focus).toBe(original.focus);
    expect(perform(d).pose(.52).wave).toBe(position(original).wave);
  });
  it("respects active syllable boundaries during solos, and displays the true orbit at 45°",()=>{
    const d=defaultDesign();
    for (const pattern of patterns) {
      const score=perform({...d,stops:pattern.stops});
      const timed=score.parsed.timed;
      expect(timed.every((p,i)=>i===0 || p.t>timed[i-1].t)).toBe(true);
      score.steps.forEach((s,i)=>{
        for (const t of [s.start+1e-6,s.at,s.end-1e-6]) {
          const f=score.pose(t);
          expect(f.index).toBe(i);
          const p=project(f,f.theta,{...defaultView,lens:"orbit"});
          const native=position(f,f.theta,DEFAULT_VIEW_ROTATION);
          expect(p.x).toBeCloseTo(native.x);
          expect(p.y).toBeCloseTo(native.y);
        }
      });
    }
  });
  it("rotates time into three dimensions without changing the underlying wave",()=>{
    const score=perform(defaultDesign());
    const f=score.pose(.2);
    const p1=project(f,f.theta,{...defaultView,lens:"space"});
    const p2=project(f,f.theta,{...defaultView,lens:"space",yaw:-.64});
    expect(Math.abs(p1.x-p2.x)).toBeGreaterThan(.1);
    expect(f.wave).toBe(position(f).wave);
  });
});

describe("pitch echo",()=>{
  it("separates register choice from contour and rejects unreliable frames",()=>{
    const score=perform(defaultDesign());
    const reading={...exampleHum()[40],clarity:.99,rms:.2};
    const samples=Array.from({length:25},(_,i)=>{
      const t=.18+i*.025;
      return echoSample(score,t,{...reading,hz:2*score.pose(t).pitch})!;
    });
    expect(summarizeEcho(samples)).toEqual({offset:12,difference:0});
    expect(summarizeEcho(samples.map((s,i)=>({...s,delta:s.delta+2*(i%3-1)})))!.difference).toBe(2);
    expect(summarizeEcho(samples.slice(0,4))).toBeUndefined();
    expect(echoSample(score,.5,{...reading,clarity:.4})).toBeUndefined();
    expect(echoSample(score,.5,{...reading,hz:0})).toBeUndefined();
    expect(echoSample(score,0,reading)).toBeUndefined();
  });
});
