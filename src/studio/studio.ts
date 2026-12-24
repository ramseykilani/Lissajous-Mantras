import { initialAxis, risingAxis } from "../math/ellipse";
import { isCenterMap, levelFor, mapFor, nameAt, type CenterMap } from "./centers";
import { canReadOm } from "./readings";
import { button, el } from "../dom";
import { defaultDesign, patterns, type Design } from "./model";
import { perform, type Performance } from "./score";
import { axisPredictor, learn } from "./sounds";
import { defaultScene, Library, type Notebook, type Scene } from "./storage";
import { Player } from "./player";
import { repeatPhrase } from "./sequence";
import { sanskritMani, tibetanMani } from "../phonetics/recitations";
import { icons, toast } from "./ui";

type Snapshot = { design:Design; selected:number; scene?:Scene };

/** Mutations always create a new design. A drag or keystroke group records
 * one history entry. Library writes have their own explicit actions. */
export class Studio {
  design=defaultDesign();
  view:Scene={...defaultScene};
  selected=0;
  score!:Performance;
  library=new Library();
  player=new Player();
  solo=false;
  graphs=false;
  heightPlot:boolean;
  hideLetters=false;
  comparingSounds=false;
  private past:Snapshot[]=[];
  private future:Snapshot[]=[];
  private personal=learn([]);
  private spectralBase=learn([],true);
  private spectralPersonal=learn([],true);
  private base=learn([]);
  private refresh = ()=>{};
  private panel = el<HTMLDialogElement>("panel");
  private cleanup?:()=>void;
  private resume=false;
  private restoreFocus?:HTMLElement;
  private reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  plotUpdate = ()=>{};

