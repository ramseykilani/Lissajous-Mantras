import { describe, expect, it } from "vitest";
import { bodyAt, fullAxis, lipAdjustment, trajectoryVisits, verticality } from "../math/ellipse";
import { studioComparisons as comparisons, readPair, studioReading } from "../phonetics/comparisons";
import { lipPhones } from "../phonetics/notation";
import { parseMantra } from "../phonetics/parse";
import { studioCatalogue as catalogue, namedRecitation, profileFor, proxyText } from "../phonetics/recitations";
import { getTarget } from "../phonetics/registry";
import { sources } from "../phonetics/sources";
import { axisSequences, axisSounds, axisSpelling, fitAxisSeed } from "./axis-fit";
import { defaultDesign, stop } from "./model";
import { muPaths } from "./mu-panel";
import { newRun, readRun, roundingComparison, trialPath } from "./observations";
import { repertoire } from "./presets";
import { perform, readChant } from "./score";
import { shapeCSV } from "./shape-csv";
import { readSeed } from "./sounds";

const draft={...defaultDesign(),axis:fullAxis,source:"text" as const};
const chant=(text:string)=>perform({...draft,text});
const marks=(text:string)=>chant(text).parsed.timed.slice(1,-1);
const cards=[...repertoire.flat(),...comparisons.map(x=>[x.name,x.model])];

