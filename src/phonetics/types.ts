import type { BodyAxis } from "../math/ellipse";
/** Named phonetic target keyed by registry (extensible). */
export type PhonemeId = string;

export type ArticulationTarget = {
  /** Sthāna (Place of articulation): 0 (Velar) to 1 (Labial) */
  s: number;
  /** Ābhyantara Prayatna (Openness): 0 (Stop) to 1 (Vowel) */
  p: number;
  /** R is the reading's lip gesture. R₀ is already implicit in the Sanskrit
   * place category. Both are modeled coordinates, independent of closure. */
  rounding?: number;
  referenceRounding?: number;
  /** Base shape coordinate s₀ ∈ [0.025, 0.975] for the continuous oval map (height = 1 − s₀ on rising axis). */
  baseS?: number;
  /** Default voicing of the base phoneme so IPA voicing refinements can adjust resonance cleanly. */
  baseGhosa?: number;
  /** Energy/Envelope: 0 (Silence) to 1 (Sound) */
  E: number;
  /** Phase offset φ in x = A_x sin(ωt+φ). */
  phi: number;
  /** Relative phase δ between x and y components. */
  delta: number;
  /** Ghoṣa (Voicing): 0 (Unvoiced) to 1 (Voiced) → stroke weight/glow. */
  ghosa: number;
  /** Prāṇa (Aspiration): 0 (Unaspirated) to 1 (Aspirated) → breath halo. */
  prana: number;
  nasal: number;
  /** Relative duration in beats, before normalization. */
  beats: number;
};

export type TimedTarget = {
  t: number;
  id: PhonemeId;
  /** Sound label, in IAST or the supplied IPA. Empty for silence. */
  iast: string;
  target: ArticulationTarget;
  /** The phone sounded when it differs from the Sanskrit approximation. */
  phone?: string;
  /** The IPA phone with any stress and tone annotations. */
  notation?: string;
  /** Articulation hint when the written proxy lacks the original distinction. */
  articulation?:string;
  /** Calibrated spatial focus, when supplied by the inverse model. */
  focus?: number;
  knot?: number;
  /** Pronunciation clock only when two labels occupy the same point. */
  cue?: number;
};

export type ParsedMantra = {
  axis?: BodyAxis;
  /** Absent on Classic and earlier Studio takes. */
  spectrum?: true;
  /** Native title, phonetic input or transcribed label for display. */
  label: string;
  /** Reading of the label. */
  romanization: string;
  /** Underlying segments when the display label is IPA or a native script. */
  proxy?: string;
  ipa: string;
  /** Ordered targets with knot times in [0,1]. */
  timed: TimedTarget[];
  /** Characters the parser could not interpret (deduped, in input order). */
  unknown: string[];
};
