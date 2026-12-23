import { checkMap } from "./trials";
import { checkErrors, savedChecks, type CheckedReport } from "./calibration";
import { button, el, input, pressed } from "../dom";
import type { Observation } from "./model";
import { gripLabel, outcomeLabel, pct, region } from "./model";
import { learn, readSeed } from "./sounds";
import type { Studio } from "./studio";
import { display, esc, fader, icon, stamp, toast } from "./ui";

export function reflect(app:Studio,index=app.selected) {
  const { score }=app;
  const reportable = score.steps.map(({syllable:s})=>readSeed(s.word)?.word===s.word);
  if (!reportable.some(Boolean)) {
    toast("Choose a syllable with a vowel to log a sensation.");
    return;
  }
  if (!reportable[index]) index=reportable.indexOf(true);
  const pick=score.steps[index];
  const sound=pick.syllable;
  const history=app.reports;
  const before=learn(history,app.design.spectrum)(sound);
  const report:Observation={
    spectrum:app.design.spectrum,
    word:sound.word,y:Math.round(before.y*100)/100,depth:Math.round(before.depth*100)/100,
    when:Date.now(),clarity:"clear",note:"",
  };
  app.show("Log a sensation",`
    <p>Which sound did you try? Mark where you actually felt it, even if that differs from the target.</p>
    <div class="step-picks" id="picked">
      ${score.steps.map(({syllable:s},i)=>`<button aria-pressed="${i===index}" ${reportable[i]?"":"disabled"}>${i+1} · ${esc(s.iast)}</button>`).join("")}
    </div>
    <div class="group" id="clarity">
      <button aria-pressed="true">Clear</button><button>Faint</button><button>Didn't feel it</button>
    </div>
    <div class="callout" id="answer">
      <div class="row"><strong id="where"></strong><small>${esc(sound.word)} · ${esc(sound.iast)}</small></div>
      ${fader("felt-y","Height",0,1,.01)}
      <div class="row"><small>Pelvis</small><small>Crown</small></div>
      ${fader("felt-d","Depth",0,1,.01)}
      <div class="row"><small>Surface</small><small>Deep</small></div>
    </div>
    <div class="stack">
      <h3>Personal prediction</h3>
      <p id="shift"></p>
      <small>Each clear report contributes one vote. A faint one contributes 0.35. The base model keeps one vote. Similar sounds receive a smaller adjustment.</small>
    </div>
    ${pick.target ? `<div class="stack">
      <small>Outcome for ${gripLabel[pick.target.grip]} · Optional</small>
      <div class="group" id="outcomes"><button aria-pressed="false">Hit the knot</button><button aria-pressed="false">Too blunt</button><button aria-pressed="false">Released</button></div>
      <small id="preference">Outcomes affect the ranking of this exact sound for this feeling.</small>
    </div>` : ""}
    <textarea id="note" rows="2" maxlength="300" placeholder="Optional note, kept on this browser" aria-label="Optional note"></textarea>
    <div class="row"><button id="skip">Cancel</button><button class="accent" id="save-report">Save & update map</button></div>
  `);
  const preview=()=>{
    const after=learn([...history,report],app.design.spectrum)(sound);
    display("felt-y",report.y);
    display("felt-d",report.depth);
    el("where").textContent=region(report.y);
    el("answer").hidden=report.clarity==="none";
    el("shift").textContent=report.clarity==="none"
      ? "Studio will favor other sounds in this region. The height estimate stays the same."
      : `Height ${pct(before.y)} → ${pct(after.y)} · Depth ${pct(before.depth)} → ${pct(after.depth)}`;
  };
  el("picked").querySelectorAll("button").forEach((b,i)=>{
    b.onclick=()=>reflect(app,i);
    if (i===index) b.scrollIntoView({block:"nearest",inline:"nearest"});
  });
  const buttons=el("clarity").querySelectorAll("button");
  buttons.forEach((b,i)=>b.onclick=()=>{
    report.clarity=(["clear","faint","none"] as const)[i];
    buttons.forEach(btn=>pressed(btn,btn===b));
    preview();
  });
  input("felt-y").oninput=()=>{report.y=Number(input("felt-y").value);preview();};
  input("felt-d").oninput=()=>{report.depth=Number(input("felt-d").value);preview();};
  const target=pick.target;
  if (target) {
    const outcomes=el("outcomes").querySelectorAll("button");
    outcomes.forEach((b,i)=>b.onclick=()=>{
      const value=(["hit","blunt","released"] as const)[i];
      if (report.outcome?.value===value) delete report.outcome;
      else report.outcome={value,grip:target.grip};
      outcomes.forEach(btn=>pressed(btn,!!report.outcome && btn===b));
      el("preference").textContent=!report.outcome ? "Outcomes affect the ranking of this exact sound for this feeling." :
        value==="blunt" ? "Favor alternatives and open fine tuning on save. Pins stay in place." :
        "Favor this sound for "+gripLabel[target.grip]+" knots. The location estimate uses your sliders.";
    });
  }
  button("skip").onclick=()=>app.close();
  button("save-report").onclick=()=>{
    report.note=el<HTMLTextAreaElement>("note").value.trim();
    if (!app.changeBook(data=>data.reports.unshift(report))) return;
    if (!app.design.personal) app.edit(d=>d.personal=true);
    const refine=report.outcome?.value==="blunt";
    if (refine) {
      app.view.level=101;
      app.graphs=true;
      el<HTMLDetailsElement>("tuning").open=true;
      app.select(index);
    }
    const replacement=app.score.steps[index]?.syllable.iast;
    app.close();
    if (refine) el("tuning").scrollIntoView({block:"nearest"});
    toast(replacement && replacement!==sound.iast
      ? `Map updated · ${sound.iast} → ${replacement} for this knot`
      : "Saved to your personal map");
  };
  preview();
}

