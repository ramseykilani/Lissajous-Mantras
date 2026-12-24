# Om & Amen

[Hold Aiṃ and Aim in Classic](https://www.ramseykilani.ca/mantras/classic/?pair=ai-nasal,aim) or [switch the map in Studio](https://www.ramseykilani.ca/mantras/?pair=ai-nasal,aim). The words open at the centers of their final sounds. Change the left word to Aum to keep the final **m** the same and change only the vowel sequence.

## When different readings share a movement

Studio starts with the [A–U–M hypothesis](HYPOTHESIS.md). Letters mark positions on a continuous path you can follow mentally or aloud. The filled area represents the feeling. It vanishes at zero area, with a quiet interval between repetitions. Pitch is an independent projection. The vertical scale runs from 0% at the base to 100% at the crown. A percentage gives the model's proposed position. It says nothing about the likelihood of feeling a sound there.

| Studio reading | Sequence | Shape | Starting body prediction |
| --- | --- | --- | --- |
| ॐ, `Aum`, `Om` or `Ohm` | a · u · m | Tall oval, circle, wide oval | 2.5% → 50% → 97.5% |
| The same sweep with OM labels | o · m | Same path, two marked moments | 25% → 97.5% |
| ओम् or `/om/` | o · m | Tall oval, wide oval | 25% → 97.5% |
| ओं or `oṃ` | o · ṃ | Tall oval, wide oval | 25% → 97.5% |
| ऐं or `aiṃ` | ai · ṃ | Tall oval gliding through wide oval | 44% (glides 2.5% → 85%) → 97.5% |
| ऐम् or `aim` | ai · m | Tall oval gliding through wide oval | 44% (glides 2.5% → 85%) → 97.5% |
| World Mu · 無 [mɯᵝ] | m · compressed u | Wide oval stepping down above the circle | 97.5% → 56.25% |
| Unrounded [mɯ] | m · unrounded u | Stays higher above the circle | 97.5% → 62.5% |
| Rounded मु [mu] | m · u | Wide oval to circle | 97.5% → 50% |

The figures show the positions of landmarks, excluding the silent limits. **OM** labels O at a quarter of the full sweep. In the literal reading ओम् the voice starts near O and the modeled trajectory covers a shorter interval. [Match Mu and reversed Aum](https://www.ramseykilani.ca/mantras/?view=mu) to inspect their overlap. The [working hypothesis](HYPOTHESIS.md) explains the acoustic resonance and lip-rounding model.

The table gives **marker positions**. The Sanskrit diphthong `ai` glides from open `a` at 2.5% up to bright `i` at 85%, with its single intermediate marker at 44%, followed by the closing `[m]` hum at 97.5%. Because standalone AUM preserves constant speed while other phrases use phonetic beat pacing, [Aum and Aiṃ](https://www.ramseykilani.ca/mantras/?pair=aum,ai-nasal) share the same closing `[m]` hum at the crown while tracing distinct vowel heights and timings.

The [complete pronunciation audit](PRONUNCIATION.md) covers all four tabs. Compare the [English Amen variants](https://www.ramseykilani.ca/mantras/?mantra=Amen&set=om) or the [Mu lip gestures](https://www.ramseykilani.ca/mantras/?mantra=Mu&set=world).

The comparison card labeled **Om** uses the written ओम् to preserve the O–M reading. In the text box, standalone `Om` selects the contemplative A–U–M reading. In this model the last **m** has the same shape in Aim and Om. The chosen final-hum reading of **ṃ** shares the closure of **m**. A contextual nasal such as [ŋ] before g has a different place. Limiting the axis changes the predicted heights and preserves that equality.

[Compare the two readings of Oṃ maṇi padme hūṃ](https://www.ramseykilani.ca/mantras/?view=mani). Both begin on a rounded O. The [reading notes](HYPOTHESIS.md#the-six-syllable-test) explain why Sanskrit *pad* and Tibetan *pe* have different paths.

## Previous models

Classic and Spectrum keep their earlier maps and faint whole-word traces. Both editions now share the [selected pronunciations](PRONUNCIATION.md). These older values are useful for comparing assumptions. File paths below refer to the [working copy with those models](README.md#which-version-am-i-looking-at).

| Input | Sound sequence in the app | Classic at sound centers | Spectrum base map |
| --- | --- | --- | --- |
| ॐ or `aum` | a · u · m | 55% → 12.5% → 12% | 50.6% → 2.4% → 97.3% |
| ओम् or `om` | o · m | 12.5% → 12% | 4.8% → 97.3% |
| ओं or `oṃ` | o · ṃ | 12.5% → 93% | 4.8% → 100% |
| ऐं or `aiṃ` in Bīja | ai · ṃ | 75% → 93% | 79.4% → 100% |
| ऐम् or `aim` | ai · m | 75% → 12% | 79.4% → 97.3% |

Classic expands ॐ into three targets. Writing `om` gives the engine a single o vowel before the same m. This is one way to model [the relationship between Om and A–U–M](https://web.stanford.edu/class/history11sc/pdfs/om.pdf#page=2).

The dot below **ṃ** represents anusvāra. In speech it can mark vowel nasalization or a nasal consonant. Some speakers use an m sound at word endings. A chant can sound similar across the two spellings. See [Anusvāra and pronunciation](https://www.ashtangayoga.info/philosophy/sanskrit-and-devanagari/sanskrit-pronunciation/anusvara-m/).

In the sound registry (`src/phonetics/registry.ts`), m and ṃ have the same place, openness, voicing, nasal setting and duration. In Classic a 0.12-radian phase adjustment for ṃ makes the final orbits slightly different. The much larger separation in height comes from Classic’s mapping rules (`src/math/somatic.ts`). Some other syllables use a contextual rule for their final nasal.

In [Spectrum](SPECTRUM.md), **m** and **ṃ** occupy adjacent positions near the top. Aiṃ and Aim differ only in the last step of the base map. The same **m** closes both Om and Aim. The accumulated motion can give the local curve a different phase.

[Earlier Studio](https://www.ramseykilani.ca/mantras/?map=legacy) considers the surrounding syllable. Before any personal reports, its Aiṃ and Aim endings are 74.5% and 63.6%. The same two sounds can give very different pictures when the map changes. No anatomical measurement or traditional direction of travel is built into that comparison.

## Comparing other languages

The [pronunciation audit](PRONUNCIATION.md) pairs native spellings with selected readings and sources. The comparison menu comes from `src/phonetics/comparisons.ts`. Selecting a title puts its spelling in the editor. Stress, vowel length and lexical tone can guide pronunciation even when the height rule gives the same position. The synthetic tone guides pitch. The selection groups words by audible features without proposing a common origin.

| Pair | What to listen for |
| --- | --- |
| [Aum and Amen](https://www.ramseykilani.ca/mantras/classic/?pair=aum,amen) | In the [English ah-men pronunciation](https://dictionary.cambridge.org/pronunciation/english/amen), m comes between vowels. The ending is n. |
| [Āmēn and Āmīn](https://www.ramseykilani.ca/mantras/classic/?pair=amen-he,amin) | Compare the second vowel in [Hebrew אָמֵן](https://rsc.byu.edu/sites/default/files/pub_content/pdf/Biblical_Hebrew_Words_You_Already_Know_and_Why_They_Are_Important.pdf#page=2) and [Arabic آمِين](https://ahmadiyya.uk/wp-content/uploads/talim/Taleem_Syllabus_Stage_2.pdf#page=9). |
| [Shalom and Salām](https://www.ramseykilani.ca/mantras/classic/?pair=shalom,salam) | Both close with m. The preceding vowels differ in [Hebrew שלום](https://bam.sites.uiowa.edu/RTL/rtl-words-shalom) and [Arabic سلام](https://dictionary.cambridge.org/us/dictionary/english/salaam). |
| [Aum and A–Un](https://www.ramseykilani.ca/mantras/classic/?pair=aum,a-un) | [Japanese 阿吽](https://www.mlit.go.jp/tagengo-db/en/R1-00525.html) pairs an open and a closing sound. The second part uses compressed [ɯᵝ] and one [back nasal convention](https://www.cambridge.org/core/journals/journal-of-the-international-phonetic-association/article/production-of-the-utterancefinal-moraic-nasal-in-japanese-a-realtime-mRI-study/560B70DE7334F30F54E18D0486785E66). |

**Match endings** aligns the last targets independently. The regular slider instead aligns the same fraction of each word. Switching **Studio map** to **Classic map** retains the readings and applies the selected model’s timing. **Use** applies a spelling to the editor. Closing the comparison leaves the original text intact.
