import { button, el, input, pressed } from "../dom";
import { bodyAt, risingAxis } from "../math/ellipse";
import { centersOf } from "./centers";
import { parseMantra } from "../phonetics/parse";
import { parseDevanagari } from "../phonetics/devanagari";
import { percent } from "./hypothesis";
import { stop } from "./model";
import { drawTrial, traceResult, traceStops, traceSummary } from "./draw-trial";
import { isAum, newRun, observationStats, rangeComparison, roundingComparison, suggestedAxis, traceStats, type ObservationRun } from "./observations";
import { perform } from "./score";
import { describeSound } from "./strip";
import type { Studio } from "./studio";
import { esc, icon, stamp, toast } from "./ui";

const gap=(v:number|null)=>v===null ? "—" : (100*v).toFixed(1)+" pt";
const word=(run:ObservationRun)=>{
  const parsed=parseMantra(run.text);
  return run.rule==="sweep-3" && parsed.timed.some(p=>p.target.rounding!==p.target.referenceRounding) ?
    parsed.romanization+" ["+parsed.ipa+"]" : parsed.romanization;
};
const modeLabel=(run:ObservationRun)=>run.mode==="mental" ? "In mind" : run.mode==="voiced" ? "Aloud" : "";
const method=(run:ObservationRun)=>[modeLabel(run),run.rule==="ellipse-1" ? "Earlier model" : run.rule==="sweep-2" ? "Before lip rounding" : run.wholeNone ? "No sensation" : run.trace ? "Drawing" : "Sounds"].filter(Boolean).join(" · ");
const reading=(v:number|"none"|"skip")=>v==="none" ? "None" : v==="skip" ? "—" : percent(v);
function scores(runs:ObservationRun[]) {
  const s=observationStats(runs);
  return `<div class="observation-stats">
    <div><small>Prediction</small><strong>${gap(s.current)}</strong></div>
    <div><small>Always ${percent(bodyAt(.5,runs[0].axis))}</small><strong>${gap(s.middle)}</strong></div>
    ${s.goal===null ? "" : `<div><small>From target</small><strong>${gap(s.goal)}</strong></div>`}
  </div><small>${s.count ? "Mean absolute gap in percentage points. Smaller is closer." : "There are no positions to score."}
  ${s.count} placed · ${s.none} unfelt · ${s.skipped} skipped.
  ${s.onTarget && s.onTarget!==s.count ? `Target gap uses the ${s.onTarget} placed sound${s.onTarget===1 ? "" : "s"} with a requested height.` : ""}</small>`;
}

/** Keep the original request attached to every sound of a fitted seed,
 * including its onset and coda. Do not change the editable path. */
export function testFit(app:Studio,text:string) {
  const score=perform({...app.design,source:"text",text});
  const run=newRun(score,app.design.stops.map(k=>k.y));
  observe(app,run);
}

