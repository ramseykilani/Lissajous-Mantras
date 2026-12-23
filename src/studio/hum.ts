import { DEFAULT_VOICE, coordinateForPitch, type VoiceRange } from "../math/normalized";
import { button, el, input } from "../dom";
import { disc, line, surface } from "./figure";
import { color } from "./geometry";
import { exampleHum, scan, transcribe, type Reading } from "./listen";
import { Microphone } from "./microphone";
import { bound, inputRange, pct, simplify } from "./model";
import { perform, voiceRange } from "./score";
import type { Studio } from "./studio";
import { display, fader, icon, noteName, seconds } from "./ui";

type Sketch=ReturnType<typeof transcribe>;

function draw(canvas:HTMLCanvasElement,readings:Reading[],sketch:Sketch,limits?:VoiceRange) {
  const {ctx,w,h}=surface(canvas);
  const x=(t:number)=>12+t*(w-24),y=(v:number)=>12+(1-v)*(h-55);
  ctx.strokeStyle="#abcfcf22";
  for (const height of [0,.25,.5,.75,1]) line(ctx,x(0),y(height),x(1),y(height));
  const last=readings.at(-1);
  if (!last) {
    ctx.font="italic 17px Georgia,serif";
    ctx.fillStyle="#91aba9";
    ctx.textAlign="center";
    ctx.fillText("Try a steady tone or a rising hum",w/2,h/2,w-32);
    return;
  }
  const samples=sketch ? sketch.trace : readings.filter(p=>p.hz).map(p=>({
    at:p.time/14,y:coordinateForPitch(p.hz,limits ?? {low:80,high:640}),weight:bound(p.rms*7,.1,1),
  }));
  for (const s of samples) {
    ctx.globalAlpha=.25+.75*(s.weight ?? .7);
    disc(ctx,x(s.at),y(s.y),1+2*(s.weight ?? .7),color(s.y));
  }
  ctx.globalAlpha=1;
  if (sketch) {
    for (const k of sketch.stops) {
      disc(ctx,x(k.at),y(k.y),7,"#fbe4b2");
      disc(ctx,x(k.at),y(k.y),4,"#102328");
    }
  }
  const bar=(w-24)/32;
  const bars=sketch ? readings.reduce((result,r)=>result.map((v,i)=>Math.max(v,r.spectrum[i])),Array(32).fill(0)) :
    last.spectrum;
  bars.forEach((value,i)=>{
    const size=1+24*bound(Math.sqrt(value*8));
    ctx.fillStyle=color(i/31);
    ctx.fillRect(12+bar*i,h-8-size,bar*.7,size);
  });
}

export async function analyzeClip(file:File) {
  if (file.size>12*1024*1024) throw new Error("Choose a shorter audio file, up to 12 MB.");
  const context=new OfflineAudioContext(1,1,24000);
  const data=await context.decodeAudioData(await file.arrayBuffer());
  const channel=new Float32Array(Math.min(data.length,14*data.sampleRate));
  for (let i=0;i<data.numberOfChannels;i++) {
    const values=data.getChannelData(i);
    for (let j=0;j<channel.length;j++) channel[j]+=values[j]/data.numberOfChannels;
  }
  return scan(channel,data.sampleRate);
}

