import { projectNormalizedCoordinate } from "./math/normalized.js";
import { fitSeed } from "./math/synthesis.js";
import "./presets.js";
import { button, download, el, input, pressed } from "./dom.js";
import { parseMantra } from "./phonetics/parse.js";
import { namedRecitation } from "./phonetics/recitations";
import { bandIndex, bands, neutral, synthesizeMantraFromKnots, type Knot, type Tuning } from "./math/somatic.js";
import { updateMap, wireMap } from "./render/spine.js";
import { readPair } from "./phonetics/comparisons.js";
import { soundShelf } from "./sound-pairs.js";
import { configure, setScore, settings, pauseForComparison } from "./player.js";
import { libraryKey, readProfiles, type Profile } from "./profiles.js";

const mantra = input("mantra-input");
const presets = document.querySelector<HTMLElement>(".presets-section")!;
const presetButtons = document.querySelectorAll<HTMLButtonElement>(".preset");
const levels = Array.from(el("levels").querySelectorAll("button"));
const responses = Array.from(el("feedback").querySelectorAll("button"));
const grip = el<HTMLSelectElement>("grip");
const keys = Object.keys(neutral) as (keyof Tuning)[];
const resolutions = [3,7,101];
const library = el<HTMLDialogElement>("library");
const message = el("library-status");
let spectral = new URL(location.href).searchParams.get("map")==="spectrum";
let body = false, selected = 0, resolution = 7, extended = false, feedback = -1;
let knots:Knot[] = [{y:.55,grip:"Tight",weight:.65}];
let tuning = {...neutral};
let current = parseMantra("ॐ");
const shelf = soundShelf(el("tab-echoes"),{
  spectrum:()=>spectral,
  use:chooseWord, pause:pauseForComparison, level:()=>resolution, angle:()=>settings().diagonal ? Math.PI/4 : 0,
});
button("compare-nasals").onclick = () => shelf.open(readPair("ai-nasal,aim"));

function announce(text:string) {
  const notice = el("notice");
  notice.textContent = text;
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => notice.hidden = true,3000);
}
let noticeTimer:number;

function updateUrl() {
  const url = new URL(location.href);
  url.searchParams.delete("pair");
  if (spectral) url.searchParams.set("map","spectrum");
  else url.searchParams.delete("map");
  if (!body && button("tab-btn-echoes").classList.contains("active")) url.searchParams.set("set","om");
  else url.searchParams.delete("set");
  if (body || !mantra.value.trim() || mantra.value === "ॐ") url.searchParams.delete("mantra");
  else url.searchParams.set("mantra",mantra.value);
  if (url.href !== location.href) history.replaceState({}, "", url);
}

function slider(id:string, value:number) {
  input(id).value = String(value);
  el(id+"-value").textContent = value.toFixed(id==="height" ? 3 : 2);
}

function showEditor() {
  const k = knots[selected];
  const tabs = knots.map((_,i) => {
    const btn = document.createElement("button");
    btn.textContent = "Knot "+(i+1);
    pressed(btn,selected===i);
    btn.onclick = () => selectKnot(i);
    return btn;
  });
  if (knots.length < 3) {
    const add = document.createElement("button");
    add.textContent = "+ Add";
    add.onclick = () => place([.2,.75,.94,.5].find(y => knots.every(knot => Math.abs(knot.y-y)>.09))!);
    tabs.push(add);
  }
  el("knot-tabs").replaceChildren(...tabs);
  button("remove").disabled = knots.length < 2;
  el("body-mode").querySelector("p")!.textContent = knots.length===1 && k.y===.55 ?
    "Start at the heart or drag knot 1. Tap the spine to add up to two more." :
    "Drag a numbered knot to move it. Chant in the order you placed them.";
  el("area").textContent = spectral ? projectNormalizedCoordinate(k.y).somatic.name : bands[bandIndex(k.y)].name;
  grip.value = k.grip;
  slider("height",k.y);
  slider("weight",k.weight);
  keys.forEach(key => slider(key,tuning[key]));
  pressed(button("seed"),!extended);
  pressed(button("extend"),extended);
  button("extend").disabled = knots.length===3;
  responses.forEach((btn,i) => pressed(btn,i===feedback));
  el("response").textContent = [
    "Save this profile to revisit the same settings.",
    "Adjust the height or fine-tune the sound, then try again.",
    "Save this profile to keep a record of the release.",
  ][feedback] ?? "";
}

