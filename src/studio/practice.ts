import { palette } from "./palette";
import { appearanceChanges } from "./appearance";
import { button, download, el, input, pressed } from "../dom";
import { echoSample, summarizeEcho, type EchoSample } from "./echo";
import { audioFile, filename } from "./exports";
import { describeSound, passageLabel, sweepTrack } from "./strip";
import { Spine } from "./body";
import { CarrierView } from "./carrier-view";
import { showLight } from "./light";
import { landmarks, omCue } from "./readings";
import { shapeName } from "../math/ellipse";
import { languageTag } from "../phonetics/recitations";
import { reflect } from "./feedback";
import { disc, figure, line, pixelRatio, surface, type Surface } from "./figure";
import { color } from "./geometry";
import { transcribe, type Reading } from "./listen";
import { Microphone } from "./microphone";
import { inputRange, restOf, bound, pct, region } from "./model";
import { durationOf, loop, type Sequence } from "./sequence";
import type { Studio } from "./studio";
import { display, esc, fader, icon, livePercent, noteName, toast } from "./ui";

type Session={rounds:number;rest:number;mode:"silent"|"voice"|"echo"};
export function practice(app:Studio,settings:Session={rounds:3,rest:restOf(app.design.sound),mode:"silent"}) {
  const {sound}=app.design;
  const score=app.score;
  const controller=new AbortController();
  const signal=controller.signal;
  app.show("Practice",`
    ${app.hideLetters ? "" : `<div class="phrase"><div dir="auto" lang="${languageTag(score.parsed.label)}">${esc(score.parsed.label)}</div><em>${app.omLabels ? "om" : esc(score.parsed.romanization)}</em></div>`}
    <div class="group" id="session-mode"><button>Silent</button><button>Sound guide</button><button>Pitch echo</button></div>
    <p id="mode-copy"></p>
    <div id="session-options">
      ${fader("repeats","Rounds",1,12,1)}
      ${fader("rest","Between rounds",0,12,.25)}
    </div>
    <div class="callout">
      <div class="row"><strong id="total"></strong><small>${sound.seconds}s per phrase</small></div> 
      <small>Begin after a 3 second count-in. You can listen, hum or follow silently at your own pace. Pause whenever you like.</small>
    </div>
    <div class="row"><button data-icon="download" id="session-file" title="Guide with rests, without count-in">Guide WAV</button><button class="accent" id="begin">Begin</button></div>
    <small id="session-progress" role="status"></small>
  `,"",()=>controller.abort());
  const modes=el("session-mode").querySelectorAll("button");
  const status=el("session-progress");
  const file=button("session-file");
  const update=()=>{
    const echo=settings.mode==="echo";
    el("session-options").hidden=echo;
    const rounds=echo ? 1 : settings.rounds;
    const total=3+sound.seconds*rounds+(rounds-1)*settings.rest;
    el("total").textContent=rounds+" round"+(rounds===1?"":"s")+" · "+total+"s";
    modes.forEach((b,i)=>pressed(b,settings.mode===["silent","voice","echo"][i]));
    el("mode-copy").textContent=echo ?
      "Follow one silent cycle with your voice. The microphone compares your pitch to the guide on this device. No recording is saved. It stops at the end, on close or when you leave the tab." :
      settings.mode==="voice" ? "A pitched tone follows the moving shape. Use the breaks between phrases to rest." :
      "Follow the movement in your mind. No sound or microphone.";
    button("begin").innerHTML=echo ? icon("mic")+"Start mic & follow" : "Begin "+icon("right");
    display("repeats",settings.rounds,String(settings.rounds));
    display("rest",settings.rest,settings.rest+"s");
    input("rest").disabled=settings.rounds===1;
    file.hidden=echo;
  };
  modes.forEach((b,i)=>b.onclick=()=>{
    settings.mode=(["silent","voice","echo"] as const)[i];
    update();
  });
  input("repeats").oninput=()=>{settings.rounds=Number(input("repeats").value);update();};
  input("rest").oninput=()=>{settings.rest=Number(input("rest").value);update();};
  button("begin").onclick=()=>session(app,settings);
  file.onclick=async()=>{
    file.disabled=true;
    status.textContent="Rendering audio…";
    try {
      const data=await audioFile(score,sound,signal,settings.rounds,settings.rest);
      if (signal.aborted) return;
      download(data,filename(score)+"-practice.wav");
      status.textContent="Guide with rests, without count-in · "+((data.size-44)/48000).toFixed(1)+"s";
    } catch {
      if (!signal.aborted) status.textContent="Could not render the guide.";
    } finally { file.disabled=false; }
  };
  update();
}

