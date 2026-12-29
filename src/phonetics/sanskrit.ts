import { finalMah, hum, initialOm, longVa, part, shortNa, ya, type Recitation } from "./reading.js";

// Each token names one explicitly transcribed syllable. Share recurring
// gestures across phrases, including every Sanskrit oṃ, without respelling
// an English title or inserting a breath at a word boundary.
const syllables = [
  initialOm, shortNa, finalMah, longVa, ya, hum,
  part("a","ɐ","Open gently into a short central a."),
  part("ā","aː","Open the jaw and sustain ā."),
  part("āḥ","aːh","Hold ā open, then let a little air escape.","visarga"),
  part("aiṃ","aɪ̯m","Glide toward i within one vowel, then hum.","anusvara"),
  part("yam","jɐm","Glide from y into a short a, then close the lips."),
  part("bhūr","bʱuːr","Release b with voiced air into long ū and touch the tongue for r."),
  part("bhu","bʱu","Use one breathy bh before the short rounded u."),
  part("vaḥ","ʋɐh","Brush the lower lip against the upper teeth and let a end in a breath.","visarga"),
  part("svaḥ","sʋɐh","Join s and v directly. Follow short a with a breath.","visarga"),
  part("tat","t̪ɐt̪","Touch the teeth for both t sounds with a short a between them."),
  part("sa","sɐ","Let the hiss open into a short a."),
  part("vi","ʋi","Move the lower lip away from the upper teeth into short i."),
  part("tur","t̪ur","Touch the teeth, round briefly for u and tap r."),
  part("va","ʋɐ","Glide from the lower lip and upper teeth into short a."),
  part("re","reː","Tap r lightly and hold e steady."),
  part("ṇyaṃ","ɳjɐm","Curl back for ṇ, glide straight into ya and close the lips.","anusvara"),
  part("bhar","bʱɐr","Use breathy bh and tap r after a short a."),
  part("go","ɡoː","Release a hard g into a steady rounded o."),
  part("de","d̪eː","Touch the teeth for d, then sustain e."),
  part("sya","sjɐ","Move from the hiss through y directly into short a."),
  part("dhī","d̪ʱiː","Use one voiced, breathy dental dh and sustain ī."),
  part("ma","mɐ","Open from closed lips into a short central a."),
  part("hi","ɦi","Carry the voiced breath into a short i."),
  part("dhi","d̪ʱi","Release a breathy dental dh into short i."),
  part("yo","joː","Glide into a steady rounded o."),
  part("naḥ","n̪ɐh","Begin with the tongue at the teeth and release a light breath after a.","visarga"),
  part("pra","prɐ","Move directly from closed lips through r to a."),
  part("co","tɕoː","Use a single palatal release before long o."),
  part("da","d̪ɐ","Set the tongue against the teeth for d, then open to short a."),
  part("yāt","jaːt̪","Glide into a long ā and end with a dental t."),
  part("tryam","t̪rjɐm","Move through tr and y without an extra vowel. Close into m."),
  part("ba","bɐ","Open from voiced b into short a."),
  part("kaṃ","kɐm","Release k into short a and close into a hum.","anusvara"),
  part("jā","dʑaː","Release the voiced palatal j into long ā."),
  part("he","ɦeː","Let a voiced breath lead into sustained e."),
  part("su","su","Round the lips briefly for u after s."),
  part("gan","ɡɐn̪","Begin on a hard g. End with the tongue at the teeth."),
  part("dhiṃ","d̪ʱim","Release breathy dental dh into short i and hum.","anusvara"),
  part("puṣ","puʂ","Round briefly for u and curl the tongue back for ṣ."),
  part("ṭi","ʈi","Release the curled tongue into short i."),
  part("var","ʋɐr","Glide from lip to teeth into a and tap r."),
  part("dha","d̪ʱɐ","Release voiced air with dental dh into short a."),
  part("nam","n̪ɐm","Touch the teeth for n, then close the lips after short a."),
  part("ur","ur","Round briefly for u and move the tongue into r."),
  part("ru","ru","Tap r and release into short rounded u."),
  part("kam","kɐm","Use a hard k and close the lips after short a."),
  part("i","i","Keep the tongue high and forward for a short i."),
  part("ban","bɐn̪","Open from b into a and place the tongue against the teeth."),
  part("nān","n̪aːn̪","Hold ā between two dental n sounds."),
  part("mṛt","mr̩t̪","Move from m into a syllabic r, then touch the teeth for t."),
  part("yor","joːr","Glide into long o and tap the tongue for r."),
  part("muk","muk","Round briefly after m and close with the back of the tongue."),
  part("ṣī","ʂiː","Curl the tongue back for ṣ, then sustain ī."),
  part("mā","maː","Open the lips from m into a sustained ā."),
  part("mṛ","mr̩","Let r carry the syllable directly after m."),
  part("tāt","t̪aːt̪","Hold the long ā between two dental t sounds."),
  part("śān","ɕaːn̪","Begin with a palatal hiss and sustain ā before the dental n."),
  part("tiḥ","t̪ih","Move from a dental t into i and finish with a breath.","visarga"),
  part("sat","sɐt̪","Follow short a with a light dental stop."),
  part("so","soː","Move from s into a steady rounded o."),
  part("to","t̪oː","Release dental t into a sustained o."),
  part("sad","sɐd̪","End short a with a voiced dental closure."),
  part("ga","ɡɐ","Use a hard g before a short a."),
  part("ta","t̪ɐ","Release dental t into a short a."),
  part("jyo","dʑjoː","Join j and y before a sustained o."),
  part("tir","t̪ir","Follow a dental t with short i and a tap of the tongue."),
  part("taṃ","t̪ɐŋ","Release dental t into short a and lift the back of the tongue for ng before g."),
  part("pūr","puːr","Hold the rounded ū between p and r."),
  part("ṇam","ɳɐm","Release the curled tongue into short a, then close the lips."),
  part("daḥ","d̪ɐh","Use a dental d and let the short a end in a soft breath.","visarga"),
  part("daṃ","d̪ɐm","After dental d and short a, close the lips.","anusvara"),
  part("ṇāt","ɳaːt̪","Curl back for ṇ, hold ā and touch the teeth for t."),
  part("u","u","Keep the lips rounded for a short u."),
  part("cya","tɕjɐ","Glide from the palatal c through y into a."),
  part("te","t̪eː","Release the dental t into a steady e."),
  part("ṇa","ɳɐ","Curl the tongue back for ṇ, then release into short a."),
  part("dā","d̪aː","Touch the teeth for d, then sustain ā."),
  part("e","eː","Hold a steady e without a glide."),
  part("śiṣ","ɕiʂ","Begin with a palatal ś and curl back for the second hiss."),
  part("haṃ","ɦɐm","Use a soft voiced breath and close the lips after short a.","anusvara"),
  part("brah","brɐɦ","Carry b through r into short a and let voiced air follow."),
  part("mās","maːs","Open the lips for long ā and let it narrow into s."),
  part("mi","mi","Part the lips and keep the tongue high for i."),
  part("tvam","t̪ʋɐm","Join dental t directly to v. Close into m after a."),
  part("si","si","Move from s into short i."),
  part("jñā","dʑɲaː","Keep j and the palatal nasal ñ together, then hold ā."),
  part("naṃ","n̪ɐm","Release dental n into short a and close the lips.","anusvara"),
  part("āt","aːt̪","Hold an open ā and end with the tongue at the teeth."),
  part("nā","n̪aː","Place the tongue at the teeth, then open into long ā."),
  part("mo","moː","Round the lips as you open into sustained o."),
  part("rā","raː","Tap the tongue and sustain the open ā."),
  part("ṇā","ɳaː","Curl back for ṇ and open into long ā."),
  part("ha","ɦɐ","Let voiced breath lead into a short a."),
  part("kṛṣ","kr̩ʂ","Follow k with syllabic r, then curl back for ṣ."),
  part("śrī","ɕriː","Move directly from ś through r into long ī."),
  part("ja","dʑɐ","Use a voiced palatal release into short a."),
  part("nu","n̪u","Touch the teeth for n and round briefly for u."),
  part("ṇe","ɳeː","Curl back for ṇ and sustain e."),
  part("śā","ɕaː","Lift the tongue for ś, then open into long ā."),
  part("vo","ʋoː","Move from lip and teeth into a rounded o."),
  part("ham","ɦɐm","Follow a voiced breath with short a and close to hum."),
  part("duṃ","d̪um","Use a dental d, round briefly for u and close into a hum.","anusvara"),
  part("dur","d̪ur","Move from the teeth through a short rounded u to r."),
  part("gā","ɡaː","Use hard g before long ā."),
  part("yai","jaɪ̯","Glide from y into the moving vowel ai."),
  part("śrīṃ","ɕriːm","Join ś to r, sustain ī and close into a hum.","anusvara"),
  part("hā","ɦaː","Open with voiced air and sustain ā."),
  part("lak","lɐk","Release l into short a and close at the back of the tongue."),
  part("ṣmyai","ʂmjaɪ̯","Curl back for ṣ and pass through m and y directly into ai."),
  part("ra","rɐ","Tap the tongue into a short a."),
  part("sva","sʋɐ","Glide directly from s into v and short a."),
  part("tyai","t̪jaɪ̯","Move from dental t through y directly into ai."),
  part("krīṃ","kriːm","Join k to r and hold ī before closing the lips.","anusvara"),
  part("kā","kaː","Release the back of the tongue and hold ā."),
  part("li","li","Release l into a short i."),
  part("hrīṃ","ɦriːm","Breathe into r, then hold ī before the hum.","anusvara"),
  part("klīṃ","kliːm","Keep k and l together and let long ī lead into a hum.","anusvara"),
  part("cā","tɕaː","Release the palatal c into an open, long ā."),
  part("muṇ","muɳ","Round briefly for u, then curl back into a nasal ṇ."),
  part("ḍā","ɖaː","Release the curled tongue with voice into long ā."),
  part("vic","ʋitɕ","Use the lip-to-teeth glide, short i and a palatal closure."),
  part("ce","tɕeː","Release the palatal c into sustained e."),
  part("lo","loː","Release l into a rounded o."),
  part("kāḥ","kaːh","Open from k into long ā and release a light breath.","visarga"),
  part("mas","mɐs","Open from m into short a and finish on s."),
  part("tāḥ","t̪aːh","Hold ā after dental t and let a light breath follow.","visarga"),
  part("khi","kʰi","Release k with a puff of air into short i."),
  part("no","n̪oː","Touch the teeth for n and hold a rounded o."),
  part("bha","bʱɐ","Let voiced breath follow the release of b into short a."),
  part("van","ʋɐn̪","Begin at the lip and teeth and end on dental n."),
  part("tu","t̪u","Round the lips for a brief u after dental t."),
  part("śi","ɕi","Lift the front of the tongue for ś and release into i."),
  part("pa","pɐ","Open the lips for short a."),
  part("pā","paː","Part the lips and sustain ā."),
  part("saṃ","sɐŋ","Lift the back of the tongue for a velar nasal before g."),
  part("bo","boː","Release voiced b into long o."),
  part("svā","sʋaː","Keep s and v together and let the jaw open into long ā."),
  part("tā","t̪aː","Use a dental t and hold the open ā."),
  part("tut","t̪ut̪","Round the lips briefly between two dental t sounds."),
  part("puṇ","puɳ","Release p into a short u and curl back for ṇ."),
  part("ṭiṃ","ʈim","Release the curled tongue into short i and close the lips.","anusvara"),
  part("ku","ku","Release k into rounded u."),
  part("yuḥ","juh","Glide into a short rounded u and release a light breath.","visarga"),
  part("vaj","ʋɐdʑ","Start at the lip and teeth and move to the palatal j after short a."),
  part("tva","t̪ʋɐ","Move directly from a dental t to v, then open briefly."),
  part("gu","ɡu","Release a hard g into a short rounded u."),
  part("pad","pɐd̪","Open from p, then touch the teeth for d."),
  part("sid","sid̪","Keep i short between s and dental d."),
  part("ca","tɕɐ","Use one palatal release into short a."),
  part("dhīḥ","d̪ʱiːh","Begin with breathy dh and let air follow the long ī.","visarga"),
  part("mu","mu","Move from closed lips to a short rounded u."),
  part("ne","n̪eː","Release the tongue from the teeth into a sustained e."),
  part("bhā","bʱaː","Use voiced breath at the lips and let ā ring out."),
  part("dya","d̪jɐ","Release dental d through y without inserting a vowel."),
  part("thā","t̪ʰaː","Release dental t with a puff of air into long ā."),
  part("bhai","bʱaɪ̯","Release b with voiced breath as the vowel moves toward i."),
  part("ṣaj","ʂɐdʑ","Curl the tongue back for ṣ and finish at the palate for j."),
  part("ye","jeː","Glide from y into sustained e."),
  part("mud","mud̪","Round briefly after m and touch the teeth for d."),
  part("bud","bud̪","Close at the teeth after a short rounded u."),
  part("dhā","d̪ʱaː","Release a voiced dental dh with breath into long ā."),
  part("nau","n̪au̯","Touch the teeth with the tongue and round from a into u within one vowel."),
  part("nak","n̪ɐk","Touch the teeth for n and close at the back after a."),
  part("vīr","ʋiːr","Ease the lower lip away from the teeth, hold ī and tap for r."),
  part("yaṃ","jɐm","Glide into a short a and close the lips for a hum.","anusvara"),
  part("ka","kɐ","Release the back of the tongue into a short a."),
  part("hai","ɦaɪ̯","Let a voiced breath lead into a single moving ai."),
  part("jas","dʑɐs","Release a voiced palatal j into short a and finish with a hiss."),
  part("tam","t̪ɐm","Begin at the teeth and close the lips after short a."),
  part("as","ɐs","Open into a short a and bring the tongue forward for s."),
  part("vid","ʋid̪","Glide from the lower lip through i to a voiced dental closure."),
  part("ṣā","ʂaː","Curl the tongue back for ṣ and sustain an open ā."),
  part("sar","sɐr","Move from a light hiss through short a to a tap of the tongue."),
  part("ve","ʋeː","Release the lower lip from the upper teeth into steady e."),
  part("san","sɐn̪","Open after s and bring the tongue to the teeth for n."),
  part("ni","n̪i","Touch the teeth with the tongue before a short i."),
  part("yāḥ","jaːh","Glide into a sustained ā and let a little air follow.","visarga"),
  part("drā","d̪raː","Link dental d to a tap of r, then sustain ā."),
  part("ṇi","ɳi","Curl the tongue back for ṇ and release into a short i."),
  part("śyan","ɕjɐn̪","Hush with ś and glide through y to an a ending in dental n."),
  part("kaś","kɐɕ","Open briefly after k, then lift the tongue for a palatal hiss."),
  part("cid","tɕid̪","Release the palatal c into a short i and close at the teeth."),
  part("duḥ","d̪uh","Move from voiced dental d into short rounded u, then let air follow.","visarga"),
  part("kha","kʰɐ","Release k with an audible puff before a."),
  part("bhāg","bʱaːɡ","Start with breathy b, hold ā and close at the back of the mouth."),
  part("vet","ʋeːt̪","Glide into long e and close at the teeth for t."),
  part("ṣāṃ","ʂaːm","Curl the tongue back for ṣ and let long ā end in a hum.","anusvara"),
  part("svas","sʋɐs","Link s to the lip-to-teeth v and finish the short a with s."),
  part("ṇaṃ","ɳɐm","Curl the tongue back for ṇ, open into a and close the lips.","anusvara"),
  part("maṅ","mɐŋ","Move from closed lips through a to a back nasal before g."),
  part("laṃ","lɐm","Bring the tongue forward for l, then let a end in a hum.","anusvara"),
  part("rur","rur","Tap the tongue on each side of short rounded u."),
  part("viṣ","ʋiʂ","Release v into i and curl the tongue back for ṣ."),
  part("ṇuḥ","ɳuh","Curl back for ṇ, briefly round for u and release a breath.","visarga"),
  part("śva","ɕʋɐ","Move straight from the palatal hiss to v and then short a."),
  part("raḥ","rɐh","Tap the tongue and let a light breath follow short a.","visarga"),
  part("ruḥ","ruh","Tap the tongue, round briefly and let air follow u.","visarga"),
  part("sāk","saːk","Follow the hiss with long ā and close at the back for k."),
  part("ṣāt","ʂaːt̪","Curl back for ṣ and touch the teeth after long ā."),
  part("tas","t̪ɐs","Start at the teeth and finish the short vowel with s."),
  part("mai","maɪ̯","Open from closed lips and glide toward i in a single vowel."),
  part("vaṃ","ʋɐm","Brush the lower lip against the upper teeth, open briefly and close into a hum.","anusvara"),
  part("rat","rɐt̪","Tap r and close at the teeth after a short a."),
  part("kṣe","kʂeː","Release k into a curled-back hiss, then sustain e."),
  part("tre","t̪reː","Move from dental t through a quick r into steady e."),
  part("kul","kul","Round briefly after k and leave the tongue in place for l."),
  part("le","leː","Let air pass the sides of the tongue and sustain e."),
  part("hrīḥ","ɦriːh","Let voiced breath lead into r and release a soft breath after long ī.","visarga"),
  part("jam","dʑɐm","Use a voiced palatal release, open briefly and close the lips."),
  part("la","lɐ","Let air past the sides of the tongue into a short a."),
  part("len","leːn̪","Sustain e and bring the tongue to the teeth for n."),
  part("rī","riː","Tap the tongue and hold a long, clear ī."),
  part("cyai","tɕjaɪ̯","Release c into y, then glide from a toward i in a single vowel."),
  part("cu","tɕu","Release c at the palate into a short rounded u."),
  part("cun","tɕun̪","Release c into short u, then touch the teeth for n."),
  part("bhṛ","bʱr̩","Open the lips with voiced breath and let ṛ carry the syllable."),
  part("bhṛṃ","bʱr̩m","Follow breathy bh with syllabic ṛ and close the lips for the hum.","anusvara"),
  part("ti","t̪i","Release dental t into a short i."),
  part("hāṃ","ɦaːm","Breathe into long ā and bring the lips together for a hum.","anusvara"),
];

