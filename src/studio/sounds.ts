import { bodyAt, verticality, type BodyAxis } from "../math/ellipse";
import { axisSounds } from "./axis-fit";
import { ipa as baseIPA } from "../phonetics/notation";
import { soundCoordinate } from "../math/normalized";
import { nucleusIds, onsetIds } from "../math/synthesis";
import { parseMantra } from "../phonetics/parse";
import { spell } from "../phonetics/scripts";
import { profileFor } from "../phonetics/recitations";
import type { ArticulationTarget, ParsedMantra, TimedTarget } from "../phonetics/types";
import { bound, type Observation, type Outcome } from "./model";

/** Design coordinates, not acoustic measurements. The first columns are
 * height and depth. The vowel's remaining numbers control openness and
 * the three resonances of our synthetic guide, in Hz. */
type Vowel = [number,number,number,number,number,number,string,string];
export const vowels: Record<string,Vowel> = {
  a:  [.53,.55,.93,710,1320,2510,"uh","Relax the jaw and keep the vowel short."],
  aa: [.55,.71,1,805,1230,2520,"ah","Open the jaw and let the vowel linger."],
  i:  [.9,.22,.22,295,2240,3000,"ee","Lift the front of the tongue toward the palate."],
  ii: [.99,.39,.24,278,2370,3100,"ee","Sustain a high, bright ee."],
  u:  [.095,.68,.26,345,835,2320,"oo","Round the lips for a short oo."],
  uu: [.018,.92,.24,302,760,2240,"oo","Round the lips and sustain oo."],
  e:  [.695,.33,.49,475,2040,2780,"ay","Raise the tongue gently toward the front."],
  ai: [.785,.5,.72,620,1820,2600,"eye","Glide from ah toward ee."],
  o:  [.265,.49,.55,484,940,2300,"oh","Round the lips for a clear oh."],
  au: [.18,.81,.79,570,1110,2440,"ow","Glide from ah toward oo."],
  ri: [.385,.4,.37,430,1530,2090,"ri","Curl the tongue tip back slightly."],
  rii:[.395,.6,.38,445,1550,2100,"ri","Sustain a soft curled r."],
  li: [.41,.38,.39,456,1580,2180,"li","Let air pass beside the tongue."],
  lii:[.425,.59,.41,452,1575,2200,"li","Sustain a light l."],
  ecandra:[.62,.29,.67,570,1780,2500,"eh","Keep the mouth half open."],
  ocandra:[.23,.51,.63,540,1010,2450,"aw","Open the lips into a rounded aw."],
};

// Height, depth, approximate English cue. Stops have a paired plain/puffed
// alternative at almost the same height so tuning need not move the path.
const attacks: Record<string,[number,number,string]> = {
  pa:[.03,.22,"p"], pha:[.048,.19,"ph"], ba:[.085,.84,"b"], bha:[.09,.68,"bh"],
  ma:[.06,.94,"m"], va:[.17,.46,"v"], la:[.235,.49,"l"],
  tta:[.285,.4,"t"], ttha:[.31,.28,"th"], dda:[.34,.75,"d"], ddha:[.35,.62,"dh"],
  ra:[.398,.46,"r"], na:[.425,.68,"n"], dha:[.48,.47,"dh"], da:[.455,.64,"d"],
  ya:[.539,.42,"y"], ha:[.551,.31,"h"], sha:[.605,.18,"sh"],
  ka:[.675,.42,"k"], kha:[.697,.27,"kh"], ga:[.745,.86,"g"], gha:[.754,.69,"gh"],
  ca:[.795,.2,"ch"], cha:[.819,.24,"chh"], ja:[.873,.55,"j"], jha:[.91,.45,"jh"],
  nya:[.949,.64,"ny"], nga:[.99,.76,"ng"],
};
const other: Record<string,string> = {
  ta:"t", tha:"th", nna:"n", sa:"s", ssa:"sh", lla:"l", visarga:"h", anusvara:"m",
  qa:"q", khha:"kh", ghha:"gh", za:"z", fa:"f", dddha:"r", rha:"rh", yya:"y",
};

