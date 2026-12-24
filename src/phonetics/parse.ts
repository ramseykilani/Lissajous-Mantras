import { parseScripts } from "./scripts.js";
import { profileFor, sanskritMani, tibetanMani } from "./recitations.js";
import { getTarget } from "./registry.js";
import type { ParsedMantra, TimedTarget } from "./types.js";

/**
 * Knot times: even distribution across [0, 1].
 */
export function layoutTimes(n: number): number[] {
  if (n === 0) return [];
  if (n === 1) return [0.5];

  const times: number[] = [];
  for (let i = 0; i < n; i++) {
    times.push(i / (n - 1));
  }
  return times;
}

/** Durations are centered on their targets. Half-beat boundaries give
 * silence room to open and close, even on single-phoneme inputs. */
export function retime(timed: TimedTarget[]) {
  let total = 0;
  for (let i = 1; i < timed.length; i++) {
    total += (timed[i-1].target.beats + timed[i].target.beats) / 2;
    timed[i].t = total;
  }
  for (const pt of timed) pt.t /= total;
}

// Identity also keys the continuous-track cache. Never mutate a cached score.
let memoInput: string | null = null;
let memoResult: ParsedMantra | null = null;

export function parseMantra(input: string): ParsedMantra {
  if (input === memoInput && memoResult) return memoResult;

  const { ids, iasts, iast, unknown, label, ipa, proxy, phones } = parseScripts(input);
  const reading=profileFor(label);
  const local=label.includes("[") || reading && !reading.language.startsWith("Sanskrit");
  const timed: TimedTarget[] = ids.map((id,i)=>{
    const target=getTarget(id);
    const p=phones[i-1];
    if(p?.rounding!==undefined) target.rounding=p.rounding;
    if(p?.voiced!==undefined) target.ghosa=Number(p.voiced);
    return {t:0,id,iast:p && (local || p.rounding!==undefined || p.symbol==="ʔ") ? p.symbol : iasts[i]!,target,
      ...(p ? {phone:p.symbol} : {}),...(p?.notation ? {notation:p.notation} : {}),
      ...(p?.cue ? {articulation:p.cue} : {})};
  });

  if(label===sanskritMani || label===tibetanMani) {
    for(const p of timed) {
      if(p.id==="o") p.articulation="Round for o";
      if(p.id==="a") p.articulation=label===sanskritMani ? "Short central a" : "Open to a";
      if(p.id==="nna") p.articulation="Curl the tongue tip";
      if(p.id==="e") p.articulation="Lift into e";
    }
  }
  retime(timed);

  // Contextualize silence: inherit sthāna from nearest neighbor
  // so the envelope opens/closes along the correct trajectory.
  for (let i = 0; i < timed.length; i++) {
    if (timed[i]!.id === "silence") {
      let neighbor = timed[i + 1];
      if (!neighbor || neighbor.id === "silence") {
        neighbor = timed[i - 1];
      }
      if (neighbor && neighbor.id !== "silence") {
        timed[i]!.target.s = i > 0 && neighbor.target.nasal ? 1 : neighbor.target.s;
        timed[i]!.target.ghosa = neighbor.target.ghosa;
        timed[i]!.target.rounding=neighbor.target.rounding;
        timed[i]!.target.referenceRounding=neighbor.target.referenceRounding;
        timed[i]!.target.baseS=neighbor.target.baseS;
        timed[i]!.target.baseGhosa=neighbor.target.baseGhosa;
        timed[i]!.target.p = 0;
        timed[i]!.target.E = 0;
      }
    }
  }

  const result: ParsedMantra = {
    label, ipa, proxy,
    romanization: iast,
    timed,
    unknown,
  };
  memoInput = input;
  memoResult = result;
  return result;
}
