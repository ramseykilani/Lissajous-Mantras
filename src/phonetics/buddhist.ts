import { part, type Recitation } from "./reading.js";

// A broad Indian Pāli recitation. Keep a doubled closure across the syllable
// boundary, and distinguish niggahīta [ŋ] from m before a labial stop.
const bud=part("bud","bud̪","Round briefly for u and close at the teeth for d.");
const dham=part("dham","d̪ʱɐm","Release voiced air after dental d. Close the lips and carry m forward.");
const sang=part("saṅ","sɐŋ","Follow a short a with ng at the back of the tongue.");
const sa=part("sa","sɐ","Release the hiss into a short a.");
const ra=part("ra","rɐ","Tap the tongue before short a.");
const bha=part("bha","bʱɐ","Let a little voiced air follow b.");
const to=part("to","t̪oː","Release dental t into a steady o.");
const refuge=[
  sa,ra,part("ṇaṃ","ɳɐŋ","Curl back for ṇ, then let the final nasal move to the back of the tongue."),
  part("gac","ɡɐtɕ","Release a hard g into short a, then close at the palate."),
  part("chā","tɕʰaː","Release the palatal closure with a puff into long ā."),
  part("mi","mi","Open from m into short i.")
];
const pali=["pali","paliSounds"] as const;
export const paliChants:Recitation[]=[
  {
    id:"buddho",label:"बुद्धो",reading:"Buddho",language:"Pāli",
    parts:[bud,part("dho","d̪ʱoː","Continue the dental closure and let voiced breath lead into o.")],
    note:"In this two-syllable meditation word the double dental stop releases once, with breath. Keep the o steady.",
    sources:["recollection","paliSounds"]
  },{
    id:"dhammo",label:"धम्मो",reading:"Dhammo",language:"Pāli",
    parts:[dham,part("mo","moː","Continue the closed-lip hum and open into o.")],
    note:"Join the two written m sounds in one sustained closure between a and o.",
    sources:["recollection","paliSounds"]
  },{
    id:"sangho",label:"सङ्घो",reading:"Saṅgho",language:"Pāli",
    parts:[sang,part("gho","ɡʱoː","Release the back of the tongue with voiced breath into o.")],
    note:"Keep the back of the tongue raised from ṅ to gh. The second syllable begins with one breathy stop.",
    aliases:["sangho"],sources:["recollection","paliSounds"]
  },{
    id:"namo-tassa",title:"Namo tassa",label:"नमो तस्स भगवतो अरहतो सम्मासम्बुद्धस्स",
    reading:"namo tassa bhagavato arahato sammāsambuddhassa",language:"Pāli",
    parts:[
      part("na","n̪ɐ","Touch the teeth for n and open briefly."),part("mo","moː","Open from m into rounded o."),
      part("tas","t̪ɐs","Begin at the teeth and carry the s into the next syllable."),sa,
      bha,part("ga","ɡɐ","Use a hard g and short a."),part("va","ʋɐ","Glide from the lower lip and teeth into short a."),to,
      part("a","ɐ","Begin with a short, open vowel."),ra,part("ha","ɦɐ","Let voiced breath flow into a."),to,
      part("sam","sɐm","Close the lips after short a."),part("mā","maː","Carry m straight into long ā."),
      part("sam","sɐm","Hold the lip closure into the following b."),bud,
      part("dhas","d̪ʱɐs","Release the dental closure with voiced breath and sustain s."),sa
    ],
    note:"One homage per pass. Sustain the doubled s and m across syllables. In sammāsambuddhassa, only ā is a long vowel.",
    aliases:["namo tassa bhagavato arahato sammasambuddhassa","namo tassa bhagavato arahato samma sambuddhassa"],
    sources:[...pali]
  },{
    id:"refuges",title:"Three refuges",label:"बुद्धं सरणं गच्छामि । धम्मं सरणं गच्छामि । सङ्घं सरणं गच्छामि",
    reading:"buddhaṃ saraṇaṃ gacchāmi dhammaṃ saraṇaṃ gacchāmi saṅghaṃ saraṇaṃ gacchāmi",language:"Pāli",
    parts:[
      bud,part("dhaṃ","d̪ʱɐŋ","Use a breathy dental dh. End on a back nasal."),...refuge,
      dham,part("maṃ","mɐŋ","Open from m and return to a back nasal."),...refuge,
      sang,part("ghaṃ","ɡʱɐŋ","Use a breathy g and close again at the back of the tongue."),...refuge
    ],
    note:"The first cycle of all three refuges. This reading uses [ŋ] for Pāli ṃ and keeps the doubled consonants in gacchāmi. Regional pronunciations vary.",
    aliases:["ti sarana","tisarana","tisaraṇa","triple refuge","three refuges in pali","buddham saranam gacchami dhammam saranam gacchami sangham saranam gacchami"],
    sources:[...pali]
  },{
    id:"metta",title:"Mettā Sutta · refrain",label:"सुखिनो व खेमिनो होन्तु सब्बसत्ता भवन्तु सुखितत्ता",
    reading:"sukhino va khemino hontu sabbasattā bhavantu sukhitattā",language:"Pāli",
    parts:[
      part("su","su","Round briefly for u after s."),part("khi","kʰi","Use a puff of air after k."),part("no","n̪oː","Round into o after dental n."),
      part("va","ʋɐ","Touch the lower lip lightly to the teeth."),part("khe","kʰeː","Release k with air and hold e."),
      part("mi","mi","Open from m into short i."),part("no","n̪oː","Hold o after dental n."),
      part("hon","ɦon̪","Shorten o before the dental cluster."),part("tu","t̪u","Release t into short u."),
      part("sab","sɐb","Close the lips for the doubled b."),part("ba","bɐ","Open from b into short a."),
      part("sat","sɐt̪","Hold the dental closure into the next t."),part("tā","t̪aː","Release into a long ā."),
      bha,part("van","ʋɐn̪","End short a with the tongue at the teeth."),part("tu","t̪u","Round briefly after t."),
      part("su","su","Round briefly for u after s."),part("khi","kʰi","Use a puff of air after k."),
      part("tat","t̪ɐt̪","Keep the a short between dental closures."),part("tā","t̪aː","Release into long ā.")
    ],
    note:"Two lines from the Mettā Sutta, with sabbasattā as in the cited edition. The broad o of hon is short before nt. Studio uses the same base gesture as long o.",
    aliases:["metta","metta sutta","karaniya metta sutta","karaniya metta","mettā"],sources:["metta","paliSounds"]
  },
];

