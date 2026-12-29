import { CONSONANTS, NUKTA_FORMS, VOWELS, VOWEL_SIGNS } from "./devanagari.js";

// Broad transcription for the app's inventory. Slash or bracket notation
// disambiguates e.g. IPA /j/ (य) from IAST j (ज).
export const ipa: Record<string, string> = {
  a:"ɐ", aa:"aː", i:"i", ii:"iː", u:"u", uu:"uː", ri:"r̩", rii:"r̩ː", li:"l̩", lii:"l̩ː",
  e:"eː", ai:"ai", o:"oː", au:"au", ecandra:"ɛ", ocandra:"ɔ",
  ka:"k", kha:"kʰ", ga:"ɡ", gha:"ɡʱ", nga:"ŋ", ca:"tɕ", cha:"tɕʰ", ja:"dʑ", jha:"dʑʱ", nya:"ɲ",
  tta:"ʈ", ttha:"ʈʰ", dda:"ɖ", ddha:"ɖʱ", nna:"ɳ", ta:"t̪", tha:"t̪ʰ", da:"d̪", dha:"d̪ʱ", na:"n",
  pa:"p", pha:"pʰ", ba:"b", bha:"bʱ", ma:"m", ya:"j", ra:"r", la:"l", va:"ʋ", lla:"ɭ",
  sha:"ɕ", ssa:"ʂ", sa:"s", ha:"ɦ", qa:"q", khha:"x", ghha:"ɣ", za:"z", dddha:"ɽ", rha:"ɽʱ",
  fa:"f", yya:"ʝ", anusvara:"̃", visarga:"h", unknown:"?",
};
const letters = new Map<string, string>();
const signs = new Map(Object.entries(VOWEL_SIGNS).map(([sign, info]) => [info.id, sign]));
signs.set("a", "");
export const iastIds = new Map<string, string>();
for (const group of [NUKTA_FORMS, CONSONANTS, VOWELS]) {
  for (const [ch, info] of Object.entries(group)) {
    letters.set(info.id, ch + (group === NUKTA_FORMS ? "़" : ""));
    iastIds.set(info.iast, info.id);
  }
}
letters.set("anusvara", "ं");
letters.set("visarga", "ः");
iastIds.set("ṃ", "anusvara");
iastIds.set("ṁ", "anusvara");
iastIds.set("ḥ", "visarga");
const ipaIds = new Map(Object.entries(ipa).filter(([id]) => id !== "unknown").map(([id, sym]) => [sym, id]));
for (const [sym,id] of Object.entries({
  a:"a", ɑ:"a", "ɑː":"aa", ə:"a", ɪ:"i", ʊ:"u", e:"e", o:"o", g:"ga", "gʱ":"gha",
  "gʰ":"gha", "ɡʰ":"gha", "bʰ":"bha", "dʰ":"dha", "dʱ":"dha", "tʰ":"tha", t:"ta", d:"da",
  "tʃ":"ca", "tʃʰ":"cha", "dʒ":"ja", "dʒʱ":"jha", ʃ:"sha", v:"fa", w:"va", ɾ:"ra", "n̪":"na",
})) ipaIds.set(sym,id);

export function spell(ids: string[]): string {
  let out = "";
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    out += letters.get(id) ?? "";
    if (!signs.has(id) && id !== "anusvara" && id !== "visarga") {
      const sign = signs.get(ids[i + 1]);
      out += sign ?? "्";
      if (sign !== undefined) i++;
    }
  }
  return out;
}

/** The IPA layer adds a lip gesture to the nearest Sanskrit category.
 * Compression has no measured conversion to protrusion. 1/2 is a trial
 * value between an unrounded and a rounded rendering of the same vowel. */
