import { button, el, input, pressed } from "../dom";
import { contenders, coverage, evaluateTrials, neutralStop, shuffled, type Answer } from "./calibration";
import type { Ranked } from "./inverse";
import { bound, pct, region, type Observation, type Stop } from "./model";
import { perform } from "./score";
import type { Syllable } from "./sounds";
import type { Studio } from "./studio";
import { display, esc, fader, icon, toast } from "./ui";

export function testKnot(app:Studio,ranked:Ranked[]) {
  trials(app,shuffled(contenders(app.step.syllable,ranked)),app.knot);
}

export function checkMap(app:Studio,repeat?:Syllable[]) {
  trials(app,shuffled(repeat ?? coverage(app.reports,app.design.spectrum)));
}

function trials(app:Studio,sounds:Syllable[],target?:Stop) {
  const history=app.reports;
  const answers:Answer[]=[];
  const title=target ? "Try three sounds" : "Check your map";
  const player=app.secondaryPlayer();
  const index=app.selected;
  let active=true;
  const visibility=()=>{
    if (document.hidden) {
      player.pause();
      if (active) sync();
    }
  };
  function sync() {
    const play=button("trial-play");
    play.innerHTML=player.playing ? icon("pause")+"Pause" : icon("sound")+"Hear tone";
  }
  app.show(title,`
    <div class="row"><h3 id="trial-step"></h3><small>Predictions hidden</small></div>
    <div class="callout">
      <div class="row">
        <div class="word"><span lang="sa" id="trial-script"></span><em id="trial-name"></em></div>
        <button id="trial-play"></button>
      </div>
      <p id="trial-cue"></p>
      <small>Try saying each sound. Optional tones use one register. Results appear only after the last sound.</small>
    </div>
    <div class="group" id="trial-clarity"><button>Clear</button><button>Faint</button><button>Didn't feel it</button></div>
    <div class="stack" id="trial-area">
      <p>Mark the height and depth you noticed.</p>
      <div class="touch-field" id="touch-field">
        <span>Crown</span><span>Pelvis</span><span>Surface</span><span>Deep</span>
        <i hidden></i>
      </div>
      <div id="trial-controls">
        ${fader("trial-y","Height",0,1,.01)}
        ${fader("trial-d","Depth",0,1,.01)}
      </div>
    </div>
    <div class="row">
      <button id="trial-back" class="plain">Back</button>
      <small id="trial-location" role="status"></small>
      <button class="accent" id="trial-next">Next</button>
    </div>
  `,"trials",()=>{
    active=false;
    document.removeEventListener("visibilitychange",visibility);
    player.dispose();
  });
  document.addEventListener("visibilitychange",visibility);
  player.onerror=message=>{player.pause();sync();toast(message);};
  const field=el("touch-field");
  const marker=field.querySelector("i")!;
  const next=button("trial-next");
  const back=button("trial-back");
  const levels=el("trial-clarity").querySelectorAll("button");
  let position=0,placed=false;
  let draft:Answer;
  const update=()=>{
    const none=draft.clarity==="none";
    levels.forEach((b,i)=>pressed(b,["clear","faint","none"][i]===draft.clarity));
    marker.hidden=!placed;
    el("trial-area").hidden=none;
    marker.style.left=pct(draft.depth);
    marker.style.bottom=pct(draft.y);
    el("trial-location").textContent=none ? "No location" : placed ? region(draft.y) : "Select a point";
    display("trial-y",draft.y,placed ? pct(draft.y):"—");
    display("trial-d",draft.depth,placed ? pct(draft.depth):"—");
    next.disabled=!placed && !none;
  };
  const load=(n:number)=>{
    position=n;
    const sound=sounds[n];
    placed=!!answers[n] && answers[n].clarity!=="none";
    draft=answers[n] ? {...answers[n]} : {y:.5,depth:.5,clarity:"clear"};
    player.pause();
    const d={...app.design,source:"body" as const,personal:false,
      stops:[neutralStop(sound.word)],sound:{...app.design.sound,seconds:4,range:0,drone:0}};
    const score=perform(d,[],()=>({y:.5,depth:.5,support:0,avoidance:0}));
    player.load({...score,pose:t=>({...score.pose(t),depth:.5})},d.sound);
    sync();
    el("trial-step").textContent="Sound "+(n+1)+" of "+sounds.length;
    el("trial-script").textContent=sound.word;
    el("trial-name").textContent=sound.iast;
    el("trial-cue").textContent=sound.plain+" · "+sound.cue;
    back.disabled=n===0;
    next.textContent=n===sounds.length-1 ? "See results" : "Next";
    update();
    el("panel-body").scrollTop=0;
  };
  button("trial-play").onclick=()=>{
    if (player.playing) player.pause();
    else {
      if (!player.audible) void player.enable(true);
      player.start();
    }
    sync();
  };
  levels.forEach((b,i)=>b.onclick=()=>{draft.clarity=(["clear","faint","none"] as const)[i];update();});
  const point=(event:PointerEvent)=>{
    const rect=field.getBoundingClientRect();
    draft.y=Math.round(100*bound((rect.bottom-event.clientY)/rect.height))/100;
    draft.depth=Math.round(100*bound((event.clientX-rect.left)/rect.width))/100;
    placed=true;
    update();
  };
  field.onpointerdown=event=>{
    if (!event.isPrimary || event.button!==0) return;
    field.setPointerCapture(event.pointerId);
    point(event);
  };
  field.onpointermove=event=>{if (field.hasPointerCapture(event.pointerId)) point(event);};
  for (const k of ["y","depth"] as const) {
    const control=input(k==="y" ? "trial-y":"trial-d");
    control.oninput=()=>{draft[k]=Number(control.value);placed=true;update();};
  }
  back.onclick=()=>load(position-1);
  next.onclick=()=>{
    answers[position]={...draft};
    if (position+1<sounds.length) load(position+1);
    else results();
  };
  function results() {
    const result=evaluateTrials(sounds,answers,history,target);
    const when=Date.now();
    const entries:Observation[]=result.rows.map(({sound,answer,check},i)=>({
      spectrum:app.design.spectrum,
      ...answer,when:target ? when-i : when,word:sound.word,note:"",...(!target ? {check} : {}),
    }));
    const winner=result.closest?.sound;
    const personal=perform({...app.design,personal:true},[...entries,...history]);
    const points=(n:number)=>(n*100).toFixed(1);
    app.show("Your results",`
      <h3>${result.count} of ${sounds.length} sounds felt</h3>
      <div class="trial-results">
        <div><small>Sound</small><small>Base</small><small>Personal</small><small>Felt</small></div>
        ${result.rows.map(({sound,before,answer,present})=>`
          <div><em>${esc(sound.iast)}</em><span>${pct(sound.y)} · ${pct(sound.depth)}</span>
          <span>${pct(before.y)} · ${pct(before.depth)}</span>
          <strong>${present ? pct(answer.y)+" · "+pct(answer.depth):"—"}</strong></div>`).join("")}
      </div>
      <small>Each pair shows height · depth. Both maps made their predictions before these answers.</small>
      ${result.base && result.personal ? `
        <div class="callout">
          <strong>Average difference in percentage points</strong>
          <div class="keyvals"><span></span><span>Height</span><span>Depth</span>
            <span>Base</span><span>${points(result.base.height)}</span><span>${points(result.base.depth)}</span>
            <span>Personal</span><span>${points(result.personal.height)}</span><span>${points(result.personal.depth)}</span>
          </div>
          <small>Smaller means closer for these trials. Clear and faint reports count equally here. Unfelt sounds are excluded from these averages.</small>
        </div>` :
        `<p>There are no coordinates to compare. Saving will encourage other sounds without changing these height estimates.</p>`}
      ${winner && target ? `<div class="stack">
          <p>Closest to knot ${index+1} · ${esc(winner.iast)}. Height and depth count equally.</p>
          <label class="check"><input type="checkbox" id="adopt-winner"> Pin ${esc(winner.iast)} to this knot when saving</label>
        </div>`:""}
      <div class="stack">
        <small>${app.body ? "If saved, your personal map would suggest" :
        "Your spelling stays the same. Saving adjusts predictions for matching sounds."}</small>
        <em id="proposed">${esc(personal.parsed.romanization)}</em>
        <small>Only saving adds these reports and enables the personal map. ${target ? "":"This also saves the predictions in Check history. "}Discard leaves the library and composition untouched.</small>
      </div>
      <div class="row"><button id="discard">Discard</button><button id="commit-trial" class="accent">Save ${sounds.length} reports</button></div>
    `);
    if (winner) input("adopt-winner").onchange=()=>{
      const d=structuredClone(app.design);
      d.personal=true;
      d.stops[index].pin=winner.word;
      el("proposed").textContent=input("adopt-winner").checked ?
        perform(d,[...entries,...history]).parsed.romanization : personal.parsed.romanization;
    };
    button("discard").onclick=()=>app.close();
    button("commit-trial").onclick=()=>{
      const pin=winner && input("adopt-winner").checked;
      if (!app.changeBook(book=>book.reports.unshift(...entries))) return;
      if (pin || !app.design.personal) app.edit(d=>{
        d.personal=true;
        if (pin) d.stops[index].pin=winner!.word;
      });
      app.close();
      toast("Saved "+entries.length+" reports to your personal map");
    };
  }
  load(0);
}
