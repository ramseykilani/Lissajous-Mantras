import { testKnot } from "./trials";
import { button, el, heightPercent, input, pressed } from "../dom";
import { cycleCount, position } from "../math/curve";
import { languageTag } from "../phonetics/recitations";
import { perform } from "./score";
import { canReadOm } from "./readings";
import { readingNotes } from "./pronunciation";
import { onRange, pin } from "./arrange";
import { match, solve } from "./inverse";
import { depthLabel, pct, restOf, region, type Sound } from "./model";
import { inventory, readSeed, type Syllable } from "./sounds";
import type { Studio } from "./studio";
import { display, esc, fader, icon, noteName, seconds, toast } from "./ui";

export function phrase(score: Studio["score"]) {
  const p=score.parsed;
  return `<div class="phrase"><div dir="auto" lang="${languageTag(p.label)}">${esc(p.label)}</div>
    <em>${esc(p.romanization)}</em> <span>/${esc(p.ipa)}/</span></div>`;
}
const details = (s:Syllable) => `<span>${s.aspiration===1?"Aspirated":"Soft air"} · ${s.voice?"Voiced":"Unvoiced"} · ${pct(s.openness)} open</span>`;

export function explore(app:Studio) {
  const index=app.selected;
  const {stops,tuning} = app.design;
  const target=app.knot;
  const {syllable:s,estimate:e}=app.step;
  const free=stops.map((s,i)=>i===index ? {...s,pin:undefined}:s);
  const plan=app.score.plan!;
  const unlocked=target.pin ? solve(free,tuning,app.model) : plan;
  const ranked=unlocked.options[index];
  const costs=match(target,s,app.model,tuning).costs;
  app.show("Choose a syllable",`
    <div class="row"><h3>Knot ${index+1} · ${region(target.y)}</h3><span class="tag">${target.pin?"Pinned":"Suggested"}</span></div>
    <div class="callout">
      <div class="word"><span lang="sa">${esc(s.word)}</span><em>${esc(s.iast)}</em> /${esc(s.ipa)}/</div>
      <p>${esc(s.cue)}</p>
      <div class="keyvals">
        <span></span><strong>Height</strong><strong>Depth</strong>
        <span>Target</span><span>${pct(target.y)}</span><span>${pct(target.depth)}</span>
        <span>Prediction</span><span>${pct(e.y)}</span><span>${pct(e.depth)}</span>
      </div>
      <small>${details(s)} ${e.support ? "· Adjusted by your map":""}</small>
    </div>
    <button class="full" id="pin-current" data-icon="${target.pin?"unlock":"lock"}">${target.pin?"Unpin and resolve":"Pin "+esc(s.iast)}</button>
    <button id="audition-seeds">Try three sounds with predictions hidden</button>
    <details><summary>How the choice was made ${icon("down")}</summary>
      <p>Studio considers ${inventory(app.design.spectrum).length} seeds per free knot. It finds the lowest total cost across the whole phrase, including transitions. Even a weaker individual match can make the next sound easier to reach. Pinning fixes just one sound.</p>
      <div class="data-list">${Object.entries(costs).map(([name,cost])=>`<div><span>${name}</span><b>${cost.toFixed(3)}</b></div>`).join("")}</div>
      <small>Costs for this sound only. An outcome can favor or discourage this sound for the same feeling. Negative costs count as bonuses. The gap beside each option includes how well it connects to the rest of this phrase.</small>
    </details>
    <h3>Alternatives</h3>
    <small>Pin a sound to keep it when you move the knot. Lower total cost is closer to the model's target.</small>
    <div id="choices" class="list">
    ${ranked.filter(m=>m.sound.word!==s.word).slice(0,8).map(m=>
      `<button data-word="${esc(m.sound.word)}"><span><strong>${esc(m.sound.iast)} · ${esc(m.sound.word)}</strong>
      <small>${region(m.estimate.y)} ${pct(m.estimate.y)} · ${depthLabel(m.estimate.depth)} ${pct(m.estimate.depth)}</small></span>
      <span class="badge">+${Math.max(0,m.total-unlocked.cost).toFixed(2)}</span></button>`).join("")}
    </div>
    <h3>Your own sound</h3>
    <form id="custom-seed" class="inline"><input type="text" class="fill" id="custom" aria-label="Your own seed" placeholder="śrīṃ, ह्रीं or /kʰɐ/" maxlength="80" required><button>Pin</button></form>
    <p id="seed-warning" class="warn"></p>
  `);
  button("audition-seeds").onclick=()=>testKnot(app,ranked);
  button("pin-current").onclick=()=>{pin(app,s.word);app.close();};
  el("choices").querySelectorAll("button").forEach(b=>b.onclick=()=>{pin(app,b.dataset.word);app.close();});
  el("custom-seed").onsubmit=event=>{
    event.preventDefault();
    const seed=readSeed(input("custom").value);
    if (!seed) {
      el("seed-warning").textContent="Enter one syllable with a vowel. Check the spelling or use Devanagari.";
      return;
    }
    if (target.pin!==seed.word) pin(app,seed.word);
    app.close();
  };
}