function session(app:Studio,settings:Session) {
  const echo=settings.mode==="echo";
  const seq:Sequence={...loop,lead:3,rest:settings.rest,rounds:echo ? 1 : settings.rounds};
  const {sound}=app.design;
  const {score}=app;
  const player=app.secondaryPlayer();
  const mic=new Microphone();
  const total=durationOf(seq,sound.seconds);
  const sounds=score.parsed.axis ? landmarks(score,app.omLabels) : undefined;
  const points:EchoSample[]=[];
  const heard:Reading[]=[];
  const theme=sounds ? button("theme-toggle") : null;
  const drawing='<canvas id="ritual-figure" aria-label="Guided figure"></canvas>';
  let track:ReturnType<typeof sweepTrack>|undefined;
  let carrier:CarrierView|undefined;
  let raf=0,active=true,started=false,done=false;
  const resize=new ResizeObserver(entries=>{
    if (!active) return;
    for (const {target} of entries) {
      if (target===canvas) field=surface(canvas);
      if (target===graph) graphField=undefined;
    }
    draw();
  });
  const visibility=()=>{
    if (!document.hidden) return;
    if (echo && !done) {
      mic.stop();
      practice(app,settings);
      toast("Microphone stopped when you left the tab.");
    } else if (player.playing) {
      player.pause();
      draw();
    }
  };
  app.show(echo ? "Pitch echo" : "Practice",`
    <div class="row session-state"><span id="pass"></span><span id="remaining"></span></div>
    <div id="session-progress-bar"><div></div></div>
    <div class="ritual" data-phase="prepare">
      ${sounds ? `<div id="round-scene">
        ${drawing}
        <div id="round-spine" class="portrait"></div>
        <div id="round-carrier" class="carrier-plot" aria-hidden="true"><canvas></canvas></div>
        <div id="round-area"><span id="round-size"></span><span class="light-reading" id="round-light"></span></div>
        <div id="round-height"></div>
        <div id="round-spectrum" role="img">Spectrum</div>
      </div>` : drawing}
      <div class="cue">
        <small id="cue-label"></small>
        <strong lang="sa" id="cue-sound"></strong>
        <em id="cue-plain"></em>
        <p id="cue-tip"></p>
      </div>
    </div>
    ${sounds ? `<div id="round-track" role="group" class="${app.hideLetters ? "unmarked" : ""}"></div>` :
      `<div class="flow">${score.steps.map(s=>`<span>${esc(s.syllable.iast)}</span>`).join("")}</div>`}
    <div id="live-echo" ${echo ? "":"hidden"}>
      <canvas id="echo-plot" aria-label="Guide and microphone pitch"></canvas>
      <div class="row"><small>Line · Guide</small><small id="echo-hz">Points · Your pitch</small></div>
    </div>
    <div id="outcome" class="stack" hidden>
      <p id="result"></p><button id="use-echo" hidden>Compose from my pitch</button>
      ${score.parsed.axis ? "" : `<h3>Log how a syllable felt</h3>
      <div class="step-picks" id="felt">${score.steps.map(({syllable:s},i)=>`<button>${i+1} · ${esc(s.iast)}</button>`).join("")}</div>`}
    </div>
    <div class="row session-actions"><button id="session-back">Settings</button>
      <button class="accent" id="session-pause" disabled>Preparing…</button>
    </div>
  `,"wide session",()=>{
    active=false;
    if(theme) button("menu-button").before(theme);
    appearanceChanges.removeEventListener("change",draw);
    document.removeEventListener("visibilitychange",visibility);
    cancelAnimationFrame(raf);
    resize.disconnect();
    carrier?.dispose();
    track?.dispose();
    mic.stop();
    player.dispose();
  });
  // Keep the same accessible toggle when the full-screen round covers the mast.
  if(theme) el("panel-title").after(theme);
  appearanceChanges.addEventListener("change",draw);
  const canvas=el<HTMLCanvasElement>("ritual-figure");
  const ritual=canvas.closest<HTMLElement>(".ritual")!;
  const spine=sounds ? new Spine(el("round-spine"),false) : undefined;
  if(spine) {
    spine.update(score,app.selected,app.view.level,app.centers,app.view.fixedInk);
    carrier=new CarrierView(el("round-carrier"),spine,el("round-spectrum"));
    carrier.update(score,app.centers,!!app.view.fixedInk);
    track=sweepTrack(el("round-track"));
    track.update(score,app.omLabels,app.heightPlot,app.view.fixedInk);
  }
  const graph=el<HTMLCanvasElement>("echo-plot");
  let field:Surface=surface(canvas);
  let graphField:Surface|undefined;
  let graphGuide:HTMLCanvasElement|undefined;
  let guideColors:ReturnType<typeof palette>|undefined;
  const action=button("session-pause");
  const flow=el("panel-body").querySelector<HTMLElement>(".flow");
  const progress=el("session-progress-bar").firstElementChild as HTMLElement;
  const count=el("pass"),left=el("remaining");
  const roundScene=sounds ? el("round-scene") : undefined;
  const roundLight=sounds ? el("round-light") : undefined;
  const roundSize=sounds ? el("round-size") : undefined;
  const roundHeight=sounds ? el("round-height") : undefined;
  const cueLabelEl=el("cue-label"), cueSoundEl=el("cue-sound"), cuePlainEl=el("cue-plain"), cueTipEl=el("cue-tip");
  const echoHzEl=el("echo-hz");
  let last=-1, lastCount="", lastLeft="", lastProgress="", lastSize="", lastHeight="", lastAction="", lastEchoHz="";
  let lastCueLabel="", lastCueSound="", lastCuePlain="", lastCueTip="";
  const cue=(label:string,word:string,say:string,tip:string)=>{
    if (lastCueLabel!==label) cueLabelEl.textContent=lastCueLabel=label;
    if (lastCueSound!==word) cueSoundEl.textContent=lastCueSound=word;
    if (lastCuePlain!==say) cuePlainEl.textContent=lastCuePlain=say;
    if (lastCueTip!==tip) cueTipEl.textContent=lastCueTip=tip;
  };
  const pitchCurve=echo ? Array.from({length:201},(_,i)=>score.pose(i/200).pitch) : [];
  function plot(t:number) {
    if (!graphField || graphField.dpr!==field.dpr) {
      graphField=surface(graph,field.dpr);
      guideColors=undefined;
    }
    const {ctx,w,h,dpr}=graphField;
    if (!w || !h) return;
    const colors=palette();
    const y=(hz:number)=>bound(.5-12*Math.log2(hz/sound.root)/32,.03,.97)*h;
    if (!graphGuide || guideColors!==colors) {
      graphGuide ??= document.createElement("canvas");
      graphGuide.width=Math.round(w*dpr);
      graphGuide.height=Math.round(h*dpr);
      const gctx=graphGuide.getContext("2d")!;
      gctx.setTransform(dpr,0,0,dpr,0,0);
      gctx.strokeStyle=sounds ? colors.rule+"35" : "#b2e1e233";
      line(gctx,0,h/2,w,h/2);
      gctx.strokeStyle=sounds ? colors.ink : "#9bedd0";
      gctx.lineWidth=2;
      gctx.beginPath();
      for(let i=0;i<=200;i++) gctx.lineTo(i*w/200,y(pitchCurve[i]));
      gctx.stroke();
      guideColors=colors;
    }
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(graphGuide,0,0,w,h);
    ctx.strokeStyle=sounds ? colors.rule+"55" : "#c7e9db44";
    ctx.lineWidth=2;
    line(ctx,t*w,0,t*w,h);
    const dotColor=sounds ? colors.marker : "#ffc280";
    for (let i=0;i<points.length;i++) {
      const s=points[i];
      disc(ctx,s.t*w,y(s.hz),2,dotColor);
    }
    const hzText="Points · "+(points.length ? Math.round(points.at(-1)!.hz)+" Hz" : "Your pitch");
    if (lastEchoHz!==hzText) echoHzEl.textContent=lastEchoHz=hzText;
  }
  function finish() {
    if (done) return;
    done=true;
    mic.stop();
    player.pause();
    action.textContent=lastAction=echo ? "Try again" : "Repeat";
    el("outcome").hidden=false;
    cue("Complete",sounds ? "" : "✓",app.hideLetters ? "" : app.omLabels ? "om" : score.parsed.romanization,"Notice where the movement went.");
    if (!echo) {
      el("result").textContent=seq.rounds+" × "+sound.seconds+"s · "+(total-3)+" seconds including rests";
      return;
    }
    const stats=summarizeEcho(points);
    el("result").textContent=stats ?
      "Median pitch offset "+(stats.offset>0?"+":"")+stats.offset.toFixed(1)+" semitones. After adjusting for register, the typical difference was "+stats.difference.toFixed(1)+" semitones." :
      "Too little sustained pitch to compare this time.";
    const fixed=inputRange(app.design);
    const sketch=transcribe(heard,fixed);
    if (sketch) {
      button("use-echo").hidden=false;
      button("use-echo").onclick=()=>{
        app.edit(d=>{
          d.source="body";
          d.stops=sketch.stops;
          if (!fixed) {
            d.sound.root=sketch.root;
            d.sound.range=sketch.range;
          }
        },true,0);
        app.close();
      };
    }
  }
  function draw() {
    if (!active) return;
    // Moving between displays can change density without a CSS resize.
    if (field.dpr!==pixelRatio()) field=surface(canvas);
    const m=player.moment();
    if(ritual.dataset.phase!==m.segment) ritual.dataset.phase=m.segment;
    const f=score.pose(m.t);
    carrier?.draw(f,m.segment!=="sound");
    if(m.segment==="rest") field.ctx.clearRect(0,0,field.w,field.h);
    else figure(field,score,f,app.view);
    if (m.segment==="sound" && f.ellipse) {
      spine?.draw(f);
      track?.paint(f);
      if (roundScene && roundLight) showLight(roundScene,roundLight,f.ellipse.area ? f.focus : undefined,app.view.fixedInk);
      const sz="Area · "+livePercent(f.ellipse.area,player.playing);
      const ht=f.ellipse.area ? "Height · "+livePercent(f.focus,player.playing) : "—";
      if (roundSize && lastSize!==sz) roundSize.textContent=lastSize=sz;
      if (roundHeight && lastHeight!==ht) roundHeight.textContent=lastHeight=ht;
    }
    if (echo) plot(m.t);
    if (!started) return;
    const cText="Round "+m.round+" of "+seq.rounds;
    const lText=Math.max(0,Math.ceil(total-player.elapsed()))+"s left";
    const pText=pct(bound(player.elapsed()/total));
    if (lastCount!==cText) count.textContent=lastCount=cText;
    if (lastLeft!==lText) left.textContent=lastLeft=lText;
    if (lastProgress!==pText) progress.style.width=lastProgress=pText;
    if (m.segment==="done") {finish();return;}
    const short=app.omLabels && sounds ? omCue(m.t,sounds) : undefined;
    if (m.segment==="prepare") {
      cue("Get ready",String(Math.ceil(m.left)),app.hideLetters ? "" : app.omLabels ? "om" : score.parsed.romanization,echo ? "Hum along with the guide line." : "Follow at a comfortable pace.");
    } else if (m.segment==="rest") {
      cue("Rest",String(Math.ceil(m.left)),"","The next round will start on its own.");
    } else if (f.ellipse) {
      const shape=shapeName(f.ellipse.v);
      if (!f.ellipse.area || app.hideLetters) cue("","","","");
      else if(short) cue(shape,short.label,short.detail,"");
      else cue(shape,passageLabel(score.parsed.timed,f),describeSound(f.active),"");
    } else {
      const step=score.steps[f.index];
      const s=step.syllable;
      cue(region(f.focus)+" · "+noteName(f.pitch)+" · "+Math.round(f.pitch)+" Hz",s.word,s.iast+" · "+s.plain,s.cue);
    }
    const index=m.segment==="sound" ? f.index : -1;
    if (flow && last!==index) {
      flow.children[last]?.classList.remove("current");
      last=index;
      const part=flow.children[index] as HTMLElement | undefined;
      if (part) {
        part.style.color="color-mix(in srgb,"+color(score.steps[index].estimate.y,!!score.parsed.spectrum)+" 52%,#fff)";
        part.classList.add("current");
        flow.scrollLeft=part.offsetLeft-(flow.clientWidth-part.offsetWidth)/2;
      }
    }
    const act=echo ? "Stop mic" : player.playing ? "Pause" : "Resume";
    if (lastAction!==act) action.textContent=lastAction=act;
  }
  function animate() {
    if (!active || done) return;
    draw();
    if (player.playing) raf=requestAnimationFrame(animate);
  }
  function begin() {
    if (!active || started) return;
    started=true;
    action.disabled=false;
    if (!document.hidden) player.start();
    animate();
  }
  document.addEventListener("visibilitychange",visibility);
  button("session-back").onclick=()=>practice(app,settings);
  action.onclick=()=>{
    if (done) {
      if (echo) practice(app,settings);
      else session(app,settings);
    } else if (echo) practice(app,settings);
    else {
      cancelAnimationFrame(raf);
      if (player.playing) player.pause();
      else player.start();
      animate();
    }
  };
  if (!score.parsed.axis) el("felt").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>reflect(app,i));
  player.load(score,sound,seq);
  player.onerror=message=>{toast(message);begin();};
  player.onready=begin;
  resize.observe(canvas);
  if (echo) {
    resize.observe(graph);
    cue("Pitch echo","…","","Waiting for microphone access");
    void mic.start(reading=>{
      if (!active || done || player.moment().segment!=="sound") return;
      const t=player.moment().t;
      const point=echoSample(score,t,reading);
      if (point) points.push(point);
      heard.push({...reading,time:t*sound.seconds});
    },error=>{
      if (!active || done) return;
      if (player.moment().segment==="done") {draw();return;}
      practice(app,settings);
      toast(error || "The microphone stopped.");
    },total+1,begin);
  } else if (settings.mode==="voice") {
    cue("Sound guide","…","","Preparing the guide");
    void player.enable(true);
  } else begin();
}
