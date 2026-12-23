import { articulationPath, audibleLimit, verticality } from "../math/ellipse.js";
import { parseMantra } from "./parse.js";
import type { ParsedMantra } from "./types.js";
import { parallels } from "./recitations.js";

// Display and analysis resolve the same native label in Classic and Studio.
const languages:Record<string,string>={"Modern Hebrew":"he",Arabic:"ar",English:"en",Japanese:"ja"};
export const comparisons=parallels.map(r=>{
  const seed=r.id==="ai-nasal" || r.id==="hum";
  const name=r.id==="a-un" ? "A–Un" : r.reading[0].toUpperCase()+r.reading.slice(1);
  const language=seed ? "Bīja" : r.id==="aim" ? "Variant" : r.language;
  return {id:r.id,name,native:r.label,language,lang:languages[r.language]??"sa",model:r.label,note:r.note};
});

export type Reading = typeof comparisons[number];
export function reading(id: string) {
  return comparisons.find(item => item.id === id);
}
export type Pair = [Reading, Reading];
export function readPair(value: string | null): Pair | undefined {
  const keys = value?.split(",");
  if (keys?.length !== 2) return;
  const a = reading(keys[0]), b = reading(keys[1]);
  if (a && b) return [a, b];
}

/** Position the two clocks independently, so different lengths and beat
 * weights cannot turn a comparison of two endings into a mid-vowel blend. */
export function endingTime(score: ParsedMantra) {
  return score.timed[score.timed.length - 2].t;
}

/** With the common clock, any monotonic path between the two outer
 * landmarks has the same motion. Test the gestures rather than titles. */
function fullSweep(points:ParsedMantra["timed"]) {
  const path=articulationPath(points.map(p=>({id:p.id,v:verticality(p.target)})));
  return path[0]?.v===1-audibleLimit && path.at(-1)?.v===audibleLimit &&
    path.every((p,i)=>i===0 || p.v<=path[i-1].v);
}

export function explainPair([a, b]: Pair, studio = false, spectrum = false, ellipse = false) {
  const [first, second] = [a, b].map(word => parseMantra(word.model).timed.slice(1,-1));
  const left = first[first.length-1], right = second[second.length-1];
  const endings = [left.id, right.id];
  if (a === b) return "Both sides use the same sounds. Choose another word to see what changes.";
  if (ellipse && fullSweep(first) && fullSweep(second) && first.length!==second.length) {
    return "Both readings end with the same [m] hum. The vowels pass through different landmarks, yet both travel the full span without turning. At constant speed the two movements coincide.";
  }
  if (endings.includes("ma") && endings.includes("anusvara")) {
    const same = first.length === second.length && first.slice(0,-1).every((pt,i) => pt.id === second[i].id);
    const intro = same ? "Same vowel and closing hum. Only the written endings differ. " :
      "Different vowels lead to the same closing hum. ";
    if (ellipse) return intro+(same ? "These readings of m and ṃ give the same motion throughout." :
      "Both m and ṃ are realized as [m] here, so they reach the same wide oval.");
    if (spectrum) return intro+"The older spectrum places m and ṃ next to each other near the crown.";
    return intro+(studio ? "This Studio map uses the whole syllable to place m and ṃ." :
      "Classic assigns m a low position and ṃ a high one from their spellings.");
  }
  if (left.id === right.id) {
    if (ellipse) return `Both finish on [${left.phone ?? left.iast}]. The same closing gesture gives the same oval and body prediction. Compare the sounds leading into it.`;
    if (spectrum) return `Both finish on ${left.iast}. The base map gives that sound the same position. The preceding sounds can change the path and phase.`;
    const shape = `Both finish on ${left.iast}, so the final orbits match. `;
    return shape+(studio ? "Studio also uses the surrounding syllable, so the heights can differ." :
      "Classic gives these endings the same height. The faint lines show where the words differ.");
  }
  if (endings.includes("na") && (endings.includes("ma") || endings.includes("anusvara"))) {
    const n=left.id==="na" ? a : b;
    if (n.id==="amen" || n.id==="amin" || n.id==="amen-he") {
      return `${left.id === "na" ? b.name : a.name} closes with [m]. In ${n.name}, m sits between the vowels and n closes the word.`;
    }
    return `${left.id === "na" ? b.name : a.name} ends on [m]. ${n.name} ends on [n]. Both are nasal, with different points of contact.`;
  }
  return `${a.name} finishes on [${left.phone ?? left.iast}] and ${b.name} on [${right.phone ?? right.iast}]. Both use a nasal ending in this model.`;
}