// All positions are captured first. No colored shapes, projected positions or
// varying guide tones are available until the listener chooses to reveal.
export function observe(app:Studio, repeat?:ObservationRun) {
  const start=repeat ? repeat.text : app.body ? app.score.parsed.label : app.design.text;
  const axis=risingAxis(repeat?.axis ?? app.design.axis!);
  const requested=repeat?.points.some(p=>p.target!==undefined) ?? app.body;
  app.show("Test without hints",`
    <p>${requested ? `Try <strong>${esc(repeat ? word(repeat) : app.score.parsed.romanization)}</strong> in your mind or aloud. Mark individual sounds to compare with your requested points. A different word starts a separate test.` :
      "Try the whole movement silently in your mind or say it aloud. You can enter another mantra here before seeing its prediction."}</p>
    <label class="stack">Mantra<input aria-label="Mantra to test" id="unseen" type="text" spellcheck="false" maxlength="${Math.max(600,start.length)}"></label>
    <p id="listen-error" role="status"></p>
    <div class="row"><small>How did you try it? (optional)</small>
      <div class="group light-group" id="trial-mode"><button>In mind</button><button>Aloud</button></div>
    </div>
    <button class="accent" id="mark-trace">Draw what I felt ${icon("right")}</button>
    <button id="mark-sounds">Mark individual sounds</button>
    <small>The guide and predictions stay hidden until you compare. No microphone or recording is used.</small>
    <button class="plain" id="prior-runs">My observations</button>
  `,"quiet-panel");
  const box=input("unseen");
  box.value=start;
  button("prior-runs").onclick=()=>journal(app);
  const modes=["mental","voiced"] as const;
  let mode:ObservationRun["mode"]=repeat?.mode;
  const buttons=Array.from(el("trial-mode").querySelectorAll("button"));
  const displayMode=()=>buttons.forEach((b,i)=>pressed(b,modes[i]===mode));
  buttons.forEach((b,i)=>b.onclick=()=>{mode=modes[i]===mode ? undefined : modes[i];displayMode();});
  displayMode();
  const startCheck=(draw:boolean)=>{
    const text=box.value.trim();
    const same=text===start.trim();
    if(!text || (!same && text.length>600) || !/[\p{L}ंः]/u.test(text)) {
      el("listen-error").textContent="Enter a mantra in Devanagari, IAST or /IPA/.";
      return;
    }
    const score=same && !repeat ? app.score : perform({...app.design,source:"text",text,axis,spectrum:undefined,personal:false});
    if(score.parsed.unknown.length) {
      el("listen-error").textContent="Check these symbols before starting · "+score.parsed.unknown.join(" ");
      return;
    }
    const run=newRun(score);
    if(repeat && same && repeat.rule==="sweep-3" && repeat.points.length===run.points.length) {
      // Keep the timing and original goals of a previous body draft, even
      // when the active composition has since changed.
      run.points.forEach((p,i)=>{
        const previous=repeat.points[i];
        if(previous.t!==undefined) p.t=previous.t;
        if(previous.target!==undefined) p.target=previous.target;
      });
    }
    if(mode) run.mode=mode;
    if(draw) drawTrial(app,run,word(run),()=>results(app,run,false),()=>mark(app,run));
    else mark(app,run);
  };
  button("mark-sounds").onclick=()=>startCheck(false);
  button("mark-trace").onclick=()=>startCheck(true);
  box.onkeydown=e=>{if(e.key==="Enter" && !e.isComposing) startCheck(true);};
}