export function guide(app:Studio) {
  const {score,design}=app;
  const aum=canReadOm(score);
  app.show("Chanting guide",`
    ${phrase(score)}
    ${readingNotes(score)}
    ${aum ? `<p>Follow one continuous movement, silently or aloud. As the tall shape appears, open into A. Round through U at the circle. Close your lips toward M as it widens. Let the hum fade with the area.</p>` :
      `<p>Move through the phrase in your mind or aloud. Select a syllable to explore it on its own. The times mark positions in the animation. Follow the sounds continuously, at your own pace. The optional tone guides pitch without speaking the words.</p>`}
    <div class="list guide-list" id="lines">
      ${score.steps.map(({syllable:s,estimate,at,target},i)=>`
      <button data-index="${i}">
        <span><small>${i+1} · at ${seconds(design.sound.seconds*at)} · ${design.axis ? app.location(estimate.y) : region(estimate.y)} ${design.axis ? heightPercent(estimate.y) : pct(estimate.y)}</small>
        <strong>${esc(s.iast)}${s.plain==="["+s.iast+"]" ? "" : ` &nbsp; <em>${esc(s.plain)}</em>`}</strong>
        ${esc(s.cue)} ${target?.grip==="Heavy"?"Notice the lift.":target?.grip==="Tight"?"Let the sound settle.":""}</span>
        ${icon("loop")}
      </button>`).join("")}
    </div>
    <button class="full" id="as-text" data-icon="type" ${app.body?"":"hidden"}>Open spelling in Mantra</button>
    <div class="row"><button id="copy" data-icon="type">Copy text</button><button id="start-practice" class="accent">Practice ${icon("right")}</button></div>
    <small>The cues are approximate. A sequence suggested by the model may have no traditional use or meaning.</small>
  `);
  el("lines").querySelectorAll("button").forEach(b=>b.onclick=()=>{
    app.select(Number(b.dataset.index));
    if (!app.solo) app.toggleSolo();
    app.player.seek(0);
    app.close(true);
  });
  button("copy").onclick=async()=>{
    try {
      await navigator.clipboard.writeText([score.parsed.label,score.parsed.romanization,"/"+score.parsed.ipa+"/"].join("\n"));
      toast("Copied all three spellings");
    } catch { toast("Clipboard unavailable. Select the phrase above to copy it."); }
  };
  button("as-text").onclick=()=>{
    app.edit(d=>{d.source="text";d.text=score.parsed.label;},true,0);
    app.close();
  };
  button("start-practice").onclick=()=>button("practice").click();
}