const om=part("om","om","Begin on rounded o and close into m.");
const hung=part("hung","huŋ","Let the rounded u close into a back nasal.");
const soha=[part("so","so","Round into o after s."),part("ha","ha","Let air flow into an open a.")];
const bekandze=[
  part("be","be","Release the lips into e."),
  part("kan","kan","Open after k and bring the tongue forward for n."),
  part("dze","dze","Release the closure into a voiced hiss leading to e."),
];
export const tibetanChants:Recitation[]=[
  {
    id:"tara-soha",title:"Green Tārā · soha",label:"ཨོཾ་ཏཱ་རེ་ཏུཏྟཱ་རེ་ཏུ་རེ་སྭཱ་ཧཱ།",
    reading:"om tare tuttare ture soha",language:"Tibetan",
    parts:[om,part("ta","ta","Use a light t and open a."),part("re","ɾe","Tap the tongue quickly before e."),
      part("tut","tut","Round briefly between the two t sounds."),part("ta","ta","Release t into open a."),
      part("re","ɾe","Tap r into e."),part("tu","tu","Round briefly after t."),part("re","ɾe","Tap into e again."),
      ...soha],
    aliases:["om tare tutare ture soha","om tare tuttare ture so ha","green tara tibetan"],
    note:"A Tibetan practice reading with a rounded opening om and a so-ha ending. The script preserves the Indic spelling. Vowel length and tone vary across lineages.",
    sources:["taraPractice","tara"]
  },{
    id:"vasudhara-soha",title:"Vasudhārā · soha",label:"ཨོཾ་བ་སུ་དྷཱ་རེ་སྭཱ་ཧཱ།",
    reading:"om basudhare soha",language:"Tibetan",
    parts:[om,part("ba","ba","Open the lips from b into a."),part("su","su","Round briefly after s."),
      part("dha","da","Give the d a single voiced release into a."),part("re","ɾe","Tap the tongue briefly before e."),...soha],
    aliases:["vasudara soha","vasudhara soha","om vasudhare soha","om vasudare soha","om basudare soha","om basu dhare soha","om vasu dhare soha","nor gyunma","norgyunma","ནོར་རྒྱུན་མ་"],
    note:"The Tibetan text preserves the Indic spelling. This broad reading uses rounded om, ba for va, a light d in dhare and a so-ha ending. Practice pronunciations vary.",
    sources:["vasudharaTibetan","vasudhara"]
  },{
    id:"kurukulla-soha",title:"Kurukullā · soha",label:"ཨོཾ་ཀུ་རུ་ཀུལླེ་ཧྲཱིཿསྭཱ་ཧཱ།",
    reading:"om kurukulle hri soha",language:"Tibetan",
    parts:[om,part("ku","ku","Release k into a rounded u."),part("ru","ɾu","Tap the tongue and round into u."),
      part("kul","kul","Bring the tongue forward for l after u."),part("le","le","Let the same l open into e."),
      part("hri","hɾi","Breathe through a quick tap of the tongue into i."),...soha],
    aliases:["kurukulle soha","kurukulla soha","om kuru kulle hri soha","om kurukulle hrih soha","om kuru kulle hrih soha","om kurukullé hri soha","rigjema","rigjedma","rikjema","རིག་བྱེད་མ་"],
    note:"This broad Tibetan reading begins with rounded om. Hold l across kul-le, then link hri directly to so-ha. The written visarga is silent in this reading.",
    sources:["kurukullaTibetan","kurukulla"]
  },{
    id:"benza-guru",title:"Vajra Guru · benza",label:"ཨོཾ་ཨཱཿཧཱུྃ་བཛྲ་གུ་རུ་པདྨ་སིདྡྷི་ཧཱུྃ།",
    reading:"om ah hung benza guru pema siddhi hung",language:"Tibetan",
    parts:[om,part("ah","a","Open into a single vowel."),hung,part("ben","ben","Open from b and end with the tongue forward."),
      part("za","dza","Release the closure into a voiced hiss and open to a."),part("gu","ɡu","Use a hard g before u."),
      part("ru","ɾu","Tap r and round into u."),part("pe","pe","Release p into e."),part("ma","ma","Open from m into a."),
      part("sid","sid","Close after short i."),part("dhi","di","Release the same closure into i."),hung],
    aliases:["om ah hung benza guru pema siddhi hum","guru rinpoche tibetan"],
    note:"A broad Tibetan practice form with benza for vajra and pema for padma. Here dz uses a stop followed by a hiss and both hung syllables end at the back of the tongue.",
    sources:["vajraGuru","guruPractice"]
  },{
    id:"bekandze",title:"Medicine Buddha · bekandze",language:"Tibetan",
    label:"ཏདྱཐཱ། ཨོཾ་བྷཻ་ཥ་ཛྱེ་བྷཻ་ཥ་ཛྱེ་མ་ཧཱ་བྷཻ་ཥ་ཛྱེ་རཱ་ཛ་ས་མུཏྒ་ཏེ་སྭཱ་ཧཱ།",
    reading:"tayata om bekandze bekandze maha bekandze radza samudgate soha",
    parts:[part("ta","ta","Release the tongue into an open a."),part("ya","ja","Glide through y into a."),
      part("ta","ta","Let the short a lead straight to om."),om,...bekandze,...bekandze,
      part("ma","ma","Open from closed lips into a."),part("ha","ha","Let a light breath lead into a."),...bekandze,
      part("ra","ɾa","Tap the tongue before a."),part("dza","dza","Let a voiced hiss join d to a."),
      part("sa","sa","Release the hiss into a."),part("mud","mud","Round for u and close at the teeth."),
      part("ga","ɡa","Open after hard g."),part("te","te","Release t into a steady e."),
      ...soha],
    aliases:["medicine buddha tibetan","tayata om bekandze","tayata om bekanze bekanze maha bekanze radza samudgate soha"],
    note:"One Tibetan practice reading of the longer Sanskrit formula. The guide uses three syllables for bekandze and joins d to z in one release. Reciters also vary the opening and the final line.",
    sources:["medicine","bekandze"]
  },
];