export type Syllable = {
  spectrum?: true;
  word: string;
  iast: string;
  ipa: string;
  plain: string;
  cue: string;
  ids: string[];
  /** The base id alone cannot reproduce a refined IPA vowel. */
  gestures: ArticulationTarget[];
  peak: number;
  onset: string;
  vowel: string;
  coda: string;
  y: number;
  depth: number;
  openness: number;
  place: number;
  aspiration: number;
  voice: number;
  nasal: number;
  soft: number;
  /** Model excursion about the nucleus. */
  entry: number;
  exit: number;
};

function describe(parts: TimedTarget[], peak: number, word: string, ipa: string): Syllable {
  const ids = parts.map(p => p.id);
  const onset = ids[peak-1] ?? "";
  const vowel = ids[peak];
  const coda = ids.at(-1) !== undefined && peak < ids.length-1 ? ids.at(-1)! : "";
  const front = parts[Math.max(0,peak-1)].target;
  const tail = parts.at(-1)!.target;
  const v = vowels[vowel];
  const [, , openness = front.p] = v ?? [];
  const attack = attacks[onset || vowel];
  const ah = attack?.[0] ?? [.74,.88,.36,.47,.13][Math.round(front.s*4)];
  const ad = attack?.[1] ?? .48;
  const aspiration = onset ? front.prana : 0;
  const voice = front.ghosa;
  const soft = front.p;
  const nasal = coda ? tail.nasal : 0;
  const codaLift = coda === "ma" ? -.038 : coda === "nga" ? .039 : 0;
  const codaDepth = coda === "ma" ? .085 : coda === "nga" ? .04 : -.045;
  const y = bound((v ? (onset ? .4*ah + .6*v[0] : v[0]) : ah) + codaLift);
  const depth = bound((v ? (onset ? .47*ad+.53*v[1] : v[1]) : ad) + (coda ? codaDepth : 0));
  const entry = onset ? (vowels[onset]?.[0] ?? y + .25*(ah-y) + .051 - .125*aspiration) : y;
  const exit = y + (coda === "ma" ? -.111 : coda === "nga" ? .062 : nasal ? -.04 + .116*aspiration : 0);
  const cue = [
    onset && front.p === 0 && (front.s === .5 ? "Curl the tongue tip back." :
      front.s === 1 ? "Start with the lips together." : front.s === 0 ? "Lift the back of the tongue." :
      front.s === .75 ? "Touch the tongue to the teeth." : "Start near the hard palate."),
    aspiration === 1 && (front.p === 0 ? "Release a small puff of air." : "Start with an airy h."),
    v?.[7],
    coda === "ma" ? "Close the lips and hold the hum." : coda === "nga" ? "Finish with ng as in sing." :
      coda === "anusvara" ? "Let the vowel turn into a soft nasal hum." :
      coda === "visarga" ? "End with a gentle breath." : "",
  ].filter(Boolean).join(" ");
  const plain = ids.map((id,i) => (i === peak+1 ? "–" : "") +
    (vowels[id]?.[6] ?? attacks[id]?.[2] ?? other[id] ?? parts[i].iast)).join("");
  return { gestures:parts.map(p=>({...p.target})),word, iast:parts.map(p=>p.iast).join(""), ipa, ids, peak, onset, vowel, coda,
    y, depth, entry:bound(entry), exit:bound(exit), plain, cue:cue || "Move gently through each sound.",
    place:front.s, openness, aspiration, voice, nasal, soft };
}

/** Preserve spelling, timing, depth and guide formants. Only the new
 * coordinate is shared by phonemes across spellings. Never mutate legacy
 * dictionary entries, which are also used in the comparison view. */
export function onAxis(s:Syllable, axis:BodyAxis):Syllable {
  const at=(index:number)=>bodyAt(verticality(s.gestures[index]),axis);
  const peak=s.gestures[s.peak];
  const onset=s.onset ? s.gestures[Math.max(0,s.peak-1)] : peak;
  const tail=s.coda ? s.gestures.at(-1)! : peak;
  const chant=s.word==="ॐ";
  return {...s,y:at(s.peak),entry:at(0),exit:at(s.ids.length-1),
    ...(chant ? {plain:"ah–oo–m",cue:"Open the jaw, round the lips and close them into a hum."} : {}),
    place:peak.s,openness:peak.p,voice:onset.ghosa,aspiration:s.onset ? onset.prana : peak.prana,
    nasal:s.coda ? tail.nasal : peak.nasal};
}

