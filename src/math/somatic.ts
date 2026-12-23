import { parseMantra, retime } from "../phonetics/parse.js";
import { spell } from "../phonetics/scripts.js";
import type { ParsedMantra, TimedTarget } from "../phonetics/types.js";

export const grips = ["Tight", "Heavy", "Unsettled"] as const;
export type Knot = { y: number; grip: typeof grips[number]; weight: number };
export type Tuning = { phase: number; openness: number; aspiration: number };
export const neutral: Tuning = { phase: 0, openness: 0, aspiration: 0 };
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Each row has a distinctive onset family. Vowels run from more closed
// to more open. Onsets are soft, heavy, grounding, then a voiced stop.
export const bands = [
  { top: .25, name: "Pelvis & belly", onsets: ["va","bha","ba","ba"], vowels: ["uu","u","o","au"] },
  { top: .45, name: "Solar plexus", onsets: ["ra","ddha","dda","dda"], vowels: ["ri","o","a","aa"] },
  { top: .65, name: "Heart & chest", onsets: ["ya","dha","da","da"], vowels: ["e","a","a","aa"] },
  { top: .85, name: "Throat & jaw", onsets: ["ga","kha","ka","ga"], vowels: ["i","e","e","ai"] },
  { top: 1, name: "Brow & crown", onsets: ["nya","jha","ja","ja"], vowels: ["i","i","ii","ii"] },
];
export const bandIndex = (y: number) => bands.findIndex(b => y < b.top || b.top === 1);

const centers = [.125, .35, .55, .75, .925];
/** Feature projection. In CV sequences the place of the release
 * disambiguates shared vowels. Isolated vowels use their own register. */
export function projectedCenters(timed: TimedTarget[]) {
  const values = timed.map(({id, target, focus}, i) => {
    if (focus !== undefined) return focus;
    // A nasal ending in a known seed follows its nucleus. Read back the
    // region from the spelling without requiring profile metadata.
    if (target.nasal && timed[i-1]?.target.p === 1 && i >= 3) {
      const onset = timed[i-2], vowel = timed[i-1];
      const band = bands.findIndex(b => b.onsets.includes(onset.id) && b.vowels.includes(vowel.id));
      if (band >= 0) return centers[band] + (onset.target.prana ? .035 : -.035);
    }
    if (target.p === 1) {
      const context = bands.findIndex(b => b.onsets.includes(timed[i-1]?.id) && b.vowels.includes(id));
      if (context >= 0) return centers[context];
      const vowelBand = [["u","uu","o","au","ocandra"],["ri","rii","li","lii"],["a","aa"],["e","ai","ecandra"],["i","ii"]]
        .findIndex(row => row.includes(id));
      if (vowelBand >= 0) return centers[vowelBand];
    }
    if (target.nasal) return id === "ma" ? .12 : .93;
    const register = bands.findIndex(b => b.onsets.includes(id));
    if (register >= 0) return centers[register];
    if (id === "ha" || id === "sha") return .55;
    return [.75,.92,.35,.46,.13][Math.round(target.s * 4)];
  });
  values[0] = values[1];
  values[values.length - 1] = values[values.length - 2];
  return values;
}

const sounds: Record<string,string> = {
  va:"v", ba:"b", bha:"bh", ra:"r", dda:"d", ddha:"dh", ya:"y", da:"d", dha:"dh",
  ga:"g", ka:"k", kha:"kh", nya:"ny", ja:"j", jha:"jh",
  aa:"ah", a:"uh", i:"ee", ii:"eee", u:"oo", uu:"ooo", e:"ay", ai:"eye", o:"oh", au:"ow", ri:"ri",
  ma:"mm", nga:"ng", anusvara:"ṁ",
};
const cues = [
  "Round the lips", "Curl the tongue tip slightly back", "Let the jaw open",
  "Lift the back of the tongue, then let go", "Lift the tongue toward the hard palate",
];

function syllable(knot: Knot, tuning: Tuning, index: number) {
  const {y, grip, weight} = knot;
  const row = bandIndex(y);
  const shifted = Math.min(4, Math.max(0, row + Math.round(tuning.phase * 2)));
  const band = bands[shifted];
  const heavy = grip === "Heavy";
  const ground = grip === "Unsettled";
  const aspirate = tuning.aspiration > .34 || (heavy && tuning.aspiration > -.34);
  const onset = band.onsets[aspirate ? 1 : heavy ? 3 : ground ? 2 : 0];
  const level = ground ? 1 : heavy ? 2 : 3;
  const vowel = band.vowels[Math.round(clamp(level / 3 + tuning.openness * .8) * 3)];
  const coda = ground ? "ma" : shifted === 4 ? "nga" : "anusvara";
  const ids = [onset, vowel, coda];
  const word = spell(ids);
  const parsed = parseMantra(word);
  const direction = heavy ? 1 : -1;
  const reach = .035 + .075 * weight;
  // Retain the within-band displacement in the carrier even if the
  // nearest pronounceable syllable is unchanged.
  const offset = .65 * (y - centers[row]);
  const points = parsed.timed.slice(1, -1).map((pt, i) => {
    const target = {...pt.target};
    target.E *= (.6 + weight * .4) * (i === 1 ? 1 : .86);
    target.beats *= 1 + weight * .55;
    target.phi += offset + tuning.phase * .75 + direction * (i-1) * reach * 2;
    target.p = clamp(target.p + tuning.openness * .25);
    target.prana = clamp(target.prana + tuning.aspiration * .65);
    if (i === 2 && ground) target.beats *= 1.85;
    const focus = clamp(y + direction * (i-1) * reach);
    return { ...pt, target, focus, knot: index };
  });
  const plain = sounds[onset] + sounds[vowel] + "–" + (coda === "anusvara" ? "m" : sounds[coda]);
  const tail = ground ? "Close the lips and linger on the hum." :
    heavy ? "Follow the sound upward." : "Soften into a descending hum.";
  const cue = cues[shifted] + (aspirate ? " with a puff of air. " : ". ") + tail +
    (coda === "nga" ? " End with the ng of “sing”." : "");
  return { word, points, plain, cue, index, area: bands[row].name, iast: parsed.romanization };
}

/** Ordered CVC seeds. The spatial coordinate survives as a continuous
 * performance parameter, since a finite alphabet cannot encode every y. */
export function synthesizeMantraFromKnots(knots: Knot[], tuning = neutral, extended = false) {
  if (!knots.length || knots.length > 3 || knots.some(k => !grips.includes(k.grip) ||
      !(k.weight >= .1 && k.weight <= 1 && k.y >= 0 && k.y <= 1))) {
    throw new RangeError("Expected 1–3 valid knots");
  }
  const phases = Array.from({length: extended ? 3 : knots.length}, (_, i) => {
    const index = Math.min(i, knots.length - 1);
    const phase = syllable(knots[index], tuning, index);
    if (i > index) {
      const repetition = i - index;
      phase.points[2].target.beats *= 1 + .3 * repetition;
      for (const point of phase.points) point.target.E *= 1 - .1 * repetition;
      phase.cue = "Repeat more softly and hold the closing hum a little longer.";
    }
    return phase;
  });
  const base = parseMantra(phases.map(phase => phase.word).join(" "));
  const timed = [ {...base.timed[0]}, ...phases.flatMap(p => p.points), {...base.timed.at(-1)!} ];
  retime(timed);
  const parsed: ParsedMantra = {...base, timed};
  return { parsed, phases };
}