function spectralSeed() {
  const {parsed,states,rms} = fitSeed(knots);
  el("fit-gap").textContent="Average gap (RMS) · "+(100*rms).toFixed(1)+" points";
  const phases = states.map((sound,index)=>{
    const area=projectNormalizedCoordinate(knots[index].y).somatic.name;
    return {index,area,iast:sound.iast,plain:Math.round(100*sound.s)+"%",cue:sound.band.cue};
  });
  return {parsed,phases};
}

function refresh(restart = false) {
  document.body.classList.toggle("is-spectrum",spectral);
  pressed(button("legacy-map"),!spectral);
  pressed(button("spectral-map"),spectral);
  pressed(button("inverse"),body);
  pressed(button("forward"),!body);
  el("text-mode").hidden = presets.hidden = body;
  el("body-mode").hidden = el("guide").hidden = !body;
  el("source-title").textContent = body ? "Body knots" : "Mantra input";
  levels.forEach((btn,i) => pressed(btn,resolution===resolutions[i]));
  if (body) {
    showEditor();
    const {parsed, phases} = spectral ? spectralSeed() : synthesizeMantraFromKnots(knots,tuning,extended);
    current = parsed;
    el("live-reading").textContent = `${parsed.label} · ${parsed.romanization} /${parsed.ipa}/`;
    el("phrases").replaceChildren(...phases.map((phase,i) => {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = `${i+1}. ${phase.iast} (${phase.plain})`;
      const target = document.createElement("small");
      target.textContent = `Knot ${phase.index+1} · ${phase.area}`;
      li.append(target,title,phase.cue);
      return li;
    }));
  } else {
    current = parseMantra(namedRecitation(mantra.value)?.label ?? mantra.value);
    if (spectral) current = {...current,spectrum:true};
    shelf.highlight(current.label);
    const warnings = el("parse-warnings");
    warnings.hidden = !current.unknown.length;
    warnings.textContent = "Not recognized — "+current.unknown.join(" ");
    presetButtons.forEach(btn => btn.classList.toggle("active",btn.dataset.mantra===current.label));
  }
  el("devanagari").hidden = !body && current.label===mantra.value;
  el("devanagari").textContent = current.label;
  el("romanization").textContent = current.romanization;
  el("ipa").textContent = "/"+current.ipa+"/";
  const mapFrame = updateMap(current,resolution,body ? knots : [],selected,selectKnot);
  const labels = Array.from(el("phrases").children);
  const points = current.timed;
  setScore(current, f => {
    mapFrame(f);
    if (body) labels.forEach((li,i) => li.classList.toggle("current",Math.floor((points.indexOf(f.active)-1)/(spectral?1:3))===i));
  },restart);
}

function changeSound() {
  feedback = -1;
  refresh();
}

function selectKnot(i:number) {
  selected = i;
  refresh();
}

function place(y:number, index?:number) {
  if (index === undefined && knots.length<3) {
    selected = knots.push({y,grip:"Tight",weight:.65})-1;
    if (knots.length===3) extended=false;
  } else {
    selected = index ?? selected;
    knots[selected].y = y;
  }
  changeSound();
}
wireMap(place);

function mode(inverse:boolean) {
  body = inverse;
  updateUrl();
  refresh(true);
  document.querySelector("aside")!.scrollTop = 0;
}
function switchMap(enabled:boolean) {
  if (enabled===spectral) return;
  spectral=enabled;
  updateUrl();
  changeSound();
}
button("legacy-map").onclick=()=>switchMap(false);
button("spectral-map").onclick=()=>switchMap(true);
button("inverse").onclick = () => mode(true);
button("forward").onclick = () => mode(false);
button("compare").onclick = () => {
  mantra.value = current.label;
  mode(false);
};
button("remove").onclick = () => {
  if (knots.length===1) return;
  knots.splice(selected,1);
  selected = Math.min(selected,knots.length-1);
  changeSound();
};
input("height").oninput = () => place(Number(input("height").value),selected);
input("weight").oninput = () => { knots[selected].weight = Number(input("weight").value); changeSound(); };
grip.onchange = () => { knots[selected].grip = grip.value as Knot["grip"]; changeSound(); };
keys.forEach(key => input(key).oninput = () => { tuning[key] = Number(input(key).value); changeSound(); });
button("neutral").onclick = () => { tuning={...neutral}; changeSound(); };
button("seed").onclick = () => { extended = false; changeSound(); };
button("extend").onclick = () => { extended = true; changeSound(); };
levels.forEach((btn,i) => btn.onclick = () => { resolution = resolutions[i]; refresh(); });
responses.forEach((btn,i) => btn.onclick = () => {
  feedback = feedback===i ? -1 : i;
  if (feedback===1) {
    resolution=101;
    el<HTMLDetailsElement>("tune-panel").open = true;
  }
  refresh();
});

