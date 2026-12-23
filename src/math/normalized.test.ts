import { spectrumCSV } from "./spectrum-csv";
import { describe, expect, it } from "vitest";
import { CONSONANTS, NUKTA_FORMS, VOWELS } from "../phonetics/devanagari";
import { parseMantra } from "../phonetics/parse";
import { binCenter, binIndex, coordinateForPitch, GRID, pitchForCoordinate, projectNormalizedCoordinate as project,
  rebin, SAMPLE_COUNT, SOUNDS, soundCoordinate } from "./normalized";
import { spectralXYZ } from "./optics";
import { cosineTransform, dot, fieldAt, phonemeBasis, projectAmplitude } from "./basis";
import { position, trackFor } from "./curve";
import { decompose } from "./decomposition";

const score = (text: string) => ({ ...parseMantra(text), spectrum: true as const });
const sum = (v: Float64Array) => v.reduce((a, b) => a + b, 0);
describe("shared coordinate", () => {
  it("covers every recognized sound once and round-trips the endpoints", () => {
    const letters = [CONSONANTS, NUKTA_FORMS, VOWELS].flatMap(t => Object.values(t).map(v => v.id));
    expect(SOUNDS.map(v=>v.id).sort()).toEqual([...letters,"anusvara","visarga"].sort());
    expect(SOUNDS[0].s).toBe(0);
    expect(SOUNDS.at(-1)!.s).toBe(1);
    for (const v of SOUNDS) expect(project(v.s).articulation.id).toBe(v.id);
    expect(soundCoordinate("ma")).toBeGreaterThan(.9);
    expect(soundCoordinate("ma")).toBeLessThan(soundCoordinate("anusvara"));
    expect(() => project(NaN)).toThrow();
  });
  it("honors anatomical and articulatory boundaries independently from resolution", () => {
    expect([0,.15,.30,.45,.60,.75,.90,1].map(s => project(s).somatic.name))
      .toEqual(["Root","Sacral","Solar","Heart","Throat","Brow","Crown","Crown"]);
    for (const s of [0,.25,.45,.60,.80]) expect(project(s).articulation.band.start).toBe(s);
    expect([0,.329,.33,.659,.66,1].map(s=>binIndex(s,3))).toEqual([0,0,1,1,2,2]);
    for (let i=0;i<7;i++) expect(binCenter(i,7)).toBe((i+.5)/7);
    expect(project(.295).somatic.name).toBe("Sacral");
    expect(binIndex(.295,7)).toBe(2);
    expect(project(.5).harmonic).toMatchObject({x:2,y:2,phase:Math.PI/2,aspect:1,angle:Math.PI/4});
    for (const s of GRID) expect(project(s).emotional.weights.reduce((a,b)=>a+b)).toBeCloseTo(1,12);
  });
  it("interpolates CIE values before gamma and keeps the linear negative channels", () => {
    expect(project(-1).optical.nm).toBe(700);
    expect(project(1.1).optical.nm).toBe(380);
    const green = project((700-555)/320).optical;
    expect(green.XYZ).toEqual([.5120501,1,.005749999]);
    expect(green.linearRGB[2]).toBeLessThan(0);
    expect(spectralXYZ(555.5)).toEqual(green.XYZ.map((v,i)=>(v+spectralXYZ(556)[i])/2));
    expect(project(0).optical.css).toBe("#ff0000");
    expect(project(1).optical.css).toMatch(/^#[a-f0-9]{6}$/);
  });
  it("round-trips a log pitch interval without pretending to sense the spine", () => {
    const range={low:90,high:360};
    expect(pitchForCoordinate(.5,range)).toBeCloseTo(180);
    for (const s of GRID) expect(coordinateForPitch(pitchForCoordinate(s,range),range)).toBeCloseTo(s,12);
    expect(() => coordinateForPitch(0,range)).toThrow();
    expect(()=>pitchForCoordinate(.5,{low:110,high:110})).toThrow();
  });
});

describe("orthogonal sound states", () => {
  it("has an identity Gram matrix and a localized peak for each sound", () => {
    const basis=phonemeBasis();
    let worst=0, drift=0;
    for (const a of basis) {
      const peak = a.psi.indexOf(Math.max(...a.psi));
      drift = Math.max(drift,Math.abs(GRID[peak]-a.s));
      for (const b of basis) worst=Math.max(worst,Math.abs(dot(a.psi,b.psi)-Number(a===b)));
      expect(dot(a.modes,a.modes)).toBeCloseTo(1,10);
    }
    expect(worst).toBeLessThan(1e-11);
    expect(drift).toBeLessThan(1/SAMPLE_COUNT);
  });
  it("recovers basis coordinates by inner product and conserves a phase-rotated superposition", () => {
    const atom=phonemeBasis()[22];
    expect(projectAmplitude(atom.psi).coefficients[22]).toBeCloseTo(1,12);
    expect(projectAmplitude(atom.psi).residual).toBeCloseTo(0,11);
    for (const s of [0,.004,.185,.321,.5,.722,.998,1]) {
      const {real,imag}=fieldAt(s,.71,1.16);
      expect(dot(real,real)+dot(imag,imag)).toBeCloseTo(.71**2,11);
      const x=cosineTransform(real),y=cosineTransform(imag);
      expect(dot(x,x)+dot(y,y)).toBeCloseTo(.71**2,11);
    }
  });
  it("preserves total energy in position and mode space under all resolutions", () => {
    for (const word of ["ū","ṃ","ॐ","oṃ","aiṃ","a i u ī o i ṛ ṭa"]) {
      const result=decompose(score(word));
      const {energy,power,spatial,fourier,total,coherence,focus,continuity}=result;
      for (const metric of [coherence,focus,continuity]) expect(metric>=0 && metric<=1).toBe(true);
      expect(sum(energy)).toBeCloseTo(total,10);
      expect(sum(power)).toBeCloseTo(total,10);
      for (const level of [3,7,"continuous"] as const) for (const mass of [spatial,fourier]) {
        const bins = rebin(mass,level);
        expect(bins.length).toBe(level==="continuous" ? 256 : level);
        expect(sum(bins)).toBeCloseTo(1,10);
        expect(bins.every(x=>x>=0)).toBe(true);
      }
    }
    expect(decompose(score("ū")).coherence).toBe(1);
    expect(decompose(score("ॐ")).coherence).toBeGreaterThan(.8);
    expect(decompose(score("ū i u i ū i a i u i")).coherence).toBeLessThan(.3);
  });
  it("exports every position and cosine mode at native resolution regardless of the UI",()=>{
    const rows=spectrumCSV(score("aiṃ"),[{y:.48,weight:.6}]).trim().split("\r\n").slice(1).map(line=>line.split(","));
    expect(rows.length).toBe(256);
    expect(rows[0].slice(0,6)).toEqual(["0","0","Root","ū","0","700"]);
    expect(rows.at(-1)!.slice(0,6)).toEqual(["255","1","Crown","ṃ","1","380"]);
    for (const index of [11,12,15]) expect(rows.reduce((a,row)=>a+Number(row[index]),0)).toBeCloseTo(1,10);
    for (const row of rows) expect(row.length).toBe(16);
  });
  it("measures slow motion correctly even on phrases longer than the display grid",()=>{
    const many=score("ū i ".repeat(150));
    expect(many.timed.length).toBeGreaterThan(256);
    expect(decompose(many).continuity).toBeLessThan(.001);
    const short=score("ॐ"), track=trackFor(short);
    const n=8192;
    let first=0, second=0, average=0, square=0;
    for(let i=0;i<n;i++) {
      const t=(i+.5)/n, y=track(t).focus;
      first+=y*Math.cos(Math.PI*t)/n;
      second+=y*Math.cos(2*Math.PI*t)/n;
      average+=y/n;
      square+=y*y/n;
    }
    expect(decompose(short).continuity).toBeCloseTo(2*(first**2+second**2)/(square-average**2),9);
  });
  it("agrees with direct quadrature of the complex field", () => {
    const p=score("ॐ"), view=decompose(p), track=trackFor(p);
    const energy=new Float64Array(SAMPLE_COUNT);
    // Independently integrate the full complex field on a dense uniform
    // grid. The reference also needs to resolve every basis crossing.
    const steps=16384;
    for (let n=0;n<steps;n++) {
      const f=track((n+.5)/steps);
      const {real,imag}=fieldAt(f.focus,f.E,f.phi);
      for (let j=0;j<SAMPLE_COUNT;j++) energy[j]+=(real[j]**2+imag[j]**2)/steps;
    }
    expect(sum(energy.map((m,i)=>Math.abs(m-view.energy[i])))).toBeLessThan(.00001);
  });
  it("uses continuous accumulated phase, with no jumps across sound boundaries", () => {
    const p=score("ū a ī ṃ"), track=trackFor(p);
    for (const pt of p.timed.slice(1,-1)) {
      const a=position(track(pt.t-1e-9)), b=position(track(pt.t+1e-9));
      expect(a.x).toBeCloseTo(b.x,5);
      expect(a.y).toBeCloseTo(b.y,5);
      const f=track(pt.t);
      expect(f.focus).toBeCloseTo(soundCoordinate(pt.id),12);
      expect(f.ax/f.ay).toBeCloseTo(project(f.focus).harmonic.aspect,12);
    }
  });
});
