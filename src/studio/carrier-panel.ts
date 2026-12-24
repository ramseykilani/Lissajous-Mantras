import { button, el, heightPercent, input, pressed } from "../dom";
import { carrierOf, CarrierView, peakLabel } from "./carrier-view";
import { centersOf, nameAt } from "./centers";
import { fourierPanel } from "./fourier-panel";
import { lightAt } from "./light";
import type { Studio } from "./studio";
import { icon } from "./ui";

/** Read the actual FFT bins without seeking, changing the selected body
 * guide or altering the separate reconstruction of the shape over time. */
export function carrierPanel(app:Studio) {
  if (!app.score.parsed.axis) return;
  const spec=carrierOf(app.score);
  const map=app.centers;
  const last=spec.power.length-1;
  const peak=spec.peaks[0];
  let view:CarrierView;
  app.show("Body spectrum",`
    <p>The width of the curve shows how much power the model assigns to each height over a full pass.</p>
    <div class="carrier-inspect">
      <div class="carrier-scale">
        ${centersOf(map).map(({y,name})=>`<span style="bottom:${y*100}%">${name}</span>`).join("")}
      </div>
      <div class="carrier-plot" id="carrier-detail">
        <canvas aria-hidden="true"></canvas>
        <input type="range" id="carrier-bin" min="0" max="${last}" step="1"
          aria-label="Inspect spectrum by body height" aria-orientation="vertical">
      </div>
      <div class="carrier-values">
        <div><small>Height sample</small><strong id="carrier-height"></strong></div>
        <div><small>Relative power</small><strong id="carrier-power"></strong></div>
      </div>
    </div>
    <div class="carrier-jumps">
      <button id="carrier-peak" ${peak ? "" : "disabled"}>Strongest peak</button>
      <button id="carrier-now">Current height</button>
    </div>
    <small>${peakLabel(spec,map)}. Drag up or down to inspect the nearest sample.</small>
    ${spec.peaks.length>1 ? `<details id="carrier-peaks"><summary>Peak heights ${icon("down")}</summary>
      <small class="power-row"><span>${map==="continuous" ? "Peak" : "Nearest guide"}</span><span>Height</span><span>Power</span></small>
      ${spec.peaks.map((p,i)=>`<button class="power-row" data-bin="${Math.round(p.h*last)}">
        <span>${map==="continuous" ? i+1 : nameAt(map,p.h)}</span><span>${heightPercent(p.h)}</span><span>${heightPercent(p.strength)}</span>
      </button>`).join("")}
    </details>` : ""}
    <details><summary>How the carrier FFT works ${icon("down")}</summary>
      <p>Studio assigns each height a frequency from 32 to 288 cycles per pass. The oval’s area sets the wave’s power. This carrier is a mathematical guide independent of voice pitch.</p>
      <p>A fast Fourier transform (FFT) separates 1,024 samples into frequencies. The chart shows 257 heights, scaled to the strongest bin at 100%. A reading of 50% means half the peak power.</p>
      <p>When the path lingers or turns, nearby moments can reinforce one another. This is the stationary-phase effect. Interference can also create several local peaks across one broad crest.</p>
      <p>To see how a different transform reconstructs the moving oval from its turns per pass, open Fourier reconstruction.</p>
      <button id="carrier-trajectory" class="plain">Fourier reconstruction ${icon("right")}</button>
    </details>`,"carrier-panel",()=>view.dispose());

  const plot=el("carrier-detail");
  view=new CarrierView(plot);
  view.update(app.score,map,app.view.fixedInk);
  const slider=input("carrier-bin");
  const rows=document.querySelectorAll<HTMLButtonElement>("#carrier-peaks button");
  const moment=app.player.moment();
  const pose=app.score.pose(moment.t);
  const current=moment.segment==="sound" && pose.ellipse?.area ? pose.focus : undefined;
  const select=(h:number)=>{
    const i=Math.round(h*last);
    const height=spec.heights[i],power=spec.power[i];
    const position=heightPercent(height);
    const value=power>0 && power<.001 ? "<0.1%" : heightPercent(power);
    const place=map==="continuous" ? "" : ", near "+nameAt(map,height);
    slider.value=String(i);
    slider.setAttribute("aria-valuetext",position+" height"+place+", "+value+" relative power");
    el("carrier-height").textContent=position;
    el("carrier-power").textContent=value;
    rows.forEach(row=>pressed(row,Number(row.dataset.bin)===i));
    if (!app.view.fixedInk) plot.style.setProperty("--live-ink",lightAt(height).color);
    view.place(height);
  };
  slider.oninput=()=>select(Number(slider.value)/last);
  rows.forEach(row=>row.onclick=()=>select(Number(row.dataset.bin)/last));
  button("carrier-peak").onclick=()=>{if(peak) select(peak.h);};
  button("carrier-now").hidden=current===undefined;
  button("carrier-now").onclick=()=>{if(current!==undefined) select(current);};
  button("carrier-trajectory").onclick=()=>fourierPanel(app);
  select(current ?? peak?.h ?? .5);
}
