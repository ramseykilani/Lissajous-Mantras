import { describe, expect, it } from "vitest";
import { comparisons, endingTime, explainPair, readPair } from "../phonetics/comparisons";
import { parseMantra } from "../phonetics/parse";
import { trackFor } from "../math/curve";
import { focusName } from "../render/locations";
import { defaultDesign } from "./model";
import { perform } from "./score";
import { describeSound } from "./strip";

function phrase(text:string) {
  return perform({...defaultDesign(), source:"text", text});
}

describe("Studio sound controls",()=>{
  it("lets one Aum syllable have three different hold positions",()=>{
    const score=phrase("ॐ");
    const points=score.parsed.timed.slice(1,-1);
    expect(score.steps).toHaveLength(1);
    expect(points.map(describeSound)).toEqual(["Open jaw","Round lips","Hum"]);
    expect(points.map(p=>focusName(score.pose(p.t).focus,7))).toEqual(["Heart","Solar plexus","Sacral"]);
    expect(points.map(p=>score.pose(p.t).active)).toEqual(points);
  });

  it("shows the same sound at every hold time as the Studio stage",()=>{
    for (const item of comparisons) {
      const score=phrase(item.model);
      const track=trackFor(score.parsed);
      for (const point of score.parsed.timed.slice(1,-1)) {
        const frame=score.pose(point.t);
        expect(frame.active).toBe(point);
        expect(frame.focus).toBe(track(point.t).focus);
        expect(describeSound(point)).toBeTruthy();
        expect(frame.index).toBe(point.knot);
        expect(point.t).toBeGreaterThan(score.steps[frame.index].start);
        expect(point.t).toBeLessThan(score.steps[frame.index].end);
      }
    }
  });

  it("switching the map only changes placement and preserves the Classic score",()=>{
    const pair=readPair("ai-nasal,aim")!;
    expect(explainPair(pair,"earlier")).toContain("Studio");
    expect(explainPair(pair,"spectrum")).toContain("spectrum");
    expect(explainPair(pair,"ellipse")).toContain("same motion");
    const endpoints=pair.map(({model})=>{
      const original=parseMantra(model);
      const score=phrase(model);
      const time=endingTime(score.parsed);
      const a=trackFor(original)(time), b=score.pose(time);
      expect(time).toBe(endingTime(original));
      expect([a.ax,a.ay,a.phi,a.E]).toEqual([b.ax,b.ay,b.phi,b.E]);
      expect(original.timed.every(p=>p.focus===undefined)).toBe(true);
      return [a.focus,b.focus];
    });
    expect(endpoints[0][0]).toBe(.93);
    expect(endpoints[1][0]).toBe(.12);
    expect(endpoints[0][1]).toBeCloseTo(.745);
    expect(endpoints[1][1]).toBeCloseTo(.636);
  });

  it("uses the same nearest labels as the active spine resolution",()=>{
    expect([3,7,101].map(level=>focusName(.12,level))).toEqual(["Lower","Sacral","Pelvis"]);
    expect([3,7,101].map(level=>focusName(.93,level))).toEqual(["Upper","Crown","Crown"]);
  });
});
