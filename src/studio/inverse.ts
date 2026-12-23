import { bracket } from "../math/basis";
import { projectKnot } from "../math/synthesis";
import { bound, type Design, type Stop } from "./model";
import { inventory, readSeed, type Estimate, type Predictor, type Syllable } from "./sounds";

type Tuning = Design["tuning"];
export type Match = {
  sound: Syllable;
  estimate: Estimate;
  costs: { height:number; depth:number; gesture:number; tuning:number; reports:number; outcome:number };
  local: number;
};
export type Ranked = Match & { total:number };

// A shared row projects the target once for every possible nucleus.
function projectionCost(projection: ReturnType<typeof projectKnot>, coordinate: number) {
  const { lo, hi, u } = bracket(coordinate);
  const c = projection.coefficients;
  return Math.max(0, 1 - (1 - u) * c[lo] ** 2 - u * c[hi] ** 2);
}
const sq = (x: number) => x*x;
export const entry = (m: Match) => bound(m.estimate.y+m.sound.entry-m.sound.y);
export const exit = (m: Match) => bound(m.estimate.y+m.sound.exit-m.sound.y);

/** Prediction never sees the requested coordinates. This objective is the
 * only place where a candidate meets the current user's request. */
export function match(target: Stop, sound: Syllable, predict: Predictor, tuning: Tuning, projection = predict.spectrum ? projectKnot(target.y) : undefined): Match {
  const estimate = predict(sound);
  if (predict.axis) {
    // Match position exactly when possible. Grip and spelling are allowed to
    // break a tie, never to pull the geometry toward a preferred answer.
    const height=target.weight**2 * sq(estimate.y-target.y);
    return {sound,estimate,costs:{height,depth:0,gesture:0,tuning:0,reports:0,outcome:0},local:height};
  }
  const heavy = target.grip === "Heavy";
  const buzz = target.grip === "Unsettled";
  const air = bound((heavy ? 1 : .08) + tuning.aspiration);
  const open = bound((heavy ? .64 : buzz ? .32 : .95) + .65*tuning.openness);
  const place = bound(.5 + tuning.phase*.5);
  const cost = {
    height: (78 + 55*target.weight) * sq(estimate.y-target.y) +
      (projection ? 2 * projectionCost(projection,estimate.y) + .7*(sq(sound.entry-target.y)+sq(sound.exit-target.y)) : 0),
    depth: (5 + 3*target.weight) * sq(estimate.depth-target.depth),
    gesture: 1.95*sq(sound.aspiration-air) + 1.45*sq(sound.openness-open) +
      (heavy ? 1.35*sound.soft : .9*(1-sound.voice)) +
      (buzz ? (sound.coda === "ma" ? 0 : sound.coda === "nga" ? .72 : 1.28) :
        heavy ? (sound.coda === "ma" ? .49 : .04) :
        .29*(1-sound.soft)+(sound.coda === "nga" ? .41 : 0)),
    tuning: 2.6*Math.abs(tuning.phase)*sq(place-sound.place),
    reports: 1.8*estimate.avoidance - .12*estimate.support/(estimate.support+1),
    outcome: -.95*(estimate.preference?.[target.grip] ?? 0),
  };
  return { sound, estimate, costs:cost, local:cost.height+cost.depth+cost.gesture+cost.tuning+cost.reports+cost.outcome };
}

/** Penalize a difficult coda-to-onset transition especially if the two
 * nuclei are close in time. Preserve the requested direction and slope. */
export function transition(a: Match, b: Match, from: Stop, to: Stop, connection: number) {
  const pace = .19/(to.at-from.at);
  const jump = entry(b)-exit(a);
  const slopeError = (b.estimate.y-a.estimate.y) - (to.y-from.y);
  const codaPlace = a.sound.coda === "ma" ? 1 : a.sound.coda === "nga" ? 0 : .5;
  return 5*sq(slopeError) + connection*pace*(
    1.25*sq(jump) + .49*sq(codaPlace-b.sound.place) +
    .42*sq(a.sound.openness-b.sound.openness) + .18*sq(a.estimate.depth-b.estimate.depth)
  );
}

export type Plan = { path: Ranked[]; options: Ranked[][]; cost: number };

