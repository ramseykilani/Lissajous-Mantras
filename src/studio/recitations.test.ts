import {describe,expect,it} from "vitest";
import {fullAxis, initialAxis, verticality} from "../math/ellipse";
import {parseMantra} from "../phonetics/parse";
import {getTarget} from "../phonetics/registry";
import {japaneseMu,proxyText,sanskrit,sanskritMani,tibetan,tibetanMani} from "../phonetics/recitations";
import {nameAt} from "./centers";
import {defaultDesign,restOf} from "./model";
import {newRun,readRun} from "./observations";
import {perform} from "./score";
import {repeatPhrase} from "./sequence";
import {validateDesign} from "./storage";

const draft=(text:string)=>({...defaultDesign(),axis:initialAxis(new URLSearchParams()),source:"text" as const,text});
const score=(text:string)=>perform(draft(text));
const ids=(text:string)=>score(text).parsed.timed.slice(1,-1).map(t=>t.id);
const heights=(text:string)=>{
  const q=score(text);
  return q.steps.map(step=>Number(q.pose(step.at).focus.toFixed(6)));
};

describe("A single scale and different spoken readings",()=>{
  it("keeps the full AUM exercise without remapping every phrase to its extrema",()=>{
    const aum=score("AUM");
    expect(aum.parsed.axis).toEqual(fullAxis);
    const marks=aum.parsed.timed.slice(1,-1).map(p=>aum.pose(p.t));
    expect(marks.map(p=>nameAt("chakras",p.focus))).toEqual(["Root","Heart","Crown"]);
    expect([aum.pose(0).focus,aum.pose(1).focus]).toEqual([0,1]);
    expect(marks.map(p=>Number(p.focus.toFixed(5)))).toEqual([.025,.5,.975]);
    expect(heights("u")).toEqual([.5]);
    expect(heights("/om/")).toEqual([.25]);
    expect(heights("मा")).toEqual([.025]);
    expect(heights("i")).toEqual([.125]);
    // An explicitly saved smaller range is still honored.
    expect(perform({...draft("u"),axis:{vertical:.16,horizontal:.92}}).pose(.5).focus).toBeCloseTo(.54);
  });

  it("uses the unified A–U–M opening, retroflex ṇ, two short a sounds and a long ū in the Sanskrit title",()=>{
    const sequence=["a","u","ma","ma","a","nna","i","pa","a","da","ma","e","ha","uu","anusvara"];
    for(const text of ["Om Mani Padme Hum","Oṃ maṇi padme hūṃ","ॐ मणि पद्मे हूं","ॐ मणि पद्मे हूँ","ओं मणि पद्मे हूं",sanskritMani]) {
      const q=score(text);
      expect(q.parsed.unknown).toEqual([]);
      expect(q.parsed.label).toBe(sanskritMani);
      expect(ids(text)).toEqual(sequence);
      expect(q.steps.map(s=>s.syllable.iast)).toEqual(["oṃ","ma","ṇi","pad","me","hūṃ"]);
      expect(q.steps[3].syllable.ids).toEqual(["pa","a","da"]);
      expect(heights(text).map(x=>Number(x.toFixed(4)))).toEqual([.5,.025,.125,.025,.0625,.5]);
    }
    expect(ids("ॐ")).toEqual(["a","u","ma"]);
    expect(ids("ॐ नमः शिवाय").slice(0,3)).toEqual(["a","u","ma"]);
    expect(ids("om namaḥ śivāya")).toEqual(ids("ओं नमः शिवाय"));
  });

  it("takes Tibetan pe directly into mé, with forward n and a velar finish",()=>{
    const sequence=["o","ma","ma","a","na","i","pa","e","ma","e","ha","u","nga"];
    for(const text of ["Om Mani Peme Hung","om mani pemé hung",tibetanMani,"ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྃ།"]) {
      const q=score(text);
      expect(q.parsed.label).toBe(tibetanMani);
      expect(q.parsed.unknown).toEqual([]);
      expect(q.steps.map(s=>s.syllable.iast)).toEqual(["om","ma","ni","pe","mé","hung"]);
      expect(ids(text)).toEqual(sequence);
      expect(heights(text).map(x=>Number(x.toFixed(4)))).toEqual([.25,.025,.125,.0625,.0625,.5]);
    }
    expect(ids("Om Mani Peme Hung")).not.toEqual(ids("Om Mani Padme Hum"));
  });

  it("derives all landmarks from phonetic features without word-specific heights or holds",()=>{
    for(const reading of [sanskrit,tibetan]){
      const q=score(reading.label);
      expect(ids(reading.label)).toEqual(ids(proxyText(reading)));
      for(const p of q.parsed.timed.slice(1,-1)) {
        expect(q.pose(p.t).ellipse!.v).toBeCloseTo(verticality(p.target),12);
      }
      expect(q.steps.every(s=>s.start<=s.at && s.at<=s.end)).toBe(true);
      for(let i=1;i<500;i++) expect(q.pose(i/500).ellipse!.area).toBeGreaterThan(0);
    }
  });

  it("distinguishes compressed, unrounded and rounded readings without reassigning the Sanskrit category",()=>{
    for(const text of ["Mu","む","ム","無","[mɯᵝ]"]){
      const q=score(text);
      expect(q.parsed.label).toBe(japaneseMu);
      expect(q.parsed.ipa).toBe("mɯᵝ");
      expect(ids(text)).toEqual(["ma","u"]);
      expect(q.steps[0].syllable.word).toBe("[mɯᵝ]");
      expect(q.parsed.timed[2].articulation).toContain("compress");
      expect(heights(text)).toEqual([.5625]);
      expect(q.heat).not.toEqual(score("मु").heat);
    }
    for(const text of ["[mɯ]","/mɯ/"]) expect(heights(text)).toEqual([.625]);
    expect(heights("मु")).toEqual([.5]);
    expect(score("मु").parsed.ipa).toBe("mu");
    expect(score("/mu/").parsed.label).toBe("मु");
    expect(ids("mū")).toEqual(["ma","uu"]);
    expect(parseMantra("मु").timed[2].articulation).toBeUndefined();
  });

  it("keeps distinct reports parseable without changing their recorded heights",()=>{
    for(const text of [japaneseMu,sanskritMani,tibetanMani]){
      const run=newRun(score(text));
      run.points[0].felt=.4;
      expect(readRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
    }
  });
});

describe("Pacing belongs to the saved practice",()=>{
  it("keeps explicit zero or fractional silence, defaults old designs to one second, and rejects bad values",()=>{
    const design=draft("ॐ");
    delete design.sound.rest;
    expect(restOf(validateDesign(design).sound)).toBe(1);
    for(const rest of [0,.75,12]){
      design.sound.rest=rest;
      expect(repeatPhrase(validateDesign(design).sound).rest).toBe(rest);
    }
    for(const rest of [-.1,Infinity,NaN,13]){
      design.sound.rest=rest;
      expect(()=>validateDesign(design)).toThrow();
    }
  });
});
