import { describe, expect, it } from "vitest";
import { position, TAU } from "../math/curve";
import { bodyAt, descending, ellipseAt, flipAxis, isAxis, verticality, verticalityAt, type BodyAxis } from "../math/ellipse";
import { SOUNDS } from "../math/normalized";
import { getTarget } from "../phonetics/registry";
import { spell } from "../phonetics/scripts";
import { fitAxisSeed } from "./axis-fit";
import { defaultDesign, patterns, stop, type Design } from "./model";
import { newRun, observationStats, readRun, suggestedAxis } from "./observations";
import { perform, remix } from "./score";
import { shapeCSV } from "./shape-csv";
import { inventory } from "./sounds";
import { blank, merge, readNotebook } from "./storage";
import { capture, replay } from "./takes";
import { program, render } from "./tone";

const draft=(text="ॐ",axis:BodyAxis=descending):Design=>({...defaultDesign(),source:"text",personal:false,text,axis});
const shape=(word="ॐ",axis:BodyAxis=descending)=>perform(draft(word,axis));
const up=flipAxis(descending);

describe("A–U–M as one continuous sweep",()=>{
  it("passes tall, circular and wide landmarks between two zero-area limits",()=>{
    const score=shape();
    const [start,a,u,m,end]=score.parsed.timed.map(p=>score.pose(p.t));
    expect([start.ellipse!.area,start.E,start.wave]).toEqual([0,0,0]);
    expect(a.ay/a.ax).toBeGreaterThan(6);
    expect(u.ax).toBe(u.ay);
    expect(m.ax/m.ay).toBeGreaterThan(6);
    expect([end.ellipse!.area,end.E,Math.abs(end.wave)]).toEqual([0,0,0]);
    for (const f of [a,u,m]) {
      expect(f.E).toBeGreaterThan(0);
      const points=Array.from({length:128},(_,i)=>position(f,TAU*i/128));
      expect(position(f,0).x).toBe(0);
      expect(position(f,0).y).toBe(f.ay);
      expect(position(f,Math.PI/2).x).toBe(f.ax);
      expect(new Set(points.map(p=>[p.x.toFixed(8),p.y.toFixed(8)].join(","))).size).toBe(128);
      for (const {x,y} of points) expect((x/f.ax)**2+(y/f.ay)**2).toBeCloseTo(1,12);
      expect(position(f,TAU).x).toBeCloseTo(position(f,0).x,12);
      expect(position(f,TAU).y).toBeCloseTo(position(f,0).y,12);
    }
  });
  it("changes continuously without reversals, jumps or secondary loops",()=>{
    const score=shape();
    let last=score.pose(0),worst=0,backward=0;
    for(let j=1;j<=10000;j++) {
      const p=score.pose(j/10000);
      worst=Math.max(worst,Math.abs(p.ax-last.ax),Math.abs(p.ay-last.ay));
      backward=Math.max(backward,last.ax-p.ax,p.ay-last.ay,p.focus-last.focus);
      last=p;
    }
    expect(worst).toBeLessThan(.0005);
    expect(backward).toBeLessThan(1e-12);
    expect(score.pose(.000001).E).toBeGreaterThan(0);
    expect(score.pose(.999999).E).toBeGreaterThan(0);
    const edge=Number(((2*Math.asin(Math.sqrt(.025)))/Math.PI).toFixed(6));
    expect(score.parsed.timed.map(p=>Number(p.t.toFixed(6)))).toEqual([0,edge,.5,Number((1-edge).toFixed(6)),1]);
    expect(score.heat.reduce((a,b)=>a+b)).toBeCloseTo(1,12);
  });
  it("makes the underlying guide silent when the aperture is zero, including its room tail",()=>{
    const score=shape(),d=draft();
    const sound={...d.sound,seconds:4,drone:1,space:1,range:0};
    const control=program(score,sound);
    const wave=render(control);
    expect(wave[0]).toBe(0);
    expect(wave.at(-1)).toBe(0);
    // No inserted silent buffers on either side of the existing click taper.
    for(const f of [.002,.025,.25,.5,.75,.975,.998]) {
      const n=Math.floor(f*wave.length);
      expect(wave.slice(n-120,n+120).some(n=>Math.abs(n)>.0001)).toBe(true);
    }
    expect(control.frames.every(f=>f.frequency===sound.root)).toBe(true);
  });
  it("exports the same limits and all sound pins even away from the regular time grid",()=>{
    const read=(s:ReturnType<typeof shape>)=>shapeCSV(s,10).trim().split("\r\n").map(row=>row.split(","));
    const rows=read(shape());
    expect(rows[1].slice(2)).toEqual(rows.at(-1)?.slice(2));
    expect(rows[1].slice(2,8)).toEqual(["","","No area","","",""]);
    expect(rows.filter(r=>r[4]==="No area")).toHaveLength(2);
    expect(rows.filter(r=>r[4]==="No area").every(r=>r[9]==="0" && r[11]==="")).toBe(true);
    const circle=rows.find(r=>r[2]==="u")!;
    expect(circle[6]).toBe(circle[7]);
    expect(circle.slice(11,13)).toEqual(["0.5",""]);
    const body=perform({...draft(),source:"body",stops:[stop(.23,.2),stop(.71,.9)]});
    const pins=read(body).slice(1).filter(r=>r[12]!=="");
    expect(pins.map(r=>[r[0],r[12]])).toEqual([["0.23","0.2"],["0.71","0.9"]]);
    expect(rows.every(r=>r.length===rows[0].length)).toBe(true);
  });
  it("accepts the contemplative spellings, keeping explicitly phonetic readings separate",()=>{
    const ids=(value:string)=>shape(value).parsed.timed.slice(1,-1).map(p=>p.id);
    for(const text of ["AUM","Om","ohm","ॐ","a u m","ओम्","ओं","oṃ"]) expect(ids(text)).toEqual(["a","u","ma"]);
    expect(ids("/om/")).toEqual(["o","ma"]);
    expect(ids("Om namaḥ").slice(0,3)).toEqual(["a","u","ma"]);
    expect(ids("ॐ नमः").slice(0,3)).toEqual(["a","u","ma"]);
    expect(ids("aum namaḥ").slice(0,3)).toEqual(["a","u","ma"]);
    expect(ids("som")).toEqual(["sa","o","ma"]);
  });
});