export function mathPanel(app:Studio) {
  const score=app.score;
  const degrees=app.view.angle ? "π/4":"0";
  app.show("Inside the figure",`
    ${phrase(score)}
    <canvas id="probe" aria-label="Orbit at the chosen time"></canvas>
    ${fader("probe-t","Time",0,1,.001)}
    <div id="probe-data" class="data-list"></div>
    <h3>Orbit & wave</h3>
    ${score.parsed.spectrum ? `<pre>s = position along the spectrum
rₓ = 1 + 2s     rᵧ = 3 − 2s
φ = πs          Aₓ / Aᵧ = 2^(2s − 1)
θₐ = 2π · ${cycleCount(score.parsed)} · ∫₀ᵗ rₐ(u) du
X = E Aₓ sin(θₓ + rₓτ + φ)
Y = E Aᵧ sin(θᵧ + rᵧτ)
W = (X + Y) / √2</pre>
    <p>The dot follows accumulated phase at τ = 0. The contour holds the current rates steady over two carrier periods. Fractional ratios may leave it open. These rates describe the drawing, independently of the pitch guide.</p>` : `<pre>θ = 2π · ${cycleCount(score.parsed)} · t
z = θ + φ
X = E [Aₓ sin z + .045(1−g) sin 8z]
Y = E Aᵧ [cos z + .085(1−g) sin 9z]
W = (X + Y) / √2</pre>
    <p>The bright contour sweeps θ through a full turn at fixed time. The moving dot uses θ(t). Voicing g smooths the line. Aspiration h accelerates phase and nasality n damps the tail.</p>`}
    <h3>View transform</h3>
    <pre>α = ${degrees}
β = α + 2πt + .85(depth − .5)
Orbit = R(α) · [X, Y]
Weave = R(β) · [X, Y]
3D = [Weave, 1.85(t − .5)]</pre>
    <p>R rotates the axes in-plane. The gold thread follows the moving point across all the contours. Drag 3D to rotate the time axis. The wave always uses the original X and Y.</p>
    <button id="probe-apply">Go to this time</button>
  `);
  const preview=el<HTMLCanvasElement>("probe");
  const ctx=preview.getContext("2d")!;
  preview.width=780;
  preview.height=310;
  const draw=(t:number)=>{
    display("probe-t",t,seconds(t*app.design.sound.seconds));
    const f=score.pose(t);
    const data=[
      ["Sound",esc(f.active.iast)],["Phase φ",f.phi.toFixed(3)],["Mouth place",f.s.toFixed(3)],
      ...(f.harmonic ? [["Position s",f.focus.toFixed(3)],["Ratio",f.harmonic.x.toFixed(2)+" ∶ "+f.harmonic.y.toFixed(2)]] : []),
      ["Openness p",f.p.toFixed(3)],["Voicing g",f.ghosa.toFixed(3)],["Aspiration h",f.prana.toFixed(3)],
      ["Nasal n",f.nasal.toFixed(3)],["Energy E",f.E.toFixed(3)],["Aₓ",f.ax.toFixed(3)],["Aᵧ",f.ay.toFixed(3)],
    ];
    el("probe-data").innerHTML=data.map(([key,val])=>`<div><span>${key}</span><b>${val}</b></div>`).join("");
    ctx.clearRect(0,0,780,310);
    ctx.save();
    ctx.translate(390,155);
    ctx.scale(133,-133);
    ctx.beginPath();
    for (let j=0;j<=320;j++) {
      const p=position(f,j*Math.PI/160,app.view.angle);
      ctx.lineTo(p.x,p.y);
    }
    ctx.strokeStyle="#8be1c2";
    ctx.lineWidth=.024;
    ctx.stroke();
    const p=position(f,f.theta,app.view.angle);
    ctx.beginPath(); ctx.arc(p.x,p.y,.061,0,Math.PI*2); ctx.fillStyle="#f9d69d";ctx.fill();
    ctx.restore();
  };
  draw(app.player.moment().t);
  input("probe-t").oninput=()=>draw(Number(input("probe-t").value));
  button("probe-apply").onclick=()=>{
    if (app.solo) app.toggleSolo();
    app.seek(Number(input("probe-t").value));
    app.close(false);
  };
}