const byName=new Map(syllables.map(p=>[p.name,p]));
/** Hyphens mark syllable boundaries within a word. Spaces preserve word
 * boundaries in the romanization. Both are continuous in the player. */
function sanskrit({chant,...record}:Omit<Recitation,"reading"|"language"|"parts"> & {chant:string}):Recitation {
  const parts=chant.split(/[ ’-]/u).map(name=>{
    const syllable=byName.get(name);
    if(!syllable) throw new Error("Missing syllable "+name+" in "+record.id);
    return syllable;
  });
  return {...record,language:"Sanskrit",reading:chant.replaceAll("-",""),parts,sources:[...record.sources,"sanskrit"]};
}

export const hinduMantras = [
  sanskrit({
    id:"triple-shanti",label:"ॐ शान्तिः शान्तिः शान्तिः",chant:"oṃ śān-tiḥ śān-tiḥ śān-tiḥ",
    aliases:["om shanti shanti shanti","om shantih shantih shantih","om shanti mantra"],
    note:"Each śāntiḥ keeps a light final breath. Sustain ā and touch the teeth for n and t.",
    sources:["mandukyaChant","sandhi"]
  }),
  sanskrit({
    id:"om-tat-sat",label:"ॐ तत् सत्",chant:"oṃ tat sat",
    aliases:["om tat sat"],note:"Close at the teeth for the final t of both short words. Keep the transition into s continuous.",
    sources:["gita"]
  }),
  sanskrit({
    id:"gayatri",title:"Gāyatrī mantra",
    label:"ॐ भूर्भुवः स्वः । तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि । धियो यो नः प्रचोदयात्",
    chant:"oṃ bhūr bhu-vaḥ svaḥ tat sa-vi-tur va-re-ṇyaṃ bhar-go de-va-sya dhī-ma-hi dhi-yo yo naḥ pra-co-da-yāt",
    aliases:["gayatri","gayatri mantra","gāyatrī","gayathri mantra","savitri mantra","गायत्री मन्त्र","गायत्री मंत्र"],
    note:"The customary oṃ bhūr bhuvaḥ svaḥ precedes the Ṛgvedic verse. This unaccented reading keeps ṇyaṃ together in vareṇyaṃ. Some Vedic recitations give the word an extra vowel.",
    sources:["gayatri","sandhi"]
  }),
  sanskrit({
    id:"mrityunjaya",title:"Mahāmṛtyuñjaya mantra",
    label:"ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् । उर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात्",
    chant:"oṃ tryam-ba-kaṃ ya-jā-ma-he su-gan-dhiṃ puṣ-ṭi-var-dha-nam ur-vā-ru-kam i-va ban-dha-nān mṛt-yor muk-ṣī-ya mā-mṛ-tāt",
    aliases:["mrityunjaya","mahamrityunjaya","maha mrityunjaya","maha mrityunjaya mantra","mahamrityunjaya mantra","tryambakam","महामृत्युंजय मंत्र"],
    note:"An unaccented reading with oṃ before the verse. Begin tryam in one syllable, keep ṛ syllabic in mṛtyor and māmṛtāt, and sustain ī in mukṣīya.",
    sources:["mrityunjaya","nasal"]
  }),
  sanskrit({
    id:"asato",title:"Asato mā sad gamaya",
    label:"असतो मा सद्गमय । तमसो मा ज्योतिर्गमय । मृत्योर्मामृतं गमय",
    chant:"a-sa-to mā sad ga-ma-ya ta-ma-so mā jyo-tir ga-ma-ya mṛt-yor mā-mṛ-taṃ ga-ma-ya",
    aliases:["asato ma sad gamaya","asato ma sadgamaya","asatoma","pavamana mantra","asato ma"],
    note:"All three lines belong to one pass. Link d to g in sad gamaya and keep the r in jyotir. The last ṃ sounds as [ŋ] before gamaya.",
    sources:["brihad","sandhi"]
  }),
  sanskrit({
    id:"purnam",title:"Pūrṇam adaḥ",
    label:"ॐ पूर्णमदः पूर्णमिदं पूर्णात् पूर्णमुदच्यते । पूर्णस्य पूर्णमादाय पूर्णमेवावशिष्यते",
    chant:"oṃ pūr-ṇam a-daḥ pūr-ṇam i-daṃ pūr-ṇāt pūr-ṇam u-da-cya-te pūr-ṇa-sya pūr-ṇam ā-dā-ya pūr-ṇam e-vā-va-śiṣ-ya-te",
    aliases:["purnam adah","poornam adah","om purnamadah purnamidam","om poornamadah","purnamadah"],
    note:"Hold ū before r and curl the tongue back for ṇ each time pūrṇa recurs. The lines flow together without an extra closing śāntiḥ.",
    sources:["purnam"]
  }),
  sanskrit({
    id:"saha",title:"Saha nāvavatu",
    label:"ॐ सह नाववतु । सह नौ भुनक्तु । सह वीर्यं करवावहै । तेजस्वि नावधीतमस्तु मा विद्विषावहै । ॐ शान्तिः शान्तिः शान्तिः",
    chant:"oṃ sa-ha nā-va-va-tu sa-ha nau bhu-nak-tu sa-ha vīr-yaṃ ka-ra-vā-va-hai te-jas-vi nā-va-dhī-tam as-tu mā vid-vi-ṣā-va-hai oṃ śān-tiḥ śān-tiḥ śān-tiḥ",
    aliases:["om saha navavatu","saha navavatu","sahana vavatu","om sahana vavatu","om saha na vavatu","ॐ सह नाववतु","सह नाववतु"],
    note:"The invocation and its three closing śāntiḥ belong to one pass. Both instances of oṃ follow A–U–M. Keep nau to one syllable, as well as hai in karavāvahai and vidviṣāvahai.",
    sources:["saha","sandhi"]
  }),
  sanskrit({
    id:"sarve",title:"Sarve bhavantu sukhinaḥ",
    label:"सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः । सर्वे भद्राणि पश्यन्तु मा कश्चिद् दुःखभाग् भवेत्",
    chant:"sar-ve bha-van-tu su-khi-naḥ sar-ve san-tu ni-rā-ma-yāḥ sar-ve bha-drā-ṇi pa-śyan-tu mā kaś-cid duḥ-kha-bhāg bha-vet",
    aliases:["sarve bhavantu sukhinah","sarve bhavantu sukhina","sarve bhavantu sukhinaha","सर्वे भवन्तु सुखिनः"],
    note:"The four-part prayer here starts directly on sarve. Keep the e long, sound the breath in khi and curl back for ṇ in bhadrāṇi. This reading keeps a light breath before kha.",
    sources:["sarve","sandhi"]
  }),
  sanskrit({
    id:"sarvesham",title:"Sarveṣāṃ svastir bhavatu",
    label:"ॐ सर्वेषां स्वस्तिर्भवतु । सर्वेषां शान्तिर्भवतु । सर्वेषां पूर्णं भवतु । सर्वेषां मङ्गलं भवतु",
    chant:"oṃ sar-ve-ṣāṃ svas-tir bha-va-tu sar-ve-ṣāṃ śān-tir bha-va-tu sar-ve-ṣāṃ pūr-ṇaṃ bha-va-tu sar-ve-ṣāṃ maṅ-ga-laṃ bha-va-tu",
    aliases:["om sarvesham svastir bhavatu","om sarvesham swastir bhavatu","sarvesham svastir bhavatu","sarvesham swastir bhavatu","om sarvesham","सर्वेषां स्वस्तिर्भवतु"],
    note:"One pass of four invocations. Sustain ā in each sarveṣāṃ and use a closing hum. In maṅgalaṃ the first nasal is a back-of-the-mouth ng.",
    sources:["sarve","nasal"]
  }),
  sanskrit({
    id:"guru",title:"Guru Brahmā",
    label:"गुरुर्ब्रह्मा गुरुर्विष्णुः गुरुर्देवो महेश्वरः । गुरुः साक्षात्परब्रह्म तस्मै श्रीगुरवे नमः",
    chant:"gu-rur brah-mā gu-rur viṣ-ṇuḥ gu-rur de-vo ma-he-śva-raḥ gu-ruḥ sāk-ṣāt pa-ra-brah-ma tas-mai śrī-gu-ra-ve na-maḥ",
    aliases:["guru brahma","gurur brahma","gurur brahma gurur vishnu","guru brahma guru vishnu","guru mantra","गुरुर्ब्रह्मा"],
    note:"The first three guru forms end in a sounded r. Release the fourth with a light breath. Hold the last ā in brahmā, then use a short a at the end of parabrahma.",
    sources:["guru","sandhi"]
  }),
  sanskrit({
    id:"loka",label:"लोकाः समस्ताः सुखिनो भवन्तु",chant:"lo-kāḥ sa-mas-tāḥ su-khi-no bha-van-tu",
    aliases:["lokah samastah sukhino bhavantu","loka samasta sukhino bhavantu","lokah samastah"],
    note:"This common practice line keeps the two long ā vowels with a breath after each one. Release air with kh and voice the breath on bh.",
    sources:["loka","sandhi"]
  }),
  sanskrit({
    id:"tat-tvam-asi",label:"तत् त्वम् असि",chant:"tat tvam a-si",aliases:["tat tvam asi","tat tvamasi","tattvamasi","तत्त्वमसि"],
    note:"Carry the dental closure from tat into tvam and glide straight into v. Use a short a in asi.",
    sources:["chandogya"]
  }),
  sanskrit({
    id:"aham-brahmasmi",label:"अहं ब्रह्मास्मि",chant:"a-haṃ brah-mās-mi",aliases:["aham brahmasmi"],
    note:"Close ṃ with the lips before b. Keep the voiced h audible in brah and sustain ā in mās.",
    sources:["brihad","nasal"]
  }),
  sanskrit({
    id:"prajnanam",label:"प्रज्ञानं ब्रह्म",chant:"pra-jñā-naṃ brah-ma",aliases:["prajnanam brahma","pragyanam brahma"],
    note:"Here jñ is a palatal j followed by a palatal nasal. Modern regional readings of the cluster vary.",
    sources:["aitareya"]
  }),
  sanskrit({
    id:"ayam-atma",label:"अयम् आत्मा ब्रह्म",chant:"a-yam āt-mā brah-ma",aliases:["ayam atma brahma","ayamatma brahma","अयमात्मा ब्रह्म"],
    note:"Connect the m of ayam to the following long ā. Both vowels in ātmā are long.",
    sources:["mandukyaChant"]
  }),
  sanskrit({
    id:"panchakshara",label:"नमः शिवाय",chant:"na-maḥ śi-vā-ya",
    aliases:["namah shivaya","namaha shivaya","namah sivaya","panchakshara","pañcākṣara"],
    note:"The five-syllable reading begins on na. Let the breath after ma flow straight into ś.",
    sources:["shiva","sandhi"]
  }),
  sanskrit({
    id:"shivoham",label:"शिवोऽहम्",chant:"śi-vo’ham",aliases:["shivoham","shivo ham","shivo'ham","śivoham"],
    note:"The avagraha marks an elided a. Connect the rounded o to the voiced h without another vowel.",
    sources:["shivoham"]
  }),
  sanskrit({
    id:"ganesha",label:"ॐ श्री गणेशाय नमः",chant:"oṃ śrī ga-ṇe-śā-ya na-maḥ",
    aliases:["om shri ganeshaya namah","om sri ganeshaya namah","om shree ganeshaya namaha"],
    note:"Sustain ī in śrī, curl back for ṇ and give śā its full length.",
    sources:["ganesha"]
  }),
  sanskrit({
    id:"narayana",label:"ॐ नमो नारायणाय",chant:"oṃ na-mo nā-rā-ya-ṇā-ya",
    aliases:["om namo narayanaya","om namo naaraayanaaya","ashtakshara","aṣṭākṣara"],
    note:"In the eight-syllable reading, nā, rā and ṇā have long ā. Distinguish the first dental n from the curled ṇ.",
    sources:["narayana"]
  }),
  sanskrit({
    id:"hare-krishna",title:"Hare Kṛṣṇa mahāmantra",
    label:"हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे । हरे राम हरे राम राम राम हरे हरे",
    chant:"ha-re kṛṣ-ṇa ha-re kṛṣ-ṇa kṛṣ-ṇa kṛṣ-ṇa ha-re ha-re ha-re rā-ma ha-re rā-ma rā-ma rā-ma ha-re ha-re",
    aliases:["hare krishna","hare kṛṣṇa","hare krishna maha mantra","hare krishna mahamantra","maha mantra","mahamantra","mahāmantra","हरे कृष्ण"],
    note:"The Kṛṣṇa-first order gives sixteen names in one pass. Here ṛ is syllabic, ṣ and ṇ are retroflex and the final a of each name is audible.",
    sources:["mahamantra"]
  }),
  sanskrit({
    id:"rama",label:"राम",chant:"rā-ma",aliases:["rama","raama"],
    note:"This Sanskrit reading has two syllables. Hold the first ā and release m into a short final a.",
    sources:["mahamantra"]
  }),
  sanskrit({
    id:"jaya-rama",label:"श्री राम जय राम जय जय राम",chant:"śrī rā-ma ja-ya rā-ma ja-ya ja-ya rā-ma",
    aliases:["sri ram jai ram jai jai ram","shri ram jai ram jai jai ram","sri rama jaya rama jaya jaya rama","shri rama jaya rama jaya jaya rama"],
    note:"A Sanskrit reading of the thirteen-syllable formula. Rāma and jaya each have two syllables. Shorter vernacular readings have a different rhythm.",
    sources:["jayaRama"]
  }),
  sanskrit({
    id:"hanuman",label:"श्री हनुमते नमः",chant:"śrī ha-nu-ma-te na-maḥ",
    aliases:["shri hanumate namah","sri hanumate namah","shree hanumate namaha"],
    note:"Let ś move directly into r. In hanumate the u is short and the e is steady.",
    sources:["hanuman"]
  }),
  sanskrit({
    id:"durga",label:"ॐ दुं दुर्गायै नमः",chant:"oṃ duṃ dur-gā-yai na-maḥ",
    aliases:["om dum durgaye namah","om dum durgayai namah","om dum durgayai namaha"],
    note:"This reading closes the seed duṃ with the lips. In durgāyai, glide through ai as one vowel after y.",
    sources:["durga","nasal"]
  }),
  sanskrit({
    id:"lakshmi",label:"ॐ श्रीं महालक्ष्म्यै नमः",chant:"oṃ śrīṃ ma-hā-lak-ṣmyai na-maḥ",
    aliases:["om shreem mahalakshmyai namah","om shrim mahalakshmyai namah","om shreem mahalakshmiyei namaha"],
    note:"Close śrīṃ with a sustained hum. Keep the consonants in kṣmy together and let ai move within one syllable.",
    sources:["lakshmi","nasal"]
  }),
  sanskrit({
    id:"sarasvati",label:"ॐ ऐं सरस्वत्यै नमः",chant:"oṃ aiṃ sa-ra-sva-tyai na-maḥ",
    aliases:["om aim saraswatyai namah","om aim sarasvatyai namah","om aim saraswatyai namaha"],
    note:"A version with prefixed oṃ. Glide through ai twice, first into the hum of aiṃ and later after the cluster ty. Keep the Sanskrit v at the lower lip and upper teeth.",
    sources:["sarasvati","gopala","nasal"]
  }),
  sanskrit({
    id:"kali",label:"ॐ क्रीं कालिकायै नमः",chant:"oṃ krīṃ kā-li-kā-yai na-maḥ",
    aliases:["om kreem kalikayai namah","om krim kalikayai namah","om kreem kalikaye namah"],
    note:"A version with prefixed oṃ. Fit k and r into the same onset. Hold the ī of krīṃ and both ā vowels of kālikāyai.",
    sources:["kalika","kali","nasal"]
  }),
  sanskrit({
    id:"navarna",title:"Navārṇa mantra",label:"ॐ ऐं ह्रीं क्लीं चामुण्डायै विच्चे",chant:"oṃ aiṃ hrīṃ klīṃ cā-muṇ-ḍā-yai vic-ce",
    aliases:["navarna mantra","navarna","navarna durga mantra","om aim hrim klim chamundayai vicche","om aim hreem kleem chamundaye vichche"],
    note:"A version with prefixed oṃ. Give each of the next three seeds a separate closing hum. Keep the doubled c together in vicce.",
    sources:["navarna","nasal"]
  })
];

