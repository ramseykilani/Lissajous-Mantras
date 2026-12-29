import { parseDevanagari } from "./devanagari.js";
import { iastIds, ipa, readPhones, spell, type Phone } from "./notation.js";
import { namedRecitation, profileFor, proxyText } from "./recitations.js";
export { spell } from "./notation.js";

// Unambiguous everyday Latin spellings that never conflict with strict IAST,
// so practitioners can type arbitrary sounds (sh, ee, oo, aa, final ng, w).
const informalLatin = new Map<string, string>([
  ["sh", "sha"],
  ["aa", "aa"],
  ["ee", "ii"],
  ["ii", "ii"],
  ["oo", "uu"],
  ["uu", "uu"],
  ["w", "va"],
]);

function readWord(word:string,unknown:Set<string>) {
  if(word==="aum") return "ॐ";
  const ids:string[]=[];
  for(let i=0;i<word.length;) {
    let width=Math.min(4,word.length-i);
    while(width && !iastIds.has(word.slice(i,i+width))) width--;
    // Prefer unambiguous everyday digraphs (sh, aa, ee, ii, oo, uu) and word-final ng
    // over falling back to single-letter splits when no multi-char IAST token matched.
    if (width < 2 && word.slice(i, i + 2) === "ng" && (i + 2 === word.length || !/[aeiouāīūṛṝḷḹ]/u.test(word[i + 2]))) {
      ids.push("nga");
      i += 2;
      continue;
    }
    if (width < 2 && i + 2 <= word.length && informalLatin.has(word.slice(i, i + 2))) {
      ids.push(informalLatin.get(word.slice(i, i + 2))!);
      i += 2;
      continue;
    }
    if(width) {
      ids.push(iastIds.get(word.slice(i,i+width))!);
      i+=width;
    } else if (informalLatin.has(word[i])) {
      ids.push(informalLatin.get(word[i])!);
      i += 1;
    } else {
      const ch=String.fromCodePoint(word.codePointAt(i)!);
      unknown.add(ch);
      i+=ch.length;
    }
  }
  return spell(ids);
}

const devanagari=/[\u0900-\u097f]/u;
const phonetic=/[\/\[\]ɐɑːʰʱɡŋʈɖɳɲʂʃɕʋɭɦɽɣɪʊəɛɔ̩̪̃ɯᵝɤøœʔɴħˤθ]/u;
function transcribe(proxy:string) {
  return proxy.split(/[\s।॥]+/u).filter(Boolean)
    .map(word=>parseDevanagari(word).ids.map(id=>ipa[id]??"").join("")).join(" ").replaceAll("ː̃","̃ː");
}

export function parseScripts(input:string) {
  const text=input.trim() || "ॐ";
  const reading=profileFor(text) ?? (!devanagari.test(text) ? namedRecitation(text) : undefined);
  if(reading) {
    const proxy=proxyText(reading);
    return {...parseDevanagari(proxy),label:reading.label,iast:reading.reading,proxy,
      ipa:reading.parts.map(p=>p.ipa).join(" "),phones:reading.parts.flatMap(p=>p.phones)};
  }
  const unknown=new Set<string>();
  const phones:(Phone|undefined)[]=[];
  let label=text,proxy=text,notation="";
  if(phonetic.test(text) && (!devanagari.test(text) || text.includes("["))) {
    // Keep a round-trippable IPA label whenever the spelling would lose a
    // distinction. A body path may combine Sanskrit pins with IPA pins.
    const words=text.normalize("NFC").toLowerCase().split(/[\s.,|'-]+/u).filter(Boolean);
    let refined=false;
    const segments=words.map(word=>{
      if(devanagari.test(word)) {
        const ids=parseDevanagari(word).ids.slice(1,-1);
        phones.push(...ids.map(()=>undefined));
        return {label:word,spelling:word,ipa:transcribe(word)};
      }
      const source=word.replace(/[\/\[\]]/gu,"").replaceAll(":","ː");
      const symbols=readPhones(source==="aum" ? "ɐum" : source,unknown);
      // In a Sanskrit transcription ɐh represents final aḥ. Do not
      // reinterpret the h in Arabic lāh or Hebrew eh as a Sanskrit sign.
      if(symbols.at(-2)?.symbol==="ɐ" && symbols.at(-1)?.symbol==="h") {
        symbols[symbols.length-1]={...symbols.at(-1)!,id:"visarga"};
      }
      const ids=symbols.map(p=>p.id);
      const spelling=source==="aum" || source==="ɐum" ? "ॐ" : spell(ids);
      const keep=symbols.some(p=>p.notation || p.symbol!==ipa[p.id] || p.rounding!==undefined);
      refined ||= keep;
      phones.push(...symbols);
      return {label:keep ? "["+source+"]" : spelling,spelling,ipa:source};
    });
    proxy=segments.map(p=>p.spelling).join(" ").trim();
    label=refined ? segments.map(p=>p.label).join(" ").trim() : proxy;
    notation=segments.map(p=>p.ipa).join(" ");
  } else if(!devanagari.test(text)) {
    label=text.normalize("NFC").toLowerCase().split(/([\s.,|'-]+)/u).map(word=>
      /^[\s.,|'-]+$/u.test(word) ? word.includes("'") ? "ऽ" : " " : readWord(word,unknown)).join("").trim();
    proxy=label;
  }
  const parsed=parseDevanagari(proxy);
  return {...parsed,...(label.includes("[") ? {iast:notation} : {}),label:label || "ॐ",proxy:proxy || "ॐ",
    phones,ipa:notation || transcribe(proxy || "ॐ"),
    unknown:[...new Set([...unknown,...parsed.unknown])]};
}
