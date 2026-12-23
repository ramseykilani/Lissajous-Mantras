import { describe, expect, it } from "vitest";
import { defaultDesign, patterns, sculptDepth, stop } from "./model";
import { perform } from "./score";
import { blank, classicScene, defaultScene, readNotebook, type Scene } from "./storage";
import { capture } from "./takes";

describe("painting a second dimension",()=>{
  it("demonstrates independence of height, depth and spelling with the two built-in studies",()=>{
    const study=(name:string)=>perform({...defaultDesign(),stops:patterns.find(p=>p.example===name)!.stops});
    const aum=study("aum"),depth=study("depth");
    expect(aum.parsed.label).toBe("ॐ ॐ ॐ");
    expect(new Set(aum.steps.map(s=>s.estimate.y)).size).toBe(1);
    expect(new Set(aum.steps.map(s=>s.target!.y)).size).toBe(3);
    expect(new Set(depth.steps.map(s=>s.target!.y)).size).toBe(1);
    expect(depth.steps[2].estimate.depth-depth.steps[0].estimate.depth).toBeGreaterThan(.25);
  });
  it("preserves all timing, height, grip, weight and pins across a depth pass",()=>{
    const d=defaultDesign();
    d.stops[0].pin="गं";
    const original=structuredClone(d.stops);
    const shaped=sculptDepth(d.stops,[{at:0,y:0},{at:1,y:1}]);
    expect(shaped).toEqual(original.map(p=>({...p,depth:p.at})));
    expect(d.stops).toEqual(original);
    const score=perform({...d,stops:shaped});
    for (const [i,k] of shaped.entries()) {
      const f=score.pose(k.at);
      expect(f.ideal).toBe(k.y);
      expect(f.idealDepth).toBeCloseTo(k.depth);
      expect(f.depth).toBeCloseTo(score.steps[i].estimate.depth);
    }
  });
  it("applies partial draws, backtracks, empty taps and bounds without disturbing other knots",()=>{
    const s=[stop(.2,.4),stop(.45,.25),stop(.8,.4)];
    expect(sculptDepth(s,[])).toEqual(s);
    expect(sculptDepth(s,[{at:.4,y:0},{at:.6,y:1}]).map(k=>k.depth)).toEqual([.5,.25,.5]);
    expect(sculptDepth(s,[{at:.22,y:1.2}]).map(k=>k.depth)).toEqual([1,.5,.5]);
    expect(sculptDepth(s,[{at:.2,y:.1},{at:.6,y:.2},{at:.4,y:.75},{at:.5,y:.25}])
      .map(k=>k.depth)).toEqual([.1,.5,.5]);
  });
});

describe("saved views",()=>{
  it("captures the scene independently and restores it from a Studio backup",()=>{
    const d=defaultDesign();
    const scene:Scene={...defaultScene,lens:"space",angle:0,yaw:-2,tilt:.47,graph:"depth",level:101};
    const piece=capture(d,perform(d),"Custom",45,scene);
    const saved={...scene};
    scene.graph="wave";
    const data={...blank(),pieces:[piece]};
    expect(readNotebook(JSON.stringify(data)).pieces[0].scene).toEqual(saved);
    for (const bad of [{level:6},{graph:"bad"},{tilt:-6},{lens:"unknown"},{yaw:null}]) {
      expect(()=>readNotebook(JSON.stringify({...data,pieces:[{...piece,scene:{...saved,...bad}}]}))).toThrow();
    }
  });
  it("uses Classic angles and level when restoring a copy of an old profile",()=>{
    const s=classicScene({mode:"body",text:"",knots:patterns[0].stops,extended:false,tuning:defaultDesign().tuning,
      feedback:-1,duration:8,resolution:3,diagonal:false});
    expect(s).toMatchObject({angle:0,level:3,lens:"orbit",graph:"wave"});
  });
});
