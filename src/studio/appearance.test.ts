import { describe, expect, it } from "vitest";
import { isDark, preference } from "./appearance";
import { day, night } from "./palette";

describe("Studio appearance",()=>{
  it("follows device changes unless the reader has chosen a theme",()=>{
    for(const device of [false,true]) {
      expect(isDark("system",device)).toBe(device);
      expect(isDark("dark",device)).toBe(true);
      expect(isDark("light",device)).toBe(false);
    }
  });

  it("recovers from an absent or unrecognized preference",()=>{
    for(const value of [null,undefined,"","system","invalid"]) expect(preference(value)).toBe("system");
    for(const value of ["light","dark"]) expect(preference(value)).toBe(value);
  });

  it("keeps plot text and construction lines legible on both papers",()=>{
    function luminance(hex:string) {
      const channels=hex.slice(1).match(/../g)!.map(pair=>{
        const c=parseInt(pair,16)/255;
        return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
      });
      return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
    }
    for(const p of [day,night]) {
      const a=luminance(p.paper);
      for(const color of [p.ink,p.dim,p.accent,p.phase,p.target,p.trace]) {
        const b=luminance(color);
        expect((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
