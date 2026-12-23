import { describe, it, expect } from "vitest";
import { neutral, synthesizeMantraFromKnots } from "./math/somatic.js";
import { readProfiles, type Profile } from "./profiles.js";

const example:Profile = {
  mode:"body",text:"यां",knots:[{y:.5,weight:.7,grip:"Tight"}],tuning:neutral,feedback:1,
  duration:12,extended:false,diagonal:true,resolution:101,
};
describe("library", () => {
  it("round trips both modes and drops extraneous fields", () => {
    const entries = [example,{...example,mode:"text",text:"śrīṃ"}];
    const restored = readProfiles(JSON.stringify(entries.map(p => ({...p,extra:123}))));
    expect(restored).toEqual(entries);
    const {knots,tuning,extended} = restored[0];
    expect(synthesizeMantraFromKnots(knots,tuning,extended).parsed.label).toBe(example.text);
  });
  it("rejects the entire batch when one entry is bad", () => {
    for (const bad of [null, {text:9}, {knots:[]}, {knots:[{y:1.1,weight:1,grip:"Heavy"}]}, {duration:0}, {tuning:{phase:9}}, {mode:"other"}]) {
      expect(() => readProfiles(JSON.stringify([example,bad && {...example,...bad}]))).toThrow();
    }
    expect(() => readProfiles("[]oops")).toThrow();
  });
});
