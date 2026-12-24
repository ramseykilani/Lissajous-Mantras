import { projectNormalizedCoordinate } from "./math/normalized.js";
import { heightPercent } from "./dom.js";
import { Drone } from "./audio.js";
import { trackFor, type Frame } from "./math/curve.js";
import { focusName } from "./render/locations.js";
import { comparisons, studioComparisons, studioReading, endingTime, explainPair, readPair, reading, type Pair, type Reading } from "./phonetics/comparisons.js";
import { parseMantra } from "./phonetics/parse.js";
import type { ParsedMantra } from "./phonetics/types.js";
import { locate, loop } from "./studio/sequence";
import { drawOrbit } from "./render/draw.js";
import "./sound-pairs.css";

type Actions = {
  use: (model:string)=>void;
  pause: ()=>()=>void;
  angle: ()=>number;
  level: ()=>number;
  studio?: (model:string)=>ParsedMantra;
  spectrum?: ()=>boolean;
  location?: (height:number)=>string;
  ellipse?: ()=>boolean;
  pacing?: ()=>{seconds:number;rest:number};
};
const shortcuts = [
  ["aum,ai-nasal", "Aum · Aiṃ"], ["ai-nasal,aim", "Aiṃ · Aim"], ["aum,aim", "Aum · Aim"],
  ["aum,amen", "Aum · Amen"],
  ["amen,amin", "Amen · Āmīn"], ["om,shalom", "Om · Shalom"],
];
const native = (word:Reading) => `<bdi lang="${word.lang}">${word.native}</bdi>`;
function choices(actions:Actions) {
  return actions.ellipse?.() ? studioComparisons : comparisons;
}

/** Shared by Classic and Studio. Only "Use" commits a reading to the editor.
 * Both columns use the same map, independent of the running editor. */
export function soundShelf(host:HTMLElement, actions:Actions) {
  const words=choices(actions);
  host.classList.add("sound-shelf");
  host.innerHTML = `<button class="pair-open" aria-haspopup="dialog">Compare side by side <span aria-hidden="true">⇄</span></button>
    <p class="word-detail" hidden></p><div class="sound-cards">${words.map(word =>
      `<button data-word="${word.id}" title="${word.note}"><span>${word.name}</span>${word.name === word.native ? "" : native(word)}<small>${word.language}</small></button>`
    ).join("")}</div><p>Approximate sounds across languages. Similar sounds can have different meanings and origins.</p>`;
  let chosen:Reading|undefined;
  const cards = [...host.querySelectorAll<HTMLButtonElement>("[data-word]")];
  cards.forEach(card => card.onclick = () => actions.use(reading(card.dataset.word!)!.model));
  function highlight(model:string) {
    chosen = words.find(item => item.model === model);
    const detail=host.querySelector<HTMLElement>(".word-detail")!;
    detail.hidden=!chosen;
    detail.textContent=chosen ? chosen.name+" · "+chosen.note : "";
    for (const card of cards) card.setAttribute("aria-pressed", String(card.dataset.word === chosen?.id));
  }
  function open(pair?:Pair) {
    if (!pair) {
      const lookup=actions.ellipse?.() ? studioReading : reading;
      const reference = chosen?.id === "aim" ? "ai-nasal" : "aum";
      pair = [lookup(reference)!, chosen && chosen.id !== "aum" ? chosen : lookup("ai-nasal")!];
    }
    showComparison(pair,actions);
  }
  host.querySelector<HTMLButtonElement>(".pair-open")!.onclick = () => open();
  return {highlight,open};
}

