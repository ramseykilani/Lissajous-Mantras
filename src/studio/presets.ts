import { bija, japaneseMu, mantras, namedRecitation, recitation, world, type Recitation } from "../phonetics/recitations";

export const muSpelling=japaneseMu;
const titles:Record<string,string>={
  aum:"Om",bismillah:"Bismillah","sat-nam":"Sat Nam",gate:"Gate Gate",shanti:"Shanti",mu:"Mu",maat:"Ma’at","wu-wei":"Wu Wei",abraxas:"Abraxas",
  "mu-unrounded":"Mu · unrounded","mu-rounded":"Mu · rounded","amen-ay":"Amen · ay-men",
  "amen-he":"Āmēn",amin:"Āmīn","a-un":"A–Un",shalom:"Shalom",salam:"Salām",aim:"Aim",
};
export const presetName=(r:Recitation)=>r.title ?? titles[r.id] ?? r.reading;

// The earlier maps retain their original, small sets and layout.
export const repertoire=[mantras,bija,world].map(group=>group.map(r=>[presetName(r),r.label]));

export const categories={all:"All",hindu:"Hindu",buddhist:"Buddhist",world:"Other",bija:"Bīja",om:"Om & Amen"};
export type Category=keyof typeof categories;
type Tradition="hindu"|"buddhist"|"world";

// These terms help locate a reading. They never decide how to pronounce input.
// Keep names specific to their own entries even when a heading names several.
const keywords:Record<string,string>={
  aum:"ohm a-u-m ओम् ओं bīja seed",gayatri:"Vedic Savitri",mrityunjaya:"Vedic Shiva Śiva Rudra Tryambaka",
  saha:"Upanishad",asato:"Upanishad",purnam:"Upanishad",shiva:"Shadakshara Ṣaḍakṣara",shivoham:"Shiva Śiva",
  ganapati:"Ganesha Gaṇeśa",ganesha:"Ganapati",vasudeva:"Vishnu Viṣṇu Krishna Kṛṣṇa",narayana:"Vishnu Viṣṇu",
  hanuman:"Hanuman",lakshmi:"Lakshmi",sarasvati:"Saraswati Sarasvati",navarna:"Chamunda",
  mani:"Chenrezig Avalokiteshvara six syllable",peme:"Chenrezig Avalokiteshvara six syllable padme",
  gate:"Heart Sutra Prajnaparamita",shakyamuni:"Buddha","benza-guru":"Padmasambhava",
  jambhala:"Zambhala",marici:"Marishiten",bhrikuti:"Bhrukuti",
  refuges:"Three jewels Triple Gem",
  "three-seeds":"Three seeds",bekandze:"Bhaishajyaguru Bhaisajyaguru",nembutsu:"Amida",
  guanyin:"Guanyin Kuan Yin Avalokiteshvara",gwanseum:"Kwan Um Gwaneum Avalokiteshvara",
  daimoku:"Nichiren Lotus Sutra",mu:"Zen","allah-hu":"Sufi","ein-sof":"Kabbalah",
  maat:"Egypt",abraxas:"Gnostic",
};

// A name typed into the editor picks one reading. Searching for the same
// name in the browser should offer all the variants of that mantra.
const familyNames:Record<string,string>={
  vasudhara:"Vasudara Vasudare Vasudhare Vasundhara Vasu Dhara Dara Basudhare Nor Gyunma Norgyunma वसुधारा ནོར་རྒྱུན་མ་",
  kurukulla:"Kurukulla Kurukulle Kurukula Kuru Kulle Kulla Rigjema Rigjedma Rikjema कुरुकुल्ला कुरुकुल्ले རིག་བྱེད་མ་",
};

/** Fold Latin diacritics and optional Hebrew and Arabic pointing for lookup.
 * Preserve Indic vowel signs, virāmas, Tibetan stacks and the actual input. */