/** Exact dynamic programming on the complete inventory. Sort incoming
 * partial routes by their accumulated cost. Every transition costs >= 0,
 * so after the running minimum is reached no later entry can improve it.
 * The backward pass gives the cost of forcing any one option, including
 * the best predecessor AND the best continuation through the phrase.
 * No quadratic edge matrix or fixed local shortlist is necessary. */
export function solve(stops:Stop[], tuning:Tuning, predict:Predictor, pool=inventory(predict.spectrum,predict.axis)): Plan {
  if (!stops.length || !pool.length) throw new Error("No path to solve");
  const rows=stops.map(target=>{
    const projection=predict.spectrum ? projectKnot(target.y) : undefined;
    const pin=target.pin ? readSeed(target.pin,predict.spectrum,predict.axis) : null;
    if (target.pin && !pin) throw new Error("Unknown pinned syllable");
    return (pin ? [pin] : pool).map(s=>match(target,s,predict,tuning,projection));
  });
  if (predict.axis) {
    const ranked=rows.map((row,i)=>{
      const grip=stops[i].grip;
      // Match target height exactly first, then break ties by the requested
      // feeling (open/clear, breathy/aspirated, or humming/nasal) and simplicity.
      const preference=({sound:s}:Match)=>{
        const openPure = Number(!s.coda && !s.aspiration && s.openness === 1);
        const airy = s.aspiration;
        const hum = s.nasal;
        const bonus = grip==="Unsettled" ? hum*12 + Number(s.word==="ॐ")*2
          : grip==="Heavy" ? airy*12 + Number(!s.coda)*2
          : openPure*10 + Number(!s.onset)*4 + Number(!s.coda)*2;
        const simplicity = (s.ids.length===1 ? 3 : s.ids.length===2 ? 2 : 1)
          + Number(s.iast.normalize("NFD").length===1);
        return bonus + 2*s.voice + Number(s.openness>0) + simplicity;
      };
      return row.sort((a,b)=>a.local-b.local || preference(b)-preference(a));
    });
    const cost=ranked.reduce((total,row)=>total+row[0].local,0);
    const options=ranked.map(row=>row.map(item=>({...item,total:cost+(item.local-row[0].local)})));
    return {path:options.map(row=>row[0]),options,cost};
  }
  const costs:number[][]=[rows[0].map(item=>item.local)];
  const back:number[][]=[[]];
  function cheapestFirst(values:number[]) {
    return values.map((_,k)=>k).sort((a,b)=>values[a]-values[b]);
  }
  for (let i=1;i<rows.length;i++) {
    const partial=costs[i-1];
    const order=cheapestFirst(partial);
    back[i]=[];
    costs[i]=rows[i].map((item,j)=>{
      let best=Infinity;
      for (let h=0;h<order.length;h++) {
        const k=order[h];
        if (partial[k]>=best) break;
        const route=partial[k]+transition(rows[i-1][k],item,stops[i-1],stops[i],tuning.connection);
        if (route<best) {
          best=route;
          back[i][j]=k;
        }
      }
      return best+item.local;
    });
  }
  const final=costs.at(-1)!;
  const cost=Math.min(...final);
  let chosen=final.indexOf(cost);
  const path:Ranked[]=[],options:Ranked[][]=[];
  let suffix=rows.at(-1)!.map(()=>0);
  for (let i=rows.length-1;i>=0;i--) {
    const ranked=rows[i].map(({sound,estimate,costs:localCosts,local},j)=>({
      sound,estimate,costs:localCosts,local,total:costs[i][j]+suffix[j],
    }));
    path[i]=ranked[chosen];
    options[i]=ranked.sort((a,b)=>a.total-b.total);
    if (i===0) break;
    chosen=back[i][chosen];
    const partial=rows[i].map((item,k)=>item.local+suffix[k]);
    const order=cheapestFirst(partial);
    suffix=rows[i-1].map(item=>{
      let best=Infinity;
      for (let h=0;h<order.length;h++) {
        const k=order[h];
        if (partial[k]>=best) break;
        const route=partial[k]+transition(item,rows[i][k],stops[i-1],stops[i],tuning.connection);
        if (route<best) best=route;
      }
      return best;
    });
  }
  return {path,options,cost};
}
