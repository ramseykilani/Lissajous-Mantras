import { describe, expect, it } from "vitest";
import audit from "../../PRONUNCIATION.md?raw";
import { parseDevanagari } from "../phonetics/devanagari";
import { bija, languageTag, profileFor, studioCatalogue } from "../phonetics/recitations";
import { sources } from "../phonetics/sources";
import { collections, findPresets, presetName, type Category } from "./presets";
import { readChant } from "./score";

const ids=(query:string,category:Category="all")=>
  findPresets(category,query).flatMap(g=>g.entries.map(e=>e.reading.id));

describe("Studio chant browser",()=>{
  it("gives each reading exactly one home, with a second way to reach the bījas",()=>{
    const all=ids("");
    expect(all.slice().sort()).toEqual(studioCatalogue.map(r=>r.id).sort());
    expect(new Set(all).size).toBe(all.length);
    expect(["hindu","buddhist","world"].flatMap(c=>ids("",c as Category))).toEqual(all);
    expect(ids("","bija")).toEqual(bija.map(r=>r.id));
    expect(new Set(collections.map(g=>g.name)).size).toBe(collections.length);
    for(const group of collections) expect(group.entries.length,group.name).toBeGreaterThan(0);
  });

  it("resolves titles to the same text that selecting a card sends to the player",()=>{
    for(const r of studioCatalogue) {
      expect(profileFor(r.label)).toBe(r);
      expect(readChant(presetName(r)),r.id).toBe(r.label);
      expect(languageTag(r.label),r.id).not.toBe("und");
      for(const name of [presetName(r),r.reading,r.label,...r.aliases??[]]) {
        expect(ids(name),name).toContain(r.id);
      }
      expect(ids("["+r.parts.map(p=>p.ipa).join(" ")+"]"),r.id).toContain(r.id);
    }
  });

  it("keeps the pronunciation audit aligned with the browser (npm run pronunciation)",()=>{
    const rows=audit.split("\n").filter(line=>line.includes("](https://www.ramseykilani.ca/mantras/?set="));
    const entries=collections.flatMap(g=>g.entries.map(entry=>({...entry,tradition:g.tradition})));
    expect(rows).toHaveLength(entries.length);
    entries.forEach(({reading:r,ipa,tradition},index)=>{
      const row=rows[index];
      expect(row,r.id).toContain(`[${presetName(r)}](https://www.ramseykilani.ca/mantras/?set=${tradition}&mantra=${encodeURIComponent(r.label)})`);
      expect(row,r.id).toContain(`| [${ipa}] | ${r.note} |`);
      for(const key of r.sources) {
        expect(row,r.id).toContain(`[${sources[key][0]}][source-${key}]`);
        expect(audit,key).toContain(`[source-${key}]: ${sources[key][1]}`);
      }
    });
  });

  it.each([
    [" GAYATRI  ",["gayatri"]],
    ["ga\u0304yatri\u0304",["gayatri"]],
    ["गायत्री",["gayatri"]],
    ["Maha Mrityunjaya",["mrityunjaya"]],
    ["Hare Krishna",["hare-krishna"]],
    ["maha mantra",["hare-krishna"]],
    ["Ganesh",["ganapati","ganesha"]],
    ["Gaṇeśa mantra",["ganapati","ganesha"]],
    ["Shiva",["mrityunjaya","shiva","panchakshara","shivoham"]],
    ["Śiva mantra",["mrityunjaya","shiva","panchakshara","shivoham"]],
    ["AUM Namah Shivaya",["shiva"]],
    ["pañcākṣara",["panchakshara"]],
    ["OM MANI PADME HUM",["mani"]],
    ["Ohm mani padme hung",["peme"]],
    ["chenrezig",["mani","peme"]],
    ["Tārā",["tara","tara-soha","white-tara"]],
    ["Tibetan green tara",["tara-soha"]],
    ["Vasudara",["vasudhara","vasudhara-soha","vasudhara-vam","vasudhara-ratna"]],
    ["Tibetan Vasudhārā",["vasudhara-soha"]],
    ["Vasu Dhara ratna",["vasudhara-ratna"]],
    ["om vasudhare svaha",["vasudhara"]],
    ["kurukulle",["kurukulla","kurukulla-soha","kurukulla-hrih","kurukulla-hum"]],
    ["kuru kulle soha",["kurukulla-soha"]],
    ["Oṃ kurukulle hrīḥ",["kurukulla-hrih"]],
    ["ॐ कुरुकुल्ले ह्रीः",["kurukulla-hrih"]],
    ["Om Kurukulle Hrih Svaha",["kurukulla"]],
    ["Kurukulla hum",["kurukulla-hum"]],
    ["dzambhala",["jambhala"]],
    ["marichi",["marici"]],
    ["準提",["cundi"]],
    ["dukkar",["sitatapatra"]],
    ["Bhrikuti",["bhrikuti"]],
    ["Tibetan Guru",["benza-guru"]],
    ["Gate gate",["heart","gate"]],
    ["pali",["buddho","dhammo","sangho","namo-tassa","refuges","metta"]],
    ["three jewels",["refuges"]],
    ["Mu",["mu","mu-unrounded","mu-rounded"]],
    ["nam-myoho-renge-kyo",["daimoku"]],
    ["阿弥陀佛",["nianfo","amituofo"]],
    ["南无观世音菩萨",["guanyin"]],
    ["Pure land",["amitabha","nembutsu","amitabul","nianfo","amituofo"]],
    ["보살",["gwanseum"]],
    ["tai yi",["taiyi"]],
    ["Tibetan Medicine Buddha",["bekandze"]],
    ["Gurmukhi",["waheguru","ik-onkar","sat-nam","sat-nam-waheguru","mool-mantar"]],
    ["ਵਾਹਿਗੁਰੂ",["waheguru","sat-nam-waheguru"]],
    ["navkar",["namokar"]],
    ["שמע ישראל",["shema"]],
    ["الحمد لله",["tahmid"]],
    ["baha'i",["abha"]],
    ["christian latin",["ave-maria","agnus","alleluia"]],
  ] satisfies [string,string[]][])("finds %s by name, language, spelling or tradition", (q,expected)=>{
    expect(ids(q)).toEqual(expected);
  });

  it("offers variants under the same name but uses the full Sanskrit invocation for a title",()=>{
    const group=ids("Vasudhārā & Kurukullā","buddhist");
    expect(group).toEqual([...ids("Vasudara"),...ids("kurukulle")]);
    expect(ids("Vasudara","hindu")).toEqual([]);
    expect(ids("Kurukulle","world")).toEqual([]);
    expect(readChant("Vasudara")).toBe("ॐ वसुधारे स्वाहा");
    expect(readChant("kurukulle")).toBe("ॐ कुरुकुल्ले ह्रीः स्वाहा");
    expect(readChant("Om Kuru Kulle Hri Soha")).toBe("ཨོཾ་ཀུ་རུ་ཀུལླེ་ཧྲཱིཿསྭཱ་ཧཱ།");
  });

  it("distinguishes a language from a tradition and never falls back to an unrelated card",()=>{
    expect(ids("hinduism")).toEqual(ids("","hindu"));
    expect(ids("buddhism")).toEqual(ids("","buddhist"));
    expect(ids("bija")).toEqual(ids("","bija"));
    expect(ids("Sanskrit","buddhist")).toContain("mani");
    expect(ids("Sanskrit","hindu")).toContain("shiva");
    expect(ids("Tibetan","hindu")).toEqual([]);
    expect(ids("Tibetan","buddhist")).toEqual(["peme","tara-soha","vasudhara-soha","kurukulla-soha","bekandze","benza-guru"]);
    expect(ids("Guru Rinpoche")).toEqual(["vajra-guru","benza-guru"]);
    expect(ids("Sikh","world")).toEqual(["waheguru","ik-onkar","sat-nam","sat-nam-waheguru","mool-mantar"]);
    expect(ids("Arabic","world")).toContain("abha");
    expect(ids("Islam","world")).not.toContain("abha");
    expect(ids("<no such reading>")).toEqual([]);
  });
});

describe("Sanskrit spellings and practice readings",()=>{
  it("matches each written phone, including A–U–M inside longer readings",()=>{
    for(const r of studioCatalogue.filter(r=>r.language==="Sanskrit")) {
      const parsed=parseDevanagari(r.label);
      expect(parsed.unknown,r.id).toEqual([]);
      const written=parsed.ids.slice(1,-1);
      // The connected Gaṇapati, Asato mā and Heart Sūtra readings sound ṃ before g at the velum.
      const expected=written.map((id,i)=>id==="anusvara" && written[i+1]==="ga" ? "nga" : id);
      expect(r.parts.flatMap(p=>p.phones.map(x=>x.id)),r.id).toEqual(expected);
      expect(r.parts.filter(p=>p.ipa==="ɐum"),r.id).toHaveLength(r.label.split("ॐ").length-1);
    }
  });
});
