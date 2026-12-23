import { profileFor } from "./phonetics/recitations.js";
import { repertoire } from "./studio/presets.js";

// One catalogue supplies the three main tabs in both editions.
["mantras","bija","world"].forEach((tab,i)=>{
  const grid=document.querySelector<HTMLElement>("#tab-"+tab+" .presets")!;
  for(const [title,label] of repertoire[i]) {
    const reading=profileFor(label)!;
    const button=document.createElement("button");
    button.className="preset";
    button.dataset.mantra=label;
    button.title=reading.language+" · ["+reading.parts.map(p=>p.ipa).join(" ")+"]";
    const line=(cls:string,text:string)=>{
      const entry=document.createElement("span");
      entry.className="preset-"+cls;
      entry.dir="auto";
      entry.textContent=text;
      button.append(entry);
    };
    line(i===2?"label":"iast",title);
    if(i===2 || reading.id==="mani" || reading.id==="peme") line("tradition",reading.language);
    line("deva",label);
    grid.append(button);
  }
});

const tabs = document.querySelectorAll<HTMLButtonElement>(".tab");
const tabContents = document.querySelectorAll<HTMLDivElement>(".tab-content");

// Tabs logic (ARIA tabs pattern: roving focus, arrow-key navigation)
const tabList = Array.from(tabs);

function activateTab(tab: HTMLButtonElement): void {
  tabList.forEach(t => {
    const active = t === tab;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", active ? "true" : "false");
    t.tabIndex = active ? 0 : -1;
  });
  tabContents.forEach(c => c.classList.remove("active"));

  const targetId = tab.dataset.target;
  if (targetId) {
    document.getElementById(targetId)?.classList.add("active");
  }
}

tabList.forEach((tab, index) => {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const next = tabList[(index + delta + tabList.length) % tabList.length]!;
    next.focus();
    activateTab(next);
  });
});
