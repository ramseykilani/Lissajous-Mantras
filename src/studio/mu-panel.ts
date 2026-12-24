import { button, el, heightPercent, pressed } from "../dom";
import { inkReady, paintArea } from "./ink";
import { comparisonClock, source, transport } from "./map-panel";
import { mu as compressed, roundedMu, unroundedMu } from "../phonetics/recitations";
import { perform } from "./score";
import type { Studio } from "./studio";
import { icon } from "./ui";

/** The comparison uses the actual World preset and the user's current
 * body projection. Reverse time only on the reference, never the body. */
export function muPaths(design:Studio["design"],label=compressed.label) {
  const read=(text:string)=>perform({...design,source:"text",text});
  const aum=read("ॐ"),mu=read(label);
  const [,a,,m]=aum.parsed.timed, [,start,end]=mu.parsed.timed;
  const part=(from:number,to:number,t:number)=>from+(to-from)*t;
  const height=(t:number)=>aum.pose(t).ellipse!.v;
  const endpoint=mu.pose(end.t);
  // Solve s_AUM(t) = 1 − t at the actual vowel, including its lip gesture.
  const match=1-endpoint.ellipse!.v;
  const fraction=(height(match)-height(m.t))/(height(a.t)-height(m.t));
  return {aum,mu,fraction,endpoint,
    at(t:number,segment:boolean) {
      const muPose=mu.pose(segment ? part(start.t,end.t,t) : t);
      const backward=segment ? 1-muPose.ellipse!.v : 1-t;
      const forward=segment ? match+m.t-backward : t;
      return [aum.pose(forward),muPose,aum.pose(backward)];
    }};
}

