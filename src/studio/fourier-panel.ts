import { button, download, el, heightPercent, input, pressed } from "../dom";
import { analyzeField, decode, encode, fitTurningPair, pairSamples, recoverEllipse, rmsError, type Complex } from "../math/fourier";
import { canReadOm, omMarks } from "./readings";
import { source } from "./map-panel";
import { inkReady, paintArea } from "./ink";
import { bodyAt } from "../math/ellipse";
import type { Studio } from "./studio";
import { display, fader, icon } from "./ui";

const magnitude=({re,im}:Complex)=>Math.hypot(re,im);
const value=(n:number)=>Math.abs(n)<1e-12 ? "0" : Number(n.toPrecision(5)).toString();
const degrees=(a:number)=>Math.round(a*1800/Math.PI)/10;
const path=(points:Complex[],position:boolean,scale:number)=>{
  let pen=false;
  return [...points,points[0]].map((point,i)=>{
    const y=position ? decode(point).v : magnitude(point)/scale;
    if(y===null) {pen=false;return "";}
    const command=(pen?"L":"M")+(i*400/points.length).toFixed(3)+" "+(104-100*y).toFixed(3);
    pen=true;
    return command;
  }).join("");
};

export function fourierPanel(app:Studio) {
  if(!app.design.axis) return;
  const data=analyzeField(t=>app.score.pose(t).ellipse!);
  const n=data.samples.length;
  const terms=Math.max(1,data.significant);
  const pair=terms===2 && Math.hypot(data.spectrum[0].re-.5,data.spectrum[0].im)<1e-12 &&
    Math.hypot(data.spectrum[1].re+.5,data.spectrum[1].im)<1e-12;
  const rows=data.ranked.slice(0,terms);
  const marks=pair && canReadOm(app.score) ? omMarks(app.score) : undefined;
  const measure=(t:number)=>({t,z:encode(app.score.pose(t).ellipse!)});
  const fit=marks && fitTurningPair(measure(marks[0].t),measure(marks[1].t));
  let short=!!fit && app.omLabels;
  app.show("Fourier reconstruction",`
    ${marks ? `<p>Can two moments recover the whole sweep? Assume a fixed term and one turn per pass, then use just the shapes at O and M to find both coefficients.</p>
      <div class="group" id="ft-source" aria-label="Reconstruction source">
        <button id="ft-all">All ${n} samples</button><button id="ft-om">O and M only</button>
      </div>
      <small id="ft-method"></small>` :
      "<p>Can a set of frequencies recreate this motion without the letters? The graph compares the original path with the inverse transform.</p>"}
    <div class="row">
      <div class="group light-group"><button id="ft-area">Area</button><button id="ft-position">Position s</button></div>
      <div class="ft-key"><span>Original</span><span>Inverse</span></div>
    </div>
    <div class="ft-preview">
      <div class="ft-plot">
        <div class="ft-curves"><svg viewBox="0 0 400 108" preserveAspectRatio="none" role="img" aria-label="Original and reconstructed values over one traversal">
          <path class="ft-grid" d="M0 4H400M0 54H400M0 104H400"/>
          <path id="ft-reference"/><path id="ft-restored"/>
          <path id="ft-cursor" d="M0 0V108"/>
        </svg>
        ${marks ? `<div id="ft-marks" aria-hidden="true"><i>O</i><i>M</i></div>` : ""}
        </div>
        <div class="ft-axis"><span>0</span><span>Time through one pass</span><span>1</span></div>
      </div>
      <div class="ft-shape">
        <canvas width="272" height="272" id="ft-image" aria-label="Shape recovered from the inverse transform"></canvas>
        <span id="ft-warning" hidden>Outside model</span>
      </div>
    </div>
    <div class="ft-now"><label for="ft-time">Time <b id="ft-t"></b></label><span>Area <b id="ft-a"></b></span><span>s <b id="ft-s"></b></span></div>
    <input type="range" id="ft-time" aria-label="Inspect reconstruction" min="0" max="${n}" step="1">
    ${fader("ft-keep","Components",1,terms,1)}
    <div class="row">
      <label class="ft-phase"><input id="ft-phase" type="checkbox" checked> Keep phase</label>
      <small>RMS error <b id="ft-error"></b></small>
    </div>
    <p id="ft-verdict" role="status"></p>
    ${pair ? `<div class="ft-pair"><b>Two components make the full sweep</b>
      <p>The first stays fixed. The second turns once, starting opposite it. They cancel at both ends and align halfway through.</p>
      <code>z(t) = ½ − ½ exp(2πit)</code></div>` : ""}
    ${marks ? `<details><summary>Are the components O and M? ${icon("down")}</summary>
      <p>Both terms are present at every instant. O and M name two moments on their sum. In Sanskrit, A and U can combine to give O. Here O marks the place where this path crosses the vowel’s modeled shape. ${source("sandhi")}</p>
      <p>At each mark take the time, area and angle of the shape. With q(t) = exp(2πit), solve two complex equations.</p>
      <pre>C₁ = (zM − zO) / (qM − qO)
C₀ = zO − C₁ qO
z(t) = C₀ + C₁ q(t)</pre>
      <p>O at t = ${marks[0].t.toFixed(3)} and M at t = ${marks[1].t.toFixed(3)} give C₀ = ½ and C₁ = −½. Any two distinct phases work in this two-frequency model. The letters alone cannot tell us which frequencies to assume.</p>
    </details>` : ""}
    <details ${terms<=3?"open":""}><summary>Frequency points · ${terms} ${icon("down")}</summary>
      <div class="results-scroll"><table>
        <thead><tr><th>Turns / pass</th><th>Bin k/N</th><th>Amplitude</th><th>Phase</th></tr></thead>
        <tbody>${rows.map(p=>`<tr><th>${p.frequency}</th><td>${value(p.normalized)}</td><td>${value(p.amplitude)}</td><td>${degrees(p.phase)}°</td></tr>`).join("")}</tbody>
      </table></div>
      <small>Original components above 10⁻¹² in amplitude, strongest first. The inverse uses the highlighted rows.</small>
      <button id="ft-csv">${icon("download")} All ${n} coefficients · CSV</button>
    </details>
    <details><summary>Which frequency? ${icon("down")}</summary>
      <p>One pass takes t from 0 to 1. Its position s also runs on a 0–1 scale. You can imagine the movement silently. Voice pitch in Hz is optional.</p>
      <p>We encode the feeling’s proposed visual map as a complex number. Its length gives the filled area and its angle tells tall from wide. At zero area, the angle is undefined.</p>
      <pre>z = area × exp(iπ(½ − s))
area = |z|   ·   s = ½ − arg(z)/π</pre>
      <p>The Fourier transform samples z at ${n} evenly spaced times. Each component has a frequency, amplitude and phase. The normalized bin k/N is a frequency in cycles per sample, separate from position s. The upper bins encode negative turns per pass.</p>
      <p>RMS is the root mean square difference between original and inverse complex samples. A small error verifies the reconstruction of this model. Only you can compare it with what you experience.</p>
    </details>
  `,"shape-panel ft-panel");
  const ctx=el<HTMLCanvasElement>("ft-image").getContext("2d")!;
  const table=el("panel-body").querySelectorAll("tbody tr");
  let position=false;
  let restored:Complex[]=[];
  const now=()=>{
    const j=Number(input("ft-time").value);
    // The last point is a repeat of sample zero on the periodic grid.
    const z=restored[j%n],result=recoverEllipse(z);
    const area=result.kind==="empty" ? 0 : magnitude(z);
    const s=result.kind==="filled" ? result.shape.v : null;
    const time=(j/n).toFixed(3);
    el("ft-cursor").setAttribute("transform",`translate(${400*j/n} 0)`);
    input("ft-time").style.setProperty("--value",heightPercent(j/n));
    input("ft-time").setAttribute("aria-valuetext",time);
    el("ft-t").textContent=time;
    el("ft-s").textContent=s===null ? "—" : s.toFixed(3);
    el("ft-a").textContent=heightPercent(area);
    el("ft-warning").hidden=result.kind!=="outside";
    if(result.kind==="filled") paintArea(ctx,272,272,result.shape,bodyAt(result.shape.v,app.design.axis!),app.view.fixedInk);
    else ctx.clearRect(0,0,272,272);
  };
  const graph=()=>{
    pressed(button("ft-area"),!position);
    pressed(button("ft-position"),position);
    const scale=Math.max(1,...restored.map(magnitude));
    el("ft-reference").setAttribute("d",path(data.samples,position,scale));
    el("ft-restored").setAttribute("d",path(restored,position,scale));
    if(marks) {
      const overlay=el("ft-marks");
      overlay.hidden=!short;
      marks.forEach((mark,i)=>{
        // M is between DFT samples. Locate both observations on the
        // continuous original, even when the inverse has been altered.
        const point=overlay.children[i] as HTMLElement;
        const shape=app.score.pose(mark.t).ellipse!;
        const y=position ? shape.v : shape.area/scale;
        point.style.left=100*mark.t+"%";
        point.style.top=100*(104-100*y)/108+"%";
      });
    }
    now();
  };
  const recalculate=()=>{
    const count=Number(input("ft-keep").value);
    const phase=input("ft-phase").checked;
    restored=short && fit ? pairSamples(fit,n,count,phase) : data.reconstruct(count,phase).restored;
    const rms=rmsError(data.samples,restored);
    if(marks) {
      pressed(button("ft-all"),!short);
      pressed(button("ft-om"),short);
      el("ft-method").textContent=short ?
        "Only O at "+heightPercent(marks[0].t)+" and M at "+heightPercent(marks[1].t)+" of the pass supply the fitted values. We check all "+n+" samples." :
        "The Fourier transform uses all "+n+" samples to find the components.";
    }
    display("ft-keep",count,count+" / "+terms);
    table.forEach((node,i)=>node.classList.toggle("used",short ? rows[i].index<count : i<count));
    el("ft-error").textContent=rms<1e-12 ? "< 10⁻¹²" : rms.toPrecision(3);
    const outside=restored.some(z=>recoverEllipse(z).kind==="outside");
    el("ft-verdict").textContent=rms<1e-12 ? `${short ? "The two-mark fit" : "The inverse"} matches all ${n} samples within rounding precision.` :
      (phase ? "Leaving out components changes the motion." : "Setting all phases to zero changes the motion.")+
      (outside ? " Some values fall outside the allowed shapes." : "");
    graph();
  };
  input("ft-keep").value=String(terms);
  input("ft-keep").disabled=terms===1;
  input("ft-keep").oninput=input("ft-phase").onchange=recalculate;
  if(marks) {
    button("ft-all").onclick=()=>{short=false;recalculate();};
    button("ft-om").onclick=()=>{short=true;recalculate();};
  }
  input("ft-time").value=String(n/2);
  input("ft-time").oninput=now;
  button("ft-area").onclick=()=>{position=false;graph();};
  button("ft-position").onclick=()=>{position=true;graph();};
  button("ft-csv").onclick=()=>{
    const csv=["k,bin_normalized,turns_per_pass,real,imaginary,amplitude,phase_radians",...data.ranked.slice().sort((a,b)=>a.index-b.index).map(p=>
      [p.index,p.normalized,p.frequency,data.spectrum[p.index].re,data.spectrum[p.index].im,p.amplitude,p.phase].join(","))];
    download(new Blob([csv.join("\r\n")+"\r\n"],{type:"text/csv"}),"fourier-coefficients.csv");
  };
  recalculate();
  void inkReady.then(()=>{if(ctx.canvas.isConnected) now();});
}