export function soundPanel(app:Studio) {
  const preview=app.secondaryPlayer();
  const sound={...app.design.sound,rest:restOf(app.design.sound)};
  const controls:[keyof Sound,string,number,number,number][] = [
    ["seconds","Duration",4,32,1],["rest","Between phrases",0,12,.25],
    ["root","Root pitch",80,330,.01],["range","Glide",0,18,1],
    ["drone","Drone",0,1,.01],["space","Room",0,1,.01],
  ];
  const formatted=(k:keyof Sound)=>{
    if (k==="seconds" || k==="rest") return sound[k]+"s";
    if (k==="root") return Math.round(sound.root)+" Hz";
    if (k==="range") return sound.range+" st";
    return pct(sound[k]);
  };
  const hide=()=>{
    if (document.hidden && preview.playing) {
      preview.pause();
      button("preview").innerHTML=icon("sound")+"Listen";
    }
  };
  app.show("Sound & pacing",`
    <h3>Phrase</h3>
    <small>Duration covers one pass. The quiet interval follows the whole phrase, including when you repeat a single selection. Set it to 0 for a continuous loop.</small>
    <div class="sound-grid">${controls.map(([k,label,min,max,step])=>fader("s-"+k,label,min,max,step)).join("")}
    <div class="row"><span id="root-name"></span><div class="inline" id="roots">
    ${[110,130.81,146.83,196,220].map(n=>`<button data-root="${n}">${noteName(n)}</button>`).join("")}
    </div></div></div>
    ${fader("live-volume","Volume",0,1,.01)}
    <small>Glide sets the pitch span in semitones. Zero keeps a fixed pitch. Room adds short reflections. Volume applies to all live listening in this tab. WAV files keep their original level.</small>
    <div class="row">
      <button id="preview" data-icon="sound">Listen</button><button class="accent" id="sound-apply">Apply</button>
    </div>
  `,"",()=>{
    document.removeEventListener("visibilitychange",hide);
    preview.dispose();
  });
  document.addEventListener("visibilitychange",hide);
  preview.onerror=message=>{
    preview.pause();
    button("preview").innerHTML=icon("sound")+"Listen";
    toast(message);
  };
  function update() {
    for (const [k] of controls) display("s-"+k,sound[k],formatted(k));
    el("root-name").textContent=noteName(sound.root);
    el("roots").querySelectorAll("button").forEach(b=>pressed(b,Math.abs(Number(b.dataset.root)-sound.root)<.01));
    const score=perform({...app.design,sound:{...sound}},[],app.model);
    preview.load(score,sound,undefined,preview.playing ? preview.moment().t*sound.seconds : 0);
  }
  for (const [k] of controls) onRange("s-"+k,v=>{sound[k]=v;update();});
  display("live-volume",preview.level);
  onRange("live-volume",value=>{preview.setVolume(value);display("live-volume",value);});
  el("roots").querySelectorAll("button").forEach(b=>b.onclick=()=>{sound.root=Number(b.dataset.root);update();});
  update();
  button("preview").onclick=async()=>{
    if (!preview.playing) {
      await preview.enable(true);
      if (!preview.audible || document.hidden) return;
      preview.start();
    } else preview.pause();
    button("preview").innerHTML=icon(preview.playing?"pause":"sound")+(preview.playing?"Pause":"Listen");
  };
  button("sound-apply").onclick=()=>{
    app.player.setVolume(preview.level);
    if (controls.some(([key])=>sound[key]!==app.design.sound[key])) app.edit(d=>d.sound=sound);
    app.close();
  };
}