export function onSpectrum(s: Syllable): Syllable {
  if (s.spectrum) return s;
  const at = (id: string) => id === "unknown" ? .5 : soundCoordinate(id);
  return { ...s, spectrum: true, y: at(s.vowel), entry: at(s.ids[0]), exit: at(s.ids.at(-1)!) };
}

export type Unit = { syllable: Syllable; first: number; last: number; nucleus: number };

/** Split by vowel nuclei within each word. Preserve consonant clusters,
 * final stops, anusvāra and visarga. Keep the special A-U-M gesture intact.
 * Output indices point directly at the unmodified Classic score. */
export function syllabify(score: ParsedMantra): Unit[] {
  const units: Unit[] = [];
  let first = 1;
  const lastSound = score.timed.length-2;
  const reading=profileFor(score.label);
  function push(last: number, nucleus: number, om=false) {
    const parts = score.timed.slice(first,last+1);
    // A Sanskrit sign can be a useful approximation for the calculation
    // while losing the sound, length, voicing or prosody supplied in IPA.
    const refined=parts.some(p=>p.target.rounding!==p.target.referenceRounding ||
      (!reading?.language.startsWith("Sanskrit") && p.phone && (p.notation || p.phone!==baseIPA[p.id])));
    const symbols=parts.map(p=>p.notation ?? p.phone ?? baseIPA[p.id]).join("");
    const word=om ? "ॐ" : refined ? "["+symbols+"]" : spell(parts.map(p=>p.id)) || parts.map(p=>p.iast).join("");
    const syllable=describe(parts,nucleus-first,word,parts.some(p=>p.phone) ? symbols : parseMantra(word).ipa);
    if(refined) {
      syllable.iast=symbols;
      syllable.plain=word;
      const cues=parts.map(p=>p.articulation).filter(Boolean);
      if(cues.length) syllable.cue=cues.join(" · ");
    }
    units.push({ syllable: score.axis ? onAxis(syllable,score.axis) : score.spectrum ? onSpectrum(syllable) : syllable, first, last, nucleus });
    first = last+1;
  }
  if(reading) {
    // AUM is one exercise with U at its center. Other readings have
    // explicit syllable boundaries, even across a cluster or a glide.
    if(reading.id==="aum") {
      push(lastSound,first+1,true);
      return units;
    }
    for(const part of reading.parts) {
      const last=first+part.phones.length-1;
      const isAum=part.ipa==="ɐum" && part.phones.length===3;
      const peak=isAum ? 1 : score.timed.slice(first,last+1).findIndex(p=>vowels[p.id]);
      push(last,first+Math.max(0,peak),isAum);
      const unit=units.at(-1)!;
      unit.syllable={...unit.syllable,iast:part.name,ipa:part.ipa,plain:"["+part.ipa+"]",cue:part.cue};
    }
    return units;
  }
  const chunks = (score.proxy ?? score.label).split(/[\s।॥]+|(?=ॐ)|(?<=ॐ)/u).filter(Boolean);
  for (const chunk of chunks) {
    if (first > lastSound) break;
    if (!/[\u0904-\u0939\u0950\u0958-\u0961\u0970-\u097fंःँ]/u.test(chunk)) continue;
    const end = Math.min(lastSound, first+parseMantra(chunk).timed.length-3);
    if (chunk === "ॐ" && end-first === 2) {
      push(end,first+1,true);
      continue;
    }
    let nucleus = -1;
    for (let i=first; i<=end; i++) {
      if (!vowels[score.timed[i].id]) continue;
      // The IPA non-syllabic mark keeps eɪ̯ in one syllable. The glide
      // still visits both positions in the continuous trajectory.
      if (nucleus>=0 && score.timed[i].phone?.endsWith("̯")) continue;
      if (nucleus >= 0) {
        let last = nucleus;
        while (last+1 < i && ["anusvara","visarga"].includes(score.timed[last+1].id)) last++;
        push(last,nucleus);
      }
      nucleus = i;
    }
    push(end,nucleus < 0 ? end : nucleus);
  }
  if (first <= lastSound) push(lastSound, Math.min(lastSound,first+1));
  return units;
}

