import { describe, expect, it } from "vitest";
import { voice } from "../audio.js";
import { parseMantra } from "../phonetics/parse.js";
import { bandIndex, grips, neutral, synthesizeMantraFromKnots, type Knot } from "./somatic.js";
import { position, spectrum, trackFor } from "./curve.js";

const knot = (y:number,grip:Knot["grip"]="Tight",weight=.65):Knot => ({y,grip,weight});
const ids = (text:string) => parseMantra(text).timed.map(p => p.id);

describe("shared phonetic inventory", () => {
  it.each([
    ["ॐ","aum","/ɐum/"],
    ["नमः शिवाय","namaḥ śivāya","/nɐmɐh ɕiʋaːjɐ/"],
    ["श्रीं","śrīṃ","/ɕrĩː/"],
    ["क ख ग घ ङ","ka kha ga gha ṅa","[kɐ kʰɐ ɡɐ ɡʱɐ ŋɐ]"],
    ["ट ठ ड ढ ण","ṭa ṭha ḍa ḍha ṇa","/ʈɐ ʈʰɐ ɖɐ ɖʱɐ ɳɐ/"],
    ["य ज","ya ja","/jɐ dʑɐ/"],
    ["फ़ ज़","fa za","/fɐ zɐ/"],
  ])("agrees across scripts for %s", (deva, iast, ipa) => {
    for (const script of [iast, ipa]) {
      expect(parseMantra(script).unknown).toEqual([]);
      expect(ids(script)).toEqual(ids(deva));
      expect(parseMantra(script).label).toBe(deva);
    }
  });
  it("accepts the dental fricative in Maranatha and reports out-of-inventory IPA", () => {
    expect(ids("/θa/")).toEqual(ids("स"));
    expect(parseMantra("/kʰɐθɬ/").unknown).toEqual(["ɬ"]);
  });
  it("distinguishes every vowel, stop, nasal and approximant by its sampled trajectory", () => {
    const inventory = [..."अआइईउऊऋॠऌॡएऐओऔऍऑकखगघङचछजझञटठडढणतथदधनपफबभमयरलवळशषसह", "क़","ख़","ग़","ज़","ड़","ढ़","फ़","य़"];
    const signatures = inventory.map(symbol => {
      const track = trackFor(parseMantra(symbol));
      return JSON.stringify([.19,.34,.55,.73].map(t => position(track(t))));
    });
    expect(new Set(signatures).size).toBe(inventory.length);
  });
});

describe("continuous trajectory", () => {
  it("opens into a tall A, a circular U and a closing horizontal M", () => {
    const score = parseMantra("ॐ");
    const track = trackFor(score);
    const [,a,u,m] = score.timed.map(p => track(p.t));
    expect(a.ax/a.ay).toBeLessThan(.2);
    expect(u.ax).toBeCloseTo(u.ay,10);
    expect(m.ay/m.ax).toBeLessThan(.1);
    expect(track(.995).ay).toBeLessThan(.001);
    expect(track(0).E).toBe(0);
    expect(track(1).E).toBe(0);
  });

  it("uses the moving point's projected ordinate for the wave and fades the audio", () => {
    const score = parseMantra("खं श्रीं अः ञ");
    const track = trackFor(score);
    for (let i=0;i<=100;i++) {
      const f = track(i/100);
      const p = position(f);
      expect(p.wave).toBeCloseTo(p.y,10);
      expect(position(f,f.theta,0).wave).toBe(p.wave);
      const audio = voice(f);
      expect(Object.values(audio).every(Number.isFinite)).toBe(true);
      if (i===0 || i===100) expect(audio.gain+audio.air).toBe(0);
    }
    for (const {t} of score.timed) {
      const a = position(track(t-1e-8)), b = position(track(t+1e-8));
      expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThan(.00001);
    }
  });

  it("lengthens long vowels, aspiration, and nasals", () => {
    const beats = (text:string) => parseMantra(text).timed[1].target.beats;
    expect(beats("आ")).toBeGreaterThan(beats("अ"));
    expect(beats("ख")).toBeGreaterThan(beats("क"));
    expect(beats("ङ")).toBeGreaterThan(beats("ग"));
  });
});

