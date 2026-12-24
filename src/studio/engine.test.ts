import { describe, expect, it } from "vitest";
import { parseMantra } from "../phonetics/parse";
import { defaultDesign, EDGE, GAP, insert, patterns, simplify, stop, type Observation } from "./model";
import { inventory, learn, readSeed, syllabify } from "./sounds";
import { match, solve, transition } from "./inverse";
import { perform, remix } from "./score";

const d = defaultDesign();
const predict = learn([]);
const sample = (word: string, y:number): Observation => ({
  word, y, depth:.2, clarity:"clear", when:100, note:"",
});

describe("syllabic features", () => {
  it("round trips every gesture in the search space through all three scripts", () => {
    expect(inventory().length).toBe(840);
    for (const s of inventory()) {
      for (const text of [s.word,s.iast,"/"+s.ipa+"/"]) {
        const parsed = parseMantra(text);
        // Closing a final ṃ with [m] loses the written distinction in IPA.
        // Keep the exact sign in Devanagari and IAST.
        const expected=["हूं","गं","लं","वं","रं","यं","हं"].includes(s.word) && text.startsWith("/") ? [...s.ids.slice(0,-1),"ma"] : s.ids;
        expect(parsed.timed.slice(1,-1).map(p=>p.id),text).toEqual(expected);
        expect(parsed.unknown,text).toEqual([]);
      }
      expect(syllabify(parseMantra(s.word))[0].syllable).toEqual(s);
    }
  });
  it.each(["ॐ", "ॐनमःशिवाय", "ह्रीं गं", "ॐ नमो भगवते वासुदेवाय", "तत् त्वम् असि", "नमः शिवाय", "ॐ।ॐ", "aum namaḥ śivāya", "ॹ", "॥", "ॐऽहम्", "ऋ ॡ क़", "श्रीं ह्रीं", "म्", "सत् नाम"])("covers every input sound in %s once", text => {
    const parsed = parseMantra(text);
    const units = syllabify(parsed);
    expect(units.flatMap(u=>u.syllable.ids)).toEqual(parsed.timed.slice(1,-1).map(p=>p.id));
    expect(units.every(u=>u.first<=u.nucleus && u.nucleus<=u.last)).toBe(true);
    const score = perform({...d,source:"text",text});
    for (const {t} of score.parsed.timed) {
      expect(Number.isFinite(score.pose(t).depth)).toBe(true);
    }
  });
  it("can pin single vowels, seeds and aum but rejects phrases", () => {
    expect(readSeed("śrīṃ")?.word).toBe("श्रीं");
    expect(readSeed("aum")?.word).toBe("ॐ");
    expect(readSeed("ī")?.word).toBe("ई");
    expect(readSeed("m")).toBeUndefined();
    expect(readSeed("namaḥ śivāya")).toBeUndefined();
  });
});

