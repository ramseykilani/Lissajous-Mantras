import { el, heightPercent, input, pressed } from "../dom";
import { centersOf, isCenterMap, maps, mapTitles } from "./centers";
import { applyGrain, inkReady } from "./ink";
import { lightAt, lightLabel } from "./light";
import type { Studio } from "./studio";
import { icon } from "./ui";

/** This independent ruler can visit both silent limits. It never seeks,
 * changes the body range or updates the selected guide in the player. */
export function lightPanel(app:Studio,initial?:number) {
  app.show("Visible light",`
    <div class="light-sample">
      <canvas id="ink-sample" width="164" height="132" aria-hidden="true"></canvas>
      <div><small>Height</small><span id="light-height"></span></div>
      <div><small>Frequency</small><span id="light-thz"></span></div>
      <div><small>Wavelength</small><span id="light-nm"></span></div>
    </div>
    <div>
      <div class="light-ruler">
        <canvas id="light-ramp" width="960" height="68" aria-hidden="true"></canvas>
        <input id="light-position" type="range" min="0" max="1" step=".001" aria-label="Sample a height on the visible spectrum">
      </div>
      <div class="light-ends">
        <span>0 · Root<br>${lightAt(0).thz.toFixed(1)} THz</span>
        <span>Crown · 1<br>${lightAt(1).thz.toFixed(1)} THz</span>
      </div>
    </div>
    <p>Drag along the spectrum or choose a landmark. Each height has one color, whichever guide you use.</p>
    <div id="light-list">
      <div class="light-columns">
        <select id="light-map" aria-label="Landmarks to sample">
          ${maps.map(m=>`<option value="${m}">${mapTitles[m]}</option>`).join("")}
        </select>
        <span>Height</span><span>THz</span><span>nm</span>
      </div>
      <div id="light-rows"></div>
    </div>
    <details><summary>How height becomes color ${icon("down")}</summary>
      <p>Height <i>h</i> runs from 0 at the base to 1 at the crown. Every step of 0.01 adds about 4.05 THz. The edges of human vision vary. Here we use deep red at 780 nm and violet at 380 nm.</p>
      <p>For frequency <i>f</i> in terahertz and wavelength <i>λ</i> in nanometers, the speed of light <i>c</i> is 299,792.458 nm · THz.</p>
      <div class="light-equation"><span>f = c × ((1 − h) / 780 + h / 380)</span><span>λ = c / f</span></div>
      <p>The screen approximates spectral hues using CIE color data. Two landmarks can share a color family. Root and Sacral both land in red on this scale.</p>
      <p>The full AUM uses <i>h</i> = 1 − <i>s</i>. A tall oval has a high shape position <i>s</i> and starts low on the body. As it widens, <i>s</i> falls and the point rises. The wash follows that height, independently of voice pitch and Fourier frequency.</p>
    </details>
  `,"light-panel");

  // Opening the dialog pauses playback. Sample after that pause so the
  // ruler and the drawing behind it refer to precisely the same frame.
  const moment=app.player.moment();
  const pose=app.score.pose(moment.t);
  let height=initial ?? (moment.segment==="sound" && pose.ellipse?.area ? pose.focus : .5);
  const slider=input("light-position"), guide=el<HTMLSelectElement>("light-map");
  const rows=el("light-rows");
  const sample=el<HTMLCanvasElement>("ink-sample").getContext("2d")!;
  const ramp=el<HTMLCanvasElement>("light-ramp").getContext("2d")!;
  const coat=(ctx:CanvasRenderingContext2D,y:number)=>{
    ctx.fillStyle=lightAt(y).color;
    ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
    applyGrain(ctx);
  };
  const draw=()=>{
    const light=lightAt(height);
    slider.value=String(height);
    slider.setAttribute("aria-valuetext",heightPercent(height)+" · "+lightLabel(light,1));
    el("light-height").textContent=height.toFixed(3);
    el("light-thz").textContent=light.thz.toFixed(1)+" THz";
    el("light-nm").textContent=light.nm.toFixed(1)+" nm";
    coat(sample,height);
    for(const row of rows.querySelectorAll("button")) {
      pressed(row,Math.abs(Number(row.dataset.height)-height)<1e-9);
    }
  };
  const showRows=()=>{
    const key=guide.value;
    if(!isCenterMap(key)) return;
    rows.replaceChildren(...[...centersOf(key)].reverse().map(({name,y})=>{
      const light=lightAt(y);
      const row=document.createElement("button");
      row.className="light-columns";
      row.dataset.height=String(y);
      const place=name===heightPercent(y) ? name : name+" · "+heightPercent(y);
      row.setAttribute("aria-label",place+" · "+lightLabel(light,1));
      row.innerHTML=`<span><canvas width="96" height="48" aria-hidden="true"></canvas>${name}</span>
        <span>${y.toFixed(3)}</span><span>${light.thz.toFixed(1)}</span><span>${light.nm.toFixed(1)}</span>`;
      row.onclick=()=>{height=y;draw();};
      coat(row.querySelector("canvas")!.getContext("2d")!,y);
      return row;
    }));
    draw();
  };
  slider.oninput=()=>{height=Number(slider.value);draw();};
  guide.value=app.centers;
  guide.onchange=showRows;
  showRows();
  void inkReady.then(()=>{
    if(!ramp.canvas.isConnected) return;
    for(let x=0;x<ramp.canvas.width;x++) {
      ramp.fillStyle=lightAt(x/(ramp.canvas.width-1)).color;
      ramp.fillRect(x,0,1,ramp.canvas.height);
    }
    applyGrain(ramp);
    // A direct link can open this dialog before the local texture decodes.
    for(const row of rows.querySelectorAll("button")) {
      coat(row.querySelector("canvas")!.getContext("2d")!,Number(row.dataset.height));
    }
    draw();
  });
}