function mark(app:Studio,run:ObservationRun) {
  const parts=parseMantra(run.text).timed.slice(1,-1);
  let i=0;
  app.show("What did you feel?",`
    <div class="row"><strong class="trial-word">${esc(word(run))}</strong><small id="progress"></small></div>
    <div class="part-row" aria-label="Sounds to observe">
      ${parts.map((p,n)=>`<button aria-label="Sound ${n+1} · ${esc(p.iast)}">${esc(p.iast)}</button>`).join("")}
    </div>
    <div class="listen-layout">
      <div class="felt-scale">
        ${centersOf("continuous").map(({name,y})=>{
          return `<button data-position="${y}" style="bottom:${100*y}%">${name}</button>`;
        }).join("")}
        <input aria-label="Felt height" type="range" min="0" max="100" step="0.5" id="felt-y">
        <span aria-hidden="true" id="felt-dot"></span>
      </div>
      <div class="felt-side">
        <strong id="felt-sound"></strong>
        <small id="felt-cue"></small>
        <p id="where" aria-live="polite"></p>
        <button id="none" aria-pressed="false">No sensation</button>
        <div class="row"><button class="plain" id="skip">Skip</button><button id="next" class="accent">Next</button></div>
      </div>
    </div>
    <label class="stack">Notes (optional)<textarea id="field-note" maxlength="600" rows="2" placeholder="What moved, stayed still or surprised you?">${esc(run.note)}</textarea></label>
    <button id="reveal" class="full">Compare predictions</button>
  `,"quiet-panel");
  const y=input("felt-y"), dot=el("felt-dot"), none=button("none");
  const choices=Array.from(el("panel-body").querySelectorAll<HTMLButtonElement>(".part-row button"));
  function paint() {
    const {felt}=run.points[i];
    const value=typeof felt==="number" ? felt : undefined;
    dot.hidden=value===undefined;
    y.value=String((value ?? .5)*100);
    dot.style.bottom=100*(value ?? 0)+"%";
    el("where").textContent=value!==undefined ? percent(value)+" up" : felt==="none" ? "No sensation" : "Tap a height or slide the marker.";
    y.setAttribute("aria-valuetext",value===undefined ? "No position selected" : percent(value));
    pressed(none,felt==="none");
    el("progress").textContent=(i+1)+" of "+parts.length;
    el("felt-sound").textContent=parts[i].iast;
    el("felt-cue").textContent=describeSound(parts[i]);
    choices.forEach((b,n)=>{
      pressed(b,n===i);
      b.classList.toggle("marked",run.points[n].felt!=="skip");
    });
    button("next").hidden=parts.length===1;
    button("next").disabled=felt==="skip";
    button("next").textContent=i===parts.length-1 ? "Done" : "Next";
    button("reveal").disabled=run.points.every(p=>p.felt==="skip");
    button("skip").hidden=i===parts.length-1 && felt==="skip";
    button("skip").textContent=felt==="skip" ? "Skip" : "Clear";
  }
  function go(n:number) {
    i=n;
    paint();
    const b=choices[i], parent=b.parentElement!;
    if (parent.scrollWidth>parent.clientWidth) parent.scrollLeft=b.offsetLeft-parent.offsetLeft-parent.clientWidth/2;
  }
  function reveal() {
    run.note=el<HTMLTextAreaElement>("field-note").value.trim();
    results(app,run,false);
  }
  choices.forEach((b,n)=>b.onclick=()=>go(n));
  y.oninput=()=>{run.points[i].felt=Number(y.value)/100;paint();};
  // A tap at the range's initial value may not dispatch an input event.
  y.onpointerup=()=>{run.points[i].felt=Number(y.value)/100;paint();};
  y.onkeydown=e=>{if(e.key==="Enter" || e.key===" ") {e.preventDefault();run.points[i].felt=Number(y.value)/100;paint();}};
  el("panel-body").querySelectorAll<HTMLButtonElement>("[data-position]").forEach(b=>b.onclick=()=>{
    run.points[i].felt=Number(b.dataset.position);
    paint();
  });
  none.onclick=()=>{run.points[i].felt="none";paint();};
  button("skip").onclick=()=>{
    if (run.points[i].felt==="skip" && i<parts.length-1) go(i+1);
    else {run.points[i].felt="skip";paint();}
  };
  button("next").onclick=()=>{if (i+1<parts.length) go(i+1);else reveal();};
  button("reveal").onclick=reveal;
  paint();
}

function lipScores(runs:ObservationRun[],kind:"marks"|"drawing") {
  const pair=roundingComparison(runs,kind);
  if(!pair) return "";
  const {refined,base,count}=pair;
  const unit=kind==="drawing" ? "drawing" : "sound mark";
  const result=Math.abs(refined-base)<1e-10 ? "Equally close" :
    refined<base ? "Closer with rounding" : "Closer with the base gesture";
  return `<section class="lip-check">
    <h3>Lip rounding · ${count} ${unit}${count===1?"":"s"}</h3>
    <div class="observation-stats">
      <div><small>With rounding</small><strong>${gap(refined)}</strong></div>
      <div><small>Base gesture</small><strong>${gap(base)}</strong></div>
    </div>
    <small>${result}. Both use the same body range. ${kind==="marks" ?
      "Only marked sounds where rounding changes the prediction count." :
      "Each free drawing counts once. Both paths use the same pacing rule."} Smaller gaps are closer.</small>
  </section>`;
}

