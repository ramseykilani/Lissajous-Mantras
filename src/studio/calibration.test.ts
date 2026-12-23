import { describe, expect, it } from "vitest";
import { blank, merge, readNotebook } from "./storage";
import { checkErrors, savedChecks, contenders, coverage, evaluateTrials, neutralStop, shuffled, type Answer } from "./calibration";
import { defaultDesign, patterns, type Observation } from "./model";
import { perform } from "./score";
import { match } from "./inverse";
import { learn, readSeed } from "./sounds";

describe("hidden prediction trials",()=>{
  it("offers three different contenders per knot and a range of sounds across the full map",()=>{
    for (const p of patterns) {
      const score=perform({...defaultDesign(),stops:p.stops});
      score.steps.forEach((step,i)=>{
        const open=step.target?.pin ? perform({...defaultDesign(),stops:p.stops.map((s,j)=>i===j ? {...s,pin:undefined} : s)}) : score;
        const options=contenders(step.syllable,open.plan!.options[i]);
        expect(options[0].word).toBe(step.syllable.word);
        expect(new Set(options.map(s=>s.word)).size).toBe(3);
        expect(new Set(options.map(s=>s.vowel)).size).toBe(3);
        expect(new Set(options.map(s=>s.onset)).size).toBe(3);
      });
    }
    const probe=coverage([]);
    expect(probe).toHaveLength(5);
    expect(probe[0].y).toBeLessThan(.21);
    expect(probe[4].y).toBeGreaterThan(.8);
    const order=shuffled(probe,()=>.51);
    expect(order).not.toEqual(probe);
    expect(new Set(order)).toEqual(new Set(probe));
    for (const item of probe) expect(neutralStop(item.word)).toMatchObject({at:.5,y:.5,pin:item.word});
  });
  it("learns outcomes only for the same sound and grip without moving the felt location",()=>{
    const d=defaultDesign();
    const sound=perform(d).steps[0].syllable;
    const vote:Observation={word:sound.word,y:.43,depth:.8,when:0,note:"",clarity:"clear"};
    const base=learn([vote]);
    const positive=learn([{...vote,outcome:{grip:"Heavy",value:"released"}}]);
    const negative=learn([{...vote,outcome:{grip:"Heavy",value:"blunt"}}]);
    const rank=(model:ReturnType<typeof learn>)=>match(d.stops[0],sound,model,d.tuning).local;
    expect(rank(positive)).toBeLessThan(rank(base));
    expect(rank(negative)).toBeGreaterThan(rank(base));
    expect(negative(sound).y).toBe(base(sound).y);
    expect(positive(sound).depth).toBe(base(sound).depth);
    expect(match(d.stops[1],sound,positive,d.tuning).costs.outcome).toBeCloseTo(0);
    expect(positive(readSeed("यां")!).preference).toBeUndefined();
  });
  it("keeps a five-sound check frozen across later answers, deletions and imports",()=>{
    const sounds=coverage([]);
    const answers:Answer[]=sounds.map((s,i)=>({y:s.y/2,depth:s.depth/2,clarity:i ? "clear" : "none"}));
    function attempt(when:number,history:Observation[]) {
      const result=evaluateTrials(sounds,answers,history);
      return result.rows.map(({sound,answer,check})=>({when,word:sound.word,check,note:"",...answer}));
    }
    const first=attempt(11,[]);
    const second=attempt(22,first);
    const journal={...blank(),reports:[...first,...second]};
    const saved=readNotebook(JSON.stringify(journal));
    const checks=savedChecks([...merge(saved,journal).reports,{...first[0],check:undefined}]);
    expect(checks).toHaveLength(2);
    expect(checks[0].when).toBe(22);
    expect(checks[0].complete).toBe(true);
    expect(checks[0].rows.every(r=>r.check.repeated)).toBe(true);
    expect(checks[1].rows.some(r=>r.check.repeated)).toBe(false);
    const before=checkErrors(checks[1].rows),after=checkErrors(checks[0].rows);
    expect(before.count).toBe(4);
    expect(before.total).toBe(5);
    expect(before.base).toEqual(before.personal);
    expect(after.base).toEqual(before.base);
    expect(after.personal!.height).toBeLessThan(before.personal!.height);
    expect(after.personal!.depth).toBeLessThan(before.personal!.depth);
    expect(savedChecks(second.slice(1))[0].complete).toBe(false);
    expect(savedChecks([])).toEqual([]);
    expect(checkErrors([]).base).toBeUndefined();
    for (const check of [null,{}, {...first[0].check,repeated:3}, {...first[0].check,base:{y:1.2,depth:.5}}]) {
      const raw=JSON.stringify({...blank(),reports:[{...first[0],check}]});
      expect(()=>readNotebook(raw)).toThrow();
    }
  });
  it("scores predictions made before training and ignores missing sensations when choosing a winner",()=>{
    const sounds=["गं","श्रीं","हूं"].map(s=>readSeed(s)!);
    const history:Observation[]=[{word:sounds[0].word,y:.15,depth:.7,clarity:"clear",note:"",when:2}];
    const answers:Answer[]=[
      {y:.15,depth:.7,clarity:"clear"},{y:1,depth:.8,clarity:"faint"},{y:.17,depth:.72,clarity:"none"},
    ];
    const result=evaluateTrials(sounds,answers,history,defaultDesign().stops[0]);
    expect(result.rows[0].before.y).toBeCloseTo((sounds[0].y+.15)/2);
    expect(result.count).toBe(2);
    expect(result.closest?.sound.word).toBe(sounds[0].word);
    expect(result.personal!.height).toBeLessThan(result.base!.height);
    expect(result.base!.depth).toBeCloseTo((Math.abs(sounds[0].depth-.7)+Math.abs(sounds[1].depth-.8))/2);
    const misses=evaluateTrials(sounds,answers.map(a=>({...a,clarity:"none"})),history);
    expect(misses.base).toBeUndefined();
    expect(misses.personal).toBeUndefined();
    expect(misses.closest).toBeUndefined();
    expect(history).toHaveLength(1);
    expect(()=>evaluateTrials(sounds,[],history)).toThrow(/Incomplete/);
  });
});
