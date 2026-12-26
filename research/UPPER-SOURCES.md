# Which sounds would test all seven positions?

This extends [the two recitation checks](UPPER.md) and [the sweep comparison](SWEEPS.md). The sources supply hypotheses about practice. None measures where vibration peaks in the body or gives a conversion to Studio’s frequency axis. These additional readings were identified after seeing earlier results. Keep each source’s sequence intact and report the alternatives even when they fail.

## The upper pair changes the experiment

The shared lower sequence in the comparisons is **Laṃ, Vaṃ, Raṃ, Yaṃ, Haṃ**, in order from Root to Throat. Spellings and delivery vary. A central seed and a letter assigned to a petal play different roles.

| Source | Brow | Crown | Consequence for the test |
| --- | --- | --- | --- |
| Pūrṇānanda’s *Ṣaṭcakranirūpaṇa* with commentary, [v. 33](https://www.wisdomlib.org/hinduism/book/shat-cakra-nirupana-english/d/doc1144856.html) and [v. 40](https://www.wisdomlib.org/hinduism/book/shat-cakra-nirupana-english/d/doc1144867.html). See also [Sivananda, *Kundalini Yoga*, Ajna and Sahasrara sections](https://www.dlshq.org/download/kundalini-yoga/). | Om at the center. Ha and Kṣa on petals. | Alphabet on petals | No unique seventh utterance follows. Test inventory coverage separately. |
| [*Nirmala Vidya*, 2019, p. 234](https://library.sahajaworld.org/materials/books/Nirmala%20Vidya%202019.pdf#page=234) | Aum | Aum | Repeating the same input cannot yield two different unique maxima under a context-independent rule. Report both regions for one sweep. |
| [Tantra for Awakening, steps 6–7](https://tantraforawakening.org/333/) | Om | Silence | An empty signal has zero power and no unique peak. Where the movement disappears remains a question. |
| [Kumara Institute, seven seeds](https://www.kumarainstitute.com/bija-mantras/) and [Premyogi Vajra, *Tantra*, PDF p. 44](https://demystifyingkundalini.com/wp-content/uploads/2024/09/tantra-the-ultimate-knowlege.pdf#page=44) | Sham | Om | Vajra spells it शं (Śaṃ) and also permits Om. Keep षं (Ṣaṃ) as a sensitivity for ambiguous Latin spelling. |
| [*Yoga Journal*, July 2021, KSHAM and OM sections](https://www.yogajournal.com/meditation/bija-mantra-chakra-meditation/?scope=anon) | Kṣaṃ | Silent Om | The exercise isolates K first. [क्ष is a cluster](https://learnsanskrit.org/guide/writing-systems/devanagari/), outside a single-consonant model. [*The Pranic System*, pp. 2–3](https://www.yoga-ayurveda.co.uk/media/other/18824/ChakraNadisHO.pdf#page=3) allows Ksham or Om and Om or silence. |
| [Pandey, L2/15-307, pp. 2–4](https://www.unicode.org/L2/L2015/15307-chakra-symbols.pdf#page=2) and [Sanskrit Documents, *Varṇākṣaramantrajapasūci*, चक्रः (बीजं) अक्षराणि](https://sanskritdocuments.org/doc_z_misc_misc/varNAkSharamantrajapasUchi.html) | उँ | ॐ | Pandey distinguishes *um* and *om*. A nasal vowel has no required consonant onset. These are a symbol proposal drawing partly on Wikipedia and a volunteer compilation. They establish a written alternative with limited evidence for delivery. |

**Pronunciation controls.** Pandey uses [candrabindu](https://www.learnsanskrit.org/guide/devanagari/vowel-marks/) throughout the first six. Sanskrit Documents uses anusvāra on the lower five. Compare nasalized [ũ] and sequential [u] then [m] separately. [Simon Heather, pp. 1–2, 5–6](https://collegeofsoundhealing.co.uk/download.php?file=bija_mantras.pdf#page=1) gives roughly equal time to the consonant-plus-vowel and the hum, with Aum at both upper centers. He describes his *ng* as intermediate between m and n. The timing cue supports a 50:50 check. The spelling alone cannot identify the closure.

## How far does the rising Om extend?

Śivopādhyāya’s [commentary on *Vijñānabhairava* 42](https://vishvasa.github.io/AgamaH_shaivaH/sampradAyaH/kaulaH_shAktaH/sampradAyaH/pUrvAmnAyaH_trikam/00_tantram/vijJNAna-bhairavaH/TIkAH/shivopAdhyAya-vivRtiH/01/) offers one interpretation beginning at the navel (search for *नाभौ अकारं*). [Jaideva Singh, pp. 40–41](https://lakshminarayanlenasia.com/articles/Vijnanabhairava.pdf#page=73) describes A at the navel, U at the heart and M at the mouth or palate, one mora each. Attention continues through bindu at the brow and subtler stages above. [Yoga in Daily Life, *Meditation with AUM*, transcript](https://www.swamiji.tv/video/4520/meditation-with-aum) gives an ascending navel, throat and crown cue among other instructions.

For an interpretive check use Studio’s Navel region for the navel and the open interval between the Throat and Brow **centers** for the mouth. Apply the [range grid](physics/ranges.py) to the voiced landmarks only. The other columns ask where the same continuous path still has nonzero area. They do not assign audible energy to post-vocal attention.

| Landmarks tested | All 4,656 pairs | Also enters Brow | Also enters Crown | Starts in low third and ends in high third |
| --- | ---: | ---: | ---: | ---: |
| Navel, Heart, mouth | 311 | 167 | 0 | 177 |
| Navel, Throat, Crown | 80 | 80 | 80 | 40 |

To reproduce, enumerate integer percentages `0 ≤ i < j ≤ 100` with `j − i ≥ 5`. In units of 1/4,000 the landmarks are `39i + j`, `20(i + j)`, `i + 39j`. Use nearest-region boundaries `360, 1000, 1720, 2480, 3150, 3750`, ties upward, and `2800 < M < 3500` for mouth. Entry above a boundary requires `40j` strictly above it. Of the 177 low-to-high pairs in the first row, 105 enter Brow. Neither reading starts low enough to contain all five reference local sweeps. An M below 87.5% leaves at most 2.5 percentage points to the endpoint, too little to reach the 93.75% Crown boundary. The counts test our interpretation of the guide. They cannot identify a physical endpoint.

**A separate precedent for regions.** [*Yogatattvopaniṣad* 84–98](https://sanskritdocuments.org/doc_upanishhat/yogatatva.html) ([translation](https://www.wisdomlib.org/hinduism/book/thirty-minor-upanishads/d/doc217055.html)) associates La, Va, Ra, Ya and Ha with successive stretches between feet, knees, anus, heart, brows and top of head. This five-element contemplation preserves the order while using different landmarks. It leaves the seven-position sweep question open.

## Independent pronunciation examples

[A. K. Aruna’s *Sanskrit Reading Tutor*, Methodology](https://upasanayoga.org/SG-Tutor.htm) identifies the author as the reader of the individual syllables, with a Western accent. Its separate verse tracks have another reader. The isolated exercise labels include all five, both sibilants and oṃ, with one example each for laṃ, śaṃ, ṣaṃ and oṃ. These are spoken reading exercises from word contexts, without prescribed chakra focus. The tutor carries [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The [Commons pronunciation set](https://commons.wikimedia.org/wiki/Category:Devanagari_pronunciation) provides an additional onset-plus-vowel control ([example and public-domain dedication](https://commons.wikimedia.org/wiki/File:Sa-%E0%A4%B2.ogg)).

[Tito Dutta’s *Om.ogg*](https://commons.wikimedia.org/wiki/File:Om.ogg) is a separate 1.3-second Om pronunciation published under CC0. [*Om pro.ogg*](https://commons.wikimedia.org/wiki/File%3AOm_pro.ogg) has the same contributor and duration. Count that person once. No pronunciation recording here measures bodily sensations.
