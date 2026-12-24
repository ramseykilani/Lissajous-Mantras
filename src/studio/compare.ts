import { chantingAxis, fullAxis } from "../math/ellipse";
import { appearanceChanges } from "./appearance";
import { readSeed } from "./sounds";
import { button, download, el, input, pressed, heightPercent } from "../dom";
import { plot, type ChartMode } from "./chart";
import { figure, surface, type Surface } from "./figure";
import { defaultView } from "./geometry";
import { pct } from "./model";
import { classicProfile, reference } from "./reference";
import { perform } from "./score";
import type { Studio } from "./studio";
import { replay } from "./takes";
import { esc, icon, range, select, toast } from "./ui";

export function compare(app:Studio,initial="classic") {
  const player=app.secondaryPlayer();
  const {pieces,reports}=app.library.data;
  const d=app.design;
  const otherMap=d.spectrum ? "Earlier Studio" : "Spectrum";
  const useShort=d.axis?.vertical===0 && d.axis.horizontal===1;
  const alternate=d.axis ? (useShort ? "Belly to head" : "Full body range") : d.personal ? "Base map" : "Personal map";
  const otherDesign=()=>{
    const next=structuredClone(d);
    delete next.axis;
    if (next.spectrum) delete next.spectrum; else next.spectrum=true;
    // An earlier map expects whole syllables and cannot pin a bare consonant.
    next.stops.forEach(p=>{if(p.pin && !readSeed(p.pin)) delete p.pin;});
    return next;
  };
  const alternateDesign=()=>d.axis ? {...d,axis:useShort ? chantingAxis : fullAxis} : {...d,personal:!d.personal};
  const asShape=()=>({...d,spectrum:undefined,axis:fullAxis,personal:false});
  if(d.axis && initial==="classic") initial="alternate";
  const options=pieces.map((p,i)=>`<option value="${i}">Saved · ${esc(p.title)}</option>`).join("");
  let side=1;
  let raf=0;
  let alive=true;
  let mode:ChartMode="path";
  const view={...defaultView,lens:"orbit" as const,fixedInk:app.view.fixedInk};
  const scores=[app.score,app.score], sounds=[d.sound,d.sound];
  const surfaces:Surface[]=[];
  const visibility=()=>{ if (document.hidden) {player.pause();update();} };
  const resize=new ResizeObserver(size);
  app.show("Compare versions",`
    <div class="row switch-row">
      <label class="inline">A <select id="reference" aria-label="Reference composition">
        <option value="classic">Classic</option><option value="map">${otherMap}</option><option value="alternate">${alternate}</option>${d.axis ? "" : '<option value="shape">A–U–M model</option>'}${options}
      </select></label>
      <div class="group light-group" id="compare-view"><button aria-pressed="true">Path</button><button>Wave</button></div>
    </div>
    <div class="sides">${["A","B"].map((letter,i)=>`
      <section data-side="${i}">
        <div class="row"><h3 id="name-${i}"></h3><small id="read-${i}"></small></div>
        <canvas id="orbit-${i}" aria-label="Figure ${letter}"></canvas>
        <div class="card-phrase"><strong id="dev-${i}" lang="sa"></strong><em id="name-phrase-${i}"></em></div>
        <div class="mini-graph"><canvas id="plot-${i}" aria-label="Trajectory ${letter}"></canvas><i></i></div>
      </section>`).join("")}
    </div>
    <input type="range" id="ab-seek" aria-label="Compare position" min="0" max=".99999" step=".00001">
    <div class="row ab-transport">
      <button id="ab-run" class="round" aria-label="Pause comparison"></button>
      <div class="group" id="audition"><button>Hear A</button><button>Hear B</button></div>
      <button id="ab-mute">Silent</button>
    </div>
    <small id="comparison-note"></small>
    <div class="row"><a class="classic" href="./classic/" target="_blank" rel="noopener">Open Classic ${icon("external")}</a>
    <button id="classic-export" data-icon="download">Classic JSON</button>
    <button id="adopt" hidden>Open A for editing</button></div>
  `,"wide ab",()=>{
    alive=false;
    document.removeEventListener("visibilitychange",visibility);
    resize.disconnect();
    appearanceChanges.removeEventListener("change",size);
    cancelAnimationFrame(raf);
    player.dispose();
  });
  document.addEventListener("visibilitychange",visibility);
  appearanceChanges.addEventListener("change",size);
  const panels=Array.from(el("panel-body").querySelectorAll<HTMLElement>("[data-side]"));
  const selection=select("reference");
  selection.value=initial;
  const run=button("ab-run"), mute=button("ab-mute"), scrub=input("ab-seek");
  const buttons=el("audition").querySelectorAll("button");
  let last=-1;
  function load(t:number) {
    player.load(scores[side],sounds[side],undefined,t*sounds[side].seconds);
    last=-1;
  }
  function size() {
    if (!alive) return;
    for (const i of [0,1]) {
      panels[i].classList.toggle("paper-plot",!!scores[i].parsed.axis);
      surfaces[i]=surface(el<HTMLCanvasElement>("orbit-"+i));
      plot(surface(el<HTMLCanvasElement>("plot-"+i)),scores[i],mode);
    }
    last=-1;
  }
  function set(t:number) {
    const key=selection.value;
    const classic=key==="classic", alt=key==="alternate";
    const other=key==="map";
    const saved=pieces[Number(key)];
    const shape=key==="shape";
    scores[0]=classic ? reference(d) : other ? perform(otherDesign(),reports) : alt ? perform(alternateDesign(),reports) : shape ? perform(asShape()) : replay(saved);
    sounds[0]=saved?.design.sound ?? d.sound;
    el("name-0").textContent="A · "+(classic ? "Classic" : other ? otherMap : alt ? alternate : shape ? "A–U–M model" : saved.title);
    el("name-1").textContent=d.axis ? "B · A–U–M model" : d.spectrum ? "B · Spectrum" : "B · Earlier Studio";
    el("adopt").hidden=classic;
    el("classic-export").hidden=!classic;
    const note=classic ?
      (app.body ? "Classic assigns focus to the target and ignores depth, pins and time edits. Studio predicts from each syllable. "+
       (d.stops.length>3 ? "Classic uses the first, middle and last knots. " : "") :
       "Both read the same text. Studio uses your chosen map. ")+
      "Both use Studio’s voice here. To hear the original, import Classic JSON in Classic’s Library."+
      (d.sound.seconds>24 ? " Classic caps the exported phrase at 24s." : "") :
      (shape || (d.axis && other)) ? "The continuous model shows the filled area and vanishes at zero. Spectrum varies the speed of the two axes. The readings can differ in timing. Spectrum ignores pins on isolated consonants." :
      (d.axis && alt) ? (app.body ? "Both versions aim at the same points. Changing the range can change the closest sounds." : "The same shapes travel through two body ranges. AUM rises in both.") :
      other ? "The spectrum keeps the same base position for each sound. Earlier Studio gives each syllable a center with shorter movements around it. Each map has its own reports." :
      alt ? (app.reports.length ? "Both follow your composition. Only the prediction map changes." :
        "The two maps agree until you log a sensation.") :
      "A replays the saved syllables and predictions. The two phrases align by fraction of a cycle and use the selected side’s timing.";
    el("comparison-note").textContent=note;
    scores.forEach((score,i)=>{
      el("dev-"+i).textContent=score.parsed.label;
      el("name-phrase-"+i).textContent=score.parsed.romanization;
    });
    load(t);
    size();
  }
  function update() {
    if (!alive) return;
    run.innerHTML=icon(player.playing?"pause":"play");
    run.setAttribute("aria-label",player.playing?"Pause comparison":"Play comparison");
    mute.innerHTML=icon(player.audible?"sound":"muted")+(player.loading?"Preparing":player.audible?"Mute":"Silent");
    mute.disabled=!player.audible;
    buttons.forEach((b,i)=>{
      pressed(b,player.audible && side===i);
      panels[i].classList.toggle("listening",player.audible && side===i);
    });
  }
  function animate() {
    const {t,segment}=player.moment();
    const resting=segment==="rest";
    if (last!==(resting ? -1 : t)) {
      scores.forEach((score,i)=>{
        const f=score.pose(t);
        if(resting) surfaces[i].ctx.clearRect(0,0,surfaces[i].w,surfaces[i].h);
        else figure(surfaces[i],score,f,view);
        el("read-"+i).textContent=resting ? "Rest" : f.ellipse ? (f.ellipse.area ? heightPercent(f.focus) : "No area") : pct(f.focus);
        el("read-"+i).title="Current focus height";
        panels[i].style.setProperty("--cursor",String(t));
      });
      range(scrub,t);
      last=resting ? -1 : t;
    }
    raf=requestAnimationFrame(animate);
  }
  player.onready=update;
  player.onerror=message=>{toast(message);update();};
  selection.onchange=()=>{set(player.moment().t);update();};
  button("classic-export").onclick=()=>{
    const entry=classicProfile(d,app.view);
    download(new Blob([JSON.stringify([entry],null,2)],{type:"application/json"}),"classic-comparison.json");
  };
  button("adopt").onclick=()=>{
    if (selection.value==="alternate") app.edit(next=>Object.assign(next,alternateDesign()));
    else if (selection.value==="map") app.load(otherDesign(),{...app.view,lens:"orbit",angle:Math.PI/4});
    else if (selection.value==="shape") app.load(asShape(),{...app.view,lens:"orbit",angle:0});
    else {
      const piece=pieces[Number(selection.value)];
      app.load(piece.design,piece.scene);
    }
    app.close();
  };
  run.onclick=()=>{if (player.playing) player.pause(); else player.start();update();};
  mute.onclick=()=>{void player.enable(false);update();};
  buttons.forEach((b,i)=>b.onclick=()=>{
    if (side!==i) {
      side=i;
      load(player.moment().t);
    }
    if (!player.audible) void player.enable(true).then(update);
    player.start();
    update();
  });
  scrub.oninput=()=>player.seek(Number(scrub.value)*sounds[side].seconds);
  const modes=el("compare-view").querySelectorAll("button");
  modes.forEach((b,i)=>b.onclick=()=>{
    mode=i?"wave":"path";
    modes.forEach(btn=>pressed(btn,b===btn));
    size();
  });
  set(app.player.moment().t);
  resize.observe(panels[0]);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) player.start();
  update();
  animate();
}