describe("Geometry as a testable body hypothesis",()=>{
  it("uses the same rule for every sound, even inside a long phrase",()=>{
    const score=shape(SOUNDS.map(p=>spell([p.id])).join(" "));
    for(const point of score.parsed.timed.slice(1,-1)) {
      const f=score.pose(point.t),raw=getTarget(point.id);
      expect(f.focus).toBeCloseTo(bodyAt(verticality(raw),descending),12);
      const radius=raw.p>=.99 || raw.nasal>=.5 ? 1 : Math.max(.35,Math.min(1,.35+.55*raw.p+.10*raw.ghosa));
      const model=ellipseAt(verticality(raw),radius);
      expect(f.ellipse!.v).toBeCloseTo(model.v,11);
      expect(f.ellipse!.area).toBeCloseTo(model.area,11);
      expect(f.ax**2+f.ay**2).toBeCloseTo(radius*radius,12);
      expect(point.focus).toBeCloseTo(f.focus,12);
    }
    expect(score.parsed.timed.length).toBe(62);
    const ending=(word:string)=>{const s=shape(word);return s.pose(s.parsed.timed.at(-2)!.t).ellipse!.v;};
    expect(ending("aim")).toBeCloseTo(ending("ॐ"),12);
    // Pure orthogonal Sanskrit ordering across vowels, semivowels (oṣṭha→tālu→breath), and stop voicing/aspiration
    const h=(id:string)=>Number(bodyAt(verticality(getTarget(id)),up).toFixed(4));
    expect([h("a"),h("o"),h("u"),h("e"),h("i"),h("ma")]).toEqual([.025,.25,.5,.7001,.85,.975]);
    expect(h("va")).toBeLessThan(h("la"));
    expect(h("la")).toBeLessThan(h("ra"));
    expect(h("ra")).toBeLessThan(h("ya"));
    expect(h("ya")).toBeLessThan(h("ha"));
    expect(h("ba")).toBeLessThan(h("pa"));
    expect(h("ga")).toBeLessThan(h("ka"));
    expect(h("pa")).toBeLessThan(h("pha"));
  });
  it("can reverse or restrict the body axis without altering the curve or pitch",()=>{
    const base=shape("śrīṃ"), axis={vertical:.22,horizontal:.68};
    const other=shape("śrīṃ",axis);
    for(let i=0;i<=80;i++) {
      const a=base.pose(i/80), b=other.pose(i/80);
      expect(a.ellipse).toEqual(b.ellipse);
      expect(a.pitch).toBe(b.pitch);
      expect(verticalityAt(b.focus,axis)).toBeCloseTo(a.ellipse!.v,12);
      expect(b.focus+bodyAt(a.ellipse!.v,flipAxis(axis))).toBeCloseTo(.9,12);
    }
    expect(isAxis({vertical:.5,horizontal:.5})).toBe(false);
  });
  it("reconstructs A–U–M on either axis while reporting equal fits and unattainable targets",()=>{
    const edge=Number(((2*Math.asin(Math.sqrt(.025)))/Math.PI).toFixed(5));
    for(const axis of [up,descending,{vertical:.41,horizontal:.89}]) {
      const stops=remix(shape("ॐ",axis));
      expect(stops.map(s=>Number(s.at.toFixed(5)))).toEqual([edge,.5,Number((1-edge).toFixed(5))]);
      const result=fitAxisSeed(stops,axis);
      expect(result.winner.word).toBe("ॐ");
      expect(result.winner.gap).toBeLessThan(1e-12);
      expect(result.ties.length).toBeGreaterThan(1);
      const body=perform({...draft("ॐ",axis),source:"body",stops});
      expect(body.parsed.timed.slice(1,-1).map(x=>x.id)).toEqual(["a","u","ma"]);
      expect(body.meanDistance).toBeLessThan(1e-12);
    }
    expect(fitAxisSeed([stop(.5,1)],descending).winner.gap).toBeCloseTo(.025);
    expect(fitAxisSeed([stop(.2,.11),stop(.5,.4),stop(.8,.99)],descending).winner.gap).toBeGreaterThan(.1);
  });
  it("chooses a true chantable nearest neighbor for every free point with zero bare stops",()=>{
    const axis={vertical:.25,horizontal:.8},set=inventory(false,axis);
    // Every Body → Mantra candidate is either a vowel/syllable or a sustained nasal hum (never a bare stop)
    expect(set.every(s=>s.gestures[s.peak].p===1 || s.gestures[s.peak].nasal>0)).toBe(true);
    const fullSet=inventory(false,up);
    for(let i=0;i<=20;i++) {
      const y=i/20;
      const best=Math.min(...fullSet.map(s=>Math.abs(s.y-y)));
      expect(best).toBeLessThanOrEqual(.115);
    }
    const stops=Array.from({length:7},(_,i)=>stop((i+1)/8,i/6));
    const d={...draft("a",axis),source:"body" as const,stops};
    const score=perform(d);
    for(const step of score.steps) {
      const distance=(y:number)=>Math.abs(step.target!.y-y);
      expect(distance(step.estimate.y)).toBeCloseTo(Math.min(...set.map(s=>distance(s.y))),12);
      expect(score.pose(step.at).focus).toBeCloseTo(step.estimate.y,12);
    }
    for(const path of [stops,...patterns.map(p=>p.stops),[stop(.5,.81,"Tight",.2,.75)]]) {
      const d1={...d,stops:structuredClone(path)};
      const p=perform(d1);
      const data=readNotebook(JSON.stringify({...blank(),pieces:[capture(d1,p,"Shape")]}));
      expect(replay(data.pieces[0]).heat).toEqual(p.heat);
    }
  });
});

