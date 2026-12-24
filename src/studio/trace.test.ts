import { describe, it, expect } from "vitest";
import { descending, flipAxis } from "../math/ellipse";
import { encode, recoverEllipse } from "../math/fourier";
import { ellipseAt } from "../math/sweep";
import { traceStops } from "./draw-trial";
import { defaultDesign, stop } from "./model";
import { newRun, normalizeStroke, rangeComparison, readRun, traceStats, trialPath, type ObservationRun } from "./observations";
import { perform } from "./score";
import { blank, readNotebook, merge } from "./storage";

const design={...defaultDesign(),source:"text" as const,text:"ॐ",axis:descending};
const stroke=normalizeStroke([{at:.07,y:1},{at:.92,y:0}]);
const curved=Array.from({length:129},(_,j)=>.5+.5*Math.cos(Math.PI*j/128));
const drawing=():ObservationRun=>({...newRun(perform(design)),mode:"mental",trace:curved});
describe("An unprompted drawing and its prediction",()=>{
  it("separates direction from extent without fitting or editing a saved drawing",()=>{
    const down=drawing(), up={...drawing(),trace:curved.map(s=>.92-.76*s)};
    const original=JSON.stringify(up);
    const single=rangeComparison([up],"drawing")!;
    expect(single.count).toBe(1);
    expect(single.rows[0].up).toBeLessThan(1e-4);
    expect(single.rows[0]).not.toHaveProperty("down");
    expect(single.rows[0].fixed).toBeGreaterThan(.15);
    expect(single.rows[1].up).toBeGreaterThan(.05);
    const both=rangeComparison([up,down],"drawing")!;
    expect(both.count).toBe(2);
    expect(both.rows[1].up).toBeGreaterThan(.2);
    expect(JSON.stringify(up)).toBe(original);
  });
  it("leaves direction undecided for U alone and skips absent or older observations",()=>{
    const run=newRun(perform(design));
    run.points[0].felt="none";
    expect(rangeComparison([run],"marks")).toBeUndefined();
    run.points[1].felt=.54;
    const runs:ObservationRun[]=[run,drawing(),{...run,rule:"ellipse-1"},{...run,wholeNone:true}];
    const check=rangeComparison(runs,"marks")!;
    expect(check.count).toBe(1);
    for(const row of check.rows) {
      expect(row.up).toBeCloseTo(row.fixed,12);
    }
    expect(check.rows[1].up).toBeCloseTo(.04,12);
    expect(rangeComparison(runs,"drawing")!.count).toBe(1);
  });
  it("keeps time independent of pointer event density and corrects backtracking",()=>{
    const many=[...Array.from({length:58},(_,j)=>({at:.07+.85*(j/58)**2,y:1-(j/58)**2})),{at:.92,y:0}];
    const dense=normalizeStroke(many);
    expect(dense).toHaveLength(129);
    expect(Math.max(...stroke.map((y,i)=>Math.abs(y-dense[i])))).toBeLessThan(1e-12);
    expect(normalizeStroke([{at:0,y:1},{at:.6,y:1},{at:.5,y:.5},{at:1,y:0}])).toEqual(
      Array.from({length:129},(_,j)=>1-j/128));
    expect(normalizeStroke([{at:.1,y:.3}])).toHaveLength(0);
  });
  it("compares an entire stroke with the saved prediction and stillness, independently of the label count",()=>{
    const run=drawing();
    const a=traceStats(run);
    expect(a.current).toBeLessThan(1e-4);
    expect(a).not.toHaveProperty("reverse");
    expect(a.middle).toBeCloseTo(1/Math.PI,2);
    expect(traceStats({...run,axis:flipAxis(run.axis)}).current).toBeCloseTo(2/Math.PI,2);
    const omVariant=perform({...design,text:"Om"});
    expect(traceStats({...newRun(omVariant),trace:curved}).current).toBeLessThan(1e-4);
    const stops=traceStops({...run,trace:stroke});
    expect(stops).toHaveLength(2);
    expect(stops[0].y).toBe(1);
    expect(stops.at(-1)!.y).toBe(0);
    const score=perform({...design,source:"body",stops});
    expect(stops.map(p=>p.at)).toEqual([.101,.899]);
    expect(score.pose(.101+.25*(.899-.101)).ideal).toBeCloseTo(.75,12);
  });
  it("compares against the original manually timed path after saving and reopening",()=>{
    const score=perform({...design,source:"body",stops:[stop(.12,.975),stop(.34,.5),stop(.73,.025),stop(.94,.5)]});
    const run={...newRun(score),mode:"voiced" as const,trace:stroke};
    const book={...blank(),runs:[run,drawing()]};
    const saved=readNotebook(JSON.stringify(book));
    expect(saved.runs).toEqual(book.runs);
    expect(merge(saved,book).runs).toHaveLength(2);
    const path=trialPath(saved.runs![0]);
    for(let j=0;j<=100;j++) expect(path(j/100).v).toBeCloseTo(score.pose(j/100).ellipse!.v,12);
    expect(traceStats(saved.runs![0])).toEqual(traceStats(run));
  });
  it("preserves older records and distinguishes no sensation from unreported positions",()=>{
    const run=newRun(perform(design));
    expect(()=>readRun(run)).toThrow();
    const none=readRun({...run,wholeNone:true});
    expect(none.points.every(p=>p.felt==="skip")).toBe(true);
    expect(none.wholeNone).toBe(true);
    const old={...run,rule:"ellipse-1" as const,points:run.points.map(({id,v})=>({id,v,felt:"none" as const}))};
    expect(readRun(old)).toEqual(old);
    expect(()=>readRun({...old,trace:stroke})).toThrow();
    expect(()=>readRun({...drawing(),trace:[0,-1]})).toThrow();
    expect(()=>readRun({...drawing(),trace:stroke.map(()=>1.2)})).toThrow();
    expect(()=>readRun({...drawing(),wholeNone:true})).toThrow();
    expect(()=>readRun({...drawing(),mode:"untrusted"} as unknown as ObservationRun)).toThrow();
    const conflict=drawing();
    conflict.points[0].felt=.5;
    expect(()=>readRun(conflict)).toThrow();
    const badTime=drawing();
    badTime.points[1].t=0;
    expect(()=>readRun(badTime)).toThrow();
  });
});

describe("Inverse shape from a Fourier value",()=>{
  it("restores both radii and area throughout the physically allowed disk of the model",()=>{
    for(const v of [.001,.025,.13,.45,.5,.61,.93,.975,.999]) {
      for(const radius of [.1,.6,1]) {
        const src=ellipseAt(v,radius);
        const restored=recoverEllipse(encode(src));
        expect(restored.kind).toBe("filled");
        if(restored.kind!=="filled") throw new Error("Expected area");
        expect(restored.shape.ax).toBeCloseTo(src.ax,10);
        expect(restored.shape.ay).toBeCloseTo(src.ay,10);
        expect(restored.shape.area).toBeCloseTo(src.area,10);
      }
    }
    expect(recoverEllipse(encode(ellipseAt(.61,0))).kind).toBe("empty");
    expect(recoverEllipse({re:-.1,im:.01}).kind).toBe("outside");
    expect(recoverEllipse({re:.2,im:1}).kind).toBe("outside");
  });
});
