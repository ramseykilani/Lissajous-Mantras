import { part, type Recitation } from "./reading.js";

export const taiyi:Recitation={
  id:"taiyi",label:"太乙救苦天尊",reading:"Tàiyǐ Jiùkǔ Tiānzūn",language:"Mandarin",
  parts:[part("tài","tʰaɪ̯˥˩","Release t with air and let the falling vowel glide toward i."),
    part("yǐ","i˨˩˦","Give i a low dipping tone."),
    part("jiù","tɕjoʊ̯˥˩","Glide into a falling rounded vowel after the palatal closure."),
    part("kǔ","kʰu˨˩˦","Release k with air into a low rounded u."),
    part("tiān","tʰjɛn˥","Glide to an open e after aspirated t and close on n."),
    part("zūn","tswən˥","Join t to s, round briefly and keep the tone level through n.")],
  aliases:["taiyi jiuku tianzun","tai yi jiu ku tian zun"],
  note:"The six-syllable name as repeated in Daoist liturgy. The guide shows Mandarin dictionary tones. Connected speech can shorten the two third tones, and ritual melodies vary.",
  sources:["taiyi","pinyin"]
};

// These are prayers, names and refrains that people repeat. Preserve the
// language and the specific reading rather than inferring it from a title.
const namo=[part("ṇa","ɳɐ","Curl back for the nasal ṇ, then open briefly."),part("mo","moː","Open from m into sustained o.")];
const nam=part("ṇaṃ","ɳɐm","Curl the tongue for ṇ and finish with closed lips.");
export const jainPrayers:Recitation[]=[
  {
    id:"namokar",title:"Ṇamokāra mantra",language:"Prakrit",
    label:"णमो अरिहंताणं । णमो सिद्धाणं । णमो आयरियाणं । णमो उवज्झायाणं । णमो लोए सव्वसाहूणं",
    reading:"ṇamo arihaṃtāṇaṃ ṇamo siddhāṇaṃ ṇamo āyariyāṇaṃ ṇamo uvajjhāyāṇaṃ ṇamo loe savvasāhūṇaṃ",
    parts:[
      ...namo,part("a","ɐ","Use a short open a."),part("ri","ri","Tap r and lift into i."),
      part("haṃ","ɦɐn̪","Carry the voiced breath into a and touch the teeth for n before t."),
      part("tā","t̪aː","Release the dental closure into long ā."),nam,
      ...namo,part("sid","sid̪","Keep i short and close at the teeth."),part("dhā","d̪ʱaː","Release d with voiced breath into long ā."),nam,
      ...namo,part("ā","aː","Hold an open vowel."),part("ya","jɐ","Glide toward a short a."),part("ri","ri","Tap r lightly before i."),
      part("yā","jaː","Glide into long ā."),nam,
      ...namo,part("u","u","Round the lips briefly."),part("vaj","ʋɐdʑ","Use the lower lip against the upper teeth before a and close at the palate."),
      part("jhā","dʑʱaː","Release the palatal closure with voiced air into long ā."),part("yā","jaː","Glide into long ā."),nam,
      ...namo,part("lo","loː","Round for a steady o."),part("e","eː","Keep e distinct from o."),
      part("sav","sɐʋ","Bring the lower lip near the upper teeth after a."),part("va","ʋɐ","Continue the same v into short a."),
      part("sā","saː","Let a steady hiss lead into long ā."),part("hū","ɦuː","Sustain a rounded ū after voiced breath."),nam
    ],
    aliases:["namokar","namokara mantra","namokar mantra","navkar","navkar mantra","navakar mantra","namaskar mantra","णमोकार मन्त्र"],
    note:"The five salutations, without the additional closing verse. This reading sounds the initial ṇ with a curled tongue, ṃ before t at the teeth and final ṃ as a hum. Recitation traditions differ.",
    sources:["namokar","prakrit"]
  },{
    id:"micchami",label:"मिच्छामि दुक्कडं",reading:"Micchāmi dukkaḍaṃ",language:"Prakrit",
    parts:[part("mic","mitɕ","Close at the palate after short i."),part("chā","tɕʰaː","Release the closure with air into long ā."),
      part("mi","mi","Open from m into i."),part("duk","d̪uk","After dental d, round briefly and close at the back of the tongue."),
      part("ka","kɐ","Release the doubled k once."),part("ḍaṃ","ɖɐm","Curl back for voiced ḍ and end in a hum.")],
    aliases:["micchami dukkadam","michhami dukkadam","micchami dukadam"],
    note:"A repeated phrase from pratikramaṇa. Keep the doubled closures in cch and kk distinct from the retroflex ḍ.",
    sources:["pratikraman","prakrit"]
  }
];

