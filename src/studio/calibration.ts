import type { Ranked } from "./inverse";
import { stop, type Check, type Observation, type Stop } from "./model";
import { inventory, learn, type Syllable } from "./sounds";

/** Two probes. Local auditions keep the current choice and try contrasting
 * alternatives. A map check covers five heights, favoring a new vowel or
 * articulation in regions where previous reports have already been logged. */
export function contenders(current:Syllable,ranked:Ranked[]):Syllable[] {
  const chosen=[current];
  for (const distinct of [true,false]) {
    for (const {sound} of ranked) {
      if (chosen.some(s=>s.word===sound.word || (distinct && (s.onset===sound.onset || s.vowel===sound.vowel)))) continue;
      chosen.push(sound);
      if (chosen.length===3) return chosen;
    }
  }
  return chosen;
}

export function coverage(reports:Observation[],spectrum=false) {
  const predict=learn(reports,spectrum);
  const sounds=inventory(spectrum);
  const tried=new Set(reports.map(r=>r.word));
  return [.12,.34,.54,.73,.90].map((y,i)=>{
    const depth=(i%2 ? .32 : .7);
    const candidates=sounds.filter(s=>Math.abs(s.y-y)<.082);
    let best=Infinity,choice=candidates[0];
    for (const s of candidates) {
      const p=predict(s);
      // Keep a familiar comparison on alternating bands, and otherwise
      // explore the neighborhood of a learned vowel with a new onset.
      const seen=tried.has(s.word);
      const covered=p.support/(1+p.support);
      const cost=5*Math.abs(s.y-y)+Math.abs(s.depth-depth)+.25*(1-s.voice)+
        (seen ? (i%2 ? -.6 : .65) : -.5*covered)+.45*p.avoidance;
      if (cost<best) { best=cost; choice=s; }
    }
    return choice;
  });
}

export function shuffled<T>(items:T[],random:()=>number=Math.random) {
  const order=items.slice();
  for (let i=order.length-1;i>0;i--) {
    const j=Math.floor(random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}

export type Answer = Pick<Observation,"y"|"depth"|"clarity">;

export function evaluateTrials(sounds:Syllable[],answers:Answer[],history:Observation[],target?:Stop) {
  if (!sounds.length || sounds.length!==answers.length) throw new Error("Incomplete set of trials");
  // Freeze and score both maps BEFORE the answers have any weight.
  const predict=learn(history,sounds[0].spectrum);
  const seen=new Set(history.map(r=>r.word));
  const rows=sounds.map((sound,i)=>{
    const before=predict(sound),answer=answers[i];
    const present=answer.clarity!=="none";
    const distance=target && present ? Math.hypot(answer.y-target.y,answer.depth-target.depth) : Infinity;
    const check:Check={
      base:{y:sound.y,depth:sound.depth},personal:{y:before.y,depth:before.depth},repeated:seen.has(sound.word),
    };
    return {sound,before,answer,distance,present,check};
  });
  const felt=rows.filter(s=>s.present);
  const closest=target && felt.length ? felt.reduce((a,b)=>a.distance<=b.distance ? a:b) : undefined;
  const {base,personal}=checkErrors(rows.map(({answer,check})=>({...answer,check})));
  return {rows,count:felt.length,base,personal,closest};
}

/** Use identical timing, register, depth and intensity while auditioning.
 * The invitation to listen must not encode either model's prediction. */
export function neutralStop(word:string):Stop {
  return {...stop(.5,.5,"Tight",.5,.75),pin:word};
}

type CheckedAnswer=Answer & {check:Check};
export type CheckedReport=Observation & {check:Check};

export function checkErrors(rows:CheckedAnswer[]) {
  const felt=rows.filter(r=>r.clarity!=="none");
  function errors(model:"base"|"personal") {
    if (!felt.length) return;
    const average=(field:"y"|"depth")=>
      felt.reduce((sum,r)=>sum+Math.abs(r[field]-r.check[model][field]),0)/felt.length;
    return {height:average("y"),depth:average("depth")};
  }
  return {count:felt.length,total:rows.length,base:errors("base"),personal:errors("personal")};
}

/** Only five-sound checks belong here. Ordinary logs can reveal a
 * prediction, and the three alternatives deliberately favor a knot. */
export function savedChecks(reports:Observation[]) {
  const groups=new Map<number,CheckedReport[]>();
  for (const r of reports) {
    if (!r.check) continue;
    const group=groups.get(r.when) ?? [];
    group.push({...r,check:r.check});
    groups.set(r.when,group);
  }
  return Array.from(groups,([when,rows])=>({
    when,rows,complete:rows.length===5 && new Set(rows.map(r=>r.word)).size===5,
  })).sort((a,b)=>b.when-a.when);
}
