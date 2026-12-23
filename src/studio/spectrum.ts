import { button, el, input, pressed } from "../dom";
import { decompose } from "../math/decomposition";
import { pitchForCoordinate, binCenter, binIndex, coverageRadius, GRID, projectNormalizedCoordinate, quantizationLevel, SOUNDS, unit } from "../math/normalized";
import { fitSeed, targetDistribution } from "../math/synthesis";
import { spell } from "../phonetics/scripts";
import { type Resolution } from "./body";
import { distribution, shareAt } from "./distribution";
import { inputRange, pct, stop } from "./model";
import { pitchAt, voiceRange } from "./score";
import type { Studio } from "./studio";
import { esc, icon, range } from "./ui";

const levels: Resolution[] = [3,7,101];

function seedResult(fit:ReturnType<typeof fitSeed>) {
  const pure = fit.states.length===1;
  const sequence = fit.states.map((v,i) => `<span><b>${v.iast}</b> ${pct(fit.target.ordered[i].s)} → ${pct(v.s)}</span>`).join("");
  return `<section class="seed-solution">
    <div class="row"><h3>${pure?"Closest sound":"Closest single seed"}</h3><small>${fit.tested.toLocaleString("en")} candidates</small></div>
    <div class="row"><div class="word"><span lang="sa">${esc(fit.word)}</span>
      <em>${esc(fit.parsed.romanization)}</em></div>
      <button id="use-seed" class="accent">Use this ${pure?"sound":"seed"}</button></div>
    <div class="fit-route">${sequence}</div>
    <small>Target → sound · ${(fit.rms*100).toFixed(1)} point RMS gap at anchors · ${pct(fit.analysis.coherence)} coherence</small>
    <small>${pure?"The full alphabet includes brief stops as well as sustained sounds.":"The sounds follow your points in order."} This uses the base map. Your body draft stays available.</small>
  </section>`;
}