const dictionary = new Map<string,Syllable>();
export function readSeed(input: string, spectrum = false, axis?:BodyAxis): Syllable | undefined {
  if (axis) {
    const listed=chantable().find(s=>s.word===input) ?? isolated().find(s=>s.word===input);
    const seed=listed ?? readSeed(input);
    return seed && onAxis(seed,axis);
  }
  if (spectrum) {
    const seed = readSeed(input);
    return seed && onSpectrum(seed);
  }
  if (!input.trim() || input.length>80) return;
  const known = dictionary.get(input);
  if (known) return known;
  const parsed = parseMantra(input);
  if (parsed.unknown.length || !/[\p{L}]/u.test(input)) return;
  const units = syllabify(parsed);
  if (units.length !== 1 || !vowels[units[0].syllable.vowel]) return;
  const sound=units[0].syllable;
  // An elision mark alone can invoke the forward parser's AUM fallback.
  // A pin must round-trip as exactly one syllable, never the fallback.
  if (sound.word.length>80) return;
  if (sound.word!==input) {
    const canonical=syllabify(parseMantra(sound.word));
    if (canonical.length!==1 || canonical[0].syllable.word!==sound.word ||
      canonical[0].syllable.ids.join(" ")!==sound.ids.join(" ") ||
      canonical[0].syllable.gestures.some((t,i)=>verticality(t)!==verticality(sound.gestures[i]))) return;
  }
  return sound;
}

/** 28 × 10 × 3 pronounceable candidates. Build lazily and only once. */
let normalizedPool: Syllable[] | undefined;
let isolatedPool:Syllable[]|undefined;
let chantablePool:Syllable[]|undefined;
function isolated() {
  return isolatedPool ??= axisSounds.map(({word,refined})=>{
    const parsed=parseMantra(word);
    if(refined) return syllabify(parsed)[0].syllable;
    return describe(parsed.timed.slice(1,-1),0,word,parsed.ipa);
  });
}

// Pronounceable, chantable syllables and sustained hums for current Studio's
// Body → Mantra mode. Vowels span Root → Brow (2.5% → 85%) and sustained
// nasals span Brow → Crown (88% → 97.5%), eliminating bare unpronounceable stops.
const axisOnsets = ["la","va","ra","ya","ha","sa","sha","ma","na","ga","gha","ka","kha","da","dha","ta","ba","bha","pa","ja"];
const axisVowels = ["a","aa","o","u","uu","e","i","ii","ai","au","ri","li","ecandra","ocandra"];
const axisHums = ["ma","anusvara","nga","na","nya","nna"];
const axisClassics = ["ॐ","श्रीं","ह्रीं","क्लीं","क्रीं"];
function chantable() {
  if (chantablePool) return chantablePool;
  const seen = new Map<string, Syllable>();
  const add = (word: string) => {
    if (seen.has(word)) return;
    const parsed = parseMantra(word);
    if (parsed.unknown.length) return;
    const units = syllabify(parsed);
    if (units.length !== 1) return;
    const s = units[0].syllable;
    if (s.word !== word) return;
    seen.set(word, s);
  };
  for (const w of axisClassics) add(w);
  for (const v of axisVowels) {
    add(spell([v]));
    add(spell([v, "anusvara"]));
  }
  for (const {word, id, refined} of axisSounds) {
    if (refined && vowels[id]) add(word);
  }
  for (const onset of axisOnsets) {
    for (const v of ["a","aa","o","u","uu","e","i","ii"]) {
      add(spell([onset, v]));
      add(spell([onset, v, "anusvara"]));
    }
  }
  for (const hum of axisHums) {
    const word = spell([hum]);
    if (!seen.has(word)) {
      const parsed = parseMantra(word);
      seen.set(word, describe(parsed.timed.slice(1,-1), 0, word, parsed.ipa));
    }
  }
  return chantablePool = Array.from(seen.values());
}