const namo=[part("ná","na˧˥","Rise on the open vowel."),part("mó","mo˧˥","Open from m into a rising rounded o.")];
const amituo=[part("ā","a˥","Hold a level high tone."),part("mí","mi˧˥","Rise from m into i."),
  part("tuó","tʰwo˧˥","Release t with air and round into a rising o."),part("fó","fo˧˥","Begin at the lower lip and raise the tone on o.")];
export const eastAsianChants:Recitation[]=[
  {
    id:"nembutsu",title:"Nembutsu",label:"南無阿弥陀仏",reading:"Namu Amida Butsu",language:"Japanese",
    parts:[part("na","na","Open briefly after n."),part("mu","mɯᵝ","Release m with light lip compression."),
      part("a","a","Open the jaw for a."),part("mi","mi","Open from m into i."),part("da","da","Release d into short a."),
      part("bu","bɯᵝ","Use light lip compression after b."),part("tsu","tsɯᵝ","Release t into s with lightly compressed lips.")],
    aliases:["nembutsu","nenbutsu","namu amidabutsu","なむあみだぶつ","ナムアミダブツ"],
    note:"A deliberate seven-beat Japanese reading with light lip compression on u. The calculation follows t into s for tsu. Faster recitations may contract the phrase or devoice the last vowel.",
    sources:["nembutsu","uvowel"]
  },{
    id:"daimoku",title:"Daimoku",label:"南無妙法蓮華経",reading:"Nam myōhō renge kyō",language:"Japanese",
    parts:[part("nam","nam","Close into m before the following m."),part("myō","mjoː","Glide from m through y and hold o."),
      part("hō","hoː","Let air lead into another long o."),part("ren","ɾeŋ","Tap the tongue and close at the back before g."),
      part("ge","ɡe","Release a hard g into e."),part("kyō","kjoː","Glide from k through y into long o.")],
    aliases:["nam myoho renge kyo","nam myoho renge kyo mantra","なむみょうほうれんげきょう"],
    note:"This form contracts namu to nam. Hold both long o vowels in myōhō and the last one in kyō. The nasal before g is [ŋ].",
    sources:["daimoku","uvowel","jpnN"]
  },{
    id:"nianfo",title:"Niànfó",label:"南無阿彌陀佛",reading:"Námó Āmítuófó",language:"Mandarin",
    parts:[...namo,...amituo],
    aliases:["namo amituofo","na mo a mi tuo fo","南无阿弥陀佛","nianfo"],
    note:"This Buddhist reading of 南無 is námó. The marks show spoken lexical tones. Sung and regional versions may use a different contour.",
    sources:["nianfo","pinyin"]
  },{
    id:"amituofo",label:"阿彌陀佛",reading:"Āmítuófó",language:"Mandarin",parts:amituo,
    aliases:["阿弥陀佛","amituofo","a mi tuo fo"],
    note:"The four-character form begins on a high, level a. The next three tones rise. Tone stays in the guide.",
    sources:["amituofo","pinyin"]
  },{
    id:"guanyin",label:"南無觀世音菩薩",reading:"Námó Guānshìyīn Púsà",language:"Mandarin",
    parts:[...namo,part("guān","kwan˥","Round briefly after k and open to a level a ending in n."),
      part("shì","ʂɻ̩˥˩","Curl the tongue back for sh, then keep it in place as the voice falls."),
      part("yīn","in˥","Hold a high level i, ending with the tongue forward for n."),
      part("pú","pʰu˧˥","Release p with air into a rising rounded u."),
      part("sà","sa˥˩","Open from s into a falling a.")],
    aliases:["南无观世音菩萨","namo guanshiyin pusa","namo guan shi yin pu sa","na mo guan shi yin pu sa"],
    note:"A full-tone reading. In shì the tongue stays curled after sh. The base uses a syllabic r for that voiced sound. The last syllable of púsà can be lighter in everyday speech.",
    sources:["guanyin","pinyin"]
  },{
    id:"gwanseum",label:"관세음보살",reading:"Gwanseum Bosal",language:"Korean",
    parts:[part("gwan","kwan","Start with a light k, round briefly and open to a before n."),
      part("se","se","Move from s into a clear e."),
      part("eum","ɯm","Keep the lips unrounded for eu, then close to m."),
      part("bo","bo","Release the lips into a rounded o."),
      part("sal","sal","Let a brief hiss lead to a, ending with the tongue against the ridge.")],
    aliases:["gwanseum bosal","gwan se eum bosal","kwan se um bosal","kwan seum bosal","관세음 보살"],
    note:"In this Korean recitation se and eum have separate vowels. Keep the lips relaxed for eu [ɯ]. The initial g is a light voiceless stop and the b after m is voiced.",
    sources:["gwanseum","korean"]
  },{
    id:"amitabul",label:"나무아미타불",reading:"Namu Amitabul",language:"Korean",
    parts:[part("na","na","Open from n into a."),part("mu","mu","Round for u as the lips release."),
      part("a","a","Give a its own beat after u."),part("mi","mi","Open the lips into i."),
      part("ta","tʰa","Release t with a puff of air before a."),
      part("bul","bul","Round into u and rest the tongue against the ridge for l.")],
    aliases:["namu amita bul","namu amitabul","나무 아미타불"],
    note:"Keep the six syllables distinct. This Korean reading uses rounded u and a final l. The t of ta releases with a puff of air.",
    sources:["amitabul","korean"]
  },
];