export const buddhistMantras = [
  sanskrit({
    id:"heart",title:"Heart Sūtra mantra",label:"गते गते पारगते पारसंगते बोधि स्वाहा",
    chant:"ga-te ga-te pā-ra-ga-te pā-ra-saṃ-ga-te bo-dhi svā-hā",
    aliases:["heart sutra","heart sutra mantra","prajnaparamita","prajnaparamita mantra","gate gate paragate parasamgate bodhi svaha","gate gate paragate parasamgate bodhi swaha","gate gate paragate parasangate bodhi svaha"],
    note:"This Sanskrit version begins directly with gate. The ṃ before g is pronounced [ŋ]. Hold both long ā vowels of svāhā.",
    sources:["gate","heart","sandhi"]
  }),
  sanskrit({
    id:"tara",title:"Green Tārā",label:"ॐ तारे तुत्तारे तुरे स्वाहा",chant:"oṃ tā-re tut-tā-re tu-re svā-hā",
    aliases:["tara mantra","green tara","green tara mantra","om tare tuttare ture svaha","om tare tuttare ture swaha","om tare tutare ture svaha"],
    note:"Sustain the dental closure across tut-tā. Use the Sanskrit svāhā ending here. Tibetan practice often sounds the ending differently.",
    sources:["tara"]
  }),
  sanskrit({
    id:"white-tara",title:"White Tārā",label:"ॐ तारे तुत्तारे तुरे मम आयुः पुण्य ज्ञान पुष्टिं कुरु स्वाहा",
    chant:"oṃ tā-re tut-tā-re tu-re ma-ma ā-yuḥ puṇ-ya jñā-na puṣ-ṭiṃ ku-ru svā-hā",
    aliases:["white tara","white tara mantra","om tare tuttare ture mama ayuh punya jnana pushtim kuru svaha"],
    note:"A word-by-word Sanskrit reading. Keep the two short a sounds in mama distinct from the long ā in āyuḥ. Hold jñ together and curl the tongue for ṣṭ.",
    sources:["whiteTara","nasal"]
  }),
  sanskrit({
    id:"vasudhara",title:"Vasudhārā",label:"ॐ वसुधारे स्वाहा",chant:"oṃ va-su-dhā-re svā-hā",
    aliases:["vasudara","vasudhara","vasudhare","vasudare","vasudhāre","vasu dhara","vasu dara","vasudhara mantra","vasudara mantra","वसुधारा","om vasudhare svaha","om vasudhare swaha","om vasudare svaha"],
    note:"In this formula the name ends in re. Release dental dh with voiced breath into long ā. Sustain the e before both long vowels of svāhā.",
    sources:["vasudhara"]
  }),
  sanskrit({
    id:"vasudhara-vam",title:"Vasudhārā · vaṃ",label:"ॐ वसुधारे वं",chant:"oṃ va-su-dhā-re vaṃ",
    aliases:["vasudhara vam","vasudara vam","om vasudhare vam","om vasudare vam"],
    note:"This short form moves directly from re to vaṃ. Brush the lip against the upper teeth for v, then close both lips after short a.",
    sources:["pratisara","nasal"]
  }),
  sanskrit({
    id:"vasudhara-ratna",title:"Vasudhārā · ratna",label:"ॐ वसुधारा रत्ननिधानक्षेत्रे स्वाहा",
    chant:"oṃ va-su-dhā-rā rat-na-ni-dhā-na-kṣe-tre svā-hā",
    aliases:["vasudhara ratna","vasudara ratna","om vasudhara ratnanidhanaksetre svaha","om vasudhara ratna nidhana kshetre svaha","om vasudhara ratna nidhana kshetre swaha"],
    note:"The Sādhanamālā has long rā here. Join the t of rat to the n of na and keep kṣe and tre to one syllable each.",
    sources:["vasudharaLong"]
  }),
  sanskrit({
    id:"kurukulla",title:"Kurukullā",label:"ॐ कुरुकुल्ले ह्रीः स्वाहा",chant:"oṃ ku-ru-kul-le hrīḥ svā-hā",
    aliases:["kurukulla","kurukulle","kurukula","kuru kulle","kuru kulla","kurukulle mantra","kurukulla mantra","कुरुकुल्ला","कुरुकुल्ले","om kurukulle hrih svaha","om kurukulle hrih swaha","om kuru kulle hrih svaha","om kuru kulle hri swaha"],
    note:"Keep the three u vowels short. Hold the tongue in place across kul-le, then let a little breath follow the long ī in hrīḥ before svāhā.",
    sources:["kurukulla"]
  }),
  sanskrit({
    id:"kurukulla-hrih",title:"Kurukullā · hrīḥ",label:"ॐ कुरुकुल्ले ह्रीः",chant:"oṃ ku-ru-kul-le hrīḥ",
    aliases:["kurukulle hrih","kurukulla hrih","om kurukulle hrih","om kuru kulle hrih"],
    note:"The short formula finishes on hrīḥ. Move from voiced breath through r to long ī, then release the last breath without another vowel.",
    sources:["pratisara"]
  }),
  sanskrit({
    id:"kurukulla-hum",title:"Kurukullā · hrīḥ hūṃ",label:"ॐ कुरुकुल्ले ह्रीः हूं स्वाहा",chant:"oṃ ku-ru-kul-le hrīḥ hūṃ svā-hā",
    aliases:["kurukulla hum","kurukulle hum","om kurukulle hrih hum svaha","om kurukulle hrih hum swaha","om kuru kulle hrih hum svaha"],
    note:"This Sādhanamālā version adds hūṃ after hrīḥ. Move from the light breath after ī to a rounded ū and a closed-lip hum before svāhā.",
    sources:["kurukullaHum","nasal"]
  }),
  sanskrit({
    id:"jambhala",title:"Jambhala",label:"ॐ जम्भल जलेन्द्राय स्वाहा",chant:"oṃ jam-bha-la ja-len-drā-ya svā-hā",
    aliases:["jambala","dzambhala","dzambala","zambala","yellow jambhala","om jambhala jalendraya svaha","om jambhala jalendraya swaha","om jambhalajalendraya svaha"],
    note:"Keep the lips together from m into breathy bh. Both j sounds begin at the palate. Move from the n in len through dental d and r to long ā.",
    sources:["vasudhara"]
  }),
  sanskrit({
    id:"marici",title:"Mārīcī",label:"ॐ मारीच्यै स्वाहा",chant:"oṃ mā-rī-cyai svā-hā",
    aliases:["marici","marichi","marichi mantra","om maricyai svaha","om marichyai svaha","om marichyai swaha"],
    note:"A short formula within the Mārīcī dhāraṇī. Sustain ā and ī, then let c lead straight into y and the single moving vowel ai.",
    sources:["marici"]
  }),
  sanskrit({
    id:"cundi",title:"Cundī",label:"ॐ चले चुले चुन्दे स्वाहा",chant:"oṃ ca-le cu-le cun-de svā-hā",
    aliases:["cundi","cunda","chundi","chunda","zhunti","準提","准提","om cale cule cunde svaha","om chale chule chunde swaha","om chale chule chunde svaha"],
    note:"This excerpt begins at oṃ. Give ca, cu and cun the same palatal onset. Keep n and d together at the teeth in cunde.",
    sources:["vasudhara"]
  }),
  sanskrit({
    id:"sitatapatra",title:"Sitātapatrā",label:"ॐ आः सितातपत्रे हूं स्वाहा",chant:"oṃ āḥ si-tā-ta-pa-tre hūṃ svā-hā",
    aliases:["sitatapatra","dukkar","dukar","sitatapatre","om ah sitatapatre hum svaha","om ah sitatapatre hum swaha"],
    note:"Let the breath after āḥ lead into the s of si. Sustain tā, keep the next ta short and join t and r in tre.",
    sources:["vasudhara","nasal"]
  }),
  sanskrit({
    id:"vajrapani",title:"Vajrapāṇi · sarvavajradhara",label:"ॐ वज्रपाणि सर्ववज्रधर हूं स्वाहा",
    chant:"oṃ vaj-ra-pā-ṇi sar-va-vaj-ra-dha-ra hūṃ svā-hā",
    aliases:["vajrapani","vajrapāṇi","vajra pani","om vajrapani sarvavajradhara hum svaha","om vajrapani sarva vajra dhara hum svaha"],
    note:"Curl the tongue back for ṇ after long pā. The second vajra leads into a breathy dental dh and two short a vowels before hūṃ.",
    sources:["vasudhara","nasal"]
  }),
  sanskrit({
    id:"bhrikuti",title:"Bhṛkuṭī",label:"ॐ भृकुटि भृं",chant:"oṃ bhṛ-ku-ṭi bhṛṃ",
    aliases:["bhrikuti","bhrkuti","om bhrikuti bhrim","om bhrkuti bhrm"],
    note:"Let ṛ carry the vowel in both bhṛ syllables. The cited form has a short i after curled-back ṭ. End the second ṛ with a hum.",
    sources:["pratisara","nasal"]
  }),
  sanskrit({
    id:"hariti",title:"Hārītī",label:"ॐ हारीति हां ह्रीं",chant:"oṃ hā-rī-ti hāṃ hrīṃ",
    aliases:["hariti","om hariti ham hrim","om hariti haam hreem"],
    note:"Hold the first two vowels of hārīti and shorten the last i. Close the lips after each of the two final long vowels, ā and ī.",
    sources:["pratisara","nasal"]
  }),
  sanskrit({
    id:"manjushri",title:"Mañjuśrī mantra",label:"ॐ अ र प च न धीः",chant:"oṃ a ra pa ca na dhīḥ",
    aliases:["manjushri","manjusri","manjushri mantra","arapacana","om a ra pa ca na dhih","om a ra pa cha na dhi","om arapacana dhih"],
    note:"Give a, ra, pa, ca and na one syllable each. Release dh with voiced air and end the long ī with a breath.",
    sources:["manjushri"]
  }),
  sanskrit({
    id:"vajra-guru",title:"Vajra Guru mantra",label:"ॐ आः हूं वज्र गुरु पद्म सिद्धि हूं",
    chant:"oṃ āḥ hūṃ vaj-ra gu-ru pad-ma sid-dhi hūṃ",
    aliases:["vajra guru","vajra guru mantra","guru rinpoche","padmasambhava","om ah hum vajra guru padma siddhi hum"],
    note:"This is the Sanskrit reading. The d in padma is audible and the doubled dental closure in siddhi releases with voiced breath.",
    sources:["vajraGuru","nasal"]
  }),
  sanskrit({
    id:"vajrasattva",title:"Vajrasattva · short mantra",label:"ॐ वज्रसत्त्व हूं",chant:"oṃ vaj-ra-sat-tva hūṃ",
    aliases:["vajrasattva","vajrasattva mantra","om vajrasattva hum","om vajra sattva hum"],
    note:"The short form keeps jr and ttv in close succession. Finish on a sustained ū with the lips closing into a hum.",
    sources:["vajrasattva","nasal"]
  }),
  sanskrit({
    id:"three-seeds",label:"ॐ आः हूं",chant:"oṃ āḥ hūṃ",
    aliases:["om ah hum","om ah hoom","om āḥ hūṃ"],
    note:"A Sanskrit reading of the three seeds. Let a light breath follow ā and move directly into the voiced beginning of hūṃ.",
    sources:["threeSeeds","nasal"]
  }),
  sanskrit({
    id:"shakyamuni",title:"Śākyamuni mantra",label:"ॐ मुने मुने महामुनये स्वाहा",chant:"oṃ mu-ne mu-ne ma-hā-mu-na-ye svā-hā",
    aliases:["shakyamuni","sakyamuni","shakyamuni mantra","om mune mune mahamunaye svaha","om mune mune maha munaye svaha"],
    note:"The Sanskrit mune form uses a long e on both repetitions. In mahāmunaye, separate na and ye.",
    sources:["muni"]
  }),
  sanskrit({
    id:"medicine",title:"Medicine Buddha mantra",
    label:"तद्यथा ॐ भैषज्ये भैषज्ये महाभैषज्ये राज समुद्गते स्वाहा",
    chant:"ta-dya-thā oṃ bhai-ṣaj-ye bhai-ṣaj-ye ma-hā-bhai-ṣaj-ye rā-ja sa-mud-ga-te svā-hā",
    aliases:["medicine buddha","medicine buddha mantra","bhaisajyaguru","bhaishajyaguru","tadyatha om bhaisajye bhaisajye mahabhaisajye raja samudgate svaha"],
    note:"In this Sanskrit version tadyathā leads into oṃ. Each bhai is a single moving vowel after breathy bh. Join j directly to y in bhaiṣajye.",
    sources:["medicine"]
  }),
  sanskrit({
    id:"namo-buddhaya",label:"नमो बुद्धाय",chant:"na-mo bud-dhā-ya",aliases:["namo buddhaya","namo buddhāya"],
    note:"Hold the dental closure from bud into dhā. Release it with voiced breath before long ā.",
    sources:["buddhaya"]
  }),
  sanskrit({
    id:"amitabha",label:"नमोऽमिताभाय",chant:"na-mo’mi-tā-bhā-ya",
    aliases:["namo mitabhaya","namo'mitabhaya","namo amitabhaya","namo amitābhāya"],
    note:"Here the initial a of Amitābha elides after namo. Move straight from o to m and hold the two long ā vowels.",
    sources:["amitabha"]
  })
];
