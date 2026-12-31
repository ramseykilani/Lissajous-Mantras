import { decompose } from "../math/decomposition";
import { projectNormalizedCoordinate } from "../math/normalized";
import { button, el, input, pressed, heightPercent } from "../dom";
import { bound, quantize, sculptDepth, simplify, timingBounds } from "./model";
import { Chart, editableLane, type ChartMode } from "./chart";
import { describeSound, passageLabel, soundStrip } from "./strip";
import { focusName } from "../render/locations";
import { Spine, type Resolution } from "./body";
import { isCenterMap, maps, mapTitles } from "./centers";
import { canReadOm, omCue, omMarks } from "./readings";
import { figure, surface } from "./figure";
import { addKnot } from "./arrange";
import { icon, livePercent, noteName, range, toast } from "./ui";
import { workspace } from "./workspace";
import { appearance } from "./appearance";
import { showLight } from "./light";
import { CarrierView } from "./carrier-view";
import { carrierPanel } from "./carrier-panel";
import type { Studio } from "./studio";

export function stage(app:Studio) {
  const canvas=el<HTMLCanvasElement>("figure");
  const chart=new Chart(el<HTMLCanvasElement>("chart"));
  const spine=new Spine(el("spine"));
  const carrier=new CarrierView(el("carrier"),spine,button("carrier-caption"));
  button("carrier-caption").onclick=()=>carrierPanel(app);
  const {player,view}=app;
  const lenses=Array.from(el("lenses").querySelectorAll("button"));
  const levels=Array.from(el("resolution").querySelectorAll("button"));
  const centers=el<HTMLSelectElement>("centers");
  centers.replaceChildren(...maps.map(key=>new Option(mapTitles[key],key)));
  centers.onchange=()=>{if(isCenterMap(centers.value)) app.setCenters(centers.value);};
  const modes=Array.from(el("graph-mode").querySelectorAll("button"));
  const slider=input("seek");
  const activePhone=el("active-phone");
  const strip=soundStrip(app);
  const pages=workspace(app);
  const setAppearance=appearance(()=>{refresh();redraw();});
  const instrument=el("stage"), reading=button("light"), wash=button("spectrum-wash");
  wash.onclick=()=>{view.fixedInk=!view.fixedInk;refresh();redraw();};
  const query=new URL(location.href).searchParams;
  const bare=query.get("view")==="sweep";
  let letters=!bare;
  const sValue=el("flow-s"), areaValue=el("flow-area");
  const labels=button("letters"),aum=button("read-aum"),om=button("read-om");
  let pair:ReturnType<typeof omMarks>|undefined;
  const updateLabels=()=>{
    const full=canReadOm(app.score);
    pair=app.omLabels ? omMarks(app.score) : undefined;
    aum.hidden=om.hidden=!full;
    pressed(aum,letters && !pair);
    pressed(om,letters && !!pair);
    app.hideLetters=!!app.design.axis && !letters;
    el("stage").classList.toggle("unmarked",app.hideLetters);
    labels.textContent=full ? "None" : letters ? "Hide letters" : "Show letters";
    labels.title=full || letters ? "Hide letters" : "Show letters";
    labels.setAttribute("aria-label",labels.title);
    pressed(labels,!letters);
    modes[2].textContent=app.design.axis ? "Area" : "Wave";
    modes[2].title=app.design.axis ? "Filled area relative to the circle" : "Waveform";
    modes[3].title=app.design.axis ? "Optional voice guide in Hz" : "Pitch";
  };
  labels.onclick=()=>{letters=canReadOm(app.score) ? false : !letters;refresh();redraw();};
  aum.onclick=om.onclick=e=>{letters=true;view.omLabels=e.currentTarget===om;refresh();redraw();};
  const bodyNow=el("body-now");
  const phoneFocus=el("phone-focus");
  const phoneFocusText=phoneFocus.children[0];
  const knotsEl=el("knots");
  const playBtn=button("play");
  const soundBtn=button("sound");
  const clockEl=el("clock");
  let lastBody="", lastTip="", lastS="", lastArea="", wasBody:boolean|undefined;
  let field=surface(canvas);
  let scrubPlaying=false;
  let frameId=0;
  let resume=false;
  let playing:boolean | undefined, audible="";
  let lastClock="";
  let lastPhone="",activeIndex=-1;
  const resolutions:Resolution[]=[3,7,101];
  const graphs:ChartMode[]=["path","depth","wave","pitch"];
  function paint() {
    if (!app.score) return;
    const moment=player.moment(), t=moment.t;
    const resting=moment.segment==="rest";
    const f=resting ? {...app.score.pose(1),t,E:0} : app.score.pose(t);
    if(resting) field.ctx.clearRect(0,0,field.w,field.h);
    else figure(field,app.score,f,view);
    if (app.graphs) chart.draw(f);
    strip.paint(f);
    spine.draw(f);
    carrier.draw(f,resting);
    const silent=resting || (f.ellipse && !f.ellipse.area);
    if(f.ellipse) {
      showLight(instrument,reading,silent ? undefined : f.focus,view.fixedInk);
      const v=silent ? "—" : f.ellipse.v.toFixed(3);
      const a=livePercent(f.ellipse.area,player.playing);
      if(lastS!==v) sValue.textContent=lastS=v;
      if(lastArea!==a) areaValue.textContent=lastArea=a;
    }
    const cue=pair && !silent ? omCue(t,pair) : undefined;
    const label=resting ? "Rest" : cue ? cue.label : f.ellipse ? passageLabel(app.score.parsed.timed,f) : f.E<.055 ? "·":f.active.iast;
    const detail=silent ? "" : cue ? cue.detail : app.graphs && !f.ellipse ? Math.round(f.pitch)+" Hz" : describeSound(f.active);
    pages.paint(t,resting);
    const phone=label+detail;
    const p=f.harmonic ? projectNormalizedCoordinate(f.focus) : undefined;
    const area=f.ellipse ? app.location(f.focus) : p ? p.somatic.name : focusName(f.focus,view.level);
    const hover=silent ? "—" : f.ellipse ? "Height · "+livePercent(f.focus,player.playing) : label+"  ·  "+area+(p ? "  ·  "+Math.round(p.optical.nm)+" nm" : "");
    const tip="Predicted height from the base to the crown"+
      (f.ellipse && !silent && app.centers!=="continuous" ? " · Near "+area : "");
    if(lastTip!==tip) bodyNow.title=lastTip=tip;
    if (hover!==lastBody) {
      bodyNow.textContent=lastBody=hover;
      phoneFocus.hidden=!!silent;
      phoneFocusText.textContent=silent ? "" : area==="Height" ? heightPercent(f.focus) : area;
    }
    if (lastPhone!==phone) {
      activePhone.children[0].textContent=label;
      activePhone.children[1].textContent=detail;
      lastPhone=phone;
    }
    const index=resting ? -1 : f.index;
    if (index!==activeIndex) {
      const children=knotsEl.children;
      for (let i=0;i<children.length;i++) children[i].classList.toggle("live",i===index);
      activeIndex=index;
    }
    if (playing!==player.playing) {
      playing=player.playing;
      playBtn.innerHTML=icon(playing?"pause":"play");
      playBtn.setAttribute("aria-label",playing?"Pause":"Play");
    }
    const audioState = player.audible ? (player.loading?"Preparing":"Sound on"):"Sound off";
    if (audioState!==audible) {
      pressed(soundBtn,player.audible);
      soundBtn.innerHTML=icon(player.audible?"sound":"muted")+"<span>"+audioState+"</span>";
      soundBtn.setAttribute("aria-label",player.audible?"Mute guide":"Enable guide");
      audible=audioState;
    }
    const seconds=app.design.sound.seconds;
    const clock=resting ? "Rest "+(Math.ceil(moment.left*20)/20).toFixed(2).replace(/0$/,"")+"s" :
      (t*seconds).toFixed(player.playing ? 1 : 2)+" / "+seconds+"s";
    if (clock!==lastClock) {
      clockEl.textContent=clock;
      lastClock=clock;
    }
    range(slider,t);
  }
  function animate() {
    if (player.playing && !app.open && !document.hidden) {
      paint();
      frameId=requestAnimationFrame(animate);
    }
  }
  function redraw() {
    cancelAnimationFrame(frameId);
    paint();
    if (player.playing && !app.open && !document.hidden) frameId=requestAnimationFrame(animate);
  }
  app.plotUpdate=redraw;
  player.onready=redraw;
  player.onerror=msg=>{toast(msg);redraw();};
  new ResizeObserver(()=>{field=surface(canvas);redraw();}).observe(canvas);
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) {
      resume=player.playing;
      player.pause();
    } else if (resume && !app.open) player.start();
    redraw();
  });
  button("play").onclick=()=>{
    if (player.playing) player.pause();
    else player.start();
    redraw();
  };
  button("reset").onclick=()=>{player.seek(0);player.start();redraw();};
  button("sound").onclick=async()=>{
    const enable=!player.audible;
    await player.enable(enable);
    if (enable && !app.open && !document.hidden) player.start();
    redraw();
  };

  function scrub(t:number,phase:"start"|"move"|"end") {
    if (phase==="start") {
      scrubPlaying=player.playing;
      player.pause();
    }
    if (phase!=="end") {
      if (app.solo && (t<app.step.start || t>app.step.end)) app.toggleSolo();
      app.seek(t);
    } else if (scrubPlaying) {
      player.start();
      scrubPlaying=false;
    }
    redraw();
  }
  let sliding=false;
  slider.oninput=()=>{
    scrub(Number(slider.value),sliding?"move":"start");
    sliding=true;
  };
  slider.onchange=slider.onblur=slider.onpointercancel=()=>{
    if (sliding) scrub(0,"end");
    sliding=false;
  };
  chart.seek=scrub;
  chart.select=i=>app.select(i);
  chart.move=(i,at,y,first)=>{
    const limits=timingBounds(app.design.stops,i);
    app.edit(d=>{
      d.stops[i].at=bound(quantize(at),limits.min,limits.max);
      d.stops[i][view.graph==="depth" ? "depth":"y"]=quantize(y);
    },first,i);
    if (!player.playing) app.seek(app.step.at);
  };
  spine.onAdd=y=>addKnot(app,y);
  spine.onSelect=i=>app.select(i);
  spine.onMove=(i,y,first)=>{
    app.edit(d=>d.stops[i].y=y,first,i);
    if (!player.playing) app.seek(app.step.at);
  };
  function setDrawing(on:boolean) {
    chart.drawing=on;
    if (on && !editableLane(view.graph)) view.graph="path";
    pressed(button("draw"),on);
    button("draw").innerHTML=icon(on?"close":"pen")+(on?"Cancel":"Draw");
    if (on) toast(view.graph==="depth" ?
      "Draw across the knots to set their depth. Higher means deeper." : "Sketch from left to right. Higher on the graph means higher on the body.");
    refresh();
    redraw();
  }
  button("draw").onclick=()=>setDrawing(!chart.drawing);
  chart.commit=trace=>{
    const depth=view.graph==="depth";
    const stops=depth ? sculptDepth(app.design.stops,trace) : simplify(trace,undefined,!!app.design.axis);
    if (stops.length) {
      setDrawing(false);
      app.edit(d=>d.stops=stops,true,depth ? app.selected : 0);
      app.seek(app.step.at);
      toast(depth ? "Depth updated · Height and timing preserved" : stops.length===1 ? "One point placed. Drag to draw a longer path." : "Path drawn · "+stops.length+" knots");
    }
  };
  button("show-sounds").onclick=()=>{app.heightPlot=false;app.graphs=false;setDrawing(false);};
  button("show-height").onclick=()=>{app.heightPlot=true;app.graphs=false;setDrawing(false);};
  button("show-graphs").onclick=()=>{app.graphs=true;refresh();redraw();};
  button("solo").onclick=()=>app.toggleSolo();
  levels.forEach((b,i)=>b.onclick=()=>app.setLevel(resolutions[i]));
  modes.forEach((b,i)=>b.onclick=()=>{view.graph=graphs[i];setDrawing(false);});
  lenses.forEach(b=>b.onclick=()=>{view.lens=b.dataset.lens as typeof view.lens;refresh();redraw();});
  button("axis").onclick=()=>{view.angle=view.angle ? 0 : Math.PI/4;refresh();redraw();};
  let origin={x:0,y:0,yaw:0,tilt:0};
  canvas.onpointerdown=e=>{
    if (view.lens!=="space" || !e.isPrimary || e.button!==0) return;
    origin={x:e.clientX,y:e.clientY,yaw:view.yaw,tilt:view.tilt};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    view.yaw=origin.yaw+(e.clientX-origin.x)*.012;
    view.tilt=bound(origin.tilt+(e.clientY-origin.y)*.012,-1.5,1.5);
    redraw();
  };
  canvas.onpointerup=canvas.onpointercancel=()=>{if (view.lens==="space") {strip.refresh();redraw();}};
  function expanded(on:boolean) {
    document.body.classList.toggle("expanded",on);
    button("expand").innerHTML=icon(on?"close":"expand");
    const name=on?"Exit expanded view":"Expand visualizer";
    button("expand").title=name;
    button("expand").setAttribute("aria-label",name);
    pages.layout();
    if (on) window.scrollTo(0,0);
  }
  if(bare && app.design.axis) expanded(true);
  button("expand").onclick=()=>expanded(!document.body.classList.contains("expanded"));
  document.addEventListener("keydown",e=>{
    if (app.open || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
    if (e.code==="Space" && !(e.target instanceof HTMLButtonElement) && !(e.target instanceof Element && e.target.closest("summary"))) {
      e.preventDefault(); button("play").click();
    }
    if (e.key==="Escape") {
      if (chart.drawing) setDrawing(false);
      else expanded(false);
    }
    if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="z") {
      e.preventDefault();
      app.undo(e.shiftKey);
    }
  });

  function refresh() {
    const {score,body,design}=app;
    const {level,graph:mode}=view;
    if (!score) return;
    if ((!body || !editableLane(mode)) && chart.drawing) {
      chart.drawing=false;
      pressed(button("draw"),false);
      button("draw").innerHTML=icon("pen")+"Draw";
    }
    if (body!==wasBody) {
      wasBody=body;
      el("stage").classList.toggle("map-open",body);
    }
    el("stage").classList.toggle("graphs",app.graphs);
    el("stage").classList.toggle("composing",body);
    const heightPlot=!!design.axis && app.heightPlot;
    pressed(button("show-sounds"),!app.graphs && !heightPlot);
    pressed(button("show-height"),!app.graphs && heightPlot);
    pressed(button("show-graphs"),app.graphs);
    const axis=design.axis;
    if (!axis && view.lens==="fourier") view.lens="weave";
    if (axis && view.graph==="depth") view.graph="path";
    const activeGraph=view.graph;
    document.body.classList.toggle("shape-mode",!!axis);
    setAppearance(!!axis);
    el("shape-title").textContent=axis ? "Continuous map" : "Sound shape";
    button("show-sounds").textContent=axis ? "Shape s" : "Sounds";
    button("show-sounds").title=axis ? "Tall is 1, wide is 0. Shape s falls as body height rises." : "Sounds";
    pressed(wash,!view.fixedInk);
    updateLabels();
    el("map-title").textContent=axis ? (body ? "Body path":"Prediction") : body ? "Body path":design.spectrum ? "Spectrum":"Earlier map";
    if(axis) centers.value=app.centers;
    button("one-seed").hidden=(!axis && !design.spectrum) || !body || design.stops.length>3;
    button("one-seed").firstChild!.textContent=design.stops.length===1 ? "Find the closest sound " : "Fit one seed to these points ";
    button("spectrum").setAttribute("aria-label",axis ? "Shape and body hypothesis" : "Explore spectrum");
    button("spectrum-score").textContent=axis ? "Range "+heightPercent(axis.vertical)+" → "+heightPercent(axis.horizontal)+"  ›" : design.spectrum ?
      "Coherence "+Math.round(100*decompose(score.parsed).coherence)+"%  ›" : "Explore the new spectrum ›";
    el("visual-note").textContent=axis ? {
      orbit:"",
      fourier:"Filled oval, rotating complex phase and harmonic frequencies moving together.",
      weave:"The filled area shows this moment. The traces show the path.",
      space:"The same ovals, spaced through time. Drag to rotate.",
    }[view.lens] : {
      weave:"The bright line follows the sound. Faint lines show the whole phrase.",
      orbit:"Each sound has a shape. The gold dot traces it.",
      space:"Time runs through the figure from back to front.",
      fourier:"",
    }[view.lens];
    el("body-action").textContent=body ? (score.steps.length<7 ? "Drag a number or tap to add a point." : "Drag a number to move a point.") : "";
    el("body-action").hidden=!body;
    strip.refresh();
    levels.forEach((b,i)=>pressed(b,level===resolutions[i]));
    modes.forEach((b,i)=>pressed(b,activeGraph===graphs[i]));
    lenses.forEach(b=>{
      pressed(b,view.lens===b.dataset.lens);
      if (b.dataset.lens==="orbit") {
        b.textContent=axis ? "Area" : "Orbit";
        b.title=axis ? "The filled area fades to nothing at either end" : "The sound at this moment";
      }
      if (b.dataset.lens==="weave") {
        b.textContent=axis ? "Trail" : "Weave";
        b.title=axis ? "Layer the shapes over one breath" : "All the sounds woven together";
      }
    });
    button("axis").hidden=!!axis;
    button("axis").textContent=view.angle?"45°":"0°";
    canvas.classList.toggle("rotate",view.lens==="space");
    el("rotate-tip").hidden=view.lens!=="space";
    el("legend").hidden=!body || !editableLane(activeGraph);
    if (body && editableLane(activeGraph)) {
      const key=activeGraph==="path" ? "y" : "depth";
      const gap=score.steps.reduce((sum,s)=>sum+Math.abs(s.target![key]-s.estimate[key]),0)/score.steps.length;
      el("gap").textContent="Δ "+(gap*100).toFixed(1);
      button("legend").title="Average "+(key==="y" ? "height":"depth")+" gap in percentage points. Inspect all knots.";
    }
    button("draw").hidden=!body;
    pressed(button("solo"),app.solo);
    button("solo").hidden=score.steps.length<2 && !app.solo;
    button("solo").title="Loop "+app.step.syllable.iast;
    button("solo").innerHTML=icon("loop")+(app.solo ? "Exit solo" : "Solo");
    el("dev").textContent=score.parsed.label;
    el("iast").textContent=pair ? "om" : score.parsed.romanization;
    el("ipa").textContent=pair ? "Two landmarks" : "/"+score.parsed.ipa+"/";
    if (!axis) {
      const reports=app.reports.length;
      const reflect=button("reflect");
      if(reflect.lastChild?.nodeType===Node.TEXT_NODE) reflect.lastChild.textContent="Log sensation";
      el("map-label").textContent=(design.personal ? "Personal map" : "Base map")+(reports ? " · "+reports : "");
    }
    const audioLabel=axis ? "Sound & pacing" : app.graphs ? noteName(design.sound.root)+" · "+design.sound.seconds+"s" : "Sound settings";
    button("audio-settings").innerHTML=icon("adjust")+"<span>"+audioLabel+"</span>";
    activeIndex=-1;
    chart.update(score,body||app.solo ? app.selected : -1,activeGraph,app.hideLetters ? false : pair ? "om" : true);
    spine.update(score,app.selected,level,axis ? app.centers : undefined,view.fixedInk);
    carrier.update(score,app.centers,!!view.fixedInk);
    pages.sync();
  }
  return refresh;
}