const waheguru=[
  part("vā","ʋaː","Move from the lower lip and upper teeth into long ā."),
  part("he","ɦeː","Use a light voiced breath before e."),
  part("gu","ɡʊ","Release a hard g into a short relaxed u."),
  part("rū","ɾuː","Tap the tongue and sustain a rounded ū.")
];
export const satNam=[part("sat","sət̪","Use a short central vowel and touch the teeth for t."),
  part("nām","naːm","Let the tongue release n into long ā, then close the lips.")];
const onkar=[
  part("ik","ɪk","Use a short i and close with the back of the tongue."),
  part("o","oː","Round for a sustained o."),part("aṅ","əŋ","Relax the jaw into a central vowel and let ng lead into k."),
  part("kār","kaːɾ","Release the back of the tongue into long ā and finish with a tap.")
];
export const sikhPrayers:Recitation[]=[
  {
    id:"waheguru",label:"ਵਾਹਿਗੁਰੂ",reading:"Vāhegurū",language:"Punjabi",parts:waheguru,
    aliases:["waheguru","wahe guru","vaheguru","vahe guru","vāhigurū","ਵਾਹਿ ਗੁਰੂ"],
    note:"A four-syllable simran reading. The first sound is a lip-to-teeth approximant and the last ū is long. Pronunciation of the second vowel and h varies.",
    sources:["waheguru","punjabi","dental"]
  },{
    id:"ik-onkar",label:"ੴ",reading:"Ik Oaṅkār",language:"Punjabi",parts:onkar,
    aliases:["ik onkar","ek onkar","ik oankar","ek ong kar","ik ong kaar","ਇਕ ਓਅੰਕਾਰ"],
    note:"The Gurmukhi sign stands for the whole phrase. This reading separates the rounded o from a short central vowel and a back nasal before k.",
    sources:["mool","punjabi","dental"]
  },{
    id:"sat-nam-waheguru",label:"ਸਤਿ ਨਾਮੁ ਵਾਹਿਗੁਰੂ",reading:"Sat Nām Vāhegurū",language:"Punjabi",parts:[...satNam,...waheguru],
    aliases:["sat nam waheguru","sat naam waheguru","satnam waheguru","sat naam wahe guru","ਸਤਿਨਾਮ ਵਾਹਿਗੁਰੂ"],
    note:"Carry the closing m of nām into the opening v. Here the short vowel signs at the ends of sat and nām are silent.",
    sources:["sat","waheguru","punjabi"]
  },{
    id:"mool-mantar",title:"Mūl Mantar",language:"Punjabi",
    label:"ੴ ਸਤਿ ਨਾਮੁ ਕਰਤਾ ਪੁਰਖੁ ਨਿਰਭਉ ਨਿਰਵੈਰੁ ਅਕਾਲ ਮੂਰਤਿ ਅਜੂਨੀ ਸੈਭੰ ਗੁਰ ਪ੍ਰਸਾਦਿ",
    reading:"ik oaṅkār sat nām kartā purakh nirbhau nirvair akāl mūrat ajūnī saibhaṅ gur prasād",
    parts:[
      ...onkar,...satNam,part("kar","kəɾ","Tap lightly after the short central vowel."),part("tā","t̪aː","Use a dental t and long ā."),
      part("pu","pʊ","Part the lips into a short u."),part("rakh","ɾəkʰ","Tap the tongue and close with a puff at k."),
      part("nir","nɪɾ","Keep i short before the tap."),part("bhau","bʱəʊ̯","Release a breathy b into one gliding vowel."),
      part("nir","nɪɾ","Use the same short i and tap."),part("vair","ʋɛːɾ","Hold an open e between v and the tap."),
      part("a","ə","Begin with a relaxed central vowel."),part("kāl","kaːl","Open from k and hold ā before l."),
      part("mū","muː","Sustain rounded ū after m."),part("rat","ɾət̪","Tap r and close at the teeth after a short vowel."),
      part("a","ə","Use a relaxed central vowel."),part("jū","dʒuː","Release voiced j into long ū."),part("nī","niː","Sustain ī after n."),
      part("sai","sɛː","Open from s into a steady open e."),part("bhaṅ","bʱəŋ","Release b with voice and carry the vowel into ng."),
      part("gur","ɡʊɾ","Use a hard g and tap r after short u."),part("pra","pɾə","Join p to a tap without adding a vowel."),
      part("sād","saːd̪","Hold ā and finish with a dental d.")
    ],
    aliases:["mool mantar","mul mantar","mool mantra","mul mantra","mūl mantra","ਮੂਲ ਮੰਤਰ"],
    note:"The opening through gur prasād. This deliberate reading keeps breathy bh, uses a single open vowel for ai and omits certain final written vowels. Punjabi tone varies. The base approximates [ɛː] with its open e.",
    sources:["mool","punjabi","dental"]
  }
];

