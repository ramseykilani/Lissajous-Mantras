import { describe,expect,it } from "vitest";
import { bodyAt, chantingAxis, descending, flipAxis, initialAxis, moveLimit, risingAxis, verticality } from "../math/ellipse";
import { analyzeField, encode, fitTurningPair, pairSamples, rmsError } from "../math/fourier";
import { getTarget } from "../phonetics/registry";
import { centersOf, indexAt, levelFor, mapFor, maps, nameAt, sharesFor, traditionIds } from "./centers";
import { defaultDesign, type Design } from "./model";
import { muPaths } from "./mu-panel";
import { repertoire } from "./presets";
import { canReadOm, landmarks, omMarks } from "./readings";
import { perform,remix } from "./score";
import { blank,defaultScene,readNotebook } from "./storage";
import { capture,replay } from "./takes";

const design:Design={...defaultDesign(),source:"text",text:"ॐ",axis:chantingAxis,personal:false};
const shape=perform(design);
describe("The drawn axis and the body hypothesis",()=>{
  it("keeps full shape travel when using the shorter upward teaching range",()=>{
    const axis=(options:string)=>initialAxis(new URLSearchParams(options));
    expect(axis("")).toEqual(flipAxis(descending));
    expect(axis("direction=down")).toEqual(flipAxis(descending));
    expect(axis("direction=up")).toEqual(flipAxis(descending));
    expect(axis("range=full")).toEqual(flipAxis(descending));
    expect(axis("direction=down&range=chant")).toEqual(chantingAxis);
    const points=shape.parsed.timed.slice(1,-1).map(p=>shape.pose(p.t));
    expect(points.map(p=>p.focus.toFixed(3))).toEqual(["0.179","0.540","0.901"]);
    expect(points.map(p=>nameAt("dantian",p.focus))).toEqual(["Lower dantian","Middle dantian","Upper dantian"]);
    const body=perform({...design,source:"body",stops:remix(shape)});
    const reverse=perform({...design,axis:flipAxis(chantingAxis)});
    let worst=0;
    for(let j=0;j<=1024;j++){
      const t=j/1024,f=shape.pose(t),s=f.ellipse!.v;
      const h=.5-.5*Math.cos(Math.PI*t);
      worst=Math.max(worst,Math.abs(s-(1-t)),Math.abs(f.focus-(.16+.76*h)),
        Math.abs(f.focus-body.pose(t).focus),Math.abs(s-reverse.pose(t).ellipse!.v),
        Math.abs(f.focus+reverse.pose(t).focus-1.08));
    }
    expect(worst).toBeLessThan(1e-12);
  });
  it("keeps the lower limit below the upper even on crossed sliders and old drafts",()=>{
    const legacy={vertical:.86,horizontal:.12};
    expect(risingAxis(legacy)).toEqual({vertical:.12,horizontal:.86});
    expect(legacy.vertical).toBe(.86);
    const bottom=moveLimit(chantingAxis,"horizontal",0);
    expect(bottom.horizontal).toBeCloseTo(.21);
    const top=moveLimit(chantingAxis,"vertical",1);
    expect(top.vertical).toBeCloseTo(.87);
    for(const limits of [bottom,top,chantingAxis,risingAxis(legacy)]) {
      expect(bodyAt(.025,limits)).toBeGreaterThan(bodyAt(.975,limits));
    }
  });
  it("puts root and crown at 0 and 1, with no extrapolation at any resolution",()=>{
    const seven=centersOf("chakras");
    expect(seven[0]).toMatchObject({name:"Root",y:0});
    expect(seven.at(-1)).toMatchObject({name:"Crown",y:1});
    expect(centersOf("hevajra").map(p=>p.name)).toEqual(["Navel","Heart","Throat","Head"]);
    expect(centersOf("dantian")).toHaveLength(3);
    for(const map of traditionIds) {
      const points=centersOf(map);
      expect(points.every(({y},i)=>indexAt(map,y)===i && y>=0 && y<=1 && (!i || y>points[i-1].y))).toBe(true);
      expect(indexAt(map,0)).toBe(0);
      expect(indexAt(map,1)).toBe(points.length-1);
    }
    expect(centersOf("sevenths")[0].y).toBeCloseTo(1/14);
    expect(centersOf("sevenths").at(-1)!.y).toBeCloseTo(13/14);
  });
  it("only groups the same mass for each display",()=>{
    const before=shape.heat.slice();
    for(const map of maps) {
      const bins=sharesFor(map,shape.heat);
      expect(bins.length).toBe(map==="continuous" ? 256 : centersOf(map).length);
      expect(bins.reduce((a,b)=>a+b,0)).toBeCloseTo(1,12);
      expect(bins.every(n=>Number.isFinite(n) && n>=0)).toBe(true);
      const mass=Array(256).fill(0);
      mass[0]=.25;mass[255]=.75;
      const ends=sharesFor(map,mass);
      expect(ends[0]).toBe(.25);
      expect(ends.at(-1)).toBe(.75);
    }
    expect(shape.heat).toEqual(before);
  });
  it("restores selected maps, notation and older full-range work without changing coordinates",()=>{
    for(const centers of maps) {
      const scene={...defaultScene,level:levelFor(centers),centers,omLabels:true};
      const take=capture(design,shape,"Study",1,scene);
      const book={...blank(),pieces:[take]};
      const copy=readNotebook(JSON.stringify(book)).pieces[0];
      expect(copy.scene).toEqual(scene);
      expect(replay(copy).pose(.25).focus).toBe(shape.pose(.25).focus);
      expect(()=>readNotebook(JSON.stringify(book).replace('"centers":"'+centers+'"','"centers":"bad"'))).toThrow();
    }
    const old={...design,axis:descending};
    const take=capture(old,perform(old),"Earlier version",1);
    const copy=readNotebook(JSON.stringify({...blank(),pieces:[take]})).pieces[0];
    expect(mapFor(copy.scene)).toBe("sevenths");
    expect(replay(copy).pose(.25).focus).toBeCloseTo(bodyAt(.75,descending),12);
  });
});

