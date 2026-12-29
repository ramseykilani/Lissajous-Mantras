import { button, el, input, pressed, heightPercent } from "../dom";
import { bodyAt, chantingAxis, ellipseAt, fullAxis, moveLimit, shapeName, verticality } from "../math/ellipse";
import { getTarget } from "../phonetics/registry";
import { pin } from "./arrange";
import { fitAxisSeed } from "./axis-fit";
import { solve } from "./inverse";
import { lightAt } from "./light";
import { source } from "./map-panel";
import { readSeed } from "./sounds";
import { readChant } from "./score";
import type { Studio } from "./studio";
import { display, esc, fader, icon } from "./ui";

export const percent=heightPercent;

function silhouette(v:number,height:number,fixedInk=false) {
  const {ax,ay,area}=ellipseAt(v);
  return `<svg viewBox="-25 -25 50 50" role="img" aria-label="${shapeName(v)}">
    ${area ? `<ellipse fill="${fixedInk ? "var(--red)" : lightAt(height).color}" rx="${22*ax}" ry="${22*ay}"/>` : ""}
  </svg>`;
}

function diagram() {
  const shapes=Array.from({length:15},(_,i)=>{
    const t=(i+1)/16;
    const {ax,ay}=ellipseAt(1-t);
    return `<ellipse data-v="${1-t}" cx="${t*512}" cy="42" rx="${15*ax}" ry="${15*ay}"/>`;
  });
  return `<svg class="flow-diagram" viewBox="0 0 512 84" role="img" aria-label="One continuous sweep from zero area through a circle and back to zero area">
    <g fill="var(--red)">${shapes.join("")}</g>
  </svg>`;
}

