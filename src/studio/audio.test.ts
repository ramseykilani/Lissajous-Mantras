import { describe, expect, it } from "vitest";
import { defaultDesign } from "./model";
import { perform } from "./score";
import { program, render, SAMPLE_RATE, wav } from "./tone";
import { exampleHum, measure, scan, transcribe } from "./listen";
import { durationOf, locate, loop, schedule } from "./sequence";

function wave(hz:number, rate=48000, harmonics=.15) {
  return Float32Array.from({length:rate},(_,i)=>{
    const t = 2*Math.PI*i*hz/rate;
    return .1*(Math.sin(t)+harmonics*Math.sin(t*2))+.03;
  });
}

describe("acoustic input", () => {
  it("finds known pitches across sample rates and ignores DC offset", () => {
    for (const hz of [70,110,130.81,220,413,575]) for (const rate of [22050,24000,44100,48000]) {
      const reading = measure(wave(hz,rate),rate);
      expect(Math.abs(reading.hz/hz-1),hz+" @ "+rate).toBeLessThan(.004);
      expect(reading.clarity).toBeGreaterThan(.95);
      expect(reading.spectrum.some(x=>x>.008)).toBe(true);
    }
  });
  it("tracks brightness and treats silence and noise as unvoiced", () => {
    const dark = measure(wave(220,48000,0),48000);
    const bright = measure(wave(220,48000,.9),48000);
    expect(bright.brightness).toBeGreaterThan(dark.brightness+70);
    expect(measure(new Float32Array(4096),48000).hz).toBe(0);
    expect(measure(Float32Array.from({length:4096},(_,i)=>.32*Math.sin(i*i*1.291)),48000).hz).toBe(0);
    expect(transcribe([])).toBeNull();
    expect(transcribe(scan(new Float32Array(44100),44100))).toBeNull();
  });
  it("turns a held note into one seed, and a rise and fall into a bounded path", () => {
    const flat = transcribe(scan(wave(220),48000))!;
    expect(flat.stops).toHaveLength(1);
    expect(flat.root).toBe(220);
    const arc = transcribe(exampleHum())!;
    expect(arc.stops.length).toBeGreaterThan(2);
    expect(arc.stops.length).toBeLessThanOrEqual(7);
    expect(Math.max(...arc.stops.map(k=>k.y))).toBeGreaterThan(.82);
    expect(arc.stops.at(-1)!.y).toBeLessThan(.26);
    const score = perform({...defaultDesign(),stops:arc.stops});
    expect(score.meanDistance).toBeLessThan(.08);
  });
});

describe("guide signal", () => {
  it("synthesizes repeatable finite samples, silence bookends and a measurable melody", () => {
    const d=defaultDesign(), score=perform(d);
    const p = program(score,{...d.sound,seconds:4});
    const data=render(p);
    const copy=render(p);
    expect(data.length).toBe(4*SAMPLE_RATE);
    expect(data.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<1&&v===copy[i])).toBe(true);
    expect(Math.abs(data[0])+Math.abs(data.at(-1)!)).toBe(0);
    const heard = scan(data,SAMPLE_RATE).filter(p=>p.hz>0);
    expect(heard.length).toBeGreaterThan(30);
    for (const step of score.steps) {
      const t = step.at*4;
      const pitch = measure(data,SAMPLE_RATE,t,Math.round(t*SAMPLE_RATE)-1024).hz;
      expect(Math.abs(pitch/score.pose(step.at).pitch-1),step.syllable.word).toBeLessThan(.08);
    }
  });
  it("silences above-Nyquist harmonics at the highest register",()=>{
    const design=defaultDesign();
    design.sound.root=330;
    design.sound.range=18;
    design.stops[2].y=1;
    const {frames}=program(perform(design),design.sound);
    const high=frames.filter(f=>f.frequency*24>SAMPLE_RATE/2);
    expect(high.length).toBeGreaterThan(0);
    expect(high.every(f=>f.partials[23]===0)).toBe(true);
  });
  it("encodes signed little-endian mono WAV with explicit silent intervals", () => {
    const samples = Float32Array.of(-.5,.3,0);
    const bytes = new DataView(wav(samples,3,1));
    expect(bytes.getUint32(24,true)).toBe(SAMPLE_RATE);
    expect(bytes.byteLength).toBe(44+2*(9+2*SAMPLE_RATE));
    expect(bytes.getInt16(44,true)).toBeLessThan(0);
    expect(bytes.getInt16(50,true)).toBe(0);
    expect(bytes.getInt16(50+SAMPLE_RATE*2,true)).toBe(bytes.getInt16(44,true));
  });
});

describe("visual clock and audio schedule", () => {
  const s = {...loop,lead:3,rounds:3,rest:2};
  it("agrees at the countdown, voiced, rest and completion boundaries", () => {
    expect(durationOf(s,4)).toBe(19);
    expect(locate(s,4,2.5).segment).toBe("prepare");
    expect(locate(s,4,3).t).toBe(0);
    expect(locate(s,4,7).segment).toBe("rest");
    expect(locate(s,4,10)).toEqual({segment:"sound",round:2,left:3,t:.25});
    expect(locate(s,4,19).segment).toBe("done");
    expect(schedule(s,4,8)).toEqual([{wait:1,offset:0,repeat:false},{wait:7,offset:0,repeat:false}]);
    expect(schedule(s,4,10)[0].offset).toBe(1);
    expect(schedule(s,4,19)).toHaveLength(0);
  });
  it("anchors a solo loop to the selected interval", () => {
    const solo = {...loop,rest:0,from:.25,to:.5};
    expect(locate(solo,8,3).t).toBe(.375);
    expect(schedule(solo,8,3)).toEqual([{wait:0,offset:1,repeat:true}]);
  });
  it("leaves a second after the complete phrase, including when resuming a gap",()=>{
    for(const pass of [0,1,100,5000]) {
      const now=pass*11;
      expect(locate(loop,10,now+9.99).segment).toBe("sound");
      expect(locate(loop,10,now+10)).toMatchObject({t:1,segment:"rest",left:1});
      expect(schedule(loop,10,now+10.25)).toEqual([{wait:.75,offset:0,repeat:true}]);
      expect(locate(loop,10,now+11)).toMatchObject({t:0,segment:"sound",round:pass+2});
    }
  });
  it("puts a chosen gap only after the selected interval",()=>{
    const solo={...loop,from:.25,to:.5,rest:.5};
    expect(locate(solo,8,2.25)).toMatchObject({segment:"rest",t:.5,left:.25});
    expect(locate(solo,8,2.5)).toMatchObject({segment:"sound",t:.25});
    expect(schedule(solo,8,2.75)).toEqual([{wait:0,offset:.25,repeat:true}]);
  });
});