function compareRanges(runs:ObservationRun[],kind:"drawing"|"marks",journal=false) {
  const check=rangeComparison(runs,kind);
  if(!check) return "";
  const units=kind==="drawing" ? "drawing" : "sound mark";
  const title=journal ? `AUM · ${check.count} ${units}${check.count===1 ? "" : "s"} across ranges` : "Which body range fits better?";
  return `<details class="range-check"><summary>${title} ${icon("down")}</summary>
    <p>Each cell shows the average distance from ${journal?"the same reports":"your report"} in percentage points. Smaller is closer. The last column keeps the prediction still at the middle of each range.</p>
    <div class="results-scroll"><table>
      <thead><tr><th>Range</th><th>Prediction</th><th>Still</th></tr></thead>
      <tbody>${check.rows.map(({axis,up,fixed})=>`<tr>
        <th>${percent(axis.vertical)}–${percent(axis.horizontal)}</th><td>${gap(up)}</td><td>${gap(fixed)}</td>
      </tr>`).join("")}</tbody>
    </table></div>
    <small>16–92% spans belly to head. 0–100% spans pelvic floor to crown. Equal scores leave the choice open. These comparisons leave your settings unchanged.</small>
  </details>`;
}

function results(app:Studio,run:ObservationRun,saved:boolean) {
  const {axis,points}=run;
  const parts=parseMantra(run.text).timed.slice(1,-1);
  const old=run.rule!=="sweep-3" ? parseDevanagari(run.text) : undefined;
  const names=old && !old.unknown.length ? old.iasts.slice(1,-1) :
    parts.map(p=>run.rule==="sweep-2" && run.text==="無" && p.id==="u" ? "u" : p.iast);
  const proposal=suggestedAxis(run);
  const marked=points.filter(p=>typeof p.felt==="number");
  const body=points.some(p=>p.target!==undefined);
  app.show("Your observation",`
    <div class="row"><strong class="trial-word">${esc(word(run))}</strong><small>${axis.vertical>axis.horizontal ? "Earlier model · " : ""}${percent(axis.vertical)} → ${percent(axis.horizontal)}</small></div>
    <small>${method(run)}</small>
    ${run.wholeNone ? "<p>No movement was felt. This observation has no position to score.</p>" : run.trace ? traceResult(run) : `<div class="results-scroll"><table><thead><tr><th>Sound</th><th>Felt</th><th>Prediction</th>${body?"<th>Target</th>":""}</tr></thead>
    <tbody>${points.map((p,i)=>`<tr><th>${esc(names[i])}</th><td>${reading(p.felt)}</td><td>${percent(bodyAt(p.v,axis))}</td>${body?`<td>${p.target===undefined ? "—" : percent(p.target)}</td>`:""}</tr>`).join("")}</tbody></table></div>
    ${scores([run])}`}
    ${lipScores([run],run.trace ? "drawing" : "marks")}
    ${compareRanges([run],run.trace ? "drawing" : "marks")}
    ${run.note ? `<p class="entry-note">${esc(run.note)}</p>` : ""}
    <div class="row">${saved ? `<small>Saved · ${stamp(run.when)}</small>` : '<button class="accent" id="keep-run">Save observation</button>'}
      <button id="again">Test another mantra</button></div>
    ${!saved ? "<small>Saving is optional. Your observations stay in this browser and leave the rule unchanged.</small>" : ""}
    ${proposal ? `<div class="callout"><h3>Set the range from A and M</h3>
      <p>Your A and M suggest ${percent(proposal.vertical)} → ${percent(proposal.horizontal)}. This would predict U at ${percent(bodyAt(.5,proposal))}. U was left out of the fit. Test another mantra to see how well this carries over.</p>
      <button id="adopt-axis">Use this range</button></div>` : ""}
    ${run.trace ? `<button id="to-body">Find sounds for this drawing ${icon("right")}</button>
      <small>The body editor will use up to seven points. Your full drawing stays in the observation.</small>` :
      marked.length && marked.length<=7 ? '<button id="to-body">Find sounds for the positions I felt</button>' : ""}
    <div class="row"><button class="plain" id="open-log">My observations</button>
      ${saved ? '<button class="plain" id="delete-run">Remove</button>' : ""}</div>
  `,"shape-panel");
  if (!saved) button("keep-run").onclick=()=>{
    if (app.changeBook(data=>{(data.runs ??= []).push(run);})) results(app,app.library.data.runs!.at(-1)!,true);
  };
  else button("delete-run").onclick=()=>{
    const index=app.library.data.runs!.indexOf(run);
    if(index<0) return;
    const b=button("delete-run");
    b.textContent="Confirm removal";
    b.onclick=()=>{if(app.changeBook(book=>book.runs!.splice(index,1))) journal(app);};
  };
  button("again").onclick=()=>observe(app,run);
  button("open-log").onclick=()=>journal(app);
  if(proposal) button("adopt-axis").onclick=()=>{
    app.edit(d=>d.axis=proposal);
    app.close(false);
    toast("Range updated. Undo restores the previous limits.");
  };
  if(run.trace || marked.length && marked.length<=7) button("to-body").onclick=()=>{
    app.edit(d=>{
      d.axis=risingAxis(axis);
      d.source="body";
      d.stops=run.trace ? traceStops(run) : marked.map((p,i)=>stop((i+1)/(marked.length+1),p.felt as number));
    },true,0);
    app.seek(app.step.at);
    app.close(false);
  };
}