export function help(app:Studio) {
  app.show("How Studio works",`
    <h3>Why this exists</h3>
    <p>This tool connects mantra, mathematics and bodily sensation in both directions. Watching the math can support interoceptive practice, and extending the Om map to other sounds lets you test in your own body where the predictions hold and where they need revision.</p>
    ${app.design.axis ? `
    <h3>Moving through Studio</h3>
    <p>Follow the ink, the moving point on the back and the pronunciation cue together. They show one instant. Area compares the shape to a full circle. Height follows the point from the base to the crown. For AUM the height rises as the shape position s falls.</p>
    <p>Select the THz reading to explore visible light. The wash follows the exact height between landmarks. Change the map to compare names at the same height. Turn off <strong>Color by height</strong> for a steady vermilion wash.</p>
    <p>Drag across the plot or select a letter to pause there. <strong>Details</strong> opens the controls for the figure, body landmarks and graphs without interrupting the pass.</p>
    <p>Open <strong>Mantras</strong> or tap the magnifying glass to browse by tradition. Search by name, spelling, script or language. Select a reading to use it. Tap the current title to edit it or open <strong>Pronunciation</strong> for syllables, cues and sources.</p>
    <p>The sliders beside Play open the letter, landscape, sound and practice controls. The menu beside Library includes comparisons, saving and exports.</p>
    <h3>One continuous movement</h3>
    <p>Letters are landmarks on a path you can follow in your mind or aloud. In AUM a tall, narrow shape opens through a circle, grows wide and disappears. Its area represents the feeling. Both ends are the same absence.</p>
    <p><strong>Area</strong> shows this instant, <strong>Frequency</strong> shows the filled oval alongside its live rotating complex phase and harmonic frequencies, <strong>Trail</strong> layers the whole pass and <strong>3D</strong> lays it out in time. The 0–1 position s controls the shape. Voice pitch in Hz is optional.</p>
    <p>AUM and OM mark the same movement with three or two letters. Choose None to take away the labels. Om, Ohm, Aum, Oṃ, ओम् and ओं all open ॐ. You can also type everyday spellings such as <em>so ham</em>, <em>om shanti</em>, <em>shreem</em> or chakra bījas (<em>lam, vam, ram, yam, ham</em>).</p>
    <p>Rising AUM is our working anchor. Range lets you try a shorter span. Compare maps places seven chakras, three Daoist dantian and four Hevajra wheels on the same drawing.</p>
    <p><strong>Spectrum</strong> beside the body shows the whole pass. Width is relative power at each height. The line follows the marker on the back. Select the curve to explore the carrier FFT.</p>
    <p><strong>Fourier</strong> under Details shows how frequencies, amplitudes and phases reconstruct the movement. For AUM, try O and M only to recover both components from two moments on their sum. Turning off phase shows what gets lost.</p>
    <button id="help-spectrum">See the rule and change the range</button>
    <h3>Body → Mantra</h3>
    <p>Place points in order along the body. Studio suggests chantable vowels, syllables and sustained hums that minimize the height gap. Feeling helps decide ties, intensity weights the fit, and you can pin any sound to hold it in place.</p>` : `
    <h3>Mantra → Body</h3>
    <p>A bright line traces the current sound. The faint lines trace the entire phrase. Each sound button holds one instant. Arrow keys move to the next or previous sound.</p>
    <p>The spectrum puts each sound on a shared scale from root to crown. Its body positions and reflection prompts are hypotheses. Earlier Studio uses different assumptions. Only you can say where you feel a sound.</p>
    <button id="help-spectrum">Explore the spectrum</button>
    <h3>Body → Mantra</h3>
    <p>The numbers are your points. The gold dot follows the suggested sound. Height, depth and feeling influence the choice. Pin a sound to keep its spelling as you move. Undo restores your previous edit.</p>
    <p><strong>Edit as a body path</strong> makes an editable variation from up to seven points in the sound path. Your original stays in Mantra → Body. <strong>Hum</strong> maps pitch to height, volume to intensity and brightness to depth.</p>
    `}
    <h3>Compare</h3>
    <p><strong>Om &amp; Amen</strong> compares two words. <strong>Match endings</strong> pauses each on its final sound. Choose <strong>Compare</strong> to compare your composition with a saved version or another map.</p>
    <h3>Graphs &amp; math</h3>
    <p>The dashed line joins your points. The colored curve follows the prediction. Δ is the average gap in percentage points at your chosen times. ${app.design.axis ? "Draw sketches a new body path directly on the graph." : "Draw a new Path or draw on Depth to keep height and timing unchanged. The ƒx button shows the equations."}</p>
    <p><a href="?view=sweep">Sweep without letters</a> · <a href="?lens=fourier">Live frequency view</a> · <a href="?view=hypothesis">The hypothesis</a> · <a href="?view=fourier">Fourier</a> · <a href="?view=maps">Compare maps</a> · <a href="?view=mu">Mu and Aum</a> · <a href="?view=mani">Two readings of Oṃ maṇi padme hūṃ</a>. These links open fresh drafts.</p>
    <p><a href="https://25abcace-lissajous-mantras.kilani-ramsey.workers.dev/" target="_blank" rel="noopener">Previous body range</a> · <a href="https://121efcad-lissajous-mantras.kilani-ramsey.workers.dev/" target="_blank" rel="noopener">Previous filled sweep</a> · <a href="https://6d351b6f-lissajous-mantras.kilani-ramsey.workers.dev/" target="_blank" rel="noopener">Previous outline release</a> · <a href="?map=spectrum">Previous Spectrum</a> · <a href="?map=legacy">Earlier Studio</a></p>
    <h3>Listening and privacy</h3>
    <p>The optional sound is a synthetic pitch guide. Saved compositions stay in this browser unless you export a backup. Only microphone features ask for recording access.</p>
    <small>Generated words may have no traditional meaning. This model cannot diagnose a condition, measure tension or guarantee relief.</small>
    <small>Color data from <a href="https://doi.org/10.25039/CIE.DS.xvudnb9b" target="_blank" rel="noopener">CIE 2019, Colour-matching functions of CIE 1931 standard colorimetric observer</a>, International Commission on Illumination (CIE), Vienna, AT. Unmodified data under <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Screen colors use interpolation, exposure adjustment and clipping.</small>
    <small>Space plays or pauses. Ctrl/Cmd + Z undoes an edit. Escape closes a panel or expanded view.</small>
  `);
  button("help-spectrum").onclick=()=>button("spectrum").click();
}