export const lipPhones = [
  {symbol:"ɯ", id:"u", rounding:0, cue:"Relax the lips"},
  {symbol:"ɯᵝ", id:"u", rounding:.5, cue:"Lightly compress lips"},
  {symbol:"ɤ", id:"o", rounding:0, cue:"Keep lips unrounded"},
  {symbol:"y", id:"i", rounding:1, cue:"Round lips for i"},
  {symbol:"ø", id:"e", rounding:1, cue:"Round lips for e"},
  {symbol:"œ", id:"ecandra", rounding:1, cue:"Round lips for ɛ"},
  {symbol:"w", id:"va", rounding:1, cue:"Glide with rounded lips"},
];
export type Phone = {
  symbol:string;
  id:string;
  /** Optional stress or lexical tone, kept with its phone for display only. */
  notation?:string;
  rounding?:number;
  cue?:string;
  voiced?:boolean;
};
const extras:Phone[] = [
  ...lipPhones,
  {symbol:"ʔ", id:"ka", cue:"Catch at the glottis"},
  {symbol:"ħ", id:"ha", cue:"Let air pass low in the throat",voiced:false},
  {symbol:"lˤ", id:"la", cue:"Draw the tongue back for a dark l"},
  {symbol:"c", id:"ca", cue:"Release a palatal stop"},
  {symbol:"θ", id:"sa", cue:"Let air pass at the teeth"},
  {symbol:"ɻ̩", id:"ri", cue:"Keep the tongue curled for the voiced part of shì"},
  {symbol:"ɛː", id:"ecandra", cue:"Hold the open e"},
  {symbol:"ɴ", id:"nga", cue:"Back nasal finish"},
  {symbol:"v", id:"fa", cue:"Voice through lip and teeth",voiced:true},
  {symbol:"ɪ̯", id:"i", cue:"Glide toward i"},
  {symbol:"i̯", id:"i", cue:"Glide toward i"},
  {symbol:"ʊ̯", id:"u", cue:"Glide toward a rounded u"},
  {symbol:"ʃ", id:"sha", cue:"Hush just behind the teeth"},
  {symbol:"h", id:"ha", cue:"Let air pass freely",voiced:false},
  {symbol:"ə", id:"a", cue:"Short central vowel"},
  {symbol:"aɪ̯", id:"ai", cue:"Glide from a toward i"},
  {symbol:"au̯", id:"au", cue:"Glide into rounded u"},
  {symbol:"ɐi̯", id:"ai", cue:"Glide from a toward i"},
  {symbol:"ɐu̯", id:"au", cue:"Glide into rounded u"},
];
for(const phone of lipPhones) {
  if(phone.id==="va") continue;
  const id=phone.id==="u" ? "uu" : phone.id==="i" ? "ii" : phone.id;
  extras.push({...phone,symbol:phone.symbol+"ː",id});
}
const phones=new Map<string,Phone>(Array.from(ipaIds,([symbol,id])=>[symbol,{symbol,id}]));
for(const p of extras) phones.set(p.symbol,p);

/** Segment the given pronunciation, never a romanized title. Tone and
 * stress stay in the IPA guide and do not become spatial landmarks. */
export function readPhones(text:string, unknown=new Set<string>()):Phone[] {
  const value=text.normalize("NFD").replace(/[\/\[\]͡\s.]/gu,"")
    .replaceAll(":","ː").replaceAll("̃ː","ː̃");
  const result:Phone[]=[];
  let stress="";
  for(let i=0;i<value.length;) {
    const mark=value[i];
    if(mark==="ˈ" || mark==="ˌ") {
      stress=mark;
      i++;
      continue;
    }
    if(/[˥˦˧˨˩]/u.test(mark)) {
      const last=result.at(-1);
      if(last) result[result.length-1]={...last,notation:(last.notation??last.symbol)+mark};
      i++;
      continue;
    }
    let width=Math.min(4,value.length-i);
    while(width && !phones.has(value.slice(i,i+width))) width--;
    if(width) {
      const phone=phones.get(value.slice(i,i+width))!;
      result.push(stress ? {...phone,notation:stress+phone.symbol} : phone);
      stress="";
      i+=width;
    } else {
      const ch=String.fromCodePoint(value.codePointAt(i)!);
      unknown.add(ch);
      i+=ch.length;
    }
  }
  return result;
}