export function spectrumPanel(app:Studio,previewFit=false) {
  const {design,score}=app;
  if (!design.spectrum) {
    app.show("Earlier Studio map",`<p>This piece uses syllable-based heights. Switch to the spectrum to see how each sound projects onto the same scale. Undo restores the earlier map.</p>
      <button id="enable-spectrum" class="accent">Use spectrum map</button>`);
    button("enable-spectrum").onclick=()=>{
      app.edit(d=>d.spectrum=true);
      spectrumPanel(app);
    };
    return;
  }

  const active = score.pose(app.player.moment().t);
  const fit = app.body && design.stops.length<=3 ? fitSeed(design.stops) : undefined;
  const sample = previewFit ? fit : undefined;
  const parsed = sample?.parsed ?? score.parsed;
  const analysis = sample?.analysis ?? decompose(parsed);
  const points = parsed.timed.slice(1,-1);
  const single = new Set(points.map(v=>v.id)).size === 1 && analysis.occupancy.filter(m=>m>1e-9).length===1;
  const kind = single ? "Basis state" : sample || score.steps.length===1 ? "Seed trajectory" : "Composite phrase";
  const target = fit?.target ?? (app.body ? targetDistribution(design.stops) : undefined);
  const values = [["Coherence",analysis.coherence],["Focus",analysis.focus],["Continuity",analysis.continuity]] as const;
  const limits = voiceRange(design.sound);
  const inputLimits=inputRange(design);
  const mode = !sample && design.personal && score.steps.some(p=>p.estimate.support>0) ? "Personal" : "Base";
  const chip = (name:string,v:number)=>`<div><b>${pct(v)}</b>${name}<i style="--measure:${100*v}%"></i></div>`;
  app.show("Sound spectrum",`
    <div class="row spectral-heading">
      <div><h3>${kind} · ${mode} map</h3><em>${esc(parsed.romanization)}</em></div>
      <div class="group light-group" id="detail-levels" role="group" aria-label="Spectrum detail">
        <button aria-label="Three bands">3</button><button aria-label="Seven bands">7</button>
        <button aria-label="Continuous spectrum">∞</button>
      </div>
    </div>
    ${fit ? seedResult(fit)+`<div class="group" id="fit-preview" aria-label="Spectrum source">
      <button aria-pressed="${!sample}">Current phrase</button>
      <button aria-pressed="${!!sample}">Fitted ${fit.states.length===1?"sound":"seed"}</button></div>` : ""}
    <div class="spectrum-metrics">${values.map(([name,v])=>chip(name,v)).join("")}</div>
    <div class="row spectrum-caption"><h3>Phrase energy</h3>
      <small>${target?"Gold dashes mark your targets":"Select a sound or a position"}</small></div>
    <div id="spatial-view" class="distribution"></div>
    <label class="spectrum-slider">
      <input aria-label="Explore position" type="range" id="spectrum-position" min="0" max="1" step=".0001">
    </label>
    <div class="spectrum-probe">
      <div class="reading-card">
        <div class="row"><strong id="node-name"></strong><span class="tag" id="node-s"></span></div>
        <span id="node-area"></span><small id="node-reflection"></small>
        <div class="row"><span id="node-color"></span><small id="node-mass"></small></div>
      </div>
      <div class="reading-card">
        <div class="row"><strong id="node-sound"></strong><small id="node-hz"></small></div>
        <span id="node-place"></span><small id="node-wave"></small>
        <div class="row"><button id="try-state" class="plain highlight"></button>
          <button id="use-point" class="plain highlight">${app.body ? "Move point "+(app.selected+1)+" here" : "Target this point"} ${icon("right")}</button></div>
      </div>
    </div>
    <div class="phrase-states" role="group" aria-label="Inspect sounds in order">
      ${points.map((p,i)=>`<button data-point="${i}">${esc(p.iast)}</button>`).join("")}
    </div>
    <small>Focus measures how narrow the energy is. Continuity favors a hold or one smooth sweep. Either can raise coherence. These are properties of the model. The body labels and reflection prompts are hypotheses.</small>
    <details class="basis-details"><summary>Explore the ${SOUNDS.length} sound states ${icon("down")}</summary>
      <p>The centers run from ū at 0 to ṃ at 1. Every point is within ${(coverageRadius()*100).toFixed(2)} percentage points of a modeled center. A pronounceable sequence has fewer choices at each step.</p>
      <div class="basis-grid">${SOUNDS.map((p,i)=>`<button data-state="${i}" title="${p.band.name} · ${p.s.toFixed(3)}">${p.iast}</button>`).join("")}</div>
      <div class="row"><small id="state-info"></small><button id="basis-apply" class="plain highlight">Try this sound</button></div>
      <small>Ordered by position. Each isolated state is a unit vector on the 256-point grid. A seed can travel between several states. Mouth place and openness are labels from the phonetic model.</small>
    </details>
    <details><summary>Fourier power ${icon("down")}</summary>
      <small>Low modes describe broad shapes. High modes resolve finer detail. Each index measures spatial variation across the scale, independently of vocal pitch.</small>
      <div id="mode-view" class="distribution"></div>
      <label class="fader">Mode k<input id="mode-k" type="range" min="0" max="255" step="1"><span id="mode-index"></span></label>
      <small id="mode-share"></small>
    </details>
    <details><summary>Pitch and the body scale ${icon("down")}</summary>
      <p>${design.sound.range ? `The pitch guide spans ${limits.low.toFixed(1)} to ${limits.high.toFixed(1)} Hz. The midpoint is the geometric mean. In Hum you can use this interval to compare different takes.` :
        "The guide holds a single pitch. Set a glide in Sound settings to create a pitch interval."}</p>
      <p id="voice-coordinate"></p>
      <p>Pitch and articulation can vary independently. A guide note is a listening cue. A microphone estimates voice pitch and cannot locate a sensation in the body.</p>
      <div class="row"><button id="guide-pitch">Sound settings</button><button id="one-pitch">${design.sound.range ? "Hold one pitch" : "Use a one-octave glide"}</button></div>
    </details>
    <details><summary>What the numbers mean ${icon("down")}</summary>
      <p>The shared position s runs from 0 to 1. Three bands split at 0.33 and 0.66. Seven bands have equal widths. Each takes the name and wavelength at its center. The anatomical boundaries are separate. ∞ shows all 256 samples.</p>
      <p>Each sound starts as a narrow bell. Symmetric orthogonalization separates overlapping sounds. In transit, neighboring states share the energy in quadrature. Energy is the time integral of |Ψ|². Fourier power uses the same integral after an orthonormal cosine transform.</p>
      <p>Focus = max(0, 1 − √(12 × spatial variance)). A spread as wide as a uniform distribution scores zero focus. Continuity is the share of motion in the two slowest changing cosine modes, or 1 for stillness. Coherence = 1 − (1 − focus)(1 − continuity).</p>
      ${target ? `<p>Each point contributes a localized target weighted by squared intensity. A single seed minimizes ordered projection and position errors. Among fits within the squared tolerance of one grid step, higher coherence wins. The gap measures the anchors alone. Transitions carry energy too, so the full distribution can differ even at zero gap.</p>` : ""}
      <p>Wavelength λ = 700 − 320s nm. Swatches approximate monochromatic light. A display brightens dim edges and clips colors outside sRGB.</p>
      <small id="node-xyz"></small>
      <p>Relative rates (1 + 2s) ∶ (3 − 2s), phase πs and aspect 2^(2s − 1) drive the drawing. They are choices for this instrument.</p>
      <button id="earlier-map">Use earlier Studio map</button>
    </details>
  `,"wide spectrum-dialog");

  let s = sample ? sample.states[app.selected].s : app.body ? app.knot.y : active.focus;
  const slider = input("spectrum-position");
  const modeSlider = input("mode-k");
  const taps = el("detail-levels").querySelectorAll("button");
  const states = el("panel-body").querySelectorAll<HTMLButtonElement>("[data-state]");
  const sounds = el("panel-body").querySelectorAll<HTMLButtonElement>("[data-point]");
  const positions = points.map((p,i)=>sample ? sample.states[i].s : score.pose(p.t).focus);
  let selectedSound = projectNormalizedCoordinate(s).articulation;
  function probe(value:number) {
    const level=quantizationLevel(app.view.level);
    const p=projectNormalizedCoordinate(value);
    s=p.s;
    selectedSound=p.articulation;
    const { harmonic:h, articulation:a, optical:o }=p;
    range(slider,s);
    const mark = level==="continuous" ? s : binCenter(binIndex(s,level),level);
    el("energy-marker").style.left=(100*mark)+"%";
    el("node-name").textContent=p.somatic.name;
    el("node-s").textContent="s = "+s.toFixed(3);
    el("node-area").textContent=p.somatic.area;
    el("node-reflection").textContent="Reflect on "+p.emotional.prompt.toLowerCase();
    el("node-color").innerHTML=`<i style="background:${o.css}"></i> ${o.nm.toFixed(1)} nm`;
    el("node-mass").textContent=shareAt(analysis.spatial,level,s)+(level==="continuous"?" of energy here":" of energy in band");
    el("node-sound").textContent=a.iast+" · "+a.band.name;
    el("node-place").textContent=a.placeName+" · "+Math.round(100*a.openness)+"% model openness";
    el("state-info").textContent=`${a.iast} · s = ${a.s.toFixed(3)} · ${a.placeName} · ${a.band.cue}`;
    el("node-hz").textContent=pitchAt(s,design).toFixed(1)+" Hz guide";
    el("voice-coordinate").textContent=inputLimits ?
      `On your ${inputLimits.low}–${inputLimits.high} Hz Hum scale, this position corresponds to ${pitchForCoordinate(s,inputLimits).toFixed(1)} Hz. Change this scale in Hum.` :
      "Hum is set to center each recording separately. Set low and high limits in Hum to compare pitch across takes.";
    el("node-wave").textContent=`${h.x.toFixed(2)} ∶ ${h.y.toFixed(2)} · φ ${(s*180).toFixed(1)}° · aspect ${h.aspect.toFixed(2)}`;
    el("node-xyz").textContent=`CIE XYZ  ${o.XYZ.map(x=>x.toFixed(5)).join("  ·  ")}  /  Linear sRGB  ${o.linearRGB.map(x=>x.toFixed(5)).join("  ·  ")}`;
    button("try-state").textContent=`Try ${a.iast} alone`;
    states.forEach((b,i)=>pressed(b,SOUNDS[i].id===a.id));
    sounds.forEach((b,i)=>pressed(b,Math.abs(positions[i]-s)<.0001));
  }
  function modeReadout(k:number) {
    const level=quantizationLevel(app.view.level);
    range(modeSlider,k);
    el("mode-index").textContent=String(k);
    el("mode-share").textContent=`Mode ${k} carries ${(100*analysis.fourier[k]).toFixed(3)}% of power.`+
      (level==="continuous" ? "" : " Its band carries "+shareAt(analysis.fourier,level,GRID[k])+".");
  }
  function draw() {
    const level=quantizationLevel(app.view.level);
    taps.forEach((b,i)=>pressed(b,app.view.level===levels[i]));
    el("spatial-view").innerHTML=distribution(analysis.spatial,level,target?.spatial);
    el("mode-view").innerHTML=distribution(analysis.fourier,level,undefined,true);
    for (const id of ["spatial-view","mode-view"]) {
      const box=el(id);
      const pick=(v:number)=>id==="spatial-view"?probe(v):modeReadout(Math.round(v*255));
      box.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>pick(binCenter(i,level)));
      const plot=box.querySelector<HTMLElement>(".energy-plot")!;
      plot.onclick=e=>{
        const rect=plot.getBoundingClientRect();
        const at=unit((e.clientX-rect.left)/rect.width);
        pick(level==="continuous"?at:binCenter(binIndex(at,level),level));
      };
    }
    probe(s);
    modeReadout(Number(modeSlider.value));
  }
  taps.forEach((b,i)=>b.onclick=()=>{app.setLevel(levels[i]);draw();});
  states.forEach((b,i)=>b.onclick=()=>probe(SOUNDS[i].s));
  sounds.forEach((b,i)=>b.onclick=()=>probe(positions[i]));
  slider.oninput=()=>probe(Number(slider.value));
  modeSlider.oninput=()=>modeReadout(Number(modeSlider.value));
  const tryText=(text:string)=>{
    app.edit(d=>{d.source="text";d.personal=false;d.text=text;},true,0);
    app.seek(app.score.parsed.timed[1].t);
    app.close(false);
  };
  if (fit) {
    button("use-seed").onclick=()=>tryText(fit.word);
    el("fit-preview").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
      if (!!i!==!!sample) spectrumPanel(app,!!i);
    });
  }
  button("basis-apply").onclick=button("try-state").onclick=()=>tryText(spell([selectedSound.id]));
  button("use-point").onclick=()=>{
    if (app.body) app.edit(d=>d.stops[app.selected].y=s);
    else app.edit(d=>{d.source="body";d.stops=[stop(.5,s)];},true,0);
    app.seek(app.step.at);
    app.close(false);
  };
  button("guide-pitch").onclick=()=>button("audio-settings").click();
  button("one-pitch").onclick=()=>{
    app.edit(d=>d.sound.range=d.sound.range?0:12);
    app.close(false);
  };
  button("earlier-map").onclick=()=>{
    app.edit(d=>delete d.spectrum);
    app.close(false);
  };
  draw();
}
