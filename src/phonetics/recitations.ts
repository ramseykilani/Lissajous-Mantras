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
};

function part(name:string,ipa:string,cue:string,ending?:"anusvara"|"visarga"):ReadingPart {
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

const initialOm=part("oṃ","ɐum","Open the jaw, round the lips through u and close into m in one movement.");
const nasalOm=part("oṃ","oːm","Begin on one long rounded o. Close the lips into a hum.","anusvara");
const shortNa=part("na","n̪ɐ","Touch the teeth with the tongue and release into a short a.");
const finalMah=part("maḥ","mɐh","Release m into a short a and let a soft breath follow.","visarga");
const longVa=part("vā","ʋaː","Bring the lower lip near the upper teeth. Open into long ā.");
const ya=part("ya","jɐ","Glide into a short a. Keep the two sounds connected.");
const hum=part("hūṃ","ɦuːm","Breathe into a long rounded ū and finish with a hum.","anusvara");
const nasalNote="This reading closes ṃ with a hum. Other recitations may nasalize the vowel.";
const seed=(id:string,label:string,syllable:ReadingPart,ref:SourceKey,aliases:string[],note=nasalNote):Recitation=>({
  id,label,reading:syllable.name,language:"Sanskrit",parts:[syllable],note,aliases,sources:[ref,"sanskrit","nasal"]
});

export const sanskritMani="ॐ मणि पद्मे हूं";
export const tibetanMani="ཨོཾ་མ་ཎི་པདྨེ་ཧཱུྂ།";
export const japaneseMu="無";
export const aum:Recitation={
  id:"aum",label:"ॐ",reading:"aum",language:"Sanskrit",
  parts:[part("aum","ɐum","Open the jaw, round the lips through u and close into m in one movement.")],
  note:"The A–U–M exercise follows one continuous movement. The OM labels mark the same path.",
  sources:["mandukya","sanskrit"],aliases:["aum"]
};
export const sanskrit:Recitation={
  id:"mani",label:sanskritMani,reading:"oṃ maṇi padme hūṃ",language:"Sanskrit",
  parts:[
    initialOm,
    part("ma","mɐ","Open the lips after m into a short, central a."),
    part("ṇi","ɳi","Curl the tongue tip back for ṇ and release into i."),
    part("pad","pɐd̪","Use the same short a after p, then touch the teeth for d."),
    part("me","meː","Release m into a steady e."),hum,
  ],
  note:"Oṃ follows the same A–U–M sweep as standalone Om, flowing directly into ma. Ma and pad share a short central a. Keep the d before me. "+nasalNote,
  sources:["mani","tibet","sanskrit","nasal"]
};
export const tibetan:Recitation={
  id:"peme",label:tibetanMani,reading:"om mani pemé hung",language:"Tibetan",
  parts:[
    part("om","om","Start on rounded o and bring the lips together for m."),
    part("ma","ma","Open out of the hum into a."),
    part("ni","ni","Place the tongue tip forward for n and release into i."),
    part("pe","pe","Open from p into e and move straight to m. Leave out d."),
    part("mé","me","Release m into the second e."),
    part("hung","huŋ","Finish with the back of the tongue raised for ng [ŋ]."),
  ],
  note:"This practice reading follows a published Tibetan guide. The exact vowel qualities, forward n, final ng and tone vary by speaker and lineage.",
  sources:["mani","tibet"]
};

export const mantras:Recitation[]=[aum,{
  id:"shiva",label:"ॐ नमः शिवाय",reading:"oṃ namaḥ śivāya",language:"Sanskrit",
  parts:[initialOm,shortNa,finalMah,part("śi","ɕi","Lift the front of the tongue for ś and release into i."),longVa,ya],
  note:"Oṃ follows the same A–U–M sweep as standalone Om and flows directly into namaḥ. A careful reading keeps a light breath before ś. The ā in vā is long.",
  sources:["shiva","sanskrit","sandhi"],aliases:["om namah shivaya","om namaha shivaya","om namah sivaya","om namaḥ śivāya","ओं नमः शिवाय"]
},{
  id:"ganapati",label:"ॐ गं गणपतये नमः",reading:"oṃ gaṃ gaṇapataye namaḥ",language:"Sanskrit",
  parts:[initialOm,
    part("gaṃ","ɡɐŋ","Let the short a turn into ng before the next g."),
    part("ga","ɡɐ","Release g into a short a."),part("ṇa","ɳɐ","Curl back for ṇ then release."),
    part("pa","pɐ","Release the lips into a short a."),part("ta","t̪ɐ","Touch the teeth lightly for t."),
    part("ye","jeː","Glide into a long steady e."),shortNa,finalMah],
  note:"Oṃ follows the unified Sanskrit A–U–M sweep, while gaṃ before g assimilates to [ŋ]. Keep the retroflex ṇ in gaṇa.",
  sources:["ganapati","sandhi","sanskrit"],aliases:["om gam ganapataye namah","om gam ganapataye namaha","om gam ganapataye namaḥ","om gaṃ gaṇapataye namaḥ","ओं गं गणपतये नमः"]
},sanskrit,tibetan,{
  id:"vasudeva",label:"ॐ नमो भगवते वासुदेवाय",reading:"oṃ namo bhagavate vāsudevāya",language:"Sanskrit",
  parts:[initialOm,shortNa,part("mo","moː","Round the lips on the long o."),
    part("bha","bʱɐ","Release b with a breath of voiced air."),part("ga","ɡɐ","Keep the a short."),
    part("va","ʋɐ","Glide from lower lip and upper teeth to short a."),part("te","t̪eː","Use a dental t and long e."),longVa,
    part("su","su","Move from s into a short rounded u."),part("de","d̪eː","Set d at the teeth, then sustain e."),longVa,ya],
  note:"Oṃ follows the unified Sanskrit A–U–M sweep. Use a single breathy bh. The v here is the Sanskrit lip-to-teeth approximant [ʋ]. Both vā syllables in vāsudevāya use long ā.",
  sources:["vasu","sanskrit"],aliases:["om namo bhagavate vasudevaya","om namo bhagavate vāsudevāya","ओं नमो भगवते वासुदेवाय"]
},{
  id:"soham",label:"सो हं",reading:"so haṃ",language:"Sanskrit",
  parts:[part("so","soː","Release s into a steady rounded o."),part("haṃ","ɦɐm","Breathe out softly through h into short a, then close into a hum.","anusvara")],
  note:"The classic breath mantra. This reading closes ṃ with a hum. Other recitations may nasalize the vowel.",
  sources:["hamsa","sanskrit","nasal"],aliases:["so ham","soham","so'ham","so hum","सो हम्","सोऽहम्"]
}];

const aiNasal=seed("ai-nasal","ऐं",part("aiṃ","aɪ̯m","Glide toward i within one vowel, then hum.","anusvara"),"gopala",["aiṁ"],"Sanskrit ai is a diphthong. "+nasalNote);
const humBija=seed("hum","हूं",hum,"kali",["हूँ","hūṁ","hoom"]);

export const bija:Recitation[]=[aum,
  seed("lam","लं",part("laṃ","lɐm","Touch the tongue tip behind the teeth for l, open into short a and close into a hum.","anusvara"),"shatcakra",["laṁ"]),
  seed("vam","वं",part("vaṃ","ʋɐm","Bring the lower lip near the upper teeth for v, open into short a and close into a hum.","anusvara"),"shatcakra",["vaṁ"]),
  seed("ram","रं",part("raṃ","rɐm","Tap the tongue tip back for r, open into short a and close into a hum.","anusvara"),"shatcakra",["raṁ"]),
  seed("yam","यं",part("yaṃ","jɐm","Glide gently from y into short a and close into a hum.","anusvara"),"shatcakra",["yaṁ"]),
  seed("ham","हं",part("haṃ","ɦɐm","Breathe softly through h into short a and close into a hum.","anusvara"),"shatcakra",["haṁ"]),
  aiNasal,
  seed("shrim","श्रीं",part("śrīṃ","ɕriːm","Move directly from ś to r, then sustain ī before the hum.","anusvara"),"gopala",["shreem","shrim","srim"]),
  seed("hrim","ह्रीं",part("hrīṃ","ɦriːm","Let a voiced breath lead into r and long ī.","anusvara"),"gopala",["hreem","hrim"]),
  seed("klim","क्लीं",part("klīṃ","kliːm","Release k straight into l. Let ī lead into the hum.","anusvara"),"gopala",["kleem","klim"]),
  seed("krim","क्रीं",part("krīṃ","kriːm","Move from k into r without inserting a vowel. Sustain ī.","anusvara"),"kali",["kreem","krim"]),
  seed("gam","गं",part("gaṃ","ɡɐm","Release hard g into short a and close into a hum.","anusvara"),"ganapati",[]),
  humBija
];

export const mu:Recitation={
  id:"mu",label:japaneseMu,reading:"mu",language:"Japanese",
  parts:[part("mu","mɯᵝ","Begin with closed lips. Release to a high vowel with light compression, without pushing the lips forward.")],
  note:"Try compressed [ɯᵝ], unrounded [ɯ] and Sanskrit [u]. Japanese speakers vary. Assigning compression the midpoint is an experiment.",
  sources:["mu","uvowel","sanskrit"],aliases:["む","ム","mɯᵝ","[mɯᵝ]","/mɯᵝ/"]
};
export const unroundedMu:Recitation={
  id:"mu-unrounded",label:"[mɯ]",reading:"mu",language:"Japanese",
  parts:[part("mu","mɯ","Release the hum with the lips relaxed. Keep the tongue high.")],
  note:"An unrounded reading for comparison. Japanese [ɯ] can also have lip compression.",
  sources:["mu","uvowel"],aliases:["mɯ","/mɯ/"]
};
export const roundedMu:Recitation={
  id:"mu-rounded",label:"मु",reading:"mu",language:"Sanskrit",
  parts:[part("mu","mu","Release the hum into a short rounded u.")],
  note:"Use the rounded Sanskrit vowel as a reference for comparison with Japanese 無.",
  sources:["sanskrit","uvowel"]
};

export const world:Recitation[]=[{
  id:"elohim",label:"אֱלֹהִים",reading:"Elohim",language:"Modern Hebrew",
  parts:[part("e","e","Begin on a clear e."),part("lo","lo","Release l into rounded o."),
    part("him","ˈhim","Sound the h. Stress i and finish with closed lips.")],
  note:"A careful modern reading retains h and ends in m. Some speakers weaken h or add a glottal onset.",
  sources:["elohim"],aliases:["אלוהים","אלהים"]
},{
  id:"bismillah",label:"بِسْمِ اللّٰهِ",reading:"Bismillāh",language:"Arabic",
  parts:[part("bis","bis","Keep i short and move into s."),part("mil","mil","Carry l across the syllable boundary."),
    part("lāh","ˈlaːh","Continue the same l into a long ā and finish with audible air.")],
  note:"This is the form at a pause. Keep one long l after i. In a connected phrase a following vowel can be heard after h.",
  sources:["bismillah"],aliases:["بسم الله","بسم اللّٰه","بِسْمِ اللَّهِ","bismillah","bismi llah"]
},{
  id:"sat-nam",label:"ਸਤਿ ਨਾਮੁ",reading:"Sat Nām",language:"Punjabi",
  parts:[part("sat","sət̪","Use a short central vowel and touch the teeth for t."),
    part("nām","naːm","Let the tongue release n into long ā, then close the lips.")],
  note:"This follows the recited Sat Naam form. The written final short vowel signs are silent here. Recitation schools can differ.",
  sources:["sat","punjabi","dental"],aliases:["sat nam","sat naam","ਸਤ ਨਾਮ","ਸਤਿਨਾਮ","ਸਤਿਨਾਮੁ"]
},{
  id:"gate",label:"गते गते",reading:"gate gate",language:"Sanskrit",
  parts:[0,1].flatMap(()=>[part("ga","ɡɐ","Start with a hard g and short central a."),
    part("te","t̪eː","Place t at the teeth and sound a full, steady e.")]),
  note:"The opening words of the Heart Sūtra mantra in Sanskrit. Sound both vowels in each word. Other liturgical languages have their own readings.",
  sources:["gate","sanskrit"]
},{
  id:"ehyeh",label:"אֶהְיֶה",reading:"Ehyeh",language:"Modern Hebrew",
  parts:[part("eh","eh","Let h follow the first e."),part("ye","ˈje","Glide y into a stressed e.")],
  note:"This careful reading keeps the middle h. The last written he marks the vowel ending and adds no final breath.",
  sources:["ehyeh"],aliases:["אהיה","ehye"]
},{
  id:"shanti",label:"शान्ति",reading:"śānti",language:"Sanskrit",
  parts:[part("śān","ɕaːn̪","Let the palatal hiss open into long ā, then bring the tongue to the teeth."),
    part("ti","t̪i","Release the dental t into short i.")],
  note:"This card uses the stem śānti. The form śāntiḥ heard at the end of a chant adds a breath.",
  sources:["shanti","sanskrit","ganapati"],aliases:["shanti","shaanti","shānti"]
},mu,{
  id:"maat",label:"mꜣꜥt",reading:"Ma’at",language:"Egyptological convention",
  parts:[part("ma","mɑ","Open the lips into a back vowel."),part("’at","ʔɑːt","Make a glottal catch before the second vowel and finish on t.")],
  note:"This modern convention places a glottal catch between two vowels. The ancient vowels remain uncertain.",
  sources:["maat"],aliases:["ma'at","maat","maʽat","maʿat"]
},{
  id:"wu-wei",label:"無為",reading:"wú wéi",language:"Mandarin",
  parts:[part("wú","u˧˥","Begin directly on rounded u with a rising tone."),
    part("wéi","weɪ̯˧˥","Round for w, then relax the lips as the vowel glides toward i. Rise again.")],
  note:"The first written w belongs to the spelling of u. The second syllable begins with a rounded glide. Both tones rise. Tone stays in the guide, separate from body height.",
  sources:["wu","pinyin"],aliases:["无为","wu wei","wuwei","wúwéi"]
},{
  id:"ein-sof",label:"אֵין סוֹף",reading:"Ein Sof",language:"Modern Hebrew",
  parts:[part("ein","en","Use a single e and close to n."),
    part("sof","sof","Round o. Let air pass between lower lip and upper teeth for f.")],
  note:"This Israeli reading uses [en], with no extra vowel after n. Other traditions use a diphthong. Final f uses the extended Sanskrit inventory.",
  sources:["ein","sof"],aliases:["אין סוף","אינסוף","en sof","ein soph","ain soph"]
},{
  id:"abraxas",label:"Αβράξας",reading:"Avráxas",language:"Modern Greek",
  parts:[part("a","a","Start on a short open vowel."),part("vrá","ˈvra","Voice v at the lower lip and upper teeth, then sound r and the stressed a."),
    part("xas","ksas","Release k into s. Open again and finish with s.")],
  note:"The title Abraxas uses this modern reading of Αβράξας, with β as [v] and ξ as [ks]. Ancient spellings and pronunciations vary.",
  sources:["abraxas","greek","gems"],aliases:["abraxas","avraxas","αβραξας"]
}];

export const englishAmen:Recitation={
  id:"amen",label:"Amen",reading:"Amen",language:"English",
  parts:[part("ah","ɑː","Begin with an open ah."),part("men","ˈmɛn","Release m into stressed ɛ. Finish with n.")],
  note:"The ah-men pronunciation. Switch to ay-men to try the other opening vowel.",
  sources:["amen"],aliases:["ah-men"]
};
export const englishAy:Recitation={
  id:"amen-ay",label:"Ay-men",reading:"Amen",language:"English",
  parts:[part("ay","eɪ̯","Glide from e toward i."),englishAmen.parts[1]],
  note:"An alternative English reading with a moving first vowel. The final syllable is unchanged.",
  sources:["amen"]
};
export const parallels:Recitation[]=[aum,{
  id:"om",label:"ओम्",reading:"om",language:"Sanskrit",
  parts:[part("om","oːm","Sustain a rounded o, then bring the lips together for m.")],
  note:"A literal o followed by m. Typing Om in Studio also names the complete A–U–M exercise.",
  sources:["sanskrit","mandukya"]
},{
  id:"om-nasal",label:"ओं",reading:"oṃ",language:"Sanskrit",parts:[nasalOm],
  note:nasalNote,sources:["nasal","sanskrit"],aliases:["oṁ","ओँ"]
},aiNasal,{
  id:"aim",label:"ऐम्",reading:"aim",language:"Sanskrit comparison",
  parts:[part("aim","aɪ̯m","Let ai move toward i. Close the lips for an explicit m.")],
  note:"A comparison spelling with a final m. With a closing hum selected for aiṃ, both endings coincide.",
  sources:["sanskrit","nasal"]
},humBija,englishAmen,{
  id:"amen-he",label:"אָמֵן",reading:"āmēn",language:"Modern Hebrew",
  parts:[part("a","a","Open on a short a."),part("men","ˈmen","Begin with m and stress a steady e. End with n.")],
  note:"The macrons belong to the transliteration. This modern reading uses a and e without imposing historical vowel lengths.",
  sources:["amenHe"],aliases:["אמן","amen hebrew"]
},{
  id:"amin",label:"آمِين",reading:"āmīn",language:"Arabic",
  parts:[part("ā","ʔaː","Begin with a glottal onset into long ā."),part("mīn","ˈmiːn","Hold ī between m and n.")],
  note:"This form at a pause starts with hamza, a glottal catch, and has two long vowels.",
  sources:["amin"],aliases:["آمين","ameen","amin"]
},{
  id:"a-un",label:"阿吽",reading:"a–un",language:"Japanese",
  parts:[part("a","a","Begin with an open a."),part("un","ɯᵝɴ","Compress the lips lightly for the vowel and let the final nasal resonate.")],
  note:"The kana あ・う・ん include a final nasal with its own beat. Its place varies. This trial uses a back nasal via ṅ and the same compressed vowel as Mu.",
  sources:["aun","uvowel","jpnN"],aliases:["あうん","アウン","a un","aun"]
},{
  id:"shalom",label:"שלום",reading:"shalom",language:"Modern Hebrew",
  parts:[part("sha","ʃa","Release the hush into a short a."),part("lom","ˈlom","Stress the rounded o between l and m.")],
  note:"The final m closes the lips after a rounded vowel. Sanskrit ś approximates the first consonant.",
  sources:["shalom"],aliases:["שָׁלוֹם","šālōm"]
},{
  id:"salam",label:"سلام",reading:"salām",language:"Arabic",
  parts:[part("sa","sa","Start with s and a short a."),part("lām","ˈlaːm","Hold long ā and finish with m.")],
  note:"A standalone form at a pause. The long vowel before m is open, unlike the rounded o in shalom.",
  sources:["salam"],aliases:["سَلَام","salam","salaam"]
}];

export const catalogue=[...new Set([...mantras,...bija,...world,...parallels,unroundedMu,roundedMu,englishAy])];
export const studioCatalogue=catalogue.filter(r=>r.id!=="om" && r.id!=="om-nasal");
const byLabel=new Map(catalogue.map(r=>[r.label,r]));
export function profileFor(label:string) { return byLabel.get(label); }
export const proxyText=(reading:Recitation)=>reading.parts.map(p=>p.spelling).join(" ");

const key=(s:string)=>s.trim().normalize("NFC").toLowerCase().replace(/’/gu,"'")
  .replace(/[\s‐‑–—-]+/gu," ").replace(/[.!।॥]+$/u,"").trim();
const titles=new Map<string,Recitation>();
for(const r of catalogue) {
  for(const title of [r.label,r.reading,...(r.aliases??[])]) {
    // A standalone Mu title selects the Japanese comparison. A Sanskrit
    // syllable or a bracketed IPA transcription retains its own gesture.
    if(key(title)==="mu" && r!==mu || key(title)==="amen" && r!==englishAmen) continue;
    titles.set(key(title),r);
  }
}

/** Whole titles only. No guessing the sounds of arbitrary Latin strings. */
export function namedRecitation(text:string):Recitation|undefined {
  const words=key(text);
  const exact=titles.get(words);
  if(exact) return exact;
  if(/^ཨོཾ་མ་ཎི་པདྨེ་ཧཱུ[ྂྃཾ]་?།?$/u.test(text.trim())) return tibetan;
  if(/^(?:ॐ|ओं|ओम्) मणि पद्मे हू[ंँ]$/u.test(words)) return sanskrit;
  if(/^(?:oh?m|o[ṁṃ]|aum|ॐ) ma[nṇ]i padme h[uū][mṁṃ]$/u.test(words)) return sanskrit;
  if(/^(?:oh?m|o[ṁṃ]|ॐ) ma[nṇ]i pem[eé] h[uū](?:ng|ṅ|[mṁṃ])$/u.test(words)) return tibetan;
  return titles.get(words.replace(/^(?:ohm|aum|o[ṁṃ]|ॐ) /u,"om "))
    ?? titles.get(words.replace(/^ॐ /u,"ओं "));
}