export function hypothesis(app:Studio) {
  const shape=app.design.axis!;
  const frame=app.score.pose(app.player.moment().t);
  const landmarks=["a","u","ma"].map(id=>verticality(getTarget(id)));
  app.show("What we’re testing",`
    <p>This instrument works two ways as a non-dual practice aid: if the map holds, watching the math can guide interoceptive practice; and extending the Om map to other sounds lets you practice them in your body and see where the map matches or breaks down.</p>
    <div>${diagram()}
      <div class="flow-positions">${["A","U","M"].map(label=>`<span><b>${label}</b><span></span></span>`).join("")}</div>
    </div>
    <p>Rising AUM is the settled basis: the shape opens from tall to round to wide as s falls from 1 to 0, while the predicted height rises from the lower end of the range to the upper end.</p>
    <h3>Body range</h3>
    <div class="range-presets"><button id="full-range">Full range</button><button id="chant-range">Belly to head</button></div>
    <small>0% is the pelvic floor and 100% is the crown. The limits stay at least five percentage points apart.</small>
    ${fader("vertical-limit","Lower end",0,1,.001)}
    ${fader("horizontal-limit","Upper end",0,1,.001)}
    <p id="axis-change"></p>
    <button id="apply-range" class="accent">Use this range</button>
    <details><summary>Why rising AUM is the basis ${icon("down")}</summary>
      <p>In one reading of the ${source("ascent")}, the breath rises to the heart and Om is carried higher. The verse describes a continuous Om. It gives no separate heights for A, U and M.</p>
      <p>One way of teaching A, U and M asks you to notice the abdomen, then the chest, then the throat and head. The optional shorter range of 16–92% approximates those regions on this drawing. The percentages and constant speed are our choices. ${source("chant")} · ${source("chant2")}</p>
      <p>The ${source("om")} connects A, U and M to waking, dreaming and deep sleep. Together with direct interoceptive practice, rising AUM provides the fixed anchor for extrapolating every other sound.</p>
      <p>At zero area the cursor disappears. In the seven-chakra view Root is exactly 0% and Crown exactly 100%. The older view used the centers of seven equal bins, so the cursor could pass the outer dots.</p>
      <button id="maps-from-range">Compare three body maps ${icon("right")}</button>
    </details>
    <details><summary>What does “frequency” mean here? ${icon("down")}</summary>
      <p>A written syllable, a voice and this mathematical map all point toward the same inner experience. None captures it completely. We want a precise map whose predictions you can test directly in practice.</p>
      <p>The shared coordinate s runs from 0 to 1. It has no physical units. Voice pitch in Hz describes one way to express the experience. You can explore the same path without making any sound.</p>
      <p>The wash gives each body height a frequency of visible light. Deep red at the base rises to violet at the crown. Select the THz reading to see what color each landmark gets.</p>
      <p>The live Frequency view and Fourier panel break the modeled motion into rotating complex components and reconstruct it from their frequencies, amplitudes and phases.</p>
      <button id="inverse-from-map">Inspect the Fourier reconstruction ${icon("right")}</button>
    </details>
    <details><summary>How the map works ${icon("down")}</summary>
      <p>One complete pass takes time t from 0 to 1. Standalone AUM runs at constant angular speed. The aspect gives the position. The area gives the intensity.</p>
      <pre>s = 1 − t
width radius  = cos(πs/2)
height radius = sin(πs/2)
relative area = sin(πs)
body = V + (H − V) cos²(πs/2)</pre>
      <p>Both ends have zero area. Nothing is visible there and no body point is asserted. V and H set the body range as the shape approaches those limits.</p>
      <p>For other sounds, Studio starts with the chosen pronunciation. Each sound uses a Sanskrit base gesture. Its place of articulation L runs from throat (0) to lips (1). N is 1 for a nasal and 0 otherwise. Their average gives a starting height.</p>
      <pre>h = (L + N)/2 − (R − R₀)/8
h = clamp(h, 0.025, 0.975)
s = (2/π) arccos(√h)</pre>
      <p>R₀ is the base rounding. R is the chosen rounding, from 0 for relaxed lips to 1 for rounded lips. We try ½ for Japanese lip compression. Closing the lips for m requires no rounding.</p>
      <p>For example, try the two readings of Maṇi. In Sanskrit, the vowel of <i>pad</i> returns to a. In Tibetan, <i>pe</i> goes to e. On the full range these vowels reach ${percent(bodyAt(verticality(getTarget("a")),fullAxis))} and ${percent(bodyAt(verticality(getTarget("e")),fullAxis))}. The pronunciation guide lists each sound and its predicted height.</p>
      <p>Long vowels and closing hums take more time than brief stops. The pace stays continuous between words. Openness and nasality also affect the size of the oval.</p>
      <small>Now · ${frame.ellipse!.area ? `${shapeName(frame.ellipse!.v)} · s = ${frame.ellipse!.v.toFixed(4)} · area ${percent(frame.ellipse!.area)}` : "No area"}</small>
    </details>
    <details><summary>Om, Aum and the original observation ${icon("down")}</summary>
      <p>The ${source("om")} discusses Om in three parts. The continuous movement from tall to round to wide comes from a personal meditation.</p>
      <p>A and U can combine into O in Sanskrit. The OM button uses two landmarks on the same path. It leaves the guide unchanged. Om, Ohm, Aum, Oṃ, ओम् and ओं all open ॐ. ${source("sandhi")}</p>
    </details>
  `,"shape-panel");
  let next={...shape};
  const rows=el("panel-body").querySelectorAll<HTMLElement>(".flow-positions span>span");
  const shapes=el("panel-body").querySelectorAll<SVGEllipseElement>(".flow-diagram ellipse");
  const update=()=>{
    if(!app.view.fixedInk) shapes.forEach(oval=>{
      oval.setAttribute("fill",lightAt(bodyAt(Number(oval.dataset.v),next)).color);
    });
    display("vertical-limit",next.vertical,percent(next.vertical));
    display("horizontal-limit",next.horizontal,percent(next.horizontal));
    rows.forEach((node,i)=>node.textContent=percent(bodyAt(landmarks[i],next)));
    pressed(button("chant-range"),next.vertical===chantingAxis.vertical && next.horizontal===chantingAxis.horizontal);
    pressed(button("full-range"),next.vertical===0 && next.horizontal===1);
    el("axis-change").textContent=`The sweep spans ${percent(next.horizontal-next.vertical)} of the body axis. U is at ${percent(bodyAt(.5,next))}.`;
  };
  input("vertical-limit").oninput=()=>{next=moveLimit(next,"vertical",Number(input("vertical-limit").value));update();};
  input("horizontal-limit").oninput=()=>{next=moveLimit(next,"horizontal",Number(input("horizontal-limit").value));update();};
  button("chant-range").onclick=()=>{next={...chantingAxis};update();};
  button("full-range").onclick=()=>{next={...fullAxis};update();};
  button("maps-from-range").onclick=()=>button("compare-maps").click();
  button("apply-range").onclick=()=>{app.edit(d=>d.axis=next);app.close();};
  button("inverse-from-map").onclick=()=>button("fourier").click();
  update();
}