  constructor() {
    try { this.library.read(); }
    catch { toast("Could not read Studio storage. The editor still works."); }
    this.updateMaps();
    const query=new URL(location.href).searchParams;
    this.heightPlot=query.get("plot")!=="shape";
    const map=query.get("map");
    if (map!=="legacy" && map!=="spectrum") {
      this.design.axis=initialAxis(query);
      const centers=query.get("centers");
      this.view.centers=isCenterMap(centers) ? centers : "chakras";
      if(query.get("wash")==="vermilion") this.view.fixedInk=true;
      this.view.level=levelFor(this.view.centers);
      if(query.get("labels")==="om" || query.get("labels")==="aum") this.view.omLabels=query.get("labels")==="om";
      this.design.personal=false;
      this.design.sound.range=0;
      this.design.sound.drone=0;
      this.design.sound.space=0;
      this.view.angle=0;
      const lens=query.get("lens");
      this.view.lens=lens==="fourier" || lens==="weave" || lens==="space" ? lens : "orbit";
    } else if (map==="spectrum") {
      this.design.spectrum=true;
      this.view.lens="orbit";
    }
    const text=query.get("mantra") || (query.get("view")==="mani" ?
      query.get("reading")==="tibetan" ? tibetanMani : sanskritMani : "");
    const example=patterns.find(p=>p.example===query.get("study"));
    // Keep text and body drafts independent, including after a mode switch.
    const single=patterns.find(p=>p.example==="single")!;
    this.design.stops=structuredClone((!text && example || single).stops);
    if (text || !example && query.get("mode")!=="body") {
      this.design.source="text";
      this.design.text=text?.slice(0,600) || "ॐ";
    } else if (example) {
      this.view.graph=example.example==="depth" && !this.design.axis ? "depth":"path";
      this.graphs=example!==single;
    }
    if (query.get("view")==="graphs") this.graphs=true;
    this.player.onerror=toast;
    this.panel.oncancel=e=>{e.preventDefault();this.close();};
    this.panel.querySelector("form")!.onsubmit=e=>{e.preventDefault();this.close();};
    this.panel.onclick=e=>{
      if (e.target!==this.panel) return;
      const r=this.panel.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) this.close();
    };
  }

  start(render:()=>void) {
    this.refresh=render;
    this.rebuild();
    this.seek(this.body ? this.step.at : this.design.axis && !this.reduced ? 0 : this.score.parsed.timed[1].t);
    if (!this.reduced) this.player.start();
  }
  get open() {return this.panel.open || this.comparingSounds;}
  pauseForSounds() {
    const resume=this.player.playing;
    this.comparingSounds=true;
    this.player.pause();
    this.plotUpdate();
    return ()=>{
      this.comparingSounds=false;
      if (resume && !this.open && !document.hidden) this.player.start();
      this.plotUpdate();
    };
  }
  secondaryPlayer() {
    const player=new Player();
    player.setVolume(this.player.level);
    player.onerror=toast;
    return player;
  }
  private updateMaps() {
    this.personal=learn(this.library.data.reports);
    this.spectralPersonal=learn(this.library.data.reports,true);
  }
  get reports() {return this.design.axis ? [] : this.library.data.reports.filter(r=>r.spectrum===this.design.spectrum);}
  get model() {
    if (this.design.axis) return axisPredictor(this.design.axis);
    if (this.design.spectrum) return this.design.personal ? this.spectralPersonal : this.spectralBase;
    return this.design.personal ? this.personal : this.base;
  }
  get step() {return this.score.steps[this.selected];}
  get knot() {return this.design.stops[this.selected];}
  get body() {return this.design.source==="body";}
  get centers() {return mapFor(this.view);}
  get omLabels() {
    return canReadOm(this.score) && (this.view.omLabels ?? /^oh?m$/i.test(this.design.text.trim()));
  }
  location(y:number) {return nameAt(this.centers,y);}
  setCenters(map:CenterMap) {
    this.view.centers=map;
    this.setLevel(levelFor(map));
  }
  private applyView(view:Scene) {
    delete this.view.centers;
    delete this.view.omLabels;
    delete this.view.fixedInk;
    Object.assign(this.view,view);
  }
  get sequence() {
    const sequence=repeatPhrase(this.design.sound);
    return this.solo ? {...sequence,from:this.step.start,to:this.step.end} : sequence;
  }

  setLevel(level:Scene["level"]) {
    this.view.level=level;
    this.sync();
  }
  private sync() {
    button("undo").disabled=!this.past.length;
    button("redo").disabled=!this.future.length;
    this.refresh();
    this.plotUpdate();
  }
  private rebuild() {
    const t=this.score ? this.player.moment().t : 0;
    this.score=perform(this.design,[],this.model);
    this.selected=Math.min(this.score.steps.length-1,Math.max(0,this.selected));
    const seq=this.sequence;
    const position = t>=seq.from && (t<seq.to || this.design.axis && t===seq.to && !this.player.playing) ? t : this.step.at;
    this.player.load(this.score,this.design.sound,seq,(position-seq.from)*this.design.sound.seconds);
    this.sync();
  }
  checkpoint() {
    this.past.push({design:this.design,selected:this.selected});
    if (this.past.length>80) this.past.shift();
    this.future=[];
  }
  edit(fn:(d:Design)=>void, record=true, selected?:number) {
    if (record) this.checkpoint();
    const next=structuredClone(this.design);
    fn(next);
    if (next.axis && next.axis.vertical>next.axis.horizontal) {
      next.axis=risingAxis(next.axis);
      toast("Opened with AUM rising. The saved original is unchanged.");
    }
    if (next.source!==this.design.source) this.solo=false;
    this.design=next;
    if (selected!==undefined) this.selected=selected;
    this.rebuild();
  }
  load(d:Design,scene?:Scene) {
    this.solo=false;
    this.edit(current=>{
      if (scene) {
        this.past.at(-1)!.scene={...this.view};
        this.applyView(scene);
      }
      delete current.axis;
      delete current.spectrum;
      delete current.voice;
      Object.assign(current,d);
    },true,0);
    this.seek(this.step.at);
  }
  undo(redo=false) {
    const previous=(redo ? this.future : this.past).pop();
    if (!previous) return;
    (redo ? this.past : this.future).push({design:this.design,selected:this.selected,scene:previous.scene ? {...this.view} : undefined});
    if (previous.scene) this.applyView(previous.scene);
    this.design=previous.design;
    this.selected=previous.selected;
    this.solo=false;
    this.rebuild();
  }
  changeBook(fn:(next:Notebook)=>void) {
    const prior=this.library.data;
    try {
      this.library.change(fn);
      this.updateMaps();
      this.rebuild();
      return true;
    } catch (error) {
      // A concurrent tab replaced this library. An old list's buttons
      // must never operate on the newly loaded indices.
      if (this.open && this.library.data!==prior) this.close();
      this.updateMaps();
      this.rebuild();
      toast(error instanceof Error ? error.message : "Could not update local storage.");
      return false;
    }
  }
  select(index:number, jump=true) {
    this.selected=index;
    if (this.solo) this.player.load(this.score,this.design.sound,this.sequence);
    if (jump) this.seek(this.step.at);
    this.sync();
  }
  seek(t:number) {
    const {from,to}=this.sequence;
    this.player.seek(Math.max(0,Math.min(t,this.design.axis ? to : to-1e-8)-from)*this.design.sound.seconds);
    this.plotUpdate();
  }
  toggleSolo() {
    this.solo=!this.solo;
    this.player.load(this.score,this.design.sound,this.sequence,this.solo ? 0 : this.step.at*this.design.sound.seconds);
    this.sync();
  }
  /** Replacement dialogs share one pause/resume boundary. */
  show(title:string,html:string,kind="",onClose?:()=>void) {
    if (!this.panel.open) {
      this.resume=this.player.playing;
      this.restoreFocus=document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
      this.player.pause();
    }
    this.cleanup?.();
    this.cleanup=onClose;
    el("panel-title").textContent=title;
    this.panel.className=kind;
    const content=el("panel-body");
    content.innerHTML=html;
    icons(content);
    if (!this.panel.open) this.panel.showModal();
    content.scrollTop=0;
    this.plotUpdate();
  }
  close(replay=this.resume) {
    this.cleanup?.();
    this.cleanup=undefined;
    document.body.append(el("toast"));
    this.panel.close();
    el("panel-body").replaceChildren();
    this.restoreFocus?.focus({preventScroll:true});
    if (replay && !document.hidden) this.player.start();
    this.plotUpdate();
  }
}