const al=part("al","ʔalˤ","Begin with a glottal catch. Draw the tongue back as you close to l.");
const lah=part("lāh","ˈlaːh","Hold the clear l into long ā and release h at the pause.");
const darkLah=part("lāh","ˈlˤaːh","Carry the dark l into a long ā and release h at the pause.");
const darkLa=part("lā","ˈlˤaː","Hold the dark l into a long, stressed ā.");
const hu=part("hu","hu","Let air lead into a short rounded u.");
const darkNote="The dark l [lˤ] uses the l base with a tongue-back cue.";
export const arabicPrayers:Recitation[]=[
  {
    id:"allah",label:"اللّٰه",reading:"Allāh",language:"Arabic",parts:[al,darkLah],
    aliases:["allah","الله","اللَّه"],note:"A standalone form. Keep one long l across the syllables. "+darkNote,
    sources:["allah","arabic"]
  },{
    id:"tahlil",title:"Tahlīl",label:"لَا إِلَٰهَ إِلَّا اللَّهُ",reading:"lā ilāha illā llāh",language:"Arabic",
    parts:[part("lā","laː","Sustain ā after l."),part("i","ʔi","Make a glottal onset before short i."),
      part("lā","ˈlaː","Stress the long ā."),part("ha","ha","Release h into short a."),
      part("il","ʔil","Make a glottal onset and carry i into l."),part("lal","lalˤ","Continue the l into short a, then draw back for the next l."),darkLah],
    aliases:["tahlil","la ilaha illallah","la ilaha illa allah","la ilaha ill allah","لا إله إلا الله","لا اله الا الله"],
    note:"A connected recitation, ending at a pause. Shorten the last vowel of illā before the next double l. "+darkNote,
    sources:["tahlil","arabic"]
  },{
    id:"tasbih",title:"Tasbīḥ",label:"سُبْحَانَ اللَّهِ",reading:"subḥāna llāh",language:"Arabic",
    parts:[part("sub","sub","Round briefly and close at the lips for b."),
      part("ḥā","ˈħaː","Let air pass low in the throat and sustain ā."),
      part("nal","nalˤ","Use short a and draw the tongue back for l."),darkLah],
    aliases:["tasbih","subhanallah","subhan allah","subhana allah","سبحان الله"],
    note:"The deep breath [ħ] uses a voiceless h approximation. Join the words and end on h. "+darkNote,
    sources:["tasbih","arabic"]
  },{
    id:"tahmid",title:"Taḥmīd",label:"الْحَمْدُ لِلَّهِ",reading:"al-ḥamdu lillāh",language:"Arabic",
    parts:[part("al","ʔal","Begin with a glottal catch and close to l."),
      part("ḥam","ˈħam","Let air pass low in the throat and close the lips after a."),
      part("du","du","Round briefly after d."),part("lil","lil","Keep i short between the two clear l sounds."),lah],
    aliases:["tahmid","alhamdulillah","al hamdu lillah","alhamdu lillah","الحمد لله"],
    note:"Use a clear l after i. The pharyngeal [ħ] uses the nearest voiceless h gesture. Sound the final h at the pause.",
    sources:["tasbih","arabic"]
  },{
    id:"takbir",title:"Takbīr",label:"اللَّهُ أَكْبَرُ",reading:"allāhu akbar",language:"Arabic",
    parts:[al,darkLa,hu,part("ak","ˈʔak","Catch briefly at the throat, then close at the back for k."),
      part("bar","bar","Release b into a and end with r.")],
    aliases:["takbir","allahu akbar","الله أكبر","الله اكبر"],
    note:"Keep the short u before the glottal onset of akbar. The final word ends on r at a pause. "+darkNote,
    sources:["tasbih","arabic"]
  },{
    id:"istighfar",label:"أَسْتَغْفِرُ اللَّهَ",reading:"Astaghfiru llāh",language:"Arabic",
    parts:[part("as","ʔas","Begin at the glottis and let short a narrow into s."),
      part("tagh","ˈtaɣ","Set the back of the tongue close enough to make a voiced friction sound."),
      part("fi","fi","Move from lower lip and teeth into short i."),part("rul","rulˤ","Round for u and draw back for l."),darkLah],
    aliases:["astaghfirullah","astaghfiru allah","astaghfir allah","istighfar","أستغفر الله","استغفر الله"],
    note:"Use voiced friction for gh [ɣ]. Carry u directly into the following l. "+darkNote,
    sources:["istighfar","arabic"]
  },{
    id:"hawqala",title:"Ḥawqala",label:"لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",language:"Arabic",
    reading:"lā ḥawla wa-lā quwwata illā billāh",
    parts:[part("lā","laː","Touch behind the teeth and sustain ā."),
      part("ḥaw","ˈħau̯","Begin low in the throat and glide from open a toward rounded u."),
      part("la","la","Release l into short a."),part("wa","wa","Round the lips and open to a."),
      part("lā","laː","Hold the second long ā."),part("quw","ˈquw","Close far back for q and round the lips through u to w."),
      part("wa","wa","Keep the lips rounded from the preceding w into this one, then open."),
      part("ta","ta","Release t into short a."),part("il","ʔil","Catch the air at the throat before i, then touch for l."),
      part("lā","ˈlaː","Hold the l across the boundary into stressed ā."),
      part("bil","bil","Open into i and keep l clear."),lah],
    aliases:["hawqala","hawqalah","la hawla wa la quwwata illa billah","la hawla wala quwwata illa billah","لا حول ولا قوة إلا بالله"],
    note:"In this connected reading ḥaw is one syllable. Sustain the w in quwwata. The last l is clear after i, and the final h is audible at the pause.",
    sources:["hawqala","arabic"]
  },{
    id:"allah-hu",label:"اللّٰه هُو",reading:"Allāh Hū",language:"Arabic",
    parts:[al,darkLah,part("hū","huː","Release a breath into sustained rounded ū.")],
    aliases:["allah hu","allah hoo","allah hū","الله هو"],
    note:"A two-part form used in Sufi dhikr. Let the breath after ā lead into a sustained ū. "+darkNote,
    sources:["allahHu","arabic"]
  },{
    id:"abha",label:"اللَّهُ أَبْهَى",reading:"Alláh-u-Abhá",language:"Arabic",
    parts:[al,darkLa,hu,part("ab","ʔab","Begin with a glottal catch and close to b."),
      part("há","ˈhaː","Release air into a sustained open ā.")],
    aliases:["allah u abha","allahu abha","الله أبهى","الله ابهى"],
    note:"This Bahá’í repetition uses a broad Arabic reading. Keep the short linking u audible. "+darkNote,
    sources:["abha","arabic"]
  }
];