export function compareMu(app:Studio) {
  if(!app.design.axis) return;
  const options=[compressed,unroundedMu,roundedMu];
  const names=["Compressed","Unrounded","Rounded"];
  let current=options.find(r=>r.label===app.score.parsed.label) ?? compressed;
  let paths=muPaths(app.design,current.label);
  let segment=false,body=app.heightPlot,time=.5;
  const captions=["Aum","Mu","Reverse"];
  const colors=["var(--cinnabar)","var(--mu-brown,#564236)","var(--mu-reverse,#725b85)"];
  const ctx:CanvasRenderingContext2D[]=[];
  const draw=(t:number,resting:boolean)=>{
    time=t;
    const poses=paths.at(t,segment);
    el("mu-cursor").setAttribute("transform","translate("+(t*500)+" 0)");
    poses.forEach((p,i)=>{
      if(resting) ctx[i].clearRect(0,0,256,256);
      else paintArea(ctx[i],256,256,p.ellipse!,p.focus,app.view.fixedInk);
      el("mu-value-"+i).textContent=resting ? "Rest" : !p.ellipse!.area ? "No area" :
        body ? heightPercent(p.focus)+" up" : "s = "+p.ellipse!.v.toFixed(3);
    });
  };
  const clock=comparisonClock(app.design.sound,draw);
  app.show("Does Mu reverse Aum?",`
    <p>Begin with m. Keep the tongue high and change only the lips. Compare the Japanese readings of 無 with rounded Sanskrit मु.</p>
    <div class="lip-choices" role="group" aria-label="Lip gesture">${options.map((r,i)=>
      `<button id="lip-${i}"><span>[${r.parts[0].ipa}]</span>${names[i]}</button>`).join("")}</div>
    <p id="mu-prediction" aria-live="polite"></p>
    <div class="group light-group mu-switch"><button id="mu-whole">Whole pass</button><button id="mu-shared">Match shared span</button></div>
    <div class="mu-samples">${captions.map((title,i)=>`<div>
      <h3 style="color:${colors[i]}">${title}</h3><small id="mu-name-${i}"></small>
      <canvas width="256" height="256" id="mu-shape-${i}" aria-label="${title} at the selected time"></canvas>
      <b id="mu-value-${i}"></b>
    </div>`).join("")}</div>
    <div class="row"><div class="group light-group"><button id="mu-position">Shape s</button><button id="mu-body">Body height</button></div><small id="mu-units"></small></div>
    <div class="mu-chart">
      <svg viewBox="0 0 500 120" preserveAspectRatio="none" role="img" aria-label="Aum, Mu and time-reversed Aum, aligned in time">
        <path class="ft-grid" d="M0 5H500M0 60H500M0 115H500"/>
        ${colors.map((c,i)=>`<path id="mu-path-${i}" stroke="${c}" stroke-width="${i===2 ? 2.7:2.2}" ${i===2?'stroke-dasharray="3 6"':""}/>`).join("")}
        <path id="mu-cursor" d="M0 0V120" stroke="#d8e8de"/>
      </svg>
      <div class="ft-axis"><span>Start</span><span id="mu-scale"></span><span>End</span></div>
    </div>
    ${transport}
    <p id="mu-note"></p>
    <div class="row mu-actions"><button class="accent" id="mu-open">Try this reading</button><button id="mu-reverse">Open M → U → A</button></div>
    <details><summary>How rounding changes the prediction ${icon("down")}</summary>
      <p>Japanese speakers vary. This experiment gives unrounded [ɯ] a value of 0, compressed [ɯᵝ] a trial value of ½ and rounded [u] a value of 1. Compression is a different gesture. The midpoint is an assumption you can test in practice.</p>
      <p>Rounding lengthens the vocal tract and lowers resonance; unrounding shortens it and raises resonance. Starting from Sanskrit rounded [u] at the 50% circle (s = 0.5), relaxing the lips lowers s by 0.125 and raises the predicted height to 62.5%, while light compression sits halfway at 56.25%. Rounded [u] reaches farthest back toward A.</p>
      <p>Matching the shared span aligns only the common positions between m and the selected vowel. The chart omits both fades to silence.</p>
      <p>${source("zen")} · ${source("vowel")}</p>
    </details>
  `,"shape-panel mu-panel",clock.dispose);
  for(let i=0;i<3;i++) ctx.push(el<HTMLCanvasElement>("mu-shape-"+i).getContext("2d")!);
  const refresh=()=>{
    pressed(button("mu-whole"),!segment);
    pressed(button("mu-shared"),segment);
    pressed(button("mu-position"),!body);
    pressed(button("mu-body"),body);
    options.forEach((r,i)=>pressed(button("lip-"+i),r===current));
    const vowel=current.parts[0].ipa.slice(1);
    const s=paths.endpoint.ellipse!.v;
    const mark=s===.5 ? "U" : "s "+s;
    const labels=segment ? [mark+" → M","m → "+vowel,"M → "+mark] : ["A → U → M","m → "+vowel,"M → U → A"];
    button("mu-open").textContent="Try ["+current.parts[0].ipa+"]";
    el("mu-prediction").textContent="["+vowel+"] reaches s = "+s+" · "+heightPercent(paths.endpoint.focus)+" up the body. This retraces "+heightPercent(paths.fraction)+" of the marked A–U–M span.";
    const samples=Array.from({length:257},(_,i)=>paths.at(i/256,segment));
    labels.forEach((name,i)=>{
      el("mu-name-"+i).textContent=name;
      const path=samples.map((row,j)=>{
        const p=row[i];
        const y=body ? p.focus : p.ellipse!.v;
        return (j?"L":"M")+(500*j/256).toFixed(3)+" "+(115-110*y).toFixed(3);
      }).join("");
      el("mu-path-"+i).setAttribute("d",path);
    });
    el("mu-units").textContent=body ? "Base 0% · Crown 100%" : "Wide 0 · Tall 1";
    el("mu-scale").textContent=segment ? "Between landmarks" : "One pass";
    el("mu-note").textContent=segment ?
      "The brown Mu line and the dotted reverse line coincide when they cover the shared span in the same time." :
      "The brown line follows Mu. The dotted line reverses Aum. "+(s===.5 ? "Mu reaches the circle and fades." : "Mu stays above the circle as a wide oval, then fades.");
    clock.inspect(time);
  };
  button("mu-position").onclick=()=>{body=false;refresh();};
  button("mu-body").onclick=()=>{body=true;refresh();};
  button("mu-shared").onclick=()=>{segment=true;refresh();};
  button("mu-whole").onclick=()=>{segment=false;refresh();};
  options.forEach((r,i)=>button("lip-"+i).onclick=()=>{
    current=r;
    paths=muPaths(app.design,r.label);
    refresh();
  });
  const open=(text:string)=>{
    if(app.solo) app.toggleSolo();
    app.edit(d=>{d.source="text";d.text=text;},true,0);
    app.seek(app.score.parsed.timed[1].t);
    app.close();
  };
  button("mu-open").onclick=()=>open(current.label);
  button("mu-reverse").onclick=()=>open("m u a");
  clock.mount(.5);
  refresh();
  void inkReady.then(()=>{if(ctx[0].canvas.isConnected) draw(time,false);});
}
