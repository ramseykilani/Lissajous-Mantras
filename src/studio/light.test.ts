import { describe, expect, it } from "vitest";
import { chantingAxis, fullAxis } from "../math/ellipse";
import { opticalProjection, spectralXYZ, visibleLight } from "../math/optics";
import { centersOf, nameAt } from "./centers";
import { lightAt, lightLabel } from "./light";
import { defaultDesign, type Design } from "./model";
import { muPaths } from "./mu-panel";
import { perform } from "./score";
import { shapeCSV } from "./shape-csv";
import { blank, defaultScene, readNotebook } from "./storage";
import { capture, replay } from "./takes";

const c=299792.458;
const design:Design={...defaultDesign(),source:"text",text:"ॐ",axis:fullAxis,personal:false};
const aum=perform(design);

describe("Visible light on Studio’s body axis",()=>{
  it("assigns equal intervals of optical frequency, with wavelength obtained afterwards",()=>{
    expect(visibleLight(0).nm).toBeCloseTo(780,10);
    expect(visibleLight(1).nm).toBeCloseTo(380,10);
    const u=visibleLight(.5);
    expect(u.nm).toBeCloseTo(2/(1/780+1/380),10);
    expect(u.XYZ).toEqual(spectralXYZ(u.nm));
    const step=(c/380-c/780)/128;
    for(let i=1;i<=128;i++){
      const point=visibleLight(i/128), last=visibleLight((i-1)/128);
      expect(point.thz-last.thz).toBeCloseTo(step,10);
      expect(point.nm*point.thz).toBeCloseTo(c,8);
      expect(point.nm).toBeLessThan(last.nm);
    }
    expect(visibleLight(-.01)).toEqual(visibleLight(0));
    expect(visibleLight(1.01)).toEqual(visibleLight(1));
    expect([0,.5,1].map(y=>opticalProjection(y).nm)).toEqual([700,540,380]);
  });

  it("lets multiple landmarks fall within the same color family",()=>{
    const points=centersOf("chakras").map(p=>lightAt(p.y));
    expect(points.map(p=>p.nm.toFixed(1))).toEqual(["780.0","655.8","583.5","497.3","449.1","406.0","380.0"]);
    expect(points[3]).toEqual(lightAt(centersOf("dantian")[1].y));
    expect(points[3]).toEqual(lightAt(centersOf("hevajra")[1].y));
    const u=lightAt(aum.pose(.5).focus);
    expect(nameAt("chakras",u.height)).toBe("Heart");
    expect(lightLabel(u,1)).toBe("586.6 THz · 511.0 nm");
    expect(lightLabel(points[3],1)).toBe("602.8 THz · 497.3 nm");
    expect(u.color).not.toBe(points[3].color);
  });

  it("keeps red, green and violet in gamut without steps at the boundaries of any guide",()=>{
    const colors=Array.from({length:1001},(_,i)=>lightAt(i/1000).color);
    expect(colors.every(c=>/^#[0-9a-f]{6}$/.test(c))).toBe(true);
    const rgb=colors.map(c=>c.slice(1).match(/../g)!.map(x=>parseInt(x,16)));
    for(const i of [0,180]) {
      const [r,g,b]=rgb[i];
      expect(r).toBeGreaterThan(Math.max(g,b)+90);
    }
    const [r,g,b]=rgb[500];
    expect(g).toBeGreaterThan(Math.max(r,b)+20);
    for(const i of [875,1000]) {
      const [r,g,b]=rgb[i];
      expect(b).toBeGreaterThan(r);
      expect(r).toBeGreaterThan(g);
    }
    expect(new Set(colors).size).toBeGreaterThan(400);
    expect(rgb.slice(1).every((v,i)=>v.every((n,k)=>Math.abs(n-rgb[i][k])<10))).toBe(true);
  });

  it("uses the absolute height across a shorter range and a partial reversal",()=>{
    const short=perform({...design,axis:chantingAxis});
    const circle=short.pose(.5);
    expect(circle.ellipse).toEqual(aum.pose(.5).ellipse);
    expect(circle.focus).toBeCloseTo(.54,12);
    expect(lightAt(circle.focus).color).toBe(lightAt(.54).color);
    expect(lightAt(circle.focus).color).not.toBe(lightAt(aum.pose(.5).focus).color);
    const mu=muPaths(design);
    for(let i=0;i<=64;i++){
      const [,p,back]=mu.at(i/64,true);
      expect(lightAt(p.focus).color).toBe(lightAt(back.focus).color);
      expect(visibleLight(p.focus).thz).toBeCloseTo(visibleLight(back.focus).thz,9);
    }
  });

  it("exports the same projection only where the figure has area",()=>{
    const rows=shapeCSV(aum,10).trim().split("\r\n").map(row=>row.split(","));
    const [header,...data]=rows;
    const height=header.indexOf("height");
    expect(header.slice(-2)).toEqual(["light_thz","wavelength_nm"]);
    for(const row of data) {
      if(!row[height]) expect(row.slice(-2)).toEqual(["",""]);
      else {
        const light=visibleLight(Number(row[height]));
        expect(Number(row.at(-2))).toBeCloseTo(light.thz,8);
        expect(Number(row.at(-1))).toBeCloseTo(light.nm,8);
      }
    }
  });

  it("preserves a saved wash preference independently of the movement and accepts older scenes",()=>{
    for(const pref of [{},{fixedInk:false},{fixedInk:true}]) {
      const scene={...defaultScene,...pref};
      const take=capture(design,aum,"Light",1,scene);
      const file=JSON.stringify({...blank(),pieces:[take]});
      const restored=readNotebook(file).pieces[0];
      expect(restored.scene).toEqual(scene);
      expect(replay(restored).pose(.35).focus).toBeCloseTo(.5-.5*Math.cos(Math.PI*.35),12);
      if(restored.scene.fixedInk) {
        expect(()=>readNotebook(file.replace('"fixedInk":true','"fixedInk":"true"'))).toThrow();
      }
    }
  });
});