function showComparison(initial:Pair, actions:Actions) {
  const lookup=actions.ellipse?.() ? studioReading : reading;
  const names=choices(actions).map(word =>
    `<option value="${word.id}">${word.name} · ${word.language}</option>`).join("");
  const modal = document.createElement("dialog");
  modal.className = "sound-pair";
  modal.setAttribute("aria-labelledby","pair-title");
  modal.innerHTML = `<div class="pair-heading"><h3 id="pair-title">Compare sounds</h3>
      ${actions.studio ? `<select class="pair-model" aria-label="Body map">
        <option value="studio">Studio map</option><option value="classic">Classic map</option>
      </select>` : '<span class="pair-model">Classic map</span>'}
      <button aria-label="Close comparison" class="pair-close" autofocus>×</button></div>
    <div class="pair-choices">${shortcuts.map(([key,label]) =>
      `<button data-pair="${key}">${actions.ellipse?.() ? label.replace("Aum","Om") : label}</button>`).join("")}</div>
    <div class="pair-columns">${["Left","Right"].map(side =>
      `<div class="pair-side">
        <select aria-label="${side} word">${names}</select>
        <div class="pair-script"></div>
        <canvas aria-hidden="true"></canvas>
        <div class="pair-sounds"></div>
        <div class="pair-path"><svg viewBox="0 0 240 50" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 4h240M0 25h240M0 46h240" stroke="var(--line)" />
          <polyline fill="none" stroke="var(--accent)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
        </svg><i aria-hidden="true"></i></div>
        <div class="pair-focus"></div>
        <div class="pair-footer"><button class="pair-hear" aria-pressed="false">♫ Tone</button><button class="pair-use"></button></div>
      </div>`).join("")}</div>
    <div class="pair-controls"><button class="pair-play"></button>
      <input aria-label="Compare at the same point in each word" type="range" min="0" max="1" step=".001">
      <button class="pair-align">Match endings</button></div>
    <p class="pair-insight"></p>
    <details><summary>About the words and the map</summary>
      <p>The filled area follows the continuous sweep. At zero area it disappears. Older maps show outlines and traces of the whole word. The lines below show estimated height from base (0%) to crown (100%). The gold dot tracks the height on each plot. Classic uses individual sounds and some neighboring sounds.${actions.studio ? " Studio follows your current map settings." : ""}</p>
      <p>Match endings pauses both words on their last sound. Select any letter to pause both at the same point in time.</p>
      <p>The IPA shows the chosen pronunciation. Sanskrit gestures supply the starting coordinates, with lip adjustments in the continuous model. The tones are guides. The predicted positions are hypotheses.</p>
      <div class="pair-notes"></div>
    </details>`;
  const find = <T extends HTMLElement = HTMLElement>(selector:string) => modal.querySelector<T>(selector)!;
  const timeline = find<HTMLInputElement>("input");
  const play = find<HTMLButtonElement>(".pair-play");
  const match = find<HTMLButtonElement>(".pair-align");
  const model = modal.querySelector<HTMLSelectElement>("select.pair-model");
  let studio = actions.studio;
  if (model) model.onchange=()=>{
    studio = model.value==="studio" ? actions.studio : undefined;
    loadPair();
  };
  let pair = initial, t = .34;
  const {seconds,rest}=actions.pacing?.() ?? {seconds:8,rest:loop.rest};
  const sequence={...loop,rest};
  let quiet=0;
  let aligned = pair.some(w=>w.id==="aim") && pair.some(w=>w.id==="ai-nasal" || w.id==="aum" || w.id==="om");
  let playing = !aligned && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let animation = 0, last = performance.now(), ear = -1;
  let context:AudioContext|undefined, drone:Drone|undefined;
  const sides = [...modal.querySelectorAll<HTMLElement>(".pair-side")].map((col,i) => {
    const select = col.querySelector("select")!;
    const canvas = col.querySelector("canvas")!;
    const ctx = canvas.getContext("2d")!;
    const dot = col.querySelector<HTMLElement>(".pair-path i")!;
    const focus = col.querySelector<HTMLElement>(".pair-focus")!;
    const use = col.querySelector<HTMLButtonElement>(".pair-use")!;
    const hear = col.querySelector<HTMLButtonElement>(".pair-hear")!;
    let score = parseMantra(pair[i].model), track = trackFor(score);
    let buttons:HTMLButtonElement[] = [];
    let w = 0, h = 0;
    select.onchange = () => {
      pair[i] = lookup(select.value)!;
      loadPair();
    };
    use.onclick = () => modal.close(pair[i].id);
    hear.onclick = async () => {
      if (ear === i) { ear = -1; draw(); return; }
      try {
        context ??= new AudioContext();
        drone ??= new Drone(context);
        ear = i;
        await context.resume();
        if (modal.open && ear === i && !document.hidden) run(true);
      } catch {
        ear = -1;
        hear.disabled = true;
        hear.textContent = "No audio";
        draw();
      }
    };
    function load() {
      const word = pair[i];
      score = studio ? studio(word.model) : parseMantra(word.model);
      if (!actions.studio && actions.spectrum?.()) score={...score,spectrum:true};
      track = trackFor(score);
      select.value = word.id;
      col.querySelector(".pair-script")!.innerHTML = `${native(word)} <span>/${score.ipa}/</span>`;
      use.textContent = "Use "+word.name;
      hear.setAttribute("aria-label","Synthetic tone for "+word.name);
      buttons = score.timed.slice(1,-1).map(pt => {
        const button = document.createElement("button");
        button.textContent = pt.iast;
        button.setAttribute("aria-label",word.name+" · "+pt.iast);
        button.onclick = () => seek(pt.t);
        return button;
      });
      col.querySelector(".pair-sounds")!.replaceChildren(...buttons);
      col.querySelector("polyline")!.setAttribute("points",Array.from({length:121},(_,n) =>
        `${4+n*232/120},${46-42*track(n/120).focus}`).join(" "));
    }
    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1,3);
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    function paint():Frame {
      const frame = track(aligned ? endingTime(score) : t);
      if(quiet) ctx.clearRect(0,0,w,h);
      else drawOrbit(ctx,w,h,score,frame,actions.angle());
      const active = quiet ? -1 : score.timed.indexOf(frame.active)-1;
      dot.hidden=!!quiet;
      buttons.forEach((button,j) => {
        const value = String(active === j);
        if (button.getAttribute("aria-pressed") !== value) button.setAttribute("aria-pressed",value);
      });
      dot.style.left = (4+232*frame.t)/2.4+"%";
      dot.style.top = 92-84*frame.focus+"%";
      const region = score.axis && actions.location ? actions.location(frame.focus) : score.spectrum ? projectNormalizedCoordinate(frame.focus).somatic.name : focusName(frame.focus,actions.level());
      const label = quiet ? "Rest" : frame.ellipse && !frame.ellipse.area ? "No area" : region+" · "+(frame.ellipse ? heightPercent(frame.focus) : Math.round(100*frame.focus)+"%")+" up";
      if (focus.textContent !== label) focus.textContent = label;
      if (hear.getAttribute("aria-pressed")!==String(ear === i)) hear.setAttribute("aria-pressed",String(ear === i));
      return frame;
    }
    return {load,resize,paint};
  });

  function loadPair() {
    sides.forEach(side => side.load());
    modal.querySelectorAll<HTMLButtonElement>("[data-pair]").forEach(button =>
      button.setAttribute("aria-pressed",String(button.dataset.pair === pair.map(w=>w.id).join(","))));
    find(".pair-insight").textContent = explainPair(pair,!!studio,(!actions.studio || !!studio) && actions.spectrum?.(),!!studio && actions.ellipse?.());
    find(".pair-notes").innerHTML = pair.map(w => `<p><strong>${w.name}</strong> · ${w.note}</p>`).join("");
    draw();
  }
  function draw() {
    const frames = sides.map(side => side.paint());
    const action = playing ? "Ⅱ Pause" : "▶ Play";
    if (play.textContent!==action) play.textContent = action;
    match.setAttribute("aria-pressed",String(aligned));
    timeline.value = String(aligned ? 1 : t);
    timeline.style.setProperty("--value",timeline.valueAsNumber*100+"%");
    timeline.setAttribute("aria-valuetext",aligned ? "Last sound of each word" : Math.round(t*100)+"%");
    drone?.update(frames[Math.max(ear,0)],playing && !quiet && ear >= 0 && !document.hidden);
  }
  function tick(now:number) {
    if (!playing || document.hidden || !modal.open) return;
    const elapsed=t*seconds+(quiet ? rest-quiet : 0)+Math.max(0,now-last)/1000;
    const moment=locate(sequence,seconds,elapsed);
    t=moment.t;
    quiet=moment.segment==="rest" ? moment.left : 0;
    last = now;
    draw();
    animation = requestAnimationFrame(tick);
  }
  function run(value:boolean) {
    cancelAnimationFrame(animation);
    playing = value;
    if (playing && aligned) { t = 0; aligned = false; }
    last = performance.now();
    draw();
    if (playing && !document.hidden) animation = requestAnimationFrame(tick);
  }
  function seek(time:number) { quiet=0; t = time; aligned = false; run(false); }
  play.onclick = () => run(!playing);
  match.onclick = () => { quiet=0; aligned = !aligned; run(false); };
  timeline.oninput = () => seek(Number(timeline.value));
  modal.querySelectorAll<HTMLButtonElement>("[data-pair]").forEach(button => button.onclick = () => {
    pair = readPair(button.dataset.pair!,lookup)!;
    loadPair();
  });
  find(".pair-close").onclick = () => modal.close();
  const restore = actions.pause();
  const observer = new ResizeObserver(() => { sides.forEach(s => s.resize()); draw(); });
  const visibility = () => run(false);
  document.addEventListener("visibilitychange",visibility);
  modal.onclose = () => {
    cancelAnimationFrame(animation);
    observer.disconnect();
    document.removeEventListener("visibilitychange",visibility);
    void context?.close().catch(()=>{});
    modal.remove();
    const selected = lookup(modal.returnValue);
    if (selected) actions.use(selected.model);
    restore();
  };
  document.body.append(modal);
  modal.showModal();
  loadPair();
  sides.forEach(s => s.resize());
  observer.observe(modal);
  run(playing);
}