export function journal(app:Studio,filter?:ObservationRun["mode"]) {
  const all=app.library.data.runs ?? [];
  const runs=all.filter(r=>!filter || r.mode===filter);
  const aum=runs.filter(isAum);
  const axis=app.design.axis!;
  // Compare the same range and model. One drawing counts once and stays
  // separate from the pooled positions marked on individual sounds.
  const others=runs.filter(r=>r.rule==="sweep-3" && !isAum(r) && !r.wholeNone &&
    r.axis.vertical===axis.vertical && r.axis.horizontal===axis.horizontal);
  const drawings=others.filter(r=>r.trace),sounds=others.filter(r=>!r.trace);
  const recent=runs.slice().reverse();
  app.show("My observations",`
    <button id="start-check" class="accent">Test without hints</button>
    ${all.length ? `<div class="group light-group" id="mode-filter"><button>All</button><button>In mind</button><button>Aloud</button></div>` : ""}
    ${compareRanges(aum,"drawing",true)}
    ${compareRanges(aum,"marks",true)}
    ${lipScores(others,"marks")}
    ${lipScores(others,"drawing")}
    ${drawings.length?`<h3>Beyond A–U–M · ${drawings.length} drawing${drawings.length===1 ? "" : "s"} on this range</h3>${traceSummary(drawings)}`:""}
    ${sounds.length?`<h3>Beyond A–U–M · ${sounds.length} sound test${sounds.length===1 ? "" : "s"} on this range</h3>${scores(sounds)}`:""}
    <p>${runs.length ? "Open a record to compare predictions. AUM uses both preset ranges. Other mantras are grouped by your current range. Library includes observations in a local backup." : filter ? "No observations in this group yet." : "Saved tests appear here. A–U–M is the starting observation. Tests on other mantras are scored separately."}</p>
    <div class="list journal-list">${recent.map((run,i)=>`<button data-run="${i}"><span><strong>${esc(word(run))}</strong><small>${method(run)} · ${stamp(run.when)} · ${percent(run.axis.vertical)} → ${percent(run.axis.horizontal)}</small></span><span>${gap(run.trace ? traceStats(run).current : observationStats([run]).current)}</span></button>`).join("")}</div>
  `,"shape-panel");
  button("start-check").onclick=()=>observe(app);
  const modes=[undefined,"mental","voiced"] as const;
  el("panel-body").querySelectorAll<HTMLButtonElement>("#mode-filter button").forEach((b,i)=>{
    pressed(b,modes[i]===filter);
    b.onclick=()=>journal(app,modes[i]);
  });
  el("panel-body").querySelectorAll<HTMLButtonElement>("[data-run]").forEach(b=>b.onclick=()=>results(app,recent[Number(b.dataset.run)],true));
}