describe("inverse solver", () => {
  it("agrees with exhaustive search and forced-route scores for a small lattice", () => {
    const pool = ["bham","yāṃ","haṃ","jīṅ","kaṃ"].map(s=>readSeed(s)!);
    const lattice = solve(d.stops,d.tuning,predict,pool);
    const choices = d.stops.map(t=>pool.map(s=>match(t,s,predict,d.tuning)));
    let min = Infinity;
    const forced = new Map<string,number>();
    for (const a of choices[0]) for (const b of choices[1]) for (const c of choices[2]) {
      const cost = a.local+b.local+c.local + transition(a,b,d.stops[0],d.stops[1],d.tuning.connection)
        + transition(b,c,d.stops[1],d.stops[2],d.tuning.connection);
      min = Math.min(min,cost);
      [a,b,c].forEach((m,i)=>{
        const key = i+m.sound.word;
        forced.set(key,Math.min(cost,forced.get(key) ?? Infinity));
      });
    }
    expect(lattice.cost).toBeCloseTo(min,10);
    lattice.options.forEach((options,i)=>options.forEach(o=>{
      expect(o.total).toBeCloseTo(forced.get(i+o.sound.word)!,10);
    }));
  });
  it("makes estimation independent of the user targets even after pinning", () => {
    const pin = "श्रीं";
    const low = perform({...d,stops:[{...stop(.5,.1),pin}]});
    const high = perform({...d,stops:[{...stop(.5,.9),pin}]});
    expect(low.parsed.label).toBe(pin);
    expect(high.pose(.5).focus).toBe(low.pose(.5).focus);
    expect(low.pose(.5).ideal).toBe(.1);
    expect(high.pose(.5).ideal).toBe(.9);
    expect(low.meanDistance).toBeGreaterThan(.5);
  });
  it("predicts the same location from spelling alone and uses the right grip", () => {
    for (const y of [.04,.18,.36,.52,.69,.86,.96]) {
      for (const grip of ["Tight","Heavy","Unsettled"] as const) {
        const score = perform({...d,stops:[stop(.41,y,grip)]});
        const s = score.steps[0].syllable;
        const forward = perform({...d,source:"text",text:score.parsed.romanization});
        const inferred = forward.pose(forward.steps[0].at);
        expect(inferred.focus).toBeCloseTo(score.pose(.41).focus,10);
        expect(inferred.depth).toBeCloseTo(score.pose(.41).depth,10);
        expect(Math.abs(inferred.focus-y),grip+" "+y+" "+s.iast).toBeLessThan(.14);
        if (grip === "Heavy") expect(s.aspiration,s.iast).toBe(1);
        if (grip === "Unsettled") expect(["ma","nga"]).toContain(s.coda);
        if (grip === "Tight") expect(s.voice,s.iast).toBe(1);
      }
    }
  });
  it("distinguishes depth and tuning", () => {
    const get = (depth:number) => perform({...d,stops:[stop(.5,.55,"Tight",depth)]}).steps[0];
    expect(get(1).estimate.depth).toBeGreaterThan(get(0).estimate.depth+.25);
    const phrase = perform(d);
    for (const tuning of [{phase:1},{openness:-1},{aspiration:1}]) {
      const other = perform({...d,tuning:{...d.tuning,...tuning}});
      expect(other.parsed.label).not.toEqual(phrase.parsed.label);
      expect(phrase.pose(.31).wave).not.toBeCloseTo(other.pose(.31).wave,8);
    }
  });
  it("isolates model and parse caches from performance changes", () => {
    const seed = parseMantra("ॐ");
    const copy = structuredClone(seed);
    perform({...d,stops:[{...stop(.5,.1),pin:"ॐ"}]});
    expect(seed).toEqual(copy);
    for (const pattern of patterns) {
      const score = perform({...d,stops:pattern.stops});
      const { timed } = score.parsed;
      expect(timed.every(({t},i)=>!i || t>timed[i-1].t)).toBe(true);
      expect(score.pose(0).E).toBe(0);
      expect(score.pose(1).E).toBeCloseTo(0,12);
      score.steps.forEach(({at,estimate,nucleus},i) => {
        expect(at).toBe(pattern.stops[i].at);
        expect(score.pose(at).focus).toBeCloseTo(estimate.y,10);
        expect(score.pose(at).active).toBe(timed[nucleus]);
      });
    }
  });
});

describe("personal projection", () => {
  it("shrinks exact observations, generalizes locally and keeps missed signals distinct", () => {
    const word = readSeed("yāṃ")!;
    const neighbor = readSeed("yām")!;
    const other = readSeed("jīṅ")!;
    const adjust = learn([sample(word.word,.1)]);
    expect(adjust(word).y).toBeCloseTo((word.y+.1)/2,10);
    expect(adjust(neighbor).y).toBeLessThan(neighbor.y);
    expect(adjust(other)).toEqual(predict(other));
    const miss = learn([{...sample(word.word,.1),clarity:"none"}]);
    expect(miss(word).y).toBe(word.y);
    expect(miss(word).avoidance).toBe(.5);
  });
  it("changes a future recommendation and can be bypassed without data loss", () => {
    const baseline = perform(d);
    const reports = [sample(baseline.steps[1].syllable.word,.05)];
    expect(perform(d,reports).parsed.label).not.toBe(baseline.parsed.label);
    expect(perform({...d,personal:false},reports).parsed.label).toBe(baseline.parsed.label);
  });
});

describe("path operations", () => {
  it("preserves major bends and rejects unusable samples", () => {
    expect(simplify([{at:NaN,y:0}])).toEqual([]);
    const s = simplify(Array.from({length:401},(_,i)=>({at:i/400,y:.5-.5*Math.cos(i/400*4*Math.PI)})));
    expect(s.length).toBeLessThanOrEqual(7);
    expect(s.filter(p=>p.y>.96)).toHaveLength(2);
    expect(s.every((p,i)=>!i || p.at-s[i-1].at >= GAP-1e-6)).toBe(true);
    expect(s[0].at).toBe(EDGE);
  });
  it("inserts up to capacity without violating timing and can remix long text", () => {
    const steps = [stop(.87,.8)];
    for (let i=1;i<7;i++) expect(insert(steps)).toBeGreaterThanOrEqual(0);
    expect(insert(steps)).toBe(-1);
    const text = "ॐ नमो भगवते वासुदेवाय ".repeat(3);
    const path = remix(perform({...d,source:"text",text}));
    for (const targets of [steps,path]) {
      expect(targets.length).toBeLessThanOrEqual(7);
      expect(targets.every((p,i)=>!i || p.at-targets[i-1].at>=GAP-1e-6)).toBe(true);
    }
  });
});