describe("inverse calibration and forward projection", () => {
  it("hits each requested height, and spelling alone recovers its band", () => {
    for (const y of [0,.13,.249,.25,.37,.45,.61,.65,.8,.85,.95,1]) {
      for (const grip of grips) {
        const {parsed} = synthesizeMantraFromKnots([knot(y,grip)]);
        const nucleus = parsed.timed[2].t;
        expect(trackFor(parsed)(nucleus).focus).toBeCloseTo(y,10);
        const text = parseMantra(parsed.label);
        expect(ids(parsed.romanization)).toEqual(ids(parsed.label));
        expect(ids("/"+parsed.ipa+"/")).toEqual(ids(parsed.label));
        const heat = spectrum(text,101);
        const peak = heat.indexOf(Math.max(...heat))/100;
        expect(bandIndex(peak),parsed.romanization).toBe(bandIndex(y));
      }
    }
  });
  it("keeps the three knots in user order and does not mutate the forward score", () => {
    const points = [knot(.934,"Heavy"),knot(.028,"Unsettled"),knot(.51)];
    const a = synthesizeMantraFromKnots(points);
    const baseline = structuredClone(parseMantra(a.parsed.label));
    expect(synthesizeMantraFromKnots(points)).toEqual(a);
    expect(parseMantra(a.parsed.label)).toEqual(baseline);
    const track = trackFor(a.parsed);
    points.forEach(({y},i) => expect(track(a.parsed.timed[2+3*i].t).focus).toBeCloseTo(y,12));
    expect(synthesizeMantraFromKnots(points.slice(0,2),neutral,true).phases.map(p=>p.index)).toEqual([0,1,1]);
    expect(() => synthesizeMantraFromKnots([])).toThrow();
    expect(() => synthesizeMantraFromKnots([...points,knot(.5)])).toThrow();
    expect(() => synthesizeMantraFromKnots([knot(.4,"Tight",0)])).toThrow();
  });
  it("uses tension for direction and breath and weight for prominence", () => {
    const score = (grip:Knot["grip"],weight=1) => synthesizeMantraFromKnots([knot(.5,grip,weight)]).parsed.timed;
    const heavy = score("Heavy"), tight = score("Tight"), buzz = score("Unsettled");
    expect(heavy[1].target.prana).toBe(1);
    expect(heavy[1].focus!).toBeLessThan(heavy[3].focus!);
    expect(tight[1].focus!).toBeGreaterThan(tight[3].focus!);
    expect(buzz[3].id).toBe("ma");
    expect(buzz[3].target.beats).toBeGreaterThan(tight[3].target.beats);
    expect(score("Tight",.1)[2].target.E).toBeLessThan(tight[2].target.E);
  });
  it("retains fine height differences even within one spelling", () => {
    const first = synthesizeMantraFromKnots([knot(.5)]).parsed;
    const second = synthesizeMantraFromKnots([knot(.53)]).parsed;
    expect(first.label).toBe(second.label);
    expect(position(trackFor(first)(.4))).not.toEqual(position(trackFor(second)(.4)));
    const extended = synthesizeMantraFromKnots([knot(.5)],neutral,true);
    const tails = extended.phases.map(phase => phase.points[2].target);
    expect(tails[2].beats).toBeGreaterThan(tails[0].beats);
    expect(tails[2].E).toBeLessThan(tails[0].E);
  });

  it("updates both the selected spelling and the wave on tuning", () => {
    const score = (tuning = neutral) => synthesizeMantraFromKnots([knot(.55)],tuning).parsed;
    for (const adjustment of [{phase:1},{openness:-1},{aspiration:1}]) {
      const tuned = score({...neutral,...adjustment});
      expect(tuned.label).not.toBe(score().label);
      expect(position(trackFor(tuned)(.3))).not.toEqual(position(trackFor(score())(.3)));
    }
  });
});
