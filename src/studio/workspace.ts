import { button, el, pressed } from "../dom";
import { icon } from "./ui";
import type { Studio } from "./studio";

const time = (seconds:number) => Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");

/** Keep one performance, timeline and set of player controls in Studio.
 * Restore the original controls when switching to a comparison edition. */
export function workspace(app:Studio) {
  const query=new URL(location.href).searchParams;
  const body=document.body;
  const editor=el("editor"), chooser=el<HTMLDialogElement>("chooser");
  const main=document.querySelector("main")!;
  const wide=matchMedia("(min-width:960px)");
  const choose=button("choose"), details=button("details"), stage=el("stage");
  const elapsed=el("elapsed"), length=el("length");
  const menu=el("studio-menu"), options=el("play-options");
  const locations=new Map<Node,Comment>();
  let current=false, editing=false, previousSource:boolean|undefined;
  let inspect=query.has("plot") || query.has("centers") || ["body","explore"].includes(query.get("view") ?? "");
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
    const trigger=button("menu-button");
    move(button("library"),trigger.parentElement!,trigger);
    place(el("utterance"),el("active-phone"));
    place(el("compose-actions"),button("hum"),button("compare"));
    place(el("record-actions"),button("save"),button("export"),button("my-map"));
    place(el("more-actions"),button("help"),document.querySelector(".mast .classic")!);
    place(el("notation"),el("readings"));
    place(document.querySelector(".body-heading")!,button("compare-maps"));
    place(el("play-actions"),button("audio-settings"),button("guide"),button("practice"));
    place(document.querySelector(".controls")!,button("sound"),button("reset"),button("play"),button("options"),button("expand"));
    place(document.querySelector(".progress")!,el("seek"));
    move(document.querySelector(".sources")!,editor,editor.firstChild);
    choose.title="Choose or edit a mantra";
    for (const [id,name,glyph] of [
      ["export","Export","download"],["help","How it works","help"],
      ["my-map","My observations","journal"],["guide","Chanting guide","guide"],
      ["practice","Practice","practice"]
    ]) {
      const b=button(id);
      if(id==="my-map") b.insertAdjacentHTML("afterbegin",icon(glyph));
      else {
        const old=document.createDocumentFragment();
        old.append(...b.childNodes);
        originals.set(b,old);
        b.innerHTML=icon(glyph)+name;
      }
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
    button("my-map").firstElementChild?.remove();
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
    // Inverse work keeps the editable targets next to their controls on desktop.
    const pinned=editing && app.body && wide.matches && !expanded;
    body.classList.toggle("editing-path",pinned);
    choose.setAttribute("aria-expanded",String(editing));
    if(editing && !pinned && !expanded) {
      if(!chooser.open) {
        chooser.append(editor);
        chooser.showModal();
        editor.querySelector<HTMLElement>(".scroll")!.scrollTop=0;
      }
    } else {
      if(chooser.open) chooser.close();
      if(editor.parentElement!==main) main.prepend(editor);
    }
  }
  function setEditing(show:boolean) {
    editing=show;
    layout();
    if(!show && !app.open && !body.classList.contains("expanded")) choose.focus({preventScroll:true});
  }
  details.onclick=()=>{
    inspect=!inspect;
    // Restore the selected timeline when putting away the detailed graphs.
    if(!inspect && app.graphs) button(app.heightPlot ? "show-height" : "show-sounds").click();
    layout();
    app.plotUpdate();
  };
  choose.onclick=()=>setEditing(!editing);
  button("end-solo").onclick=()=>app.toggleSolo();
  button("dismiss-editor").onclick=()=>setEditing(false);
  chooser.oncancel=e=>{e.preventDefault();setEditing(false);};
  chooser.onclick=e=>{
    if(e.target===chooser) setEditing(false);
  };
  wide.addEventListener("change",layout);
  button("edit-phrase").onclick=()=>{
    button("text-source").click();
    setEditing(true);
  };
  button("edit-path").onclick=()=>{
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
      if(action && !action.closest("#notation,#landscape,#spectrum-wash")) popover.hidePopover();
    },true);
  }
  editor.addEventListener("click",event=>{
    if(current && (event.target as Element).closest("#presets button")) setEditing(false);
  });
  el<HTMLTextAreaElement>("mantra").addEventListener("keydown",e=>{
    if(current && e.key==="Enter" && !e.isComposing && !e.shiftKey) {
      e.preventDefault();
      setEditing(false);
    }
  });
  document.addEventListener("keydown",e=>{
    if(!current || app.open || e.key!=="Escape") return;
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
      editing=app.body ? wide.matches : editor.contains(document.activeElement);
    }
    previousSource=app.body;
    const score=app.score;
    if(app.graphs) inspect=true;
    const name=app.omLabels ? "om" : score.parsed.romanization;
    const script=score.parsed.label;
    el("selection-script").textContent=app.hideLetters || script===name ? "" : script;
    el("selection-name").textContent=app.hideLetters ? (app.body?"Edit path":"Choose mantra") : name;
    choose.classList.toggle("long",name.length>12 || script.length>12);
    button("end-solo").hidden=!app.solo;
    const action=app.body ? "Edit body path" : "Choose mantra";
    choose.title=app.hideLetters ? action : action+" · "+name;
    choose.setAttribute("aria-label",choose.title);
    button("edit-path").lastChild!.textContent=app.body ? "Edit body path" : "Create body path";
    length.textContent=time(app.design.sound.seconds);
    layout();
  }
  function paint(t:number,rest:boolean) {
    if(!current) return;
    const stamp=rest?"Rest":time(t*app.design.sound.seconds);
    if(elapsed.textContent!==stamp) elapsed.textContent=stamp;
  }
  return {sync,paint,layout};
}
