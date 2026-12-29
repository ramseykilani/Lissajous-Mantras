import { button, el, heightPercent, pressed } from "../dom";
import { profileFor, sanskrit, tibetan, proxyText, type Recitation } from "../phonetics/recitations";
import { source } from "./map-panel";
import { perform } from "./score";
import type { Studio } from "./studio";
import { esc, icon } from "./ui";

const readings=[sanskrit,tibetan];

/** Switch by syllable, never by absolute seconds. A different reading can
 * move the vowel to a different time or change the number of consonants. */
function choose(app:Studio,reading:Recitation,index:number,inspect=false) {
  if(inspect) app.player.pause();
  if(app.score.parsed.label!==reading.label) {
    app.edit(d=>{d.source="text";d.text=reading.label;},true,index);
  }
  app.select(index);
  if(app.open) app.close(false);
  if(inspect && matchMedia("(max-width:960px)").matches) window.scrollTo({top:0});
}

export function maniSelector(app:Studio) {
  const host=el("mani-reading");
  const options=readings.map((reading,i)=>{
    const b=button("mani-"+i);
    b.onclick=()=>{
      if(app.score.parsed.label===reading.label) return;
      const at=app.player.moment();
      const index=at.segment==="rest" ? 0 : app.score.pose(at.t).index;
      choose(app,reading,index);
    };
    return b;
  });
  button("mani-compare").onclick=()=>compareReadings(app);
  return ()=>{
    const current=profileFor(app.score.parsed.label);
    host.hidden=!(app.design.axis && current && readings.includes(current));
    if(host.hidden || !current) return;
    options.forEach((b,i)=>pressed(b,readings[i]===current));
    el("mani-summary").textContent=current.parts.map(p=>p.name).join(" · ");
  };
}

function compareReadings(app:Studio) {
  const scores=readings.map(r=>perform({...app.design,source:"text",text:r.label}));
  const cells=sanskrit.parts.map((_,i)=>{
    const buttons=scores.map((score,j)=>{
      const step=score.steps[i], part=readings[j].parts[i];
      const f=score.pose(step.at);
      const {ax,ay}=f.ellipse!;
      const y=heightPercent(f.focus);
      return `<button data-reading="${j}" data-index="${i}" aria-label="Inspect ${readings[j].language} ${part.name}, vowel at ${y} up">
        <svg viewBox="-17 -17 34 34" width="34" height="34" aria-hidden="true"><ellipse rx="${ax*16}" ry="${ay*16}"/></svg>
        <span><b>${part.name}</b> <small>[${part.ipa}]</small></span>
        <em>${y}</em>
      </button>`;
    });
    return `<span>${i+1}</span>`+buttons.join("");
  }).join("");
  app.show("One mantra, two readings",`
    <p>The Sanskrit guide opens with <b>A–U–M</b>. The Tibetan guide starts on a rounded <b>o</b>. The short <b>a</b> in Sanskrit <i>ma</i> returns in <i>pad</i>. In the Tibetan reading here, <i>pad</i> becomes <i>pe</i>.</p>
    <div class="mani-table">
      <span></span><strong>Sanskrit</strong><strong>Tibetan</strong>
      ${cells}
    </div>
    <small>Select a syllable to pause on its vowel. Each percentage predicts the vowel’s height on your current body range. The path between vowels includes the consonants.</small>
    <details><summary>How the sounds are mapped ${icon("down")}</summary>
      <p>In Sanskrit, ॐ follows the same continuous A–U–M movement as standalone Om. It flows straight into <i>ma</i> without a rest.</p>
      <p><b>Sanskrit</b> · ${esc(sanskrit.reading)}<br>${esc(proxyText(sanskrit))}</p>
      <p><b>Tibetan</b> · ${esc(tibetan.reading)}<br>${esc(proxyText(tibetan))}</p>
      <p>We use the second line as a Sanskrit approximation for each reading. The Tibetan guide uses n in place of ṇ, pe instead of pad and a final ng [ŋ]. The brackets give broad pronunciation cues. Recitations vary, especially in vowel length, nasal release and tone.</p>
      <p>Place, openness and rounding set the shape. Two vowels with the same modeled articulation can share a height even when their pronunciation differs. The body prediction is our hypothesis.</p>
      <p>${source("mani")} · ${source("khyentse")} · ${source("sanskrit")}</p>
    </details>
  `,"shape-panel mani-panel");
  for(const b of el("panel-body").querySelectorAll<HTMLButtonElement>("[data-reading]")) {
    b.onclick=()=>choose(app,readings[Number(b.dataset.reading)],Number(b.dataset.index),true);
  }
}
