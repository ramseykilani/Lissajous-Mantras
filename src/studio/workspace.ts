import { button, el, pressed } from "../dom";
import { languageTag, profileFor } from "../phonetics/recitations";
import { icon } from "./ui";
import type { Studio } from "./studio";

const time = (seconds:number) => Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");

/** Keep one performance, timeline and set of player controls in Studio.
 * Restore the original controls when switching to a comparison edition. */
export function workspace(app:Studio) {
  const query=new URL(location.href).searchParams;
  const body=document.body;
  const editor=el("editor"), chooser=el<HTMLDialogElement>("chooser");
  const scroll=editor.querySelector<HTMLElement>(".scroll")!;
  let browsing=false,browseTop=0,pathTop=0;
  const main=document.querySelector("main")!;
  const wide=matchMedia("(min-width:960px)");
  const choose=button("choose"), details=button("details"), stage=el("stage");
  let opener=choose;
  const elapsed=el("elapsed"), length=el("length");
  const menu=el("studio-menu"), options=el("play-options");
  const locations=new Map<Node,Comment>();
  let current=false, editing=false, previousSource:boolean|undefined;
  let inspect=query.get("lens")==="fourier" || query.has("plot") || query.has("centers") || ["body","explore"].includes(query.get("view") ?? "");
  const bare=query.get("view")==="sweep";

  function move(node:Element,host:Element,before:ChildNode|null=null) {
    const anchor=document.createComment(node.id || node.className);
    node.before(anchor);
    locations.set(node,anchor);
    host.insertBefore(node,before);
  }
  function place(host:Element,...nodes:Element[]) {
    for(const node of nodes) move(node,host);
  }
  function mount() {
    const trigger=button("theme-toggle");
    move(button("library"),trigger.parentElement!,trigger);
    place(el("utterance"),el("active-phone"));
    place(el("compose-actions"),button("hum"),button("compare"));
    place(el("record-actions"),button("save"),button("export"));
    place(el("more-actions"),button("help"));
    place(el("notation"),el("readings"));
    place(document.querySelector(".body-heading")!,button("compare-maps"));
    place(el("play-actions"),button("audio-settings"),button("guide"),button("practice"));
    place(document.querySelector(".controls")!,button("sound"),button("reset"),button("play"),button("options"),button("expand"));
    place(document.querySelector(".progress")!,el("seek"));
    move(document.querySelector(".sources")!,editor,editor.firstChild);
    choose.title="Choose or edit a mantra";
    for (const [id,name,glyph] of [
      ["export","Export","download"],["help","How it works","help"],
      ["guide","Chanting guide","guide"],
      ["practice","Practice","practice"]
    ]) {
      const b=button(id);
      const old=document.createDocumentFragment();
      old.append(...b.childNodes);
      originals.set(b,old);
      b.innerHTML=icon(glyph)+name;
    }
  }
  const originals=new Map<Element,DocumentFragment>();
  function unmount() {
    setEditing(false);
    options.hidePopover();
    menu.hidePopover();
    for (const [node,anchor] of locations) anchor.replaceWith(node);
    locations.clear();
    for (const [node,original] of originals) node.replaceChildren(original);
    originals.clear();
    stage.classList.remove("details","bare-sweep");
    body.classList.remove("with-details");
    previousSource=undefined;
  }

  function layout() {
    if(!current) return;
    const expanded=body.classList.contains("expanded");
    const show=inspect && !expanded;
    details.setAttribute("aria-expanded",String(show));
    stage.classList.toggle("details",show);
    stage.classList.toggle("bare-sweep",bare && expanded);
    body.classList.toggle("with-details",show);
    // The dedicated browser borrows the editor's list. Opening it never
    // switches a body draft to text or adds anything to the undo history.
    editor.classList.toggle("browsing",browsing);
    el("editor-title").textContent=browsing ? "Browse mantras" : app.body ? "Your body path" : "Your mantra";
    button("dismiss-editor").setAttribute("aria-label",browsing ? "Close mantra browser" : "Close editor");
    const pinned=editing && !browsing && app.body && wide.matches && !expanded;
    body.classList.toggle("editing-path",pinned);
    choose.setAttribute("aria-expanded",String(editing && !browsing));
    if((editing || browsing) && !pinned && !expanded) {
      if(!chooser.open) {
        chooser.append(editor);
        chooser.showModal();
        scroll.scrollTop=0;
      }
    } else {
      if(chooser.open) chooser.close();
      if(editor.parentElement!==main) main.prepend(editor);
    }
  }
  function setEditing(show:boolean) {
    const leaving=browsing && !show;
    if(leaving) {
      browseTop=scroll.scrollTop;
      browsing=false;
    } else editing=show;
    layout();
    if(leaving && editing) scroll.scrollTop=pathTop;
    if(!show && !app.open && !body.classList.contains("expanded")) opener.focus({preventScroll:true});
  }
  details.onclick=()=>{
    inspect=!inspect;
    // Restore the selected timeline when putting away the detailed graphs.
    if(!inspect && app.graphs) button(app.heightPlot ? "show-height" : "show-sounds").click();
    layout();
    app.plotUpdate();
  };
  choose.onclick=()=>{
    opener=choose;
    setEditing(!editing);
  };
  button("end-solo").onclick=()=>app.toggleSolo();
  button("dismiss-editor").onclick=()=>setEditing(false);
  chooser.oncancel=e=>{e.preventDefault();setEditing(false);};
  chooser.onclick=e=>{
    if(e.target===chooser) setEditing(false);
  };
  wide.addEventListener("change",layout);
  button("browse-mantras").onclick=button("edit-phrase").onclick=e=>{
    opener=e.currentTarget===button("browse-mantras") ? button("browse-mantras") : button("menu-button");
    pathTop=scroll.scrollTop;
    browsing=true;
    layout();
    scroll.scrollTop=browseTop;
    if(matchMedia("(pointer:fine)").matches && !el("preset-search").hidden) {
      el("find-mantra").focus({preventScroll:true});
    }
  };
  button("edit-path").onclick=()=>{
    opener=button("menu-button");
    button("body-source").click();
    setEditing(true);
  };
  button("landscape").onclick=()=>{
    const plain=body.classList.toggle("plain-paper");
    pressed(button("landscape"),!plain);
  };
  for(const popover of [menu,options]) {
    popover.addEventListener("click",event=>{
      const action=(event.target as Element).closest("button,a");
      if(action && !action.closest("#notation,#appearance,#landscape,#spectrum-wash")) popover.hidePopover();
    },true);
  }
  editor.addEventListener("click",event=>{
    const item=(event.target as Element).closest("#presets [data-model], #sound-words [data-word]");
    if(current && item && (browsing || item.hasAttribute("data-model"))) setEditing(false);
  });
  el<HTMLTextAreaElement>("mantra").addEventListener("keydown",e=>{
    if(current && e.key==="Enter" && !e.isComposing && !e.shiftKey) {
      e.preventDefault();
      setEditing(false);
    }
  });
  document.addEventListener("keydown",e=>{
    if(!current || app.open || e.key!=="Escape") return;
    if(e.target instanceof HTMLInputElement && e.target.id==="find-mantra" && e.target.value && !e.isComposing) {
      e.preventDefault();
      button("clear-search").click();
      return;
    }
    if(chooser.open || options.matches(":popover-open") || menu.matches(":popover-open")) {
      e.stopPropagation();
    } else if(editing && !body.classList.contains("expanded")) {
      e.stopPropagation();
      setEditing(false);
    }
  },true);

  function sync() {
    if(!app.design.axis) {
      if(current) unmount();
      current=false;
      return;
    }
    if(!current) {
      current=true;
      mount();
      editing=app.body || query.has("set") || query.get("view")==="mani";
    }
    if(previousSource!==undefined && previousSource!==app.body) {
      editing=app.body ? wide.matches : !browsing && editor.contains(document.activeElement);
    }
    previousSource=app.body;
    const score=app.score;
    if(app.graphs) inspect=true;
    const script=score.parsed.label;
    const reading=app.omLabels ? "om" : score.parsed.romanization;
    const title=!app.body && reading.length>26 ? profileFor(script)?.title : undefined;
    const name=title ?? reading;
    el("selection-script").textContent=app.hideLetters || script===name || (title && script.length>34) ? "" : script;
    el("selection-script").lang=languageTag(script);
    el("selection-name").textContent=app.hideLetters ? (app.body?"Edit path":"Choose mantra") : name;
    choose.classList.toggle("long",name.length>12 || script.length>12 || (script!==name && name.length+script.length>18));
    button("end-solo").hidden=!app.solo;
    const action=app.body ? "Edit body path" : "Choose mantra";
    choose.title=app.hideLetters ? action : [action,title,reading].filter(Boolean).join(" · ");
    choose.setAttribute("aria-label",choose.title);
    button("edit-path").lastChild!.textContent=app.body ? "Edit body path" : "Create body path";
    length.textContent=time(app.design.sound.seconds);
    layout();
  }
  let lastStamp="";
  function paint(t:number,rest:boolean) {
    if(!current) return;
    const stamp=rest?"Rest":time(t*app.design.sound.seconds);
    if(lastStamp!==stamp) elapsed.textContent=lastStamp=stamp;
  }
  return {sync,paint,layout};
}
