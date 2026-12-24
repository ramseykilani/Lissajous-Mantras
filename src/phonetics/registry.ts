import type { ArticulationTarget, PhonemeId } from "./types.js";

// ── Sthāna (Place of articulation) ──
export const S_KANTHA = 0.0;   // Velar / Throat (kaṇṭhya)
export const S_TALU = 0.25;    // Palatal (tālavya)
export const S_MURDHA = 0.5;   // Retroflex (mūrdhanya)
export const S_DANTA = 0.75;   // Dental (dantya)
export const S_OSHTHA = 1.0;   // Labial / Lips (oṣṭhya)

// ── Ābhyantara Prayatna (Openness / Effort) ──
export const P_SPRSTA = 0.0;       // Stop / Closed (spṛṣṭa)
export const P_NASAL = 0.05;       // Nasal stop — slight opening for airflow
export const P_ISAT_SPRSTA = 0.3;  // Semivowel / Slightly open (īṣat-spṛṣṭa)
export const P_ISAT_VIVRTA = 0.6;  // Fricative / Half open (īṣat-vivṛta)
export const P_VIVRTA = 1.0;       // Vowel / Open (vivṛta)

// ── Ghoṣa (Voicing) ──
export const G_AGHOSA = 0.0;   // Unvoiced (aghoṣa)
export const G_GHOSAVAT = 1.0; // Voiced (ghoṣavat)

// ── Prāṇa (Aspiration) ──
export const H_ALPA = 0.0;     // Unaspirated (alpaprāṇa)
export const H_USMAN = 0.5;    // Fricative breathiness (ūṣman)
export const H_MAHA = 1.0;     // Aspirated (mahāprāṇa)

const HP = Math.PI / 2; // δ = π/2 → orthogonal components

/**
 * Full Sanskrit phoneme registry.
 *
 * Each entry defines the archetypal articulatory target for one phoneme:
 * Nasality and relative duration are assigned below by sound class.
 */
