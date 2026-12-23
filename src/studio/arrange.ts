import { button, el, input, pressed, heightPercent } from "../dom";
import { appendPoint, restOf, region, bound, insert, MAX_STOPS, neutralMap, patterns, quantize, timingBounds, gripLabel, type Stop } from "./model";
import { color } from "./geometry";
import { perform, remix } from "./score";
import { focusName } from "../render/locations";
import { repertoire } from "./presets";
import { profileFor, tibetanMani } from "../phonetics/recitations";
import { maniSelector } from "./mani-panel";
import { readingSelector } from "./pronunciation";
import { soundShelf } from "../sound-pairs";
import { readPair } from "../phonetics/comparisons";
import { display, esc, fader, icon, seconds, select, toast } from "./ui";
import type { Studio } from "./studio";

export function addKnot(app:Studio,y?:number) {
  if (!app.body) return;
  if (app.design.stops.length>=MAX_STOPS) {
    toast("Seven knots placed. Drag a number to move it.");
    return;
  }
  const stops=structuredClone(app.design.stops);
  const index=app.design.axis || app.design.spectrum ? appendPoint(stops,y) : insert(stops,y);
  app.edit(d=>d.stops=stops,true,index);
  app.seek(stops[index].at);
}

export function pin(app:Studio,word?:string) {
  const index=app.selected;
  app.edit(d=>{
    if (!word || d.stops[index].pin===word) delete d.stops[index].pin;
    else d.stops[index].pin=word;
  });
  app.seek(app.step.at);
}

/** Capture the start of a gesture once. Keyboard input and pointer drags
 * both produce input + change, even on touch-only devices. */
export function onRange(id:string,apply:(value:number,first:boolean)=>void) {
  const control=input(id);
  let first=true;
  control.oninput=()=>{
    apply(Number(control.value),first);
    first=false;
  };
  control.onchange=control.onblur=()=>{first=true;};
}