export function chooseSound(app:Studio) {
  const {stops,tuning,axis}=app.design;
  const target=app.knot, index=app.selected;
  const choices=solve(stops.map((p,i)=>i===index ? {...p,pin:undefined} : p),tuning,app.model).options[index];
  const active=app.step.syllable;
  const outside=axis && (target.y<Math.min(axis.vertical,axis.horizontal) || target.y>Math.max(axis.vertical,axis.horizontal));
  app.show("Sounds for this position",`
    <div class="row"><h3>Point ${index+1} · ${app.location(target.y)}</h3><span class="tag">Target ${percent(target.y)}</span></div>
    <p>The smallest height gap wins. All suggestions are chantable vowels, syllables or sustained hums. The feeling helps choose among ties.</p>
    ${outside ? `<div class="callout"><p>This point is outside the current body range. The list shows the closest available sounds.</p><button id="widen-range">Adjust body range ${icon("right")}</button></div>` : ""}
    ${target.pin ? `<button class="full" id="free-pin">Unpin ${esc(active.iast)}</button>` : ""}
    <div class="list shape-choices">${choices.map(({sound,estimate})=>{
      const v=verticality(sound.gestures[sound.peak]);
      const gap=Math.abs(estimate.y-target.y);
      return `<button data-word="${esc(sound.word)}">
        ${silhouette(v,estimate.y,app.view.fixedInk)}<span><strong>${esc(sound.iast)} · ${esc(sound.word)}</strong>
        <small>${shapeName(v)} · ${percent(estimate.y)} up</small></span>
        <small>${gap<1e-10 ? "Exact" : (100*gap).toFixed(1)+" pt"}</small></button>`;
    }).join("")}</div>
    <form id="pin-form" class="inline"><input type="text" class="fill" aria-label="Your own sound" placeholder="Try a syllable" id="pin-text" maxlength="80" required><button>Pin</button></form>
    <small id="choice-note">For a syllable the target falls on its vowel (or hum for a pure nasal).</small>
  `);
  if (target.pin) button("free-pin").onclick=()=>{pin(app);app.close();};
  if(outside) button("widen-range").onclick=()=>hypothesis(app);
  el("panel-body").querySelectorAll<HTMLButtonElement>("[data-word]").forEach(b=>{
    pressed(b,b.dataset.word===active.word);
    b.onclick=()=>{pin(app,b.dataset.word);app.close();};
  });
  el("pin-form").onsubmit=e=>{
    e.preventDefault();
    const seed=readSeed(readChant(input("pin-text").value),false,axis);
    if (!seed) {el("choice-note").textContent="Choose a sound above or enter a syllable with one vowel.";return;}
    if(seed.word!==target.pin) pin(app,seed.word);
    app.close();
  };
}

export function fitShape(app:Studio, selected=0) {
  const {stops,axis}=app.design;
  if(stops.length===1) return chooseSound(app);
  const {ties,tested}=fitAxisSeed(stops,axis!);
  const winner=ties[selected];
  app.show("Closest sound sequence",`
    <div class="row"><h3>${tested.toLocaleString("en")} options</h3>
      <span class="tag">${ties.length} best fit${ties.length===1 ? "" : "s"}</span></div>
    <div class="word"><span lang="sa">${esc(winner.word)}</span><em>${esc(winner.name)}</em></div>
    <div class="landmarks">${winner.parts.map((p,i)=>`<div>${silhouette(p.v,bodyAt(p.v,axis!),app.view.fixedInk)}<strong>${esc(p.iast)}</strong>
      <small>${percent(stops[i].y)} → ${percent(bodyAt(p.v,axis!))}</small></div>`).join("")}</div>
    <p>${winner.gap<1e-10 ? "All target positions match." : `The weighted gap is ${(100*winner.gap).toFixed(1)} percentage points.`}
      These are predicted positions, in the order you chose. Practice the sequence in your body to see whether it matches.</p>
    <div class="row"><button class="accent" id="use-fit">Try this sequence ${icon("right")}</button></div>
    ${ties.length>1 ? `<details><summary>Equally close choices ${icon("down")}</summary>
    <div class="list">${ties.map((p,i)=>i===selected ? "" : `<button data-fit="${i}">${esc(p.name)} · ${esc(p.word)}</button>`).join("")}</div></details>` : ""}
    <small>Brackets mark IPA refinements of the Sanskrit inventory. One or two vowels can follow the opening gesture. Three-part sequences end in a nasal. The fit minimizes squared height gaps weighted by intensity squared. Vowels, nasal endings and simpler spellings break ties. It uses positions only. Your timing, pins and body draft stay in the editor.</small>
  `);
  function use(i:number) {
    app.edit(d=>{d.source="text";d.text=ties[i].word;},true,0);
    app.seek(app.score.parsed.timed[1].t);
    app.close(false);
  }
  button("use-fit").onclick=()=>use(selected);
  el("panel-body").querySelectorAll<HTMLButtonElement>("[data-fit]").forEach(b=>b.onclick=()=>fitShape(app,Number(b.dataset.fit)));
}