describe("O and M as observations of a specified two-mode field",()=>{
  it("uses two labels on the same trajectory, distinct from phonetic /om/",()=>{
    for(const text of ["Om","Ohm","AUM","ॐ","a u m","A-U-M","ओम्","ओं","ओँ","Oṃ","Oṁ","om\u0323","Auṃ"]) {
      const score=perform({...design,text});
      expect(canReadOm(score)).toBe(true);
      expect(landmarks(score,false).map(p=>p.iast)).toEqual(["a","u","m"]);
      const labels=landmarks(score,true);
      expect(labels.map(p=>p.iast)).toEqual(["o","m"]);
      for(const p of labels) expect(score.pose(p.t).ellipse!.v).toBeCloseTo(verticality(getTarget(p.id)),12);
      expect(score.parsed.timed).toHaveLength(5);
      expect(score.heat).toEqual(shape.heat);
    }
    for(const text of ["/om/","am","aum namaḥ śivāya","मू"]) {
      const score=perform({...design,text});
      expect(canReadOm(score)).toBe(false);
      expect(()=>omMarks(score)).toThrow();
    }
    expect(canReadOm(perform({...design,source:"body",stops:remix(shape)}))).toBe(false);
  });
  it("recovers the whole curve, even at unseen phases, and fails without phase",()=>{
    const z=(t:number)=>encode(shape.pose(t).ellipse!);
    const [o,m]=omMarks(shape).map(({t})=>({t,z:z(t)}));
    const fit=fitTurningPair(o,m);
    expect(o.t).toBeCloseTo(1/3,12);
    expect(m.t).toBeCloseTo(1-verticality(getTarget("ma")),12);
    expect(fit.fixed.re).toBeCloseTo(.5,12);
    expect(fit.turning.re).toBeCloseTo(-.5,12);
    expect(Math.abs(fit.fixed.im)+Math.abs(fit.turning.im)).toBeLessThan(1e-12);
    let error=0;
    for(let i=0;i<=2000;i++) {
      const t=i/2000,exact=z(t),value=fit.at(t);
      error=Math.max(error,Math.hypot(exact.re-value.re,exact.im-value.im));
    }
    expect(error).toBeLessThan(1e-12);
    const {samples}=analyzeField(t=>shape.pose(t).ellipse!);
    expect(rmsError(samples,pairSamples(fit,256))).toBeLessThan(1e-12);
    expect(rmsError(samples,pairSamples(fit,256,1))).toBeCloseTo(.5,10);
    expect(rmsError(samples,pairSamples(fit,256,2,false))).toBeCloseTo(1,10);
    expect(()=>fitTurningPair(o,o)).toThrow();
    expect(()=>fitTurningPair({t:0,z:z(0)},{t:1,z:z(1)})).toThrow();
  });
  it("two samples cannot recover an arbitrary word",()=>{
    const literalOm=perform({...design,text:"/om/"});
    const {samples}=analyzeField(t=>literalOm.pose(t).ellipse!);
    const z=(t:number)=>encode(literalOm.pose(t).ellipse!);
    const fit=fitTurningPair({t:.25,z:z(.25)},{t:.975,z:z(.975)});
    expect(rmsError(samples,pairSamples(fit,256))).toBeGreaterThan(.01);
  });
});

describe("Mu as a partial reversal",()=>{
  it("compares the actual World preset and distinguishes angle from body direction",()=>{
    const preset=repertoire[2].find(([name])=>name==="Mu")![1];
    for(const axis of [chantingAxis,flipAxis(chantingAxis),descending]) {
      const comp=muPaths({...design,axis});
      expect(comp.mu.parsed.label).toBe(preset);
      const aV=verticality(getTarget("a")), mV=verticality(getTarget("ma")), uV=verticality({...getTarget("u"),rounding:.5});
      expect(comp.fraction).toBeCloseTo((uV-mV)/(aV-mV),12);
      const reverse=perform({...design,text:"m u a",axis});
      let max=0;
      for(let i=0;i<=256;i++){
        const t=i/256, [,mu,back]=comp.at(t,true), [,whole,b]=comp.at(t,false);
        max=Math.max(max,Math.abs(mu.focus-back.focus),Math.abs(mu.ellipse!.area-back.ellipse!.area),
          Math.abs(b.ellipse!.v-reverse.pose(t).ellipse!.v),Math.abs(b.ellipse!.area-reverse.pose(t).ellipse!.area));
        if(i===128) expect(Math.abs(whole.ellipse!.v-b.ellipse!.v)).toBeGreaterThan(.15);
      }
      expect(max).toBeLessThan(1e-12);
      expect(comp.at(1,true)[1].focus).toBeCloseTo(bodyAt(verticality({...getTarget("u"),rounding:.5}),axis),12);
      expect(comp.at(1,false).every(p=>!p.ellipse!.area)).toBe(true);
    }
  });
});