export function arrange(app:Studio) {
  const editor=el("editor").querySelector<HTMLElement>(".scroll")!;
  const editorTop=()=>{editor.scrollTop=0;};
  const pattern=select("pattern");
  const text=el<HTMLTextAreaElement>("mantra");
  const tunings = ["phase","openness","aspiration","connection"] as const;
  const grips = document.querySelectorAll<HTMLButtonElement>("[data-grip]");
  pattern.innerHTML='<option value="custom" disabled>Custom path</option>'+
    patterns.map((p,i)=>`<option value="${i}">${p.name}</option>`).join("");
  pattern.onchange=()=>{
    const preset=patterns[Number(pattern.value)];
    if (preset.example) app.view.graph=preset.example==="depth" && !app.design.axis ? "depth":"path";
    if ((preset.example==="depth" && !app.design.axis) || preset.example==="aum") app.graphs=true;
    app.edit(d=>d.stops=structuredClone(preset.stops),true,0);
    if (preset.example==="aum") toast("All knots are pinned to ॐ. Unpin one to let Studio match its target.");
    app.seek(app.step.at);
  };
  button("body-source").onclick=()=>{
    if (!app.body) {
      app.edit(d=>d.source="body",true,0);
      app.seek(app.step.at);
    }
    el("stage").classList.add("map-open");
    editorTop();
  };
  button("text-source").onclick=()=>{
    if (app.body) {
      app.edit(d=>d.source="text",true,0);
      app.seek(app.score.parsed.timed[1].t);
    } else text.focus();
    el("stage").classList.remove("map-open");
    editorTop();
  };
  button("to-stage").onclick=()=>window.scrollTo({top:0});
  button("to-editor").onclick=()=>el("editor").scrollIntoView();
  button("undo").onclick=()=>app.undo();
  button("redo").onclick=()=>app.undo(true);
  button("add").onclick=()=>addKnot(app);
  button("remove").onclick=()=>{
    if (app.design.stops.length>1) app.edit(d=>d.stops.splice(app.selected,1));
  };
  const reorder=(dir:number)=>{
    const i=app.selected,j=i+dir;
    app.edit(d=>{
      const a=d.stops[i], b=d.stops[j];
      d.stops[i]={...b,at:a.at};
      d.stops[j]={...a,at:b.at};
    },true,j);
    app.seek(app.step.at);
  };
  button("earlier").onclick=()=>reorder(-1);
  button("later").onclick=()=>reorder(1);
  grips.forEach(btn=>btn.onclick=()=>app.edit(d=>d.stops[app.selected].grip=btn.dataset.grip as Stop["grip"]));
  for (const key of ["y","depth","weight","at"] as const) {
    onRange(key,(value,first)=>{
      app.edit(d=>d.stops[app.selected][key]=value,first);
      if (!app.player.playing) app.seek(app.step.at);
    });
  }
  el("tune-sliders").innerHTML=tunings.map(key=>fader(key,key[0].toUpperCase()+key.slice(1),key==="connection"?0:-1,1,.01)).join("");
  for (const key of tunings) onRange(key,(value,first)=>app.edit(d=>d.tuning[key]=value,first));
  button("reset-tuning").onclick=()=>app.edit(d=>d.tuning={...neutralMap});
  let lastInput=0;
  text.oninput=()=>{
    app.edit(d=>d.text=text.value,!lastInput || performance.now()-lastInput>700,0);
    lastInput=performance.now();
  };
  text.onblur=()=>{lastInput=0;};
  button("remix").onclick=()=>{
    const stops=remix(app.score);
    app.edit(d=>{d.source="body";d.stops=stops;},true,0);
    if (!app.player.playing) app.seek(app.step.at);
    editorTop();
    window.scrollTo({top:0});
    toast("Original text kept in Mantra → Body.");
  };
  const updateReading=maniSelector(app);
  const tabs = Array.from(el("preset-tabs").querySelectorAll("button"));
  const query=new URL(location.href).searchParams;
  const pair=readPair(query.get("pair"));
  const use=(word:string)=>{
    if (app.solo) app.toggleSolo();
    app.edit(d=>{d.source="text";d.text=word;},true,0);
    app.seek(app.player.playing ? 0 : app.score.parsed.timed[1].t);
    if (matchMedia("(max-width:960px)").matches) window.scrollTo({top:0});
  };
  const updatePronunciation=readingSelector(app,use);
  const shelf=soundShelf(el("sound-words"),{
    use,pause:()=>app.pauseForSounds(),angle:()=>app.view.angle,level:()=>app.view.level,
    spectrum:()=>!!app.design.spectrum,
    pacing:()=>({seconds:app.design.sound.seconds,rest:restOf(app.design.sound)}),
    ellipse:()=>!!app.design.axis, location:y=>app.location(y),
    studio:word=>perform({...app.design,source:"text",text:word},[],app.model).parsed,
  });
  button("compare-nasals").onclick=()=>shelf.open(readPair("ai-nasal,aim"));
  const markSelection=()=>{
    if (!app.score) return;
    const label=app.score.parsed.label;
    shelf.highlight(label);
    el("presets").querySelectorAll("button").forEach(b=>pressed(b,b.dataset.model===label));
  };
  const showPresets=(index:number)=>{
    el("presets").classList.toggle("phrases",index===0);
    tabs.forEach((b,i)=>pressed(b,i===index));
    const words=index===repertoire.length;
    el("sound-words").hidden=!words;
    el("presets").hidden=words;
    button("compare-nasals").hidden=index!==1;
    button("compare-mu").hidden=index!==2 && index!==0;
    el("presets").replaceChildren(...(repertoire[index] ?? []).map(([name,word])=>{
      const b=document.createElement("button");
      b.dataset.model=word;
      const reading=profileFor(word);
      b.innerHTML=`<span>${esc(name)}</span><small>${reading && index!==1 ? esc(reading.language)+" · " : ""}<bdi>${esc(word)}</bdi></small>`;
      b.onclick=()=>use(word);
      return b;
    }));
    markSelection();
  };
  tabs.forEach((b,i)=>b.onclick=()=>showPresets(i));
  showPresets(pair || query.get("set")==="om" ? repertoire.length : query.get("set")==="world" ? 2 : query.get("set")==="bija" ? 1 : 0);
  if (pair) queueMicrotask(()=>shelf.open(pair));
  else if (query.get("set")==="om" && matchMedia("(max-width:960px)").matches) {
    queueMicrotask(()=>el("preset-tabs").scrollIntoView());
  }

  function list() {
    const container=el("knots");
    while (container.children.length>app.design.stops.length) container.lastElementChild!.remove();
    app.design.stops.forEach((s,i)=>{
      let b=container.children[i] as HTMLButtonElement | undefined;
      if (!b) {
        b=document.createElement("button");
        b.className="knot";
        b.onclick=()=>app.select(i);
        container.append(b);
      }
      b.style.setProperty("--shade",color(s.y,!!(app.design.axis||app.design.spectrum)));
      pressed(b,i===app.selected);
      const sound=app.score.steps[i].syllable;
      b.innerHTML=`<span class="number">${i+1}</span>
          <span class="part">${app.design.axis ? app.centers==="continuous" ? heightPercent(s.y) : app.location(s.y) : app.design.spectrum ? region(s.y) : focusName(s.y,app.view.level)}<small>${gripLabel[s.grip]} · ${seconds(s.at*app.design.sound.seconds)}</small></span>
        <span class="syllable">${s.pin ? icon("lock"):""}${esc(sound.iast)}</span>`;
    });
  }

  function options() {
    const i=app.selected, locked=app.knot.pin;
    const choices=app.score.plan!.options[i];
    const alternatives=choices.filter(c=>c.sound.word!==app.step.syllable.word);
    const unique=app.design.axis ? alternatives : alternatives.filter(c=>c.sound.onset!==app.step.syllable.onset);
    const display=[app.step.syllable];
    for (const {sound} of [...unique,...alternatives]) {
      if (display.length===3) break;
      if (!display.some(s=>s.iast===sound.iast)) display.push(sound);
    }
    el("seed-title").textContent=locked ? "Pinned sound":"Suggested sounds";
    el("seed-reason").textContent=locked ? "Pinned as you move. Unpin to match the point again." :
      { Tight:"Tight favors an open vowel.", Heavy:"Heavy favors an airy release.", Unsettled:"Buzzing favors a hum at the end." }[app.knot.grip];
    if (app.design.axis && !locked) {
      const y=app.step.estimate.y;
      const gap=Math.abs(y-app.knot.y);
      const tied=choices.filter(m=>Math.abs(m.local-choices[0].local)<1e-12).length;
      el("seed-reason").textContent=`Predicted ${heightPercent(y)} up · ${(gap*100).toFixed(1)} points from target.`+
        (tied>1 ? ` ${tied} sounds tie.` : "");
    }
    el("seeds").replaceChildren(...display.map((s,i)=>{
      const b=document.createElement("button");
      b.innerHTML=`${locked?icon("lock"):""}${esc(s.iast)}${locked?" · Unpin":""}`;
      if (i===0) b.className="selected";
      b.title=locked ? "Unpin syllable" : "Pin "+s.iast+" to this knot";
      b.onclick=()=>pin(app,s.word);
      return b;
    }));
  }

  return function renderEditor() {
    const {design:d,body,selected}=app;
    pressed(button("body-source"),body);
    pressed(button("text-source"),!body);
    button("to-editor").textContent=body?"Edit":"Words";
    el("editor-title").textContent=body?"Your body path":"Your mantra";
    el("path-edit").hidden=!body;
    el("text-edit").hidden=body;
    el("tuning").hidden=!!d.axis;
    if (!body) {
      if (text.value!==d.text) text.value=d.text;
      markSelection();
      updateReading();
      updatePronunciation();
      text.rows=(d.text!==tibetanMani && d.text.length>16) || d.text.includes("\n") ? 2 : 1;
      const unknown=app.score.parsed.unknown;
      el("warning").textContent=unknown.length ? "Unrecognized symbols · "+unknown.join(" ")+(app.score.parsed.label==="ॐ" ? ". Showing A–U–M." : "") :
        !text.value.trim() ? "Using the default ॐ." : d.axis && /^oh?m$/i.test(text.value.trim()) ? "OM and AUM label one sweep. Type /om/ for a sustained o then m." : "";
      return;
    }
    el("point-options-title").textContent=d.axis ? "Timing" : "Depth & timing";
    const depthOption=pattern.querySelector<HTMLOptionElement>(`option[value="${patterns.findIndex(p=>p.example==="depth")}"]`);
    if (depthOption) depthOption.hidden=!!d.axis;
    const fields: (keyof Stop)[]=["y","depth","grip","at","weight","pin"];
    const match=patterns.findIndex(p=>p.stops.length===d.stops.length &&
      p.stops.every((s,i)=>fields.every(k=>s[k]===d.stops[i][k])));
    pattern.value=match<0 || (d.axis && patterns[match]?.example==="depth") ? "custom":String(match);
    el("count").textContent=d.stops.length+" / "+MAX_STOPS;
    button("add").disabled=d.stops.length===MAX_STOPS;
    button("remove").disabled=d.stops.length===1;
    button("earlier").disabled=selected===0;
    button("later").disabled=selected===d.stops.length-1;
    list();
    el("editing").textContent="Point "+(selected+1)+" · Feeling";
    for (const id of ["earlier","later","remove"]) button(id).hidden=d.stops.length===1;
    const s=app.knot;
    grips.forEach(btn=>pressed(btn,s.grip===btn.dataset.grip));
    const {min,max}=timingBounds(d.stops,selected);
    input("at").min=String(min);
    input("at").max=String(max);
    input("at").disabled=min===max;
    for (const k of ["y","depth","weight"] as const) display(k,s[k],d.axis && k==="y" ? heightPercent(s.y) : undefined);
    display("at",bound(quantize(s.at),min,max),seconds(s.at*d.sound.seconds));
    input("phase").parentElement!.firstChild!.textContent=d.spectrum?"Place":"Phase";
    for (const key of tunings) display(key,d.tuning[key],d.tuning[key].toFixed(2));
    options();
  };
}