// Independent fixtures for each practice convention. A space here is a
// syllable boundary in the reading, never a silent break in the motion.
const readings:Record<string,string>={
  aum:"ɐum",shiva:"ɐum n̪ɐ mɐh ɕi ʋaː jɐ",ganapati:"ɐum ɡɐŋ ɡɐ ɳɐ pɐ t̪ɐ jeː n̪ɐ mɐh",
  mani:"ɐum mɐ ɳi pɐd̪ meː ɦuːm",peme:"om ma ni pe me huŋ",
  vasudeva:"ɐum n̪ɐ moː bʱɐ ɡɐ ʋɐ t̪eː ʋaː su d̪eː ʋaː jɐ",soham:"soː ɦɐm",
  lam:"lɐm",vam:"ʋɐm",ram:"rɐm",yam:"jɐm",ham:"ɦɐm",
  "ai-nasal":"aɪ̯m",shrim:"ɕriːm",hrim:"ɦriːm",klim:"kliːm",krim:"kriːm",gam:"ɡɐm",hum:"ɦuːm",
  elohim:"e lo ˈhim",bismillah:"bis mil ˈlaːh","sat-nam":"sət̪ naːm",gate:"ɡɐ t̪eː ɡɐ t̪eː",
  ehyeh:"eh ˈje",shanti:"ɕaːn̪ t̪i",mu:"mɯᵝ",maat:"mɑ ʔɑːt","wu-wei":"u˧˥ weɪ̯˧˥",
  "ein-sof":"en sof",abraxas:"a ˈvra ksas",
  aim:"aɪ̯m",amen:"ɑː ˈmɛn","amen-he":"a ˈmen",
  amin:"ʔaː ˈmiːn","a-un":"a ɯᵝɴ",shalom:"ʃa ˈlom",salam:"sa ˈlaːm",
  "mu-rounded":"mu","mu-unrounded":"mɯ","amen-ay":"eɪ̯ ˈmɛn"
};
describe("Pronunciation across the entire catalogue",()=>{
  it("covers every displayed card, including repeated cards, and all alternate readings",()=>{
    expect(cards.length).toBe(41);
    expect(new Set(cards.map(([,label])=>label)).size).toBe(37);
    expect(catalogue.map(r=>r.id).sort()).toEqual(Object.keys(readings).sort());
    expect(new Set(catalogue.map(r=>r.label)).size).toBe(catalogue.length);
    for(const [name,label] of cards) {
      expect(profileFor(label),name).toBeTruthy();
      expect(chant(name).parsed.label,name).toBe(label);
    }
  });
  it("opens legacy Om links with the single Studio entry",()=>{
    expect(comparisons.filter(r=>r.name==="Om")).toHaveLength(1);
    expect(readPair("om,om-nasal",studioReading)?.map(r=>r.model)).toEqual(["ॐ","ॐ"]);
  });
  it.each(catalogue)("maps $id through every syllable, correctly paced and reproducible",reading=>{
    const q=chant(reading.label);
    const pts=q.parsed.timed.slice(1,-1);
    expect(q.parsed.label).toBe(reading.label);
    expect(q.parsed.ipa).toBe(readings[reading.id]);
    expect(q.parsed.unknown).toEqual([]);
    expect(q.steps.map(s=>s.syllable.ipa).join(" ")).toBe(readings[reading.id]);
    expect(q.steps.flatMap(s=>s.syllable.ids)).toEqual(pts.map(p=>p.id));
    expect(pts.map(p=>p.id)).toEqual(reading.parts.flatMap(p=>p.phones.map(x=>x.id)));
    expect(pts.map(p=>p.id)).toEqual(parseMantra(proxyText(reading)).timed.slice(1,-1).map(p=>p.id));
    expect(reading.sources.length).toBeGreaterThan(0);
    expect(reading.sources.every(k=>new URL(sources[k][1]).protocol==="https:")).toBe(true);
    for(const alias of reading.aliases ?? []) expect(namedRecitation(alias),alias).toBe(reading);
    for(const step of q.steps) {
      expect(step.estimate.y).toBeCloseTo(q.pose(step.at).focus,11);
      expect(step.at).toBeGreaterThanOrEqual(step.start);
      expect(step.at).toBeLessThanOrEqual(step.end);
    }
    for(const p of pts) {
      expect(q.pose(p.t).ellipse!.v).toBeCloseTo(verticality(p.target),11);
      expect(p.focus).toBeCloseTo(bodyAt(verticality(p.target),fullAxis),11);
    }
    for(let i=0;i<129;i++) {
      const area=q.pose(i/128).ellipse!.area;
      if(i===0 || i===128) expect(area).toBe(0);
      else expect(area).toBeGreaterThan(0);
    }
    const run=newRun(q);
    run.points[0].felt=.4;
    expect(readRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
  });
  it("reproduces each movement from its published IPA, including spoken endings",()=>{
    // A closing [m] can be written as m or ṃ, and [h] can represent a
    // visarga. The sound and resulting path must agree across spellings.
    for(const [id,ipa] of Object.entries(readings)) {
      const q=chant(catalogue.find(r=>r.id===id)!.label);
      const copy=chant("["+ipa+"]");
      const physical=(score:typeof q)=>score.parsed.timed.slice(1,-1).map(({phone,t,target})=>
        [phone,t,target.s,target.p,target.ghosa,target.rounding,target.referenceRounding]);
      expect(copy.parsed.unknown,id).toEqual([]);
      expect(physical(copy),id).toEqual(physical(q));
      expect(copy.steps.map(step=>step.syllable.ipa),id).toEqual(ipa.split(" "));
      const run=newRun(copy);
      run.points[0].felt=.5;
      expect(readRun(run),id).toEqual(run);
      for(let i=0;i<=256;i++) expect(copy.pose(i/256).focus,id).toBeCloseTo(q.pose(i/256).focus,12);
    }
  });
  it("keeps a non-syllabic glide with its stressed or toned nucleus through editing",()=>{
    for(const input of ["[weɪ̯˧˥]","[ˈvra]","[eɪ̯]","[ʔɑːt]","[ˈlaːh]"]) {
      const sound=readSeed(input,false,fullAxis)!;
      expect(sound.word).toEqual(input);
      expect(sound.ipa).toEqual(input.slice(1,-1));
      const q=perform({...draft,source:"body",stops:[{...stop(.35,.3),pin:"उ"},{...stop(.7,.5),pin:input}]});
      expect(q.steps[1].syllable.ipa).toBe(input.slice(1,-1));
      expect(q.parsed.timed.slice(q.steps[1].first,-1).map(p=>p.notation ?? p.phone).join("")).toBe(input.slice(1,-1));
    }
    expect(marks("[eh ˈje]")[1].id).toBe("ha");
    expect(marks("[bis mil ˈlaːh]").at(-1)!.id).toBe("ha");
    expect(marks("[a ˈvra ksas]")[1].iast).toBe("v");
    expect(chant("[mɑ ʔɑːt]").steps[1].syllable.cue).toContain("glottis");
  });
  it("keeps the final phones, glides and clusters without spelling-based extra vowels",()=>{
    const ids=(text:string)=>marks(text).map(p=>p.id).join(" ");
    expect(ids("Elohim")).toBe("e la o ha i ma");
    expect(ids("Ehyeh")).toBe("e ha ya e");
    expect(ids("Ein Sof")).toBe("e na sa o fa");
    expect(ids("Bismillah")).toBe("ba i sa ma i la la aa ha");
    expect(ids("Sat Nam")).toBe("sa a ta na aa ma");
    expect(ids("Wu Wei")).toBe("u va e i");
    expect(ids("Shanti")).toBe("sha aa na ta i");
    expect(ids("Abraxas")).toBe("a fa ra a ka sa a sa");
    expect(marks("Abraxas")[1].target.ghosa).toBe(1);
    expect(marks("Ein Sof").at(-1)!.target.ghosa).toBe(0);
    expect(marks("Ma'at")[2].iast).toBe("ʔ");
    expect(ids("Om Gam Ganapataye Namaha").split(" ").slice(0,6)).toEqual(["a","u","ma","ga","a","nga"]);
    expect(ids("gaṃ")).toBe("ga a anusvara");
    expect(ids("Om Namah Shivaya")).toBe("a u ma na a ma a visarga sha i va aa ya a");
    expect(ids("Om Namo Bhagavate Vasudevaya")).toContain("bha a ga a va a ta e va aa sa u da e va aa ya a");
    // Flexible everyday Latin spellings parse cleanly without unknowns
    expect(ids("so ham")).toBe("sa o ha a anusvara");
    expect(ids("shreem")).toBe("sha ra ii anusvara");
    expect(ids("om shanti")).toBe("a u ma sha a na ta i");
    expect(ids("hung")).toBe("ha u nga");
    expect(ids("swaha")).toBe("sa va a ha a");
    expect(ids("ee")).toBe("ii");
    expect(ids("oo")).toBe("uu");
  });
});

describe("Lip contrasts and their inverse",()=>{
  it("recovers every one-, two- and three-part candidate from the displayed spelling",()=>{
    let count=0,withLips=0;
    for(const n of [1,2,3]) for(const parts of axisSequences(n)) {
      const word=axisSpelling(parts);
      const score=parseMantra(readChant(word));
      const stored=parseMantra(score.label);
      const valid=[score,stored].every(q=>q.unknown.length===0 && q.timed.length===parts.length+2 &&
        parts.every((p,i)=>Math.abs(verticality(q.timed[i+1].target)-p.v)<1e-12));
      if(!valid) throw new Error("Inverse mismatch for "+word);
      count++;
      if(parts.some(p=>p.refined)) withLips++;
    }
    expect({count,withLips}).toEqual({count:7363,withLips:2515});
  });
  it("is continuous in rounding, without moving any reference gesture",()=>{
    for(const p of axisSounds.filter(x=>!x.refined)) {
      const base=getTarget(p.id);
      expect(lipAdjustment(base)).toBe(0);
      expect(verticality(base)).toBeCloseTo(verticality({...base,rounding:base.referenceRounding}),12);
    }
    for(let i=0;i<=100;i++) {
      expect(bodyAt(verticality({...getTarget("u"),rounding:i/100}),fullAxis)).toBeCloseTo(.625-i/800,12);
    }
    expect(getTarget("ma").rounding).toBe(0);
    expect(getTarget("o").rounding).toBe(1);
    expect(marks("Wu Wei")[1].target.rounding).toBe(1);
    expect(marks("oṃ namaḥ śivāya").find(p=>p.id==="va")!.target.rounding).toBe(0);
    expect(marks("A–Un")[1].target.rounding).toBe(.5);
    expect(marks("/mu/")[1].target.rounding).toBe(1);
  });
  it.each(lipPhones)("retains IPA [$symbol] in the forward model, a pin, a mixed path and a saved report",p=>{
    const word="["+p.symbol+"]";
    const t=marks(word)[0];
    expect(t.id).toBe(p.id);
    expect(t.target.rounding).toBe(p.rounding);
    expect(t.target.referenceRounding).toBe(getTarget(p.id).rounding);
    const y=bodyAt(verticality(t.target),fullAxis);
    const pin=readSeed(word,false,fullAxis)!;
    expect(pin.word).toBe(word);
    expect(pin.y).toBeCloseTo(y,12);
    const q=perform({...draft,source:"body",stops:[{...stop(.2,.5),pin:"उ"},{...stop(.7,y),pin:word}]});
    expect(q.pose(.7).focus).toBeCloseTo(y,12);
    const run=newRun(q);
    run.points[1].felt=.32;
    expect(readRun(run)).toEqual(run);
    const options=fitAxisSeed([stop(.5,y)],fullAxis);
    expect(options.ties.some(x=>x.word===word)).toBe(true);
  });
  it("retraces the correct subarc for each vowel and leaves the full Aum sweep unchanged",()=>{
    const aV=verticality(getTarget("a")), mV=verticality(getTarget("ma"));
    for(const [name,endHeight] of [["無",.5625],["[mɯ]",.625],["मु",.5]] as const) {
      const paths=muPaths({...draft,text:name},name);
      const uV=(2*Math.acos(Math.sqrt(endHeight)))/Math.PI;
      expect(paths.fraction).toBeCloseTo((uV-mV)/(aV-mV),12);
      const stops=[stop(.2,.975),stop(.8,endHeight)];
      const result=fitAxisSeed(stops,fullAxis);
      expect(result.winner.gap).toBeCloseTo(0,12);
      expect(result.ties.some(t=>t.parts[0].id==="ma" && t.parts[1].id==="u")).toBe(true);
      for(const {word} of result.ties) {
        const m=marks(word);
        expect(m.length,word).toBe(2);
        expect(m[1].focus,word).toBeCloseTo(endHeight,11);
      }
      for(let n=0;n<=32;n++) {
        const [,mu,back]=paths.at(n/32,true);
        expect(mu.ellipse!.v).toBeCloseTo(back.ellipse!.v,12);
        expect(paths.aum.pose(n/32).ellipse!.v).toBeCloseTo(1-n/32,12);
      }
    }
  });
  it("preserves the old Mu prediction without accepting it as a rounded-model observation",()=>{
    const run=newRun(chant("Mu"));
    run.points[0].felt=.6;
    run.points[1].v=.5;
    expect(()=>readRun(run)).toThrow();
    run.rule="sweep-2";
    expect(readRun(run)).toEqual(run);
    const old=newRun(chant("Om Gam Ganapataye Namah"));
    old.rule="sweep-2";
    old.points[0].felt="none";
    old.points=old.points.map(p=>p.id==="nga" ? {...p,id:"anusvara",v:verticality(getTarget("anusvara"))} : p);
    expect(readRun(old)).toEqual(old);
  });
  it("includes the IPA and the exact baseline adjustment at a CSV landmark",()=>{
    const csv=shapeCSV(chant("Mu"),10).trim().split("\r\n").map(row=>row.split(","));
    const vowel=csv.find(row=>row[2]==="u")!;
    const shift=verticality({...getTarget("u"),rounding:.5})-verticality(getTarget("u"));
    expect(vowel.slice(csv[0].indexOf("landmark_ipa"),csv[0].indexOf("lip_shift_s"))).toEqual(["ɯᵝ","0.5","1"]);
    expect(Number(vowel[csv[0].indexOf("lip_shift_s")])).toBeCloseTo(shift,12);
    expect(vowel[11]).toBe("0.5625");
  });
});

describe("Movement inside a syllable",()=>{
  it("keeps each diphthong as one nucleus with the onset and release of the glide",()=>{
    for(const [label,endId] of [["ai","i"],["au","u"]] as const) {
      const q=chant(label);
      expect(q.steps).toHaveLength(1);
      const visits=trajectoryVisits(q.parsed);
      expect(visits.map(p=>p.v)).toEqual([verticality(getTarget("a")),verticality(getTarget(label)),verticality(getTarget(endId))]);
      expect(visits[1].t).toBe(q.steps[0].at);
      for(const p of visits) expect(q.pose(p.t).ellipse!.v).toBeCloseTo(p.v,12);
      expect(q.pose(.7).ellipse!.v).toBeLessThan(q.pose(.3).ellipse!.v);
    }
  });
  it("maps Aim, Aiṃ and /aɪ̯m/ identically while distinguishing their glide and pacing from Aum",()=>{
    const aum=chant("ॐ");
    const ref=chant("aiṃ");
    for(const text of ["aiṃ","Aim","/aɪ̯m/"]) {
      const q=chant(text);
      expect(q.steps).toHaveLength(1);
      expect(q.parsed.timed[1].id).toBe("ai");
      expect(q.parsed.timed[1].focus).toBeCloseTo(bodyAt(verticality(getTarget("ai")),fullAxis),12);
      expect(q.parsed.timed[2].focus).toBeCloseTo(.975,12);
      const path=trialPath(newRun(q));
      for(let j=0;j<=1000;j++) {
        const t=j/1000;
        expect(q.pose(t).ellipse).toEqual(ref.pose(t).ellipse);
        expect(path(t)).toEqual(ref.pose(t).ellipse);
      }
    }
    expect(ref.pose(.5).ellipse!.v).not.toBeCloseTo(aum.pose(.5).ellipse!.v,2);
  });
  it("preserves pinned times and replays glides in order, including turns",()=>{
    const q=perform({...draft,source:"body",stops:[
      {...stop(.14,.44),pin:"ऐ"},{...stop(.62,.25),pin:"औ"},{...stop(.9,.44),pin:"ऐ"}
    ]});
    expect(q.steps.map(step=>step.at)).toEqual([.14,.62,.9]);
    const points=trajectoryVisits(q.parsed);
    expect(points.length).toBe(9);
    for(const {t,v} of points) expect(q.pose(t).ellipse!.v).toBeCloseTo(v,12);
    const trial=newRun(q);
    trial.points[0].felt=.4;
    const saved=trialPath(readRun(trial));
    for(let i=0;i<=120;i++) expect(saved(i/120).v).toBeCloseTo(q.pose(i/120).ellipse!.v,12);
  });
  it("scores both lip hypotheses against identical reports, omitting unchanged or missing marks",()=>{
    const run=newRun(chant("Mu"));
    run.points[0].felt=.9;
    expect(roundingComparison([run],"marks")).toBeUndefined();
    run.points[1].felt=.5625;
    expect(roundingComparison([run],"marks")).toEqual({count:1,refined:0,base:.0625});
    run.points[1].felt=.5;
    expect(roundingComparison([run],"marks")).toEqual({count:1,refined:.0625,base:0});
    run.points[1].felt=.53125;
    expect(roundingComparison([run],"marks")).toEqual({count:1,refined:.03125,base:.03125});
    run.points[1].felt="none";
    expect(roundingComparison([run],"marks")).toBeUndefined();
    const q=chant("Mu"),trace=newRun(q);
    trace.trace=Array.from({length:129},(_,i)=>q.pose(i/128).focus);
    const drawing=roundingComparison([trace],"drawing")!;
    expect(drawing.count).toBe(1);
    expect(drawing.refined).toBeLessThan(1e-4);
    expect(drawing.base).toBeGreaterThan(.025);
    expect(roundingComparison([trace],"marks")).toBeUndefined();
    expect(roundingComparison([{...trace,rule:"sweep-2"}],"drawing")).toBeUndefined();
  });
});