let urlTimer:number;
mantra.oninput = () => {
  clearTimeout(urlTimer);
  urlTimer = window.setTimeout(updateUrl,200);
  refresh(true);
};
function chooseWord(word:string) {
  clearTimeout(urlTimer);
  mantra.value = word;
  updateUrl();
  refresh(true);
  if (matchMedia("(max-width:900px)").matches) window.scrollTo({top:0});
}
presetButtons.forEach(btn => btn.onclick = () => chooseWord(btn.dataset.mantra!));
button("about-btn").onclick = () => el<HTMLDialogElement>("about").showModal();

function profile():Profile {
  return {
    ...(spectral ? {spectrum:true as const} : {}),
    mode: body ? "body" : "text",text:body ? current.label : mantra.value,
    knots:body ? knots : [{y:.55,grip:"Tight",weight:.65}],
    tuning:body ? tuning : neutral,feedback:body ? feedback : -1,
    extended:body && extended,resolution,...settings(),
  };
}

function restore(entry:Profile) {
  const p = structuredClone(entry);
  spectral = !!p.spectrum;
  knots = p.knots;
  selected = 0;
  tuning = p.tuning;
  extended = p.extended;
  feedback = p.feedback;
  resolution = p.resolution;
  if (p.mode==="text") mantra.value = p.text;
  configure(p.duration,p.diagonal);
  mode(p.mode==="body");
  library.close();
}

function load() {
  return readProfiles(localStorage.getItem(libraryKey) ?? "[]");
}
function write(entries:Profile[]) {
  localStorage.setItem(libraryKey, JSON.stringify(entries));
}
function list() {
  el("saved").replaceChildren();
  try {
    const items = load();
    if (!items.length) message.textContent = "Use Save to keep your first mantra.";
    items.forEach((p,i) => {
      const row = document.createElement("div");
      row.className = "row";
      const open = document.createElement("button");
      const name = p.mode==="body" ? p.spectrum ? fitSeed(p.knots).parsed : synthesizeMantraFromKnots(p.knots,p.tuning,p.extended).parsed : parseMantra(p.text);
      open.textContent = (p.spectrum ? "Spectrum · " : "")+name.romanization+" · "+(p.mode==="text" ? "Mantra" :
        p.knots.map(k => p.spectrum ? projectNormalizedCoordinate(k.y).somatic.name : bands[bandIndex(k.y)].name).join(" → "))+(p.feedback>=0 ? " · "+responses[p.feedback].textContent : "");
      open.onclick = () => restore(p);
      const remove = document.createElement("button");
      remove.textContent = "Remove";
      remove.onclick = () => {
        if (!confirm("Remove this saved mantra?")) return;
        try {
          const latest = load();
          if (JSON.stringify(items) === JSON.stringify(latest)) write(items.filter((_,index)=>index!==i));
          else message.textContent = "Library changed in another tab. Please retry.";
          list();
        } catch { message.textContent = "Could not update local storage."; }
      };
      row.append(open,remove);
      el("saved").append(row);
    });
  } catch { message.textContent = "Could not read your local library."; }
}
button("save").onclick = () => {
  try {
    write([profile(), ...load()]);
    announce("Saved to your library");
  } catch { announce("Could not save. Check browser storage."); }
};
button("library-btn").onclick = () => {
  message.textContent = "";
  list();
  library.showModal();
};
button("download").onclick = () => {
  try {
    download(new Blob([JSON.stringify(load(),null,2)],{type:"application/json"}),"mantra-library.json");
  } catch { message.textContent = "Could not export library."; }
};
button("upload").onclick = () => input("file").click();
input("file").onchange = async () => {
  const file = input("file").files?.[0];
  if (!file) return;
  input("file").value = "";
  try {
    if (file.size>5_000_000) throw new Error("File too large");
    const entries = readProfiles(await file.text());
    write([...entries,...load()]);
    message.textContent = `Imported ${entries.length} profiles.`;
    list();
  } catch { message.textContent = "Import failed. Check the JSON file and available storage."; }
};
const query = new URL(location.href).searchParams;
const pair = readPair(query.get("pair"));
mantra.value = query.get("mantra")?.slice(0,600) || "ॐ";
if (pair || query.get("set") === "om") button("tab-btn-echoes").click();
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click",updateUrl);
  tab.addEventListener("keydown",event => { if (event.defaultPrevented) updateUrl(); });
});
refresh();
if (pair) shelf.open(pair);
else if (query.get("set")==="om" && matchMedia("(max-width:900px)").matches) presets.scrollIntoView();