describe("Reports stay separate from predictions",()=>{
  it("keeps requested, predicted and felt positions distinct for every fitted alternative",()=>{
    const requested=[.93,.48,.04];
    const fitted=fitAxisSeed(requested.map((y,i)=>stop((i+1)/4,y)),descending);
    for (const option of fitted.ties) {
      const score=shape(option.word);
      const run=newRun(score,requested);
      expect(run.points.map(p=>p.id)).toEqual(option.parts.map(p=>p.id));
      expect(run.points.map(p=>p.target)).toEqual(requested);
      run.points.forEach((p,i)=>p.felt=requested[i]);
      const stats=observationStats([readRun(run)]);
      expect(stats.goal).toBe(0);
      expect(stats.current).toBeGreaterThan(0);
    }
    expect(()=>newRun(shape(),[.3])).toThrow();
    expect(shape().steps[0].syllable.plain).toBe("ah–oo–m");
  });
  it("records all single sounds without substituting their written names",()=>{
    for(const {id} of SOUNDS) {
      const score=shape(spell([id]));
      const run=newRun(score);
      run.points[0].felt="none";
      expect(readRun(run).points.map(p=>p.id)).toEqual([id]);
    }
  });
  it("compares a restricted map to a constant guess on that same range",()=>{
    const axis={vertical:.6,horizontal:.2};
    const run=newRun(shape("aim",axis));
    for(const p of run.points) p.felt=.4;
    const stats=observationStats([run]);
    expect(stats.middle).toBeCloseTo(0,12);
    expect(stats.current).toBeGreaterThan(.1);
    expect(stats).not.toHaveProperty("reverse");
  });
  it("fits only A and M, so a surprising U cannot pull its own prediction",()=>{
    const run=newRun(shape());
    run.points[0].felt=.23;
    run.points[2].felt=.71;
    const proposal=suggestedAxis(run)!;
    run.points[1].felt=.93;
    expect(suggestedAxis(run)).toEqual(proposal);
    expect(bodyAt(.5,proposal)).toBeCloseTo(.47,12);
    expect(bodyAt(run.points[0].v,proposal)).toBeCloseTo(.23,12);
    expect(bodyAt(run.points[2].v,proposal)).toBeCloseTo(.71,12);
    expect(readRun(run)).toEqual(run);
    const book={...blank(),runs:[run]};
    expect(merge(book,book).runs).toHaveLength(1);
    expect(()=>readRun({...run,points:run.points.reverse()})).toThrow();
  });
  it("separates no sensation, skipped, the root and the requested positions",()=>{
    const run=newRun(shape());
    run.points[0].felt="none";
    expect(observationStats([run])).toMatchObject({count:0,none:1,skipped:2,current:null});
    run.points[2].felt=0;
    run.points[2].target=.35;
    const result=observationStats([run]);
    expect(result.count).toBe(1);
    expect(result.current).toBeCloseTo(.025);
    expect(result).not.toHaveProperty("reverse");
    expect(result.goal).toBeCloseTo(.35);
    expect(result.middle).toBe(.5);
    expect(suggestedAxis(run)).toBeUndefined();
  });
});