const adonai=[part("a","ʔa","Make a gentle glottal onset."),part("do","do","Round into o."),
  part("nai","ˈnaj","Stress a and let the tongue glide toward y.")];
const kadosh=[part("ka","ka","Release k into a short open vowel."),part("dosh","ˈdoʃ","Round for stressed o and finish with a hush.")];
export const hebrewPrayers:Recitation[]=[
  {
    id:"shema",title:"Shema Yisrael",label:"שְׁמַע יִשְׂרָאֵל יְיָ אֱלֹהֵינוּ יְיָ אֶחָד",language:"Modern Hebrew",
    reading:"Shema Yisrael Adonai Eloheinu Adonai eḥad",
    parts:[part("shma","ʃma","Move directly from a hush into m and open to a."),
      part("yis","jis","Glide into i, ending on s."),part("ra","ɾa","Tap the tongue into a."),part("el","ˈʔel","Begin the stressed e with a glottal catch."),
      ...adonai,part("e","ʔe","Begin e at the glottis."),part("lo","lo","Release l into rounded o."),
      part("hei","ˈhe","Stress a single clear e after h."),part("nu","nu","Round briefly for u."),...adonai,
      part("e","ʔe","Begin a clear e."),part("ḥad","ˈxad","Use friction at the back of the tongue and close with d.")],
    aliases:["shema","shma yisrael","shema israel","שמע ישראל","שמע ישראל יי אלהינו יי אחד","shema yisrael adonai eloheinu adonai echad"],
    note:"The opening verse. This modern reading uses shma in one syllable, a tapped r and [x] for ḥ. The written abbreviation יְיָ is read Adonai.",
    sources:["shema","hebrew"]
  },{
    id:"kadosh",label:"קָדוֹשׁ קָדוֹשׁ קָדוֹשׁ",reading:"Kadosh kadosh kadosh",language:"Modern Hebrew",
    parts:[...kadosh,...kadosh,...kadosh],aliases:["קדוש קדוש קדוש","kadosh kadosh kadosh","qadosh qadosh qadosh","kedusha"],
    note:"The threefold opening of the response. Stress the second syllable each time. The Sanskrit ś gesture approximates [ʃ].",
    sources:["kadosh","hebrew"]
  },{
    id:"hallelujah",label:"הַלְלוּיָהּ",reading:"Halleluyah",language:"Modern Hebrew",
    parts:[part("ha","ha","Start with an audible h."),part("le","le","Let l lead into e."),part("lu","lu","Round the lips after the second l."),
      part("yah","ˈja","Glide into the stressed open vowel.")],
    aliases:["hallelujah","halleluyah","halleluya","הללויה","הללו יה"],
    note:"A modern four-syllable reading of the Hebrew refrain. Use two distinct l onsets and finish on the open vowel.",
    sources:["psalm","hebrew"]
  }
];