function fold(value:string) {
  return value.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f\u0591-\u05bd\u05bf-\u05c7\u064b-\u065f\u0670]/gu,"")
    .replace(/[’'ʻʼ]/gu,"").replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();
}

function collection(tradition:Tradition,name:string,ids:string[],tags="") {
  const entries=ids.map(id=>{
    const r=recitation(id);
    const informal=r.reading.replace(/[śṣ]/gu,"sh").replaceAll("ṛ","ri");
    const terms=[presetName(r),r.reading,informal,r.label,...(r.aliases??[])];
    const compact=terms.map(s=>fold(s).replaceAll(" ",""));
    const script=/\p{Script=Devanagari}/u.test(r.label) ? "Devanagari" :
      /\p{Script=Gurmukhi}/u.test(r.label) ? "Gurmukhi" :
      r.language==="Mandarin" ? "Chinese" : r.language==="Korean" ? "Hangul" : "";
    const family=familyNames[id.split("-")[0]];
    const index=" "+fold([...terms,...compact,r.language,script,keywords[id],family,tags,categories[tradition]].join(" "))+" ";
    return {reading:r,index,ipa:r.parts.map(p=>p.ipa).join(" ")};
  });
  return {tradition,name,entries};
}

// Each reading has one home. Seed sounds are also accessible as a short set.
// A practice tradition and a language are separate: Sanskrit occurs in both
// Hindu and Buddhist groups, and a single mantra may have several readings.
const chakra=collection("hindu","Chakra bījas",["lam","vam","ram","yam","ham"],"bījas seeds chakra cakra");
const seeds=collection("hindu","Other bījas",["ai-nasal","shrim","hrim","klim","krim","gam","hum"],"bījas seeds");
export const collections=[
  collection("hindu","Om & breath",["aum","soham","shanti","om-tat-sat"],"yoga breath"),
  collection("hindu","Verses & invocations",["gayatri","mrityunjaya","guru"],"verses invocations"),
  collection("hindu","Peace prayers",["triple-shanti","saha","sarve","sarvesham","asato","purnam","loka"],"peace prayers"),
  collection("hindu","Śiva & Gaṇeśa",["shiva","panchakshara","shivoham","ganapati","ganesha"]),
  collection("hindu","Viṣṇu, Kṛṣṇa & Rāma",["hare-krishna","vasudeva","narayana","rama","jaya-rama","hanuman"],"Vaishnava"),
  collection("hindu","Devī",["durga","lakshmi","sarasvati","kali","navarna"],"Devi Shakti"),
  collection("hindu","Vedānta · Mahāvākyas",["tat-tvam-asi","aham-brahmasmi","prajnanam","ayam-atma"],"Vedanta Mahavakyas Upanishad Advaita"),
  chakra,seeds,
  collection("buddhist","Maṇi & Tārā",["mani","peme","tara","tara-soha","white-tara"],"Mahayana"),
  collection("buddhist","Vasudhārā & Kurukullā",[
    "vasudhara","vasudhara-soha","vasudhara-vam","vasudhara-ratna",
    "kurukulla","kurukulla-soha","kurukulla-hrih","kurukulla-hum",
  ],"Vajrayana"),
  collection("buddhist","Short invocations",["jambhala","marici","cundi","sitatapatra","vajrapani","bhrikuti","hariti"],"Vajrayana short invocations"),
  collection("buddhist","Sūtras & homage",["heart","gate","shakyamuni","medicine","bekandze","namo-buddhaya"],"Mahayana"),
  collection("buddhist","Vajrayāna",["vajra-guru","benza-guru","vajrasattva","manjushri","three-seeds"],"Vajrayana"),
  collection("buddhist","Pāli recitations",["buddho","dhammo","sangho","namo-tassa","refuges","metta"],"Theravāda recitations"),
  collection("buddhist","Pure Land",["amitabha","nembutsu","amitabul","nianfo","amituofo"],"Pure Land Amitabha Mahayana"),
  collection("buddhist","East Asian practice",["guanyin","gwanseum","daimoku","mu","a-un"],"East Asian"),
  collection("world","Sikh · Nām simran",["waheguru","ik-onkar","sat-nam","sat-nam-waheguru","mool-mantar"],"Sikhism simran"),
  collection("world","Jain · Prayers",["namokar","micchami"],"Jainism prayers"),
  collection("world","Islamic · Dhikr & prayer",["allah","bismillah","tahlil","tasbih","tahmid","takbir","istighfar","hawqala","allah-hu","amin","salam"],"Islamic Muslim dhikr zikr prayer"),
  collection("world","Christian · Prayer",["jesus-prayer","kyrie","christe","maranatha","ave-maria","agnus","alleluia","amen","amen-ay"],"Christianity prayer"),
  collection("world","Jewish · Hebrew",["shema","kadosh","hallelujah","amen-he","shalom","elohim","ehyeh","ein-sof"],"Jewish Judaism"),
  collection("world","Bahá’í · Daily repetition",["abha"],"Bahá’í"),
  collection("world","Daoist · Name & term",["taiyi","wu-wei"],"Daoist Taoist Daoism Taoism"),
  collection("world","Other comparison sounds",["maat","abraxas","aim","mu-unrounded","mu-rounded"],"comparison"),
];
const bijaSet=[collection("hindu","Om",["aum"]),chakra,seeds];

export function findPresets(category:Category,query="") {
  const transcription=query.trim().replace(/[\/\[\]]/gu,"");
  const groups=category==="bija" ? bijaSet :
    collections.filter(group=>category==="all" || group.tradition===category);
  // Prefer the entire short word “Mu” over e.g. “Muslim”. Allow prefixes
  // as people type, and search within scripts that do not separate words.
  const folded=fold(query);
  const terms=folded.replace(/\bmaha mantra\b/g,"mahamantra")
    .replace(/\bhinduism\b/g,"hindu").replace(/\bbuddhism\b/g,"buddhist")
    .replace(/^(?:aum|ohm) /,"om ").split(" ").filter(Boolean);
  // An entire oṃ formula can be a subsequence of a longer variant.
  // Once the wording is unambiguous, Enter should select that reading.
  const formula=terms.length>=3 && /^(om|ॐ)$/.test(terms[0]) ? namedRecitation(query) : undefined;
  if(formula) return groups.map(group=>({...group,entries:group.entries.filter(e=>e.reading===formula)}))
    .filter(group=>group.entries.length>0);
  // A visitor typing “Shiva mantra” also wants “Oṃ namaḥ śivāya”, even
  // though “mantra” is absent from its title. Never change the chant itself.
  const words=terms.filter(word=>terms.length===1 || !/^mantras?$/.test(word)).map(word=>{
    if(!/^[a-z]+$/.test(word)) return word;
    const exact=" "+word+" ";
    if(word.length===2 && groups.some(g=>g.entries.some(e=>e.index.includes(exact)))) return exact;
    return " "+word;
  });
  return groups.map(group=>fold(group.name)===folded ? group :
    {...group,entries:group.entries.filter(({index,ipa})=>
      transcription===ipa || words.every(word=>index.includes(word)))})
    .filter(group=>group.entries.length>0);
}