export function hum(app:Studio) {
  const mic=new Microphone();
  const guide=voiceRange(app.design.sound);
  const limits=inputRange(app.design) ?? DEFAULT_VOICE;
  let readings:Reading[]=[],sketch:Sketch=null;
  let active=true;
  const resize=new ResizeObserver(()=>refresh());
  const hide=()=>{if (document.hidden && mic.listening) stop();};
  app.show("Hum a path",`
    <p>Hum one note or glide through a melody. Studio maps pitch to height, volume to intensity and brightness to depth.</p>
    <div class="stack" ${(app.design.spectrum||app.design.axis)?"":"hidden"}>
      <label class="check"><input type="checkbox" id="fixed-hum" ${inputRange(app.design)?"checked":""}> Compare takes on the same pitch scale</label>
      <div id="hum-limits" class="row">
        <label>Low Hz <input id="hum-low" type="number" min="65" max="649" value="${limits.low}"></label>
        <label>High Hz <input id="hum-high" type="number" min="66" max="650" value="${limits.high}"></label>
        <button id="use-glide" class="plain highlight" ${app.design.sound.range?"":"disabled"}>Use guide range</button>
      </div>
      <small id="hum-range-note"></small>
    </div>
    <div class="hum-buttons">
      <button id="record" data-icon="mic">Start mic</button>
      <button id="clip">Audio file</button>
      <button id="example">Try example</button>
      <input type="file" accept="audio/*" id="clip-file" hidden>
    </div>
    <div class="callout">
      <div class="row"><h3 id="signal-title">Pitch & spectrum</h3><small id="signal-time">14s max</small></div>
      <canvas id="trace" aria-label="Detected pitch over time and frequency bands"></canvas>
      <small id="signal-status" role="status">Use the generated example to try this without a microphone.</small>
    </div>
    <div id="sketch" class="stack" hidden>
      <div class="row"><h3 id="sketch-count"></h3><small id="sketch-key"></small></div>
      <em class="proposal" id="proposal"></em>
      ${fader("detail","Knot limit",2,7,1)}
      <label class="check"><input id="follow" type="checkbox" checked><span id="follow-label">Match pitch and approximate duration</span></label>
      <button class="full accent" id="apply-voice" data-icon="path">Use this path</button>
    </div>
    <small>Analysis runs here. Studio keeps no recording and sends no audio. Mic access starts only when you ask and stops on close or when you switch tabs. A file uses its first 14 seconds, up to 12 MB.</small>
  `,"",()=>{
    active=false;
    mic.stop();
    resize.disconnect();
    document.removeEventListener("visibilitychange",hide);
  });
  const canvas=el<HTMLCanvasElement>("trace");
  const status=el("signal-status");
  const record=button("record"), file=input("clip-file");
  const fixed=input("fixed-hum");
  function interval():VoiceRange|undefined {
    const low=input("hum-low").valueAsNumber,high=input("hum-high").valueAsNumber;
    if (fixed.checked && low>=65 && high<=650 && high>=low+1) return {low,high};
  }
  function refresh() {
    if (active) draw(canvas,readings,sketch,interval());
  }
  function controls(loading=false) {
    button("example").disabled=button("clip").disabled=mic.listening || loading;
    record.disabled=loading;
    record.innerHTML=mic.listening ? icon("stop")+"Stop" : icon("mic")+"Start mic";
    record.classList.toggle("recording",mic.listening);
  }
  function clear() {
    readings=[];
    sketch=null;
    el("sketch").hidden=true;
    el("signal-time").textContent="14s max";
    el("signal-title").textContent="Pitch & spectrum";
    refresh();
  }
  const detail=input("detail");
  function adjust() {
    if (!sketch) return;
    const limit=Number(detail.value);
    display("detail",limit,String(limit));
    if (sketch.stops.length>1) sketch.stops=simplify(sketch.trace,limit);
    const {stops}=sketch;
    const score=perform({...app.design,source:"body",stops},[],app.model);
    el("sketch-count").textContent="Proposed path · "+stops.length;
    el("proposal").textContent=score.parsed.romanization;
    refresh();
  }
  detail.oninput=adjust;
  function resolve(error?:string) {
    if (!active) return;
    controls();
    const scale=interval();
    if (fixed.checked && !scale) {
      el("sketch").hidden=true;
      sketch=null;
      refresh();
      return;
    }
    sketch=transcribe(readings,scale);
    el("sketch").hidden=!sketch;
    if (error || !sketch) {
      status.textContent=error || "No sustained pitch found. Try a longer, clearer note in a quieter space.";
      refresh();
      return;
    }
    const {stops,root,range,duration,voiced}=sketch;
    detail.parentElement!.hidden=stops.length<=2;
    detail.value=String(Math.min(7,Math.max(3,Math.round(duration))));
    el("signal-time").textContent=seconds(duration);
    el("signal-title").textContent=scale?"Pitch on your scale":"Relative pitch";
    status.textContent="Rings mark the proposed knots · "+pct(voiced/readings.length)+" of frames voiced"+
      (scale && sketch.clipped ? " · "+pct(sketch.clipped/voiced)+" of voiced frames at a limit" : "");
    el("sketch-key").textContent=scale ? scale.low+"–"+scale.high+" Hz · "+root+" Hz center" : noteName(root)+" · "+root+" Hz · "+range+" st";
    adjust();
  }
  function scaleChanged() {
    el("hum-limits").hidden=!fixed.checked;
    el("hum-range-note").textContent=!fixed.checked ? "Each take is centered separately. A steady note lands in the middle." :
      interval() ? "Use your own low and high notes for root and crown. Each octave covers an equal distance. Out-of-range notes stay at the nearest end." :
      "Enter increasing limits from 65 to 650 Hz, at least 1 Hz apart.";
    el("follow-label").textContent=fixed.checked ? "Match approximate duration" : "Match pitch and approximate duration";
    if (readings.length && !mic.listening) resolve();
    else refresh();
  }
  fixed.onchange=input("hum-low").oninput=input("hum-high").oninput=scaleChanged;
  button("use-glide").onclick=()=>{
    input("hum-low").value=String(Math.max(65,Math.round(guide.low)));
    input("hum-high").value=String(Math.round(guide.high));
    scaleChanged();
  };
  scaleChanged();
  function stop() { mic.stop();resolve(); }
  record.onclick=()=>{
    if (mic.listening) return stop();
    clear();
    status.textContent="Waiting for your microphone…";
    void mic.start(reading=>{
      readings.push(reading);
      status.textContent=reading.hz ? noteName(reading.hz)+" · "+Math.round(reading.hz)+" Hz" : "Listening for pitch…";
      el("signal-time").textContent=seconds(reading.time)+" / 14s";
      refresh();
    },resolve);
    controls();
  };
  button("example").onclick=()=>{ clear();readings=exampleHum();resolve(); };
  button("clip").onclick=()=>file.click();
  file.onchange=async()=>{
    const selected=file.files?.[0];
    if (!selected) return;
    file.value="";
    clear();
    controls(true);
    status.textContent="Reading audio on this device…";
    try {
      readings=await analyzeClip(selected);
      resolve();
    } catch {
      resolve(selected.size>12*1024*1024 ? "Choose a file up to 12 MB." : "Could not decode that file. Try a short WAV or MP3.");
    }
  };
  button("apply-voice").onclick=()=>{
    if (!sketch) return;
    const {stops,root,range,duration}=sketch;
    app.edit(d=>{
      d.source="body";
      d.stops=stops;
      if (d.spectrum||d.axis) d.voice=interval() ?? "relative";
      if (input("follow").checked) {
        d.sound={...d.sound,...(fixed.checked ? {} : {root,range}),seconds:bound(Math.round(duration/.82),4,32)};
      }
    },true,0);
    app.seek(stops[0].at);
    app.close();
  };
  resize.observe(canvas);
  document.addEventListener("visibilitychange",hide);
  refresh();
}
