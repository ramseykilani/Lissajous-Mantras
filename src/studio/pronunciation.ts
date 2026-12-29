import { button, el, heightPercent, pressed } from "../dom";
import { bodyAt, glideEnds, verticality } from "../math/ellipse";
import { ipa, spell } from "../phonetics/notation";
import { getTarget } from "../phonetics/registry";
import { englishAmen, englishAy, mu, profileFor, proxyText, recitation, roundedMu, unroundedMu } from "../phonetics/recitations";
import { sources } from "../phonetics/sources";
import type { Performance } from "./score";
import type { Studio } from "./studio";
import { esc, icon } from "./ui";

const variants=[
  [{r:mu,name:"Compressed"},{r:unroundedMu,name:"Unrounded"},{r:roundedMu,name:"Rounded"}],
  [{r:englishAmen,name:"Ah-men"},{r:englishAy,name:"Ay-men"}],
  [{r:recitation("tara"),name:"Svāhā"},{r:recitation("tara-soha"),name:"Soha"}],
  [
    {r:recitation("vasudhara"),name:"Svāhā"},{r:recitation("vasudhara-soha"),name:"Soha"},
    {r:recitation("vasudhara-vam"),name:"Vaṃ"},{r:recitation("vasudhara-ratna"),name:"Ratna"},
  ],
  [
    {r:recitation("kurukulla"),name:"Hrīḥ svāhā"},{r:recitation("kurukulla-soha"),name:"Hri soha"},
    {r:recitation("kurukulla-hrih"),name:"Hrīḥ"},{r:recitation("kurukulla-hum"),name:"Hrīḥ hūṃ svāhā"},
  ],
  [{r:recitation("vajra-guru"),name:"Vajra"},{r:recitation("benza-guru"),name:"Benza"}],
  [{r:recitation("medicine"),name:"Bhaiṣajye"},{r:recitation("bekandze"),name:"Bekandze"}],
];

/** The same guide is reachable from the input and the bottom transport.
 * Keep the alternatives adjacent to the reading, including on mobile. */
export function readingSelector(app:Studio,use:(word:string)=>void) {
  const open=button("pronunciation"), options=el("alternate-readings");
  open.onclick=()=>button("guide").click();
  let last="";
  return ()=>{
    const {label,unknown}=app.score.parsed;
    const r=unknown.length ? undefined : profileFor(label);
    const key=r?.id ?? "-";
    if(last===key) return;
    last=key;
    open.hidden=!r;
    el("writing-hint").hidden=!!r;
    options.hidden=true;
    options.replaceChildren();
    if(!r) return;
    el("spoken-language").textContent=r.language;
    const group=variants.find(group=>group.some(p=>p.r===r));
    if(!group) return;
    options.hidden=false;
    options.replaceChildren(...group.map(({r:choice,name})=>{
      const b=document.createElement("button");
      const transcription=choice.parts.map(p=>p.ipa).join(" ");
      const caption=choice.parts.length>2 ? choice.language : "["+transcription+"]";
      // With several readings in the same language, emphasize the wording.
      b.innerHTML=group.length>3 ? `<span>${esc(name)}</span>${esc(caption)}`
        : `<span>${esc(caption)}</span>${esc(name)}`;
      b.title=choice.language+" · ["+transcription+"]";
      pressed(b,choice===r);
      b.onclick=()=>{
        if(choice!==r) use(choice.label);
        if(!app.player.playing) app.seek(app.score.steps[0].at);
      };
      return b;
    }));
  };
}

/** Only catalogue text supplies the links. User text is always escaped. */
export function readingNotes(score:Performance) {
  const {label,axis,timed,unknown}=score.parsed;
  const r=unknown.length ? undefined : profileFor(label);
  const note=r ? `<section class="reading-notes">
    <h3>${esc(r.language)}</h3>
    <p>${esc(r.note)}</p>
    <div class="reading-sources">${r.sources.map(k=>{
      const [name,url]=sources[k];
      return `<a class="citation" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}${icon("external")}</a>`;
    }).join("")}</div>
  </section>` : "";
  if(!axis) return note;
  const glides=[...new Set(timed.filter(p=>glideEnds(p.id)).map(p=>p.id))];
  const foreignStop=timed.some(p=>p.phone==="ʔ");
  const foreignV=timed.some(p=>p.phone==="v");
  const rows=timed.slice(1,-1).map(({id,iast,phone,target})=>{
    const s=verticality(target);
    const lips=id==="au" ? "Round into u" : target.rounding===1 ? "Rounded" : target.rounding===.5 ? "Compressed" :
      target.p===1 ? "Unrounded" : target.s===1 && target.p<=.05 ? "Closed" : "—";
    return `<tr><th>${esc(phone ?? ipa[id] ?? iast)}</th><td>${phone==="ʔ" ? "throat stop" : esc(spell([id]))}</td><td>${lips}</td>
      <td>${Number(s.toFixed(4))}</td><td>${heightPercent(bodyAt(s,axis))}</td></tr>`;
  }).join("");
  return note+`<details class="reading-math">
    <summary>How these sounds map to the body ${icon("down")}</summary>
    ${r && !foreignStop && !foreignV ? `<small>Sanskrit approximation</small><p lang="sa">${esc(proxyText(r))}</p>` : ""}
    <p>The IPA column gives the pronunciation. Base shows the nearest Sanskrit gesture used for the calculation.</p>
    ${foreignStop ? "<p>For [ʔ], briefly catch the air in the throat. We use a closed throat position with no spoken k.</p>" : ""}
    ${foreignV ? "<p>For [v], use the same lip and teeth position as फ़् [f] and add voice.</p>" : ""}
    <div class="results-scroll"><table><thead>
      <tr><th>IPA</th><th>Base</th><th>Lips</th><th>s</th><th>Body</th></tr>
    </thead><tbody>${rows}</tbody></table></div>
    ${glides.map(id=>{
      const [a,b]=glideEnds(id)!;
      const height=(sound:string)=>heightPercent(bodyAt(verticality(getTarget(sound)),axis));
      return `<p>For ${id}, the marker sits inside one moving vowel. It glides from ${a} (${height(a)}) to ${b} (${height(b)}) with no extra syllable.</p>`;
    }).join("")}
    <p>The base gesture sets the starting height. Going from unrounded to fully rounded lowers the predicted height by up to ⅛ of the body range. Unrounding raises it. Compression counts as half a change here.</p>
    <p>These are predictions. Beyond standalone AUM, phonetic duration shapes phrase pacing so long vowels and hums hold longer than quick stops. Stress and tone stay in the pronunciation guide without changing height.</p>
  </details>`;
}