export function inventory(spectrum = false, axis?:BodyAxis): Syllable[] {
  if (axis) return chantable().map(s=>onAxis(s,axis));
  if (spectrum) {
    if (normalizedPool) return normalizedPool;
    const pool: Syllable[] = [];
    for (const onset of onsetIds) for (const vowel of nucleusIds) {
      for (const coda of ["", "anusvara","ma","nga"]) {
        const ids = [onset, vowel, coda].filter(Boolean);
        const word = spell(ids);
        const parsed = parseMantra(word);
        pool.push(onSpectrum(describe(parsed.timed.slice(1,-1),1,word,parsed.ipa)));
      }
    }
    return normalizedPool = pool;
  }
  if (!dictionary.size) {
    for (const onset of Object.keys(attacks)) {
      for (const vowel of ["a","aa","i","ii","u","uu","e","ai","o","au"]) {
        for (const coda of ["anusvara","ma","nga"]) {
          const word = spell([onset,vowel,coda]);
          const parsed = parseMantra(word);
          dictionary.set(word,syllabify(parsed)[0].syllable);
        }
      }
    }
  }
  return Array.from(dictionary.values());
}

type Preferences=Record<Outcome["grip"],number>;
export type Estimate = {
  y:number; depth:number; support:number; avoidance:number;
  preference?:Preferences;
};
export type Predictor = ((sound: Syllable) => Estimate) & { spectrum?: true; axis?:BodyAxis };

// The shape hypothesis makes the same prediction before and after a report.
export function axisPredictor(axis:BodyAxis):Predictor {
  return Object.assign((sound:Syllable)=>({y:onAxis(sound,axis).y,depth:sound.depth,support:0,avoidance:0}),{axis});
}

/** A transparent, bounded per-listener correction. Exact examples have
 * unit weight. Shared vowel families get a much smaller local influence.
 * A missed sensation is evidence for trying another syllable, never y=0. */
export function learn(observations: Observation[], spectrum = false): Predictor {
  observations = observations.filter(r => !!r.spectrum === spectrum);
  const rows = observations.flatMap(report => {
    const sound = readSeed(report.word, spectrum);
    return sound ? [{ sound, report }] : [];
  });
  // Learn usefulness separately for each exact spelling and grip. An
  // outcome never shifts the coordinates of this sound or its neighbors.
  const preference=new Map<string,Preferences>();
  const count=new Map<string,Preferences>();
  for (const {word,outcome} of observations) {
    if (!outcome) continue;
    const {value,grip}=outcome;
    const p=preference.get(word) ?? {Tight:0,Heavy:0,Unsettled:0};
    const n=count.get(word) ?? {Tight:0,Heavy:0,Unsettled:0};
    n[grip]++;
    const vote=value==="hit" ? .6 : value==="released" ? 1 : -1;
    p[grip]+=(vote-p[grip])/(1+n[grip]);
    preference.set(word,p);
    count.set(word,n);
  }
  const cache = new Map<string,Estimate>();
  const predict: Predictor = sound => {
    if (spectrum) sound = onSpectrum(sound);
    const cached = cache.get(sound.word);
    if (cached) return cached;
    let dy=0, dd=0, support=0, misses=0;
    for (const { sound:heard, report } of rows) {
      const same = heard.word === sound.word;
      if (!same && sound.vowel !== heard.vowel) continue;
      const distance = Math.abs(heard.y-sound.y) + .4*Math.abs(heard.depth-sound.depth);
      const kernel = same ? 1 : .16 * Math.max(0,1-distance/.22) *
        (sound.onset === heard.onset || sound.coda === heard.coda ? 1 : .4);
      if (report.clarity === "none") {
        misses += kernel;
        continue;
      }
      const weight = kernel * (report.clarity === "clear" ? 1 : .35);
      support += weight;
      dy += weight * (report.y-heard.y);
      dd += weight * (report.depth-heard.depth);
    }
    const result = {
      y:bound(sound.y+dy/(1+support)),
      depth:bound(sound.depth+dd/(1+support)),
      support, avoidance:misses/(1+support+misses), preference:preference.get(sound.word),
    };
    cache.set(sound.word,result);
    return result;
  };
  if (spectrum) predict.spectrum = true;
  return predict;
}
