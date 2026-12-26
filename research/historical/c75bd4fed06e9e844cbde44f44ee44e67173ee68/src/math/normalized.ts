import { CONSONANTS, NUKTA_FORMS, VOWELS } from "../phonetics/devanagari.js";
import { getTarget } from "../phonetics/registry.js";
import { opticalProjection } from "./optics.js";

export const SAMPLE_COUNT = 256;
export type QuantizationLevel = 3 | 7 | "continuous";
// Legacy notebooks serialize the continuous selector as 101. Only the
// selector uses this compatibility value, the spectrum always has 256 samples.
export const quantizationLevel = (level:number): QuantizationLevel => level===3 ? 3 : level===7 ? 7 : "continuous";
export const GRID = Float64Array.from({ length: SAMPLE_COUNT }, (_, i) => i / (SAMPLE_COUNT - 1));

export function unit(x: number): number {
  if (!Number.isFinite(x)) throw new RangeError("A finite coordinate is required");
  return Math.min(1, Math.max(0, x));
}

// Named regions and equal-width measurement bins are deliberately independent.
export const REGIONS = [
  { start: 0,   name: "Root",   area: "Pelvic floor · perineum" },
  { start: .15, name: "Sacral", area: "Lower belly · hips" },
  { start: .30, name: "Solar",  area: "Solar plexus · diaphragm · navel" },
  { start: .45, name: "Heart",  area: "Sternum · thoracic cavity" },
  { start: .60, name: "Throat", area: "Pharynx · cervical spine" },
  { start: .75, name: "Brow",   area: "Jaw · hard palate · nasal mask" },
  { start: .90, name: "Crown",  area: "Cranium · crown" },
] as const;

// The order within each of the five proposed bands is a design choice.
// Additional letters already supported by the parser follow their sound family.
const bands = [
  { start: 0, end: .25, name: "Rounded · back", cue: "Low onset, rounded lips", ids: "uu u o ocandra au va ba bha pa pha fa" },
  { start: .25, end: .45, name: "Retroflex · dental", cue: "Tongue curled back or at the teeth", ids: "ri rii ra tta ttha dda ddha dddha rha ssa lla li lii ta tha da dha la sa za" },
  { start: .45, end: .60, name: "Open · central", cue: "Open throat and chest", ids: "ha a aa visarga" },
  { start: .60, end: .80, name: "Velar · palatal", cue: "Release at the soft or hard palate", ids: "ka kha ga gha qa khha ghha ca cha ja jha ya yya sha e ecandra ai" },
  { start: .80, end: 1, name: "High front · nasal", cue: "Front vowels or a sustained nasal", ids: "i ii na nna nya nga ma anusvara" },
];
const labels = new Map([...Object.values(VOWELS), ...Object.values(CONSONANTS), ...Object.values(NUKTA_FORMS),
  { id: "anusvara", iast: "ṃ" }, { id: "visarga", iast: "ḥ" }].map(({ id, iast }) => [id, iast]));

export const SOUNDS = bands.flatMap(band => band.ids.split(" ").map((id, i, group) => {
  const { s: place, p: openness, prana, nasal } = getTarget(id);
  // First and last sounds anchor the endpoints. Interior cells are centered.
  const offset = band.start === 0 ? 0 : .5;
  const span = group.length - (band.start === 0 || band.end === 1 ? .5 : 0);
  const s = band.start + (band.end - band.start) * (i + offset) / span;
  const iast = labels.get(id);
  if (!iast) throw new Error(`Missing sound ${id}`);
  const placeName = ["o","au","ocandra"].includes(id) ? "Throat + lips" :
    place===.125 ? "Throat + palate" : ["Velar","Palatal","Retroflex","Dental","Labial"][place*4];
  return { id, iast, s, place, placeName, openness, prana, nasal, band };
}));
const soundById = new Map(SOUNDS.map(sound => [sound.id, sound]));
export function soundCoordinate(id: string): number {
  const sound = soundById.get(id);
  if (!sound) throw new RangeError(`No basis for ${id}`);
  return sound.s;
}

function at<T extends { start: number }>(list: readonly T[], s: number) {
  let i = list.length - 1;
  while (i > 0 && s < list[i].start) i--;
  return list[i];
}

export function nearestSound(s: number) {
  const band = at(bands, s);
  return SOUNDS.reduce((best, curr) => curr.band === band &&
    (best.band !== band || Math.abs(curr.s - s) < Math.abs(best.s - s)) ? curr : best);
}

/** Exact distance to the worst-covered point between consecutive anchors. */
export function coverageRadius() {
  return SOUNDS.slice(1).reduce((radius, state, i) =>
    Math.max(radius,(state.s-SOUNDS[i].s)/2),Math.max(SOUNDS[0].s,1-SOUNDS.at(-1)!.s));
}

const themes = ["Grounding · safety · survival", "Warmth · melancholy · connection", "Equanimity · awareness · uncertainty"] as const;
function reflection(s: number) {
  // Barycentric weights for three prompts, never an autonomic measurement.
  const weights = [Math.max(0, 1 - s * 2), 1 - Math.abs(2 * s - 1), Math.max(0, 2 * s - 1)];
  return { prompt: themes[weights.indexOf(Math.max(...weights))], weights };
}

/** Shared unitless geometry. Rates are relative to a carrier, not vocal Hz. */
export function harmonics(s: number) {
  const aspect = 2 ** (2 * s - 1);
  return { x: 1 + 2 * s, y: 3 - 2 * s, phase: Math.PI * s, aspect,
    ax: Math.min(1, aspect), ay: Math.min(1, 1 / aspect), angle: Math.PI / 4 };
}

export function projectNormalizedCoordinate(input: number) {
  const s = unit(input);
  return { s, somatic: at(REGIONS, s), articulation: nearestSound(s), optical: opticalProjection(s),
    emotional: reflection(s), harmonic: harmonics(s) };
}

export type VoiceRange = { low: number; high: number };
export const DEFAULT_VOICE:VoiceRange = { low:100, high:200 };
function logSpan({ low, high }: VoiceRange) {
  if (!(low > 0 && low < high && Number.isFinite(high))) throw new RangeError("Choose ascending positive pitch limits");
  return Math.log(high / low);
}
export function pitchForCoordinate(s: number, range: VoiceRange) {
  return range.low * Math.exp(unit(s) * logSpan(range));
}
export function coordinateForPitch(hz: number, range: VoiceRange) {
  if (!(hz > 0)) throw new RangeError("Pitch must be positive");
  return unit(Math.log(hz / range.low) / logSpan(range));
}

const thirds = [0, .33, .66, 1];
export function binIndex(input: number, level: QuantizationLevel) {
  const s = unit(input);
  return level === "continuous" ? Math.round(s * (SAMPLE_COUNT - 1))
    : level === 3 ? (s < thirds[1] ? 0 : s < thirds[2] ? 1 : 2) : Math.min(6, Math.floor(7 * s));
}
export function binCenter(index: number, level: QuantizationLevel) {
  return level === "continuous" ? GRID[index] : level === 3 ? (thirds[index] + thirds[index + 1]) / 2 : (index + .5) / 7;
}

/** Each sample already includes its quadrature weight. Sum mass, never average peaks. */
export function rebin(mass: ArrayLike<number>, level: QuantizationLevel) {
  if (mass.length !== SAMPLE_COUNT) throw new RangeError("Expected a 256-point spectrum");
  if (level === "continuous") return Float64Array.from(mass);
  const result = new Float64Array(level);
  for (let i = 0; i < SAMPLE_COUNT; i++) result[binIndex(GRID[i], level)] += mass[i];
  return result;
}
