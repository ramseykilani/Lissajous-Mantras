import { CONSONANTS, VOWELS } from "../phonetics/devanagari.js";
import { parseMantra } from "../phonetics/parse.js";
import { spell } from "../phonetics/scripts.js";
import { gaussian, phonemeBasis, projectAmplitude } from "./basis.js";
import { decompose } from "./decomposition.js";
import { GRID, SOUNDS, unit } from "./normalized.js";

export const onsetIds = Object.values(CONSONANTS).map(v => v.id);
export const nucleusIds = Object.values(VOWELS).map(v => v.id).filter(id => !id.endsWith("candra"));
export const codaIds = ["nga", "nya", "nna", "na", "ma", "anusvara"];
const indices = new Map(SOUNDS.map((sound, i) => [sound.id, i]));
const index = (id: string) => indices.get(id)!;

type Knot = { y: number; weight: number };
/** Nonnegative target amplitude for one knot. Projecting sqrt(E) rather
 * than E is important because the basis represents amplitudes. */
export function projectKnot(value: number) {
  const s = unit(value);
  const basis = phonemeBasis();
  const nearest = basis.reduce((a, b) => Math.abs(s - a.s) <= Math.abs(s - b.s) ? a : b);
  const amplitude = gaussian(s, nearest.sigma);
  const { coefficients, residual } = projectAmplitude(amplitude);
  const loss = coefficients.map((c, i) => Math.max(0, 1 - c*c) + 4 * (basis[i].s - s) ** 2);
  return { s, amplitude, coefficients, residual, loss };
}

export function targetDistribution(knots: Knot[]) {
  const total = knots.reduce((sum, k) => sum + k.weight ** 2, 0);
  if (!total || knots.some(k => !(k.weight > 0 && k.weight <= 1))) throw new RangeError("Expected positive knot weights");
  const ordered = knots.map(k => ({ ...projectKnot(k.y), mass: k.weight ** 2 / total }));
  const spatial = GRID.map((_, j) => ordered.reduce((sum, q) => sum + q.mass * q.amplitude[j] ** 2, 0));
  return { ordered, spatial, projection: projectAmplitude(spatial.map(Math.sqrt)) };
}

// Only pronounceable arrangements are searched. At two knots either
// consonant–vowel or vowel–nasal is admissible. ॐ is a separate A–U–M gesture.
function* candidates(length: number) {
  if (length === 1) {
    for (let i = 0; i < SOUNDS.length; i++) yield [i];
    return;
  }
  for (const v of nucleusIds) {
    if (length === 2) {
      for (const c of onsetIds) yield [index(c),index(v)];
      for (const n of codaIds) yield [index(v),index(n)];
    }
    if (length === 3) {
      for (const c of onsetIds) for (const n of codaIds) yield [index(c),index(v),index(n)];
    }
  }
  if (length === 3) yield [index("a"),index("u"),index("ma")];
}

/** Globally minimize the ordered projection error for one seed, then
 * maximize measured model coherence within one grid cell of the optimum.
 * Summed spatial energy alone cannot encode which knot came first. */
export function fitSeed(knots: Knot[]) {
  if (!knots.length || knots.length > 3) throw new RangeError("A seed takes one to three knots");
  const target = targetDistribution(knots);
  const tolerance = 4 / (GRID.length - 1) ** 2;
  let best = Infinity, tested = 0;
  const contenders: { route: number[]; loss: number }[] = [];
  for (const route of candidates(knots.length)) {
    tested++;
    const loss = route.reduce((sum, i, k) => sum + target.ordered[k].mass * target.ordered[k].loss[i], 0);
    if (loss > best + tolerance) continue;
    best = Math.min(loss, best);
    contenders.push({ route, loss });
  }
  const choices = contenders.filter(c => c.loss <= best + tolerance).map(({ route, loss }) => {
    const states = route.map(i => SOUNDS[i]), ids = states.map(v => v.id);
    const word = ids.join(" ") === "a u ma" ? "ॐ" : spell(ids);
    const parsed = { ...parseMantra(word), spectrum: true as const };
    const analysis = decompose(parsed);
    const rms = Math.sqrt(states.reduce((sum, q, k) => sum + target.ordered[k].mass * (q.s - knots[k].y) ** 2, 0));
    return { states, word, parsed, analysis, loss, rms };
  });
  choices.sort((a, b) => b.analysis.coherence - a.analysis.coherence || a.loss - b.loss);
  return { ...choices[0], target, tested };
}