export function personalMap(app:Studio) {
  const reports=app.reports;
  const checks=savedChecks(reports);
  const predict=learn(reports,app.design.spectrum);
  const unique=[...new Set(reports.map(r=>r.word))];
  app.show("Personal map",`
    <p>Choose how Studio interprets sounds in both directions. Switching maps preserves your reports.</p>
    <div class="group" id="use-map">
      <button aria-pressed="${!app.design.personal}">Base map</button>
      <button aria-pressed="${app.design.personal}">Personal · ${reports.length}</button>
    </div>
    <button id="field-test" class="full" data-icon="star">Check your map · 5 sounds</button>
    <small>Try a shuffled set with the predictions hidden. Compare your answers to both maps before you decide whether to save them.</small>
    ${checks.length ? `<button id="check-history" class="full" data-icon="compare">Check history · ${checks.length}</button>` : ""}
    <div class="row"><h3>${unique.length} sounds tried</h3>
    <button id="add-observation" class="plain highlight">${icon("plus")} Log sensation</button></div>
    ${reports.length?`<div class="predictions">
      <div class="table-row"><small>Sound</small><small>Base height</small><small>Personal</small><small>Depth</small></div>
      ${unique.map(word=>{
        const s=readSeed(word,app.design.spectrum)!;
        const p=predict(s);
        return `<div class="table-row"><em>${esc(s.iast)}</em><span>${pct(s.y)}</span><strong>${pct(p.y)}</strong><span>${pct(p.depth)}</span></div>`;
      }).join("")}
    </div>`:`<div class="callout"><strong>Start with a single sound</strong><p>Pick a knot, press Solo and follow the guide. Then log what you noticed. Until you add a report, both maps agree.</p></div>`}
    <small>The corrections apply to your own model. The microphone cannot tell where a sound was felt.</small>
    <h3>Journal</h3>
    <div id="journal" class="list">
      ${reports.map(r=>`<div class="entry">
        <div><strong>${esc(readSeed(r.word)!.iast)} · ${r.clarity==="none"?"No sensation":region(r.y)+" · "+pct(r.y)}</strong>
        <small>${stamp(r.when)} · ${r.clarity==="none"?"No coordinate used":r.clarity+" · "+pct(r.depth)+" deep"}${r.check?" · Map check":""}</small>
        ${r.outcome?`<small>${gripLabel[r.outcome.grip]} · ${outcomeLabel[r.outcome.value]}</small>`:""}
        ${r.note?`<p>${esc(r.note)}</p>`:""}</div>
        <button class="plain icon" aria-label="Remove report" title="Remove report">${icon("delete")}</button>
      </div>`).join("")}
    </div>
  `);
  el("use-map").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
    if (app.design.personal!==!!i) app.edit(d=>d.personal=!!i);
    app.close();
    toast(i ? "Personal map enabled":"Using the base map");
  });
  if (checks.length) button("check-history").onclick=()=>checkHistory(app,checks);
  button("field-test").onclick=()=>checkMap(app);
  button("add-observation").onclick=()=>reflect(app);
  el("journal").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
    if (b.dataset.confirm!=="yes") {
      b.dataset.confirm="yes";
      b.className="danger";
      b.textContent="Remove?";
      return;
    }
    const index=app.library.data.reports.indexOf(reports[i]);
    if (index>=0 && app.changeBook(book=>book.reports.splice(index,1))) personalMap(app);
  });
}

