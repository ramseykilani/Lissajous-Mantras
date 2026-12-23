import { describe, expect, it } from "vitest";
import { trackFor } from "../math/curve.js";
import { comparisons, endingTime, explainPair, reading, readPair } from "./comparisons.js";
import { parseMantra } from "./parse.js";

const word = (id:string) => parseMantra(reading(id)!.model);
const target = (id:string) => trackFor(word(id))(endingTime(word(id)));

describe("Om & Amen", () => {
  it("transcribes every example without unknowns or the default fallback", () => {
    const phonemes = [
      "a u m","o m","o ṃ","ai ṃ","ai m","h ū ṃ","ɑː m ɛ n","a m e n","ʔ aː m iː n","a ɯᵝ ɴ","ʃ a l o m","s a l aː m",
    ];
    expect(new Set(comparisons.map(w=>w.id)).size).toBe(phonemes.length);
    comparisons.forEach((w,i) => {
      const score = word(w.id);
      expect(score.label).toBe(w.model);
      expect(score.unknown).toEqual([]);
      expect(score.timed.slice(1,-1).map(p=>p.iast).join(" ")).toBe(phonemes[i]);
      expect(score.ipa).not.toMatch(/\?/);
      expect(target(w.id).active).toBe(score.timed.at(-2));
    });
  });

  it("keeps the typed and seed spellings distinct and preserves Classic's map", () => {
    expect(parseMantra("aim").label).toBe(reading("aim")!.model);
    expect(parseMantra("aiṃ").label).toBe(reading("ai-nasal")!.model);
    expect(parseMantra("om").label).toBe(reading("om")!.model);
    expect(parseMantra("aum").label).toBe(reading("aum")!.model);
    expect(word("aum").timed.slice(1,-1).map(pt=>trackFor(word("aum"))(pt.t).focus)).toEqual([.55,.125,.12]);
    expect(target("aim").focus).toBe(.12);
    expect(target("ai-nasal").focus).toBe(.93);
    expect(target("aim").active.target).toEqual(target("aum").active.target);
    // Nasal mark has a small phase adjustment. Its orbit is close, not identical.
    const m = target("aim"), nasal = target("ai-nasal");
    expect([m.s,m.p,m.nasal,m.beats]).toEqual([nasal.s,nasal.p,nasal.nasal,nasal.beats]);
    expect(nasal.phi-m.phi).toBeCloseTo(.12);
    expect(m.ax).toBeCloseTo(nasal.ax,2);
    expect(m.ay).toBeCloseTo(nasal.ay,2);
  });

  it("aligns endpoints independently and explains the shared vowel", () => {
    expect(endingTime(word("aum"))).not.toBe(endingTime(word("amen")));
    expect(target("amen").active.id).toBe("na");
    expect(target("shalom").active.id).toBe("ma");
    expect(explainPair(readPair("ai-nasal,aim")!)).toContain("Same vowel");
    expect(explainPair(readPair("aum,aim")!)).toContain("Both finish on m");
    expect(explainPair(readPair("aum,aim")!,true)).toContain("heights can differ");
    expect(explainPair(readPair("aum,amen")!)).toContain("between the vowels");
  });

  it("separates the Sanskrit spelling of a closing hum from the movement",()=>{
    const compare=(pair:string)=>explainPair(readPair(pair)!,true,false,true);
    for(const pair of ["aum,aim","ai-nasal,aum"]) {
      expect(compare(pair)).toContain("same [m] hum");
      expect(compare(pair)).toContain("different heights and timings");
    }
    for(const pair of ["om,om-nasal","ai-nasal,aim"]) expect(compare(pair)).toContain("same motion throughout");
    expect(compare("om-nasal,amen")).toContain("between the vowels");
    expect(compare("aum,om")).not.toContain("different heights and timings");
  });

  it("accepts only complete pairs of known entries", () => {
    for (const invalid of [null,"","foo","aum,","aum,bad","aum,aim,ai-nasal","a,<script>"]) {
      expect(readPair(invalid)).toBeUndefined();
    }
  });
});
