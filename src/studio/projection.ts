import { el, input } from "../dom";
import { color } from "./geometry";
import { lightAt } from "./light";
import { pct } from "./model";
import type { Studio } from "./studio";
import { display, esc, fader, icon, seconds } from "./ui";

/** Show both dimensions together with the same coordinate convention as
 * the listening trials. One mark per vowel, plus the continuous gesture. */
export function projection(app:Studio) {
  if (!app.body) return;
  const {score}=app;
  const axis=!!score.parsed.axis;
  const x=(n:number)=>28+364*n;
  const y=(n:number)=>232-206*n;
  const pos=(height:number,horiz:number)=>x(horiz).toFixed(2)+" "+y(height).toFixed(2);
  const path:string[]=[],intent:string[]=[];
  for (let i=0;i<=500;i++) {
    const t=i/500;
    const f=score.pose(t);
    path.push(pos(f.focus,axis ? t : f.depth));
    intent.push(pos(f.ideal,axis ? t : f.idealDepth));
  }
  const height=score.meanDistance;
  const depth=score.steps.reduce((total,s)=>total+Math.abs(s.target!.depth-s.estimate.depth),0)/score.steps.length;
  app.show("Target & prediction",`
    <div class="fit-header">
      <div><small>Height gap</small><strong>${(height*100).toFixed(1)}</strong></div>
      ${axis ? "" : `<div><small>Depth gap</small><strong>${(depth*100).toFixed(1)}</strong></div>`}
      <p>Average differences at the ${axis ? "sound targets" : "vowel peaks"}, in percentage points.</p>
    </div>
    <div class="field-view">
      <svg role="img" aria-label="${axis ? "Height over time of your target and predicted trajectory" : "Height and depth of your target and predicted trajectory"}" viewBox="0 0 420 262">
        <g stroke="#b2d3ca" stroke-opacity=".13">
          ${Array.from({length:7},(_,i)=>`<path d="M28 ${y(i/6)}H392M${x(i/6)} 26V232"/>`).join("")}
        </g>
        <g fill="#b4c5bf" font-size="11">
          <text x="210" y="14" text-anchor="middle">Crown</text><text x="210" y="252" text-anchor="middle">Pelvis</text>
          <text x="28" y="252">${axis ? "Start" : "Surface"}</text><text x="392" y="252" text-anchor="end">${axis ? "End" : "Deep"}</text>
        </g>
        <g fill="none"><path stroke="#f8ce90" stroke-dasharray="4 5" stroke-width="1.5" d="M${intent.join("L")}"/>
          <path stroke="#8be1c2" stroke-width="2" d="M${path.join("L")}"/>
        </g>
        ${score.steps.map(({target,estimate,at},i)=>{
          const hTarget=axis ? target!.at : target!.depth;
          const hEst=axis ? at : estimate.depth;
          return `<g>
          <path d="M${pos(target!.y,hTarget)}L${pos(estimate.y,hEst)}" stroke="#b4c5bf" stroke-dasharray="2 2"/>
          <circle cx="${x(hTarget)}" cy="${y(target!.y)}" r="7" stroke="#f8ce90" fill="#081a1f"/>
          <text x="${x(hTarget)-10}" y="${y(target!.y)-6}" fill="#f8ce90" font-size="11" text-anchor="end">${i+1}</text>
          <circle cx="${x(hEst)}" cy="${y(estimate.y)}" r="3.8" fill="${score.parsed.axis ? (app.view.fixedInk ? "var(--red)" : lightAt(estimate.y).color) : color(estimate.y)}"/>
        </g>`;
        }).join("")}
        <circle id="field-cursor" r="9.5" stroke="#fff9d2" stroke-width="1.5" fill="#ffffff27"/>
      </svg>
      ${fader("field-time","Time",0,1,.001)}
      <div class="row"><small id="intent"></small><small id="estimate"></small></div>
    </div>
    <small>Gold rings mark targets. Colored dots mark predictions. The solid line follows the sounds between them. Scrub time to trace it.</small>
    <div class="list" id="target-table">${score.steps.map(({syllable:s,target,estimate},i)=>`
      <button><span><strong>${i+1} · ${esc(s.iast)}</strong>
      <small>Height ${pct(target!.y)} → ${pct(estimate.y)}${axis ? "" : ` · Depth ${pct(target!.depth)} → ${pct(estimate.depth)}`}</small></span>
      ${icon("right")}</button>`).join("")}
    </div>
    <small>${axis ? "Select a row to return to that point. Test these predictions directly in your own practice." : "Select a row to return to that knot. These gaps describe the model. Use Log sensation to tell Studio what you noticed."}</small>
  `);
  function move(t:number) {
    const f=score.pose(t);
    display("field-time",t,seconds(t*app.design.sound.seconds));
    document.getElementById("field-cursor")!.setAttribute("transform","translate("+pos(f.focus,axis ? t : f.depth)+")");
    el("intent").textContent=axis ? "Target "+pct(f.ideal) : "Target "+pct(f.ideal)+" · "+pct(f.idealDepth);
    el("estimate").textContent=axis ? "Prediction "+pct(f.focus) : "Prediction "+pct(f.focus)+" · "+pct(f.depth);
  }
  input("field-time").oninput=()=>move(Number(input("field-time").value));
  move(app.player.moment().t);
  el("target-table").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
    app.select(i);
    app.close(false);
  });
}
