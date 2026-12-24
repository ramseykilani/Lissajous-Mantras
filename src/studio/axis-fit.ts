import { bodyAt, verticality, type BodyAxis } from "../math/ellipse";
import { SOUNDS } from "../math/normalized";
import { codaIds, nucleusIds, onsetIds } from "../math/synthesis";
import { getTarget } from "../phonetics/registry";
import { spell } from "../phonetics/scripts";
import { ipa, lipPhones } from "../phonetics/notation";
import type { Stop } from "./model";

const vowels=new Set(nucleusIds);
const consonants=new Set(onsetIds);
const endings=new Set(codaIds);
// Use the same set for free body points and ordered fits. Keep the base
// id for Sanskrit phonotactics, but retain the IPA on refined gestures.
const base=SOUNDS.map(({id,iast,nasal})=>({
  id,iast,nasal,word:spell([id]),phone:ipa[id],refined:false,v:verticality(getTarget(id))
}));
export const axisSounds=[...base,...lipPhones.map(({symbol,id,rounding})=>{
  const target={...getTarget(id),rounding};
  return {id,iast:symbol,nasal:target.nasal,word:"["+symbol+"]",phone:symbol,refined:true,v:verticality(target)};
})];
type Atom=typeof axisSounds[number];

export function* axisSequences(n:number):Generator<Atom[]> {
  if (n===1) {
    for(const s of axisSounds) yield [s];
    return;
  }
  for(const a of axisSounds) {
    const vowel=vowels.has(a.id);
    if(!vowel && !consonants.has(a.id)) continue;
    for(const b of axisSounds) {
      if(n===2 && (vowels.has(b.id) || (vowel && endings.has(b.id)))) yield [a,b];
      if(n===3 && vowels.has(b.id)) {
        for(const c of axisSounds) if(endings.has(c.id)) yield [a,b,c];
      }
    }
  }
}

/** Render only after fitting. Any gesture missing from the base script
 * keeps its IPA so that using the suggestion recovers the same movement. */
export function axisSpelling(parts:Atom[]) {
  if(parts.some(p=>p.refined)) return "["+parts.map(p=>p.phone).join("")+"]";
  const ids=parts.map(p=>p.id);
  // Reserve standalone Om spellings for the full sweep.
  if(ids.length===2 && ids[0]==="o" && (ids[1]==="ma" || ids[1]==="anusvara")) return "[om]";
  return ids.join(" ")==="a u ma" ? "ॐ" : spell(ids);
}

/** A sound path is often many-to-one. Search simple pronounceable patterns
 * by ordered error. Spelling and vowel length can only break exact ties. */
export function fitAxisSeed(stops:Stop[],axis:BodyAxis) {
  if(stops.length<1 || stops.length>3) throw new RangeError("Choose one to three positions");
  const total=stops.reduce((v,s)=>v+s.weight**2,0);
  if(!total) throw new RangeError("A positive weight is required");
  let best=Infinity, tested=0;
  const ties:{parts:Atom[]; word:string; name:string; ease:number; gap:number}[]=[];
  for (const parts of axisSequences(stops.length)) {
    tested++;
    const gap=Math.sqrt(parts.reduce((sum,p,i)=>sum+stops[i].weight**2*(bodyAt(p.v,axis)-stops[i].y)**2,0)/total);
    if (gap>best+1e-12) continue;
    if (gap<best-1e-12) ties.length=0;
    best=Math.min(gap,best);
    const word=axisSpelling(parts);
    const ease=parts.reduce((sum,p)=>sum+Number(vowels.has(p.id))*4+2*p.nasal+
      Number(p.iast.normalize("NFD").length===1),0);
    ties.push({parts,word,name:parts.map(p=>p.iast).join(" · "),ease,gap});
  }
  ties.sort((a,b)=>b.ease-a.ease);
  return {winner:ties[0],ties,tested};
}
