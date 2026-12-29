import { button, el, input, pressed } from "../dom";
import { languageTag, profileFor, recitation, type Recitation } from "../phonetics/recitations";
import { categories, collections, findPresets, presetName, repertoire, type Category } from "./presets";
import { esc, icon } from "./ui";

const earlier={all:"Mantras",bija:"Bīja",world:"World",om:"Om & Amen"};

/** Browsing changes only this list. Selecting a reading sends its canonical
 * label through the same undo, playback and pronunciation path as typing. */
export function presetBrowser(use:(label:string)=>void,initial:string|null) {
  const tabs=el("preset-tabs"), results=el("presets"), search=input("find-mantra");
  const overview=el("preset-overview"), toggle=button("toggle-collections");
  const clear=button("clear-search"), empty=el("no-presets"), reset=button("reset-presets");
  const tools=el("preset-tools"), scroll=tools.closest<HTMLElement>(".scroll");
  const cards=new Map<string,HTMLButtonElement>();
  let category:Category=initial==="other" ? "world" : initial && Object.hasOwn(categories,initial) ? initial as Category : "all";
  let current:boolean|undefined,selected="";

  function card(r:Recitation,content:string) {
    const b=document.createElement("button");
    b.dataset.model=r.label;
    b.innerHTML=content;
    pressed(b,r.label===selected);
    b.onclick=()=>use(r.label);
    cards.set(r.label,b);
    return b;
  }

  function row({reading:r,ipa}:{reading:Recitation;ipa:string}) {
    const name=presetName(r);
    const b=card(r,`<span>${esc(name)}</span><small>${esc(r.language)}</small>
      ${r.title ? `<em>${esc(r.reading)}</em>` : ""}
      ${r.label===name ? "" : `<bdi dir="auto" lang="${languageTag(r.label)}">${esc(r.label)}</bdi>`}`);
    b.title=r.reading+" · ["+ipa+"]";
    return b;
  }

  function updateToggle() {
    const expanded=!results.querySelector("details:not([open])");
    toggle.textContent=expanded ? "Collapse all" : "Expand all";
    toggle.setAttribute("aria-expanded",String(expanded));
  }
  function revealStart() {
    // Return to the first result without hiding any visible editor fields.
    if(!current || !scroll?.scrollTop) return;
    const list=results.hidden ? el("sound-words") : results;
    const clipped=tools.getBoundingClientRect().bottom-list.getBoundingClientRect().top;
    if(clipped>0) scroll.scrollTop-=clipped;
  }
  function filter(next:Category,query:string) {
    category=next;
    search.value=query;
    populate();
    search.focus();
  }
  function populate() {
    revealStart();
    const words=category==="om",legacyIndex=category==="bija" ? 1 : category==="world" ? 2 : 0;
    for(const b of tabs.querySelectorAll("button")) pressed(b,b.value===category);
    el("sound-words").hidden=!words;
    results.hidden=words;
    results.classList.toggle("phrases",!!current || legacyIndex===0);
    button("compare-nasals").hidden=category!=="bija";
    button("compare-mu").hidden=!(category==="all" || category==="buddhist" || category==="world");
    el("preset-search").hidden=overview.hidden=words || !current;
    empty.hidden=true;
    clear.hidden=!search.value;
    cards.clear();
    results.replaceChildren();
    if(words) return;
    if(!current) {
      for(const [name,word] of repertoire[legacyIndex]) {
        const r=profileFor(word)!;
        results.append(card(r,`<span>${esc(name)}</span><small>${legacyIndex!==1 ? esc(r.language)+" · " : ""}<bdi>${esc(word)}</bdi></small>`));
      }
      return;
    }
    const groups=findPresets(category,search.value);
    // Keep the unfiltered index short. A search always reveals every hit.
    for(const group of groups) {
      const section=document.createElement("details");
      const summary=document.createElement("summary");
      const prefix=category==="all" && group.tradition!=="world" ? categories[group.tradition]+" · " : "";
      summary.innerHTML=`<strong>${esc(prefix+group.name)}</strong><small>${group.entries.length}</small>${icon("down")}`;
      section.open=!!search.value.trim() || category==="bija" || group.entries.some(({reading})=>reading.label===selected);
      section.append(summary,...group.entries.map(row));
      section.ontoggle=updateToggle;
      results.append(section);
    }
    if(search.value.trim()) {
      button("compare-mu").hidden=!["mu","mu-rounded","mu-unrounded"].some(id=>cards.has(recitation(id).label));
      button("compare-nasals").hidden=category!=="bija" || !cards.has(recitation("ai-nasal").label);
    }
    el("preset-count").textContent=cards.size+(cards.size===1 ? " reading" : " readings");
    toggle.hidden=!groups.length;
    empty.hidden=!!groups.length;
    if(!groups.length) {
      const elsewhere=category!=="all" && findPresets("all",search.value).length>0;
      reset.textContent=elsewhere ? "Search all traditions" : "Show all readings";
      reset.onclick=()=>filter("all",elsewhere ? search.value : "");
    }
    updateToggle();
  }

  // Leave room for the first results above a touch keyboard.
  search.onfocus=()=>{
    if(!scroll || !matchMedia("(pointer:coarse)").matches) return;
    const heading=scroll.querySelector<HTMLElement>(".section-head");
    if(!heading) return;
    const gap=tools.getBoundingClientRect().top-heading.getBoundingClientRect().bottom;
    if(gap>0) scroll.scrollTop+=gap;
  };
  search.oninput=populate;
  search.onkeydown=e=>{
    if(e.isComposing || (e.key!=="Enter" && e.key!=="ArrowDown")) return;
    e.preventDefault();
    const section=results.querySelector<HTMLDetailsElement>("details[open]") ?? results.querySelector("details");
    if(!section) return;
    section.open=true;
    const first=section.querySelector("button");
    if(e.key==="Enter" && cards.size===1) first?.click();
    else first?.focus();
  };
  clear.onclick=()=>filter(category,"");
  toggle.onclick=()=>{
    revealStart();
    const expand=toggle.getAttribute("aria-expanded")!=="true";
    for(const section of results.querySelectorAll("details")) section.open=expand;
    updateToggle();
  };

  return (studio:boolean,label:string)=>{
    if(current!==studio) {
      // Old World links also named Mu, Gate Gate and Shanti.
      if(current===undefined && studio && initial==="world" && repertoire[2].some(([,word])=>word===label)) {
        const group=collections.find(g=>g.entries.some(({reading})=>reading.label===label));
        if(group) category=group.tradition;
      }
      current=studio;
      selected=label;
      const choices=studio ? categories : earlier;
      if(!Object.hasOwn(choices,category)) category="all";
      tabs.replaceChildren(...Object.entries(choices).map(([key,name])=>{
        const tab=document.createElement("button");
        tab.value=key;
        tab.textContent=name;
        tab.setAttribute("aria-controls",key==="om" ? "sound-words" : "presets");
        if(key==="bija") tab.title="Seed sounds";
        if(key==="world" && studio) tab.title="Other traditions";
        tab.onclick=()=>{
          category=key as Category;
          populate();
        };
        return tab;
      }));
      populate();
    } else if(selected!==label) {
      const previous=cards.get(selected),next=cards.get(label);
      if(previous) pressed(previous,false);
      if(next) {
        pressed(next,true);
        const section=next.closest("details");
        if(section) section.open=true;
      }
      selected=label;
    }
  };
}