const kyrie=[part("ký","ˈci","Release the middle of the tongue from the hard palate into stressed i."),
  part("ri","ɾi","Tap the tongue before i."),part("e","e","Give e a distinct syllable.")];
const christe=[part("chri","xɾi","Let friction at the back of the tongue lead into a tap and short i."),
  part("sté","ˈste","Keep s and t together and stress e.")];
const eleison=[part("e","e","Use a clear e."),part("lé","ˈle","Stress the vowel after l."),
  part("i","i","Give the written η a separate i sound.")];
const son=part("son","son","Round o and end with the tongue forward for n.");
export const christianPrayers:Recitation[]=[
  {
    id:"kyrie",label:"Κύριε ἐλέησον",reading:"Kýrie eléison",language:"Modern Greek",
    parts:[...kyrie,...eleison,son],aliases:["kyrie eleison","kyrie eléison","kyrie","κύριε ελέησον","κυριε ελεησον"],
    note:"A modern Greek reading in seven syllables. The palatal stop [c] uses the palatal closure of the Sanskrit c base, without its affricated release.",
    sources:["kyrie","greek"]
  },{
    id:"christe",label:"Χριστὲ ἐλέησον",reading:"Christé eléison",language:"Modern Greek",
    parts:[...christe,...eleison,son],aliases:["christe eleison","χριστέ ελέησον","χριστε ελεησον"],
    note:"The Greek response begins with friction at the back of the tongue. Keep the two vowels of lé-i distinct.",
    sources:["kyrie","greek"]
  },{
    id:"jesus-prayer",title:"Jesus Prayer",label:"Κύριε Ἰησοῦ Χριστέ, ἐλέησόν με",reading:"Kýrie Iisoú Christé eléïsón me",language:"Modern Greek",
    parts:[...kyrie,part("i","i","Start a separate i."),part("i","i","Give the second i its own beat."),part("soú","ˈsu","Round the lips for stressed u."),
      ...christe,...eleison,part("són","ˈson","Give o a second accent before the final word."),part("me","me","Relax the lips into e.")],
    aliases:["the jesus prayer","kyrie iesou christe eleison me","kyrie iisou christe eleison me","κύριε ιησού χριστέ ελέησόν με"],
    note:"A short form in a careful modern Greek reading. Keep the two opening i vowels of Ἰησοῦ distinct. The initial [c] in Kýrie uses a palatal stop approximation.",
    sources:["jesus","greek"]
  },{
    id:"maranatha",label:"Maranatha",reading:"Maranatha",language:"Aramaic · meditation reading",
    parts:[part("ma","ma","Part the lips for a."),part("ra","ɾa","Tap the tongue into a."),part("na","na","Keep n light and open into a."),
      part("tha","θa","Let air pass between the teeth before the last a.")],
    aliases:["maran ata","marana tha","ma ra na tha"],
    note:"One contemporary Christian meditation reading with four even syllables. The dental fricative [θ] borrows a dental hiss gesture. Historical Aramaic readings and word divisions vary.",
    sources:["maranatha"]
  },{
    id:"ave-maria",label:"Ave Maria",reading:"Ave Maria",language:"Ecclesiastical Latin",
    parts:[part("A","ˈa","Begin on a stressed open a."),part("ve","ve","Use voiced friction at the lip and upper teeth."),
      part("Ma","ma","Open from m."),part("ri","ˈɾi","Tap the tongue and stress i."),part("a","a","Let the last a sound separately.")],
    aliases:["ave maría"],note:"The opening two words. Keep i and the last a of Maria in separate syllables. The base uses f with added voice for [v].",
    sources:["ave","latin"]
  },{
    id:"agnus",label:"Agnus Dei",reading:"Agnus Dei",language:"Ecclesiastical Latin",
    parts:[part("Ag","ˈaɲ","Sustain a palatal nasal after a."),part("nus","ɲus","Continue the same nasal into rounded u, ending on s."),
      part("De","ˈd̪ɛ","Release d into an open, stressed e."),part("i","i","Finish with a separate i.")],
    aliases:["agnus dei"],note:"The invocation alone. In this Italianate reading gn is one sustained palatal nasal, and Dei has two syllables.",
    sources:["agnus","latin"]
  },{
    id:"alleluia",label:"Alleluia",reading:"Alleluia",language:"Ecclesiastical Latin",
    parts:[part("Al","al","Close to l after the open a."),part("le","le","Carry the l into e."),
      part("lu","ˈlu","Round and stress u."),part("ia","ja","Glide into a in one syllable.")],
    note:"Hold the double l across the first two syllables. This Latin reading accents lu and begins the last syllable with a glide.",
    sources:["alleluia","latin"]
  }
];
