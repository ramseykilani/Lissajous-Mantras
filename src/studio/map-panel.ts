import { button, el, heightPercent, input, pressed } from "../dom";
import { indexAt, traditionIds, traditions, type CenterMap } from "./centers";
import { lightAt, lightLabel } from "./light";
import { landmarks } from "./readings";
import type { Studio } from "./studio";
import { esc, icon, range } from "./ui";
import { locate, repeatPhrase } from "./sequence";
import type { Sound } from "./model";

// Share the same references between the map comparison, range and Fourier views.
const sources = {
  seven:["Yogic Body","https://www.sahapedia.org/yogic-body"],
  dantian:["Dantian","https://www.goldenelixir.com/terms/dantian.html"],
  hevajra:["Systems of Buddhist Tantra, p. 38","https://www.tibetanbuddhistencyclopedia.com/en/images/9/9c/Systems_of_Buddhist_Tantra.pdf#page=36"],
  above:["Vijñāna Bhairava 29–30","https://hareesh.org/blog/2022/12/3/vijana-bhairava-tantra-verse-28-the-central-channel-rhcdg"],
  below:["Śaiva Dharma Śāstras","https://www.himalayanacademy.com/media/books/saiva-dharma-shastras/web/glossary.html"],
  chant:["Nāda practice","https://www.devvratyoga.com/learning-resources/nadanusandhana/"],
  chant2:["Ramakrishna Math","https://www.rkml.org/downloads/wm24may13.pdf#page=1"],
  ascent:["Bhāgavata Purāṇa 11.14.34","https://vedabase.io/en/library/sb/11/14/34/"],
  om:["Māṇḍūkya Upaniṣad 8–12","https://www.franpritchett.com/00indciv/04upan/txt_mandukya_upan.html"],
  sandhi:["Vowel combinations","https://learnsanskrit.org/guide/core/vowel-combinations/"],
  zen:["Jōshū’s dog","https://www.mountaincloud.org/shukman-case-1-gateless-gate-joshus-dog-mu/"],
  vowel:["Japanese vowels (IPA)","https://ielp.ehe.osu.edu/files/2025/09/IPA_Japanese.pdf#page=3"],
  mani:["Lotsawa House","https://www.lotsawahouse.org/tibetan-masters/mipham/six-syllable-avalokiteshvara"],
  khyentse:["Khyentse Vision Project","https://www.khyentsevision.org/static/published-pdfs/D391_Six-Syllable_Mantra_Supplication_Sadhana.pdf#page=8"],
  sanskrit:["Sanskrit vowels","https://prakrit.info/vrddhi/grammar/chapter-1/"],
};
export function source(key:keyof typeof sources) {
  const [label,url]=sources[key];
  return `<a class="citation" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

/** One clock for comparisons. Never start the optional sound guide here. */
export function comparisonClock(sound:Sound,draw:(t:number,resting:boolean)=>void) {
  const sequence=repeatPhrase(sound);
  let raf=0,base=0,elapsed=0;
  function stop() {
    cancelAnimationFrame(raf);
    raf=0;
    button("run-map").innerHTML=icon("play");
    button("run-map").setAttribute("aria-label","Play comparison");
  }
  function seek(t:number,resting=false) {
    if(!raf) elapsed=sound.seconds*t;
    range(input("map-time"),t);
    input("map-time").setAttribute("aria-valuetext",resting ? "Rest" : heightPercent(t)+" of one pass");
    draw(t,resting);
  }
  function step(now:number) {
    elapsed=Math.max(0,(now-base)/1000);
    const moment=locate(sequence,sound.seconds,elapsed);
    seek(moment.t,moment.segment==="rest");
    raf=requestAnimationFrame(step);
  }
  function start() {
    button("run-map").innerHTML=icon("pause");
    button("run-map").setAttribute("aria-label","Pause comparison");
    base=performance.now()-elapsed*1000;
    raf=requestAnimationFrame(step);
  }
  const visibility=()=>{if(document.hidden) stop();};
  return {
    mount(at:number) {
      stop();
      seek(at);
      button("run-map").onclick=()=>raf ? stop() : start();
      input("map-time").oninput=()=>{stop();seek(Number(input("map-time").value));};
      document.addEventListener("visibilitychange",visibility);
    },
    inspect(t:number) {stop();seek(t);},
    dispose() {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange",visibility);
    }
  };
}

export const transport=`<div class="map-transport">
  <button class="round" id="run-map" aria-label="Play comparison"></button>
  <input type="range" id="map-time" aria-label="Time through the pass" min="0" max="1" step=".0001">
</div>`;

export function compareMaps(app:Studio) {
  if(!app.design.axis) return;
  const {score}=app;
  const marks=app.hideLetters ? [] : landmarks(score,app.omLabels);
  const clock=comparisonClock(app.design.sound,(t,resting)=>{
    const f=score.pose(t);
    const visible=!!f.ellipse!.area && !resting;
    const ink=visible && !app.view.fixedInk ? lightAt(f.focus).color : "var(--red)";
    el("map-sample").textContent=visible ? heightPercent(f.focus)+" up" : "No area";
    el("map-phase").textContent=resting ? "Rest" : heightPercent(t)+" of pass";
    el("height-line").hidden=!visible;
    el("height-line").style.setProperty("--live-ink",ink);
    el("height-line").style.bottom=(100*f.focus)+"%";
    for(const id of traditionIds) {
      const index=indexAt(id,f.focus);
      const column=el("rail-"+id);
      Array.from(column.children).forEach((p,i)=>p.classList.toggle("nearest",visible && i===index));
    }
    for(const b of el("sample-marks").querySelectorAll("button")) pressed(b,Math.abs(Number(b.dataset.at)-t)<1e-8);
  });
  app.show("Compare body maps",`
    <p>One height, three ways to name nearby places. The line follows your phrase.${app.view.fixedInk ? "" : " Matching heights share a color."} Select a column heading to use that map.</p>
    <div class="center-compare">
      <div class="map-headings">${traditionIds.map(id=>`<button data-map="${id}" title="Use ${traditions[id].title}" aria-pressed="${id===app.centers}"><span>${traditions[id].name}</span><small>${traditions[id].centers.length} ${id==="hevajra" ? "wheels" : "centers"}</small></button>`).join("")}</div>
      <div id="shared-height">
        <div class="map-ruler">${[0,.25,.5,.75,1].map(y=>`<span style="bottom:${100*y}%">${heightPercent(y)}</span>`).join("")}</div>
        ${traditionIds.map(id=>`<div class="center-rail" id="rail-${id}">${traditions[id].centers.map(({y,name,place})=>{
          const light=app.view.fixedInk ? undefined : lightAt(y);
          return `<span style="bottom:${y*100}%${light ? ";--sample:"+light.color : ""}" title="${place} · ${heightPercent(y)}${light ? " · "+lightLabel(light,1) : ""}">${name}${id==="dantian" ? `<small>${place}</small>` : ""}</span>`;
        }).join("")}</div>`).join("")}
        <i id="height-line"></i>
      </div>
    </div>
    <div class="row"><span id="map-sample"></span>
      <div id="sample-marks" class="inline">${marks.length<=7 ? marks.map(p=>`<button data-at="${p.t}">${esc(p.iast)}</button>`).join("") : ""}</div>
      <small id="map-phase"></small></div>
    ${transport}
    <div class="row"><button id="continuous-map">∞ Continuous</button><button id="map-limits" class="plain highlight">Body range ${icon("right")}</button></div>
    <details><summary>How these maps differ ${icon("down")}</summary>
      <p><b>Chakras.</b> We draw six centers from the pelvic floor to the brow and a seventh at the crown. The count and the status of the crown vary by tradition. This drawing uses a lower-belly marker for the second center. The historical account places it lower in the pelvis. ${source("seven")}</p>
      <p><b>Daoist dantian.</b> Three fields in the abdomen, chest and head. We mark a point in each region to make comparison possible. ${source("dantian")}</p>
      <p><b>Hevajra.</b> This Buddhist account describes four wheels at the navel, heart, throat and head. ${source("hevajra")}</p>
      <p>The exact heights are drawing choices. Shared heights don’t imply shared meanings. On the main map each bar sums area nearest its marker over one pass. Equal bands group by height instead.</p>
    </details>
    <details><summary>Above the crown or below the root? ${icon("down")}</summary>
      <p>In one reading of ${source("above")}, the ascent reaches twelve finger-widths above the crown. The ${source("below")} describes lower centers extending to the feet. These belong to different systems.</p>
      <p>Here 0 is the pelvic floor and 1 is the crown. ∞ removes named regions and shows the distribution at 256 heights within those same limits. No extra centers are implied.</p>
    </details>
  `,"shape-panel maps-panel",clock.dispose);
  function useMap(map:CenterMap) {
    app.setCenters(map);
    app.close();
    if(matchMedia("(max-width:600px)").matches) button("to-map").click();
  }
  for(const id of traditionIds) {
    const b=el("panel-body").querySelector<HTMLButtonElement>('[data-map="'+id+'"]')!;
    b.onclick=()=>useMap(id);
  }
  el("sample-marks").querySelectorAll("button").forEach(b=>b.onclick=()=>clock.inspect(Number(b.dataset.at)));
  button("continuous-map").onclick=()=>useMap("continuous");
  button("map-limits").onclick=()=>button("spectrum").click();
  clock.mount(.5);
}