function checkHistory(app:Studio,checks:ReturnType<typeof savedChecks>) {
  const all=checks.flatMap(group=>group.rows);
  const points=(x:number)=>(100*x).toFixed(1);
  const pair=(p?:{height:number;depth:number})=>p ? points(p.height)+" · "+points(p.depth) : "—";
  app.show("Check history",`
    <p>How close were the predictions to what you felt? Each check keeps the estimates from before you answered. Saving more reports leaves those estimates intact.</p>
    <div class="group" id="check-filter">
      <button>All sounds</button><button>New</button><button>Repeated</button>
    </div>
    <div class="callout" id="check-summary" aria-live="polite"></div>
    <small>New sounds had no previous report for that spelling at the time of the check. Average differences use percentage points. Smaller is closer. Clear and faint reports count equally.</small>
    <h3>Saved checks</h3>
    <small>Each pair shows the average height gap · depth gap for the selected sounds. Repeat a complete set in a new order to compare on the same five sounds.</small>
    <div id="check-rows" class="list"></div>
    <small>Only five-sound checks are included. Removing a report from the journal removes its contribution here.</small>
    <button id="to-personal" data-icon="left">Personal map</button>
  `);
  button("to-personal").onclick=()=>personalMap(app);
  const filters=el("check-filter").querySelectorAll("button");
  function render(mode:number) {
    filters.forEach((b,i)=>pressed(b,i===mode));
    const include=(r:CheckedReport)=>mode===0 || r.check.repeated===(mode===2);
    const {count,total,base,personal}=checkErrors(all.filter(include));
    const summary=el("check-summary");
    const maximum=base && personal ? Math.max(.01,base.height,base.depth,personal.height,personal.depth) : 1;
    const bar=(name:string,x:number)=>`<div class="comparison-bar">
      <span>${name}</span><i style="width:${pct(x/maximum)}"></i><b>${points(x)}</b></div>`;
    summary.innerHTML=`<strong>${count} of ${total} sounds felt</strong>`+
      (base && personal ? `<div class="check-bars"><small>Height</small>
        ${bar("Base",base.height)}${bar("Personal",personal.height)}
        <small>Depth</small>${bar("Base",base.depth)}${bar("Personal",personal.depth)}</div>`
        : `<small>${total ? "No felt locations to compare." : "No saved sounds in this group yet."}</small>`);
    const entries=el("check-rows");
    entries.innerHTML=checks.map(({when,rows,complete},i)=>{
      const stat=checkErrors(rows.filter(include));
      if (!stat.total) return "";
      return `<div class="entry"><div><strong>Check ${checks.length-i} · ${stamp(when)}</strong>
        <small>${stat.count} of ${stat.total} felt${complete?"":" · Partial set"}</small>
        <small>Base ${pair(stat.base)}</small><small>Personal ${pair(stat.personal)}</small>
      </div>${complete ? `<button data-set="${i}">Repeat five</button>` : ""}</div>`;
    }).join("") || "<small>Choose another group to see the other checks.</small>";
    entries.querySelectorAll("button").forEach(b=>b.onclick=()=>{
      const set=checks[Number(b.dataset.set)].rows.map(r=>readSeed(r.word,app.design.spectrum)!);
      checkMap(app,set);
    });
  }
  filters.forEach((b,i)=>b.onclick=()=>render(i));
  render(0);
}