const R: Record<PhonemeId, Omit<ArticulationTarget, "nasal" | "beats">> = {

  // ── Silence ──
  silence: { s: S_KANTHA, p: P_SPRSTA, E: 0, phi: 0, delta: HP, ghosa: G_AGHOSA, prana: H_ALPA },

  // ── Vowels (vivṛta, p = 1; all voiced) ──
  a:   { s: S_KANTHA,  p: P_VIVRTA, E: 1, phi: 0,    delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  aa:  { s: S_KANTHA,  p: P_VIVRTA, E: 1, phi: 0,    delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  i:   { s: S_TALU,    p: P_VIVRTA, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  ii:  { s: S_TALU,    p: P_VIVRTA, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  u:   { s: S_OSHTHA,  p: P_VIVRTA, E: 1, phi: 0.12, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  uu:  { s: S_OSHTHA,  p: P_VIVRTA, E: 1, phi: 0.12, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  ri:  { s: S_MURDHA,  p: P_VIVRTA, E: 1, phi: 0.08, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  rii: { s: S_MURDHA,  p: P_VIVRTA, E: 1, phi: 0.08, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  li:  { s: S_DANTA,   p: P_VIVRTA, E: 1, phi: 0.06, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  lii: { s: S_DANTA,   p: P_VIVRTA, E: 1, phi: 0.06, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  e:   { s: 0.125,     p: P_VIVRTA, E: 1, phi: 0.03, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA }, // kaṇṭha-tālavya
  ai:  { s: 0.125,     p: P_VIVRTA, E: 1, phi: 0.04, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  o:   { s: 0.5,       p: P_VIVRTA, E: 1, phi: 0.10, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA }, // kaṇṭha-oṣṭhya
  au:  { s: 0.5,       p: P_VIVRTA, E: 1, phi: 0.11, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  // Candra vowels (loanwords: ऍ ĕ, ऑ ŏ)
  ecandra: { s: 0.125, p: P_VIVRTA, E: 1, phi: 0.03, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  ocandra: { s: 0.5,   p: P_VIVRTA, E: 1, phi: 0.10, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },

  // ── Velar stops (kaṇṭhya spṛṣṭa) ──
  ka:  { s: S_KANTHA, p: P_SPRSTA, E: 1, phi: -0.08, delta: HP, ghosa: G_AGHOSA,   prana: H_ALPA },
  kha: { s: S_KANTHA, p: P_SPRSTA, E: 1, phi: -0.08, delta: HP, ghosa: G_AGHOSA,   prana: H_MAHA },
  ga:  { s: S_KANTHA, p: P_SPRSTA, E: 1, phi: -0.08, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  gha: { s: S_KANTHA, p: P_SPRSTA, E: 1, phi: -0.08, delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },

  // ── Palatal stops (tālavya spṛṣṭa) ──
  ca:  { s: S_TALU, p: P_SPRSTA, E: 1, phi: -0.04, delta: HP, ghosa: G_AGHOSA,   prana: H_ALPA },
  cha: { s: S_TALU, p: P_SPRSTA, E: 1, phi: -0.04, delta: HP, ghosa: G_AGHOSA,   prana: H_MAHA },
  ja:  { s: S_TALU, p: P_SPRSTA, E: 1, phi: -0.04, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  jha: { s: S_TALU, p: P_SPRSTA, E: 1, phi: -0.04, delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },

  // ── Retroflex stops (mūrdhanya spṛṣṭa) ──
  tta:  { s: S_MURDHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_ALPA },
  ttha: { s: S_MURDHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_MAHA },
  dda:  { s: S_MURDHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  ddha: { s: S_MURDHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },

  // ── Dental stops (dantya spṛṣṭa) ──
  ta:  { s: S_DANTA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_ALPA },
  tha: { s: S_DANTA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_MAHA },
  da:  { s: S_DANTA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  dha: { s: S_DANTA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },

  // ── Labial stops (oṣṭhya spṛṣṭa) ──
  pa:  { s: S_OSHTHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_ALPA },
  pha: { s: S_OSHTHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_MAHA },
  ba:  { s: S_OSHTHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  bha: { s: S_OSHTHA, p: P_SPRSTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },

  // ── Nasals (slight opening for nasal airflow; all voiced) ──
  nga: { s: S_KANTHA, p: P_NASAL, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  nya: { s: S_TALU,   p: P_NASAL, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  nna: { s: S_MURDHA, p: P_NASAL, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  na:  { s: S_DANTA,  p: P_NASAL, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  ma:  { s: S_OSHTHA, p: P_NASAL, E: 1, phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },

  // ── Semivowels (īṣat-spṛṣṭa; all voiced) ──
  ya: { s: S_TALU,   p: P_ISAT_SPRSTA, E: 1, phi: 0.02, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  ra: { s: S_MURDHA, p: P_ISAT_SPRSTA, E: 1, phi: 0.02, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  la: { s: S_DANTA,  p: P_ISAT_SPRSTA, E: 1, phi: 0.02, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  va: { s: S_OSHTHA, p: P_ISAT_SPRSTA, E: 1, phi: 0.02, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  // Vedic retroflex lateral ळ (ḻa)
  lla: { s: S_MURDHA, p: P_ISAT_SPRSTA, E: 1, phi: 0.02, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },

  // ── Sibilants & aspirate (ūṣman / īṣat-vivṛta) ──
  sha: { s: S_TALU,   p: P_ISAT_VIVRTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_USMAN },
  ssa: { s: S_MURDHA, p: P_ISAT_VIVRTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_USMAN },
  sa:  { s: S_DANTA,  p: P_ISAT_VIVRTA, E: 1, phi: 0, delta: HP, ghosa: G_AGHOSA,   prana: H_USMAN },
  ha:  { s: S_KANTHA, p: P_ISAT_VIVRTA, E: 1, phi: 0, delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },

  // ── Nukta (loanword) consonants ──
  qa:    { s: S_KANTHA, p: P_SPRSTA,      E: 1, phi: -0.08, delta: HP, ghosa: G_AGHOSA,   prana: H_ALPA },  // क़ q
  khha:  { s: S_KANTHA, p: P_ISAT_VIVRTA, E: 1, phi: 0,     delta: HP, ghosa: G_AGHOSA,   prana: H_USMAN }, // ख़ ḵh
  ghha:  { s: S_KANTHA, p: P_ISAT_VIVRTA, E: 1, phi: 0,     delta: HP, ghosa: G_GHOSAVAT, prana: H_USMAN }, // ग़ ġ
  za:    { s: S_DANTA,  p: P_ISAT_VIVRTA, E: 1, phi: 0,     delta: HP, ghosa: G_GHOSAVAT, prana: H_USMAN }, // ज़ z
  dddha: { s: S_MURDHA, p: P_ISAT_SPRSTA, E: 1, phi: 0.02,  delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },  // ड़ ṛ (flap)
  rha:   { s: S_MURDHA, p: P_ISAT_SPRSTA, E: 1, phi: 0.02,  delta: HP, ghosa: G_GHOSAVAT, prana: H_MAHA },  // ढ़ ṛh
  fa:    { s: S_OSHTHA, p: P_ISAT_VIVRTA, E: 1, phi: 0,     delta: HP, ghosa: G_AGHOSA,   prana: H_USMAN }, // फ़ f
  yya:   { s: S_TALU,   p: P_ISAT_SPRSTA, E: 1, phi: 0.02,  delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },  // य़ ẏ

  // ── Special ──
  anusvara: { s: S_OSHTHA, p: P_NASAL,       E: 1,   phi: 0.05, delta: HP, ghosa: G_GHOSAVAT, prana: H_ALPA },
  visarga:  { s: S_KANTHA, p: P_ISAT_VIVRTA, E: 0.7, phi: 0,    delta: HP, ghosa: G_AGHOSA,   prana: H_MAHA },

  /** Neutral placeholder for in-block Devanagari letters not yet mapped. */
  unknown: { s: S_MURDHA, p: P_ISAT_VIVRTA, E: 0.85, phi: 0, delta: HP, ghosa: 0.5, prana: H_ALPA },
};

const nasals = new Set(["nga", "nya", "nna", "na", "ma", "anusvara"]);
const longVowels = new Set(["aa", "ii", "uu", "rii", "lii", "e", "o", "ai", "au"]);
// Rounding is part of the Sanskrit labial/mixed place convention for these
// vowels. A bilabial stop or nasal closes the lips without requiring a pucker.
const rounded = new Set(["u", "uu", "o", "ocandra", "au"]);
// Fine phase offsets distinguish sounds sharing the same coarse matrix cell.
const offsets = new Map(Object.entries({
  qa: -.12, lla: .06, dddha: -.07, yya: .07, anusvara: .12,
  ecandra: -.08, ocandra: -.08, ai: .05, au: .05,
}));

// Rising body-axis height h₀ ∈ [0.025, 0.975] for the continuous oval map
// (shape coordinate baseS = 1 − h₀). Anchored on rising A–U–M (a = 2.5%,
// o = 25%, u = 50% circle, m/ṃ = 97.5%) and extended across all sounds by
// vocal-tract acoustic resonance, voicing/aspiration, and chakra bīja alignment:
// - Vowels span Root → Brow (2.5% → 85%), with high front i/ī at 85% and e at 70%.
// - Nasals form the sustained cranial hum band (Brow → Crown, 88% → 97.5%).
// - Semivowels & breath align with laṃ / vaṃ / raṃ / yaṃ / haṃ (16% → 68%).
// - Stops ascend by place (labial → palatal) with voicing (−4%) & aspiration (+4%).
const RESONANCE_HEIGHT: Record<PhonemeId, number> = {
  // Vowels (Root → Brow)
  a: 0.025, aa: 0.025,
  ocandra: 0.18,
  o: 0.25, au: 0.25,
  ri: 0.38, rii: 0.38,
  u: 0.50, uu: 0.50,
  li: 0.56, lii: 0.56,
  ecandra: 0.62,
  e: 0.70,
  ai: 0.44,
  i: 0.85, ii: 0.85,

  // Nasals (Brow → Crown sustained hum)
  nna: 0.88,
  nya: 0.895,
  na: 0.91,
  nga: 0.94,
  ma: 0.975,
  anusvara: 0.975,

  // Semivowels & breath (laṃ, vaṃ, raṃ, yaṃ, haṃ progression)
  la: 0.16,
  va: 0.22,
  lla: 0.32, dddha: 0.32,
  ra: 0.34,
  rha: 0.38,
  ya: 0.56, yya: 0.56,
  ha: 0.68,
  visarga: 0.72,

  // Fricatives & sibilants (Throat → Upper palate)
  ghha: 0.58, khha: 0.62,
  fa: 0.64,
  za: 0.72, ssa: 0.74, sa: 0.76, sha: 0.78,

  // Stops (Labial → Retroflex → Dental → Velar → Palatal; voiced −4%, aspirated +4%)
  ba: 0.20, bha: 0.24, pa: 0.28, pha: 0.32,
  dda: 0.36, ddha: 0.40, tta: 0.44, ttha: 0.48,
  da: 0.46, dha: 0.50, ta: 0.54, tha: 0.58,
  ga: 0.58, gha: 0.62, ka: 0.66, kha: 0.70, qa: 0.62,
  ja: 0.72, jha: 0.76, ca: 0.80, cha: 0.84,

  silence: 0.50,
  unknown: 0.50,
};

export function getTarget(id: PhonemeId): ArticulationTarget {
  const base = Object.hasOwn(R, id) ? R[id] : R.unknown;
  const nasal = Number(nasals.has(id));
  const long = longVowels.has(id);
  const beats = long ? 2 : nasal ? 1.35 : base.p === 1 || id === "silence" ? 1 : .64 + .32 * base.prana;
  const phi = base.phi + (offsets.get(id) ?? 0) + (long ? .09 : 0);
  const referenceRounding = Number(rounded.has(id));
  const height = Object.hasOwn(RESONANCE_HEIGHT, id) ? RESONANCE_HEIGHT[id] : 0.50;
  const baseS = Number((1 - height).toFixed(6));
  return { ...base, nasal, beats, phi, referenceRounding, rounding:referenceRounding, baseS, baseGhosa: base.ghosa };
}
