import { readPhones, spell, type Phone } from "./notation.js";
import type { SourceKey } from "./sources.js";

/** Each entry chooses a spoken reading. Heights never enter this catalogue.
 * Keep a syllable together even if its vowel moves or a coda adjoins the
 * next onset. Map the same IPA phones through the same Sanskrit basis. */
export type ReadingPart = {
  spelling:string; name:string; ipa:string; cue:string; phones:Phone[];
};
export type Recitation = {
  id:string; label:string; reading:string; language:string; parts:ReadingPart[];
  note:string; sources:SourceKey[]; aliases?:string[];
  /** A familiar title for the whole reading, e.g. Gāyatrī mantra. */
  title?:string;
};

export function part(name:string,ipa:string,cue:string,ending?:"anusvara"|"visarga"):ReadingPart {
  const unknown=new Set<string>();
  const phones=readPhones(ipa,unknown);
  if(unknown.size || !phones.length) throw new Error("Unknown phone in "+ipa);
  if(ending) {
    // Preserve the Sanskrit sign when its chosen realization is [m] or [h].
    const last=phones.at(-1)!;
    if(last.symbol!==(ending==="anusvara" ? "m" : "h")) throw new Error("Check the ending of "+name);
    phones[phones.length-1]={symbol:last.symbol,id:ending};
  }
  return {name,ipa,cue,phones,spelling:spell(phones.map(p=>p.id))};
}

export const initialOm=part("oṃ","ɐum","Open the jaw, round the lips through u and close into m in one movement.");
export const shortNa=part("na","n̪ɐ","Touch the teeth with the tongue and release into a short a.");
export const finalMah=part("maḥ","mɐh","Release m into a short a and let a soft breath follow.","visarga");
export const longVa=part("vā","ʋaː","Bring the lower lip near the upper teeth. Open into long ā.");
export const ya=part("ya","jɐ","Glide into a short a. Keep the two sounds connected.");
export const hum=part("hūṃ","ɦuːm","Breathe into a long rounded ū and finish with a hum.","anusvara");
