import { button, el, pressed } from "../dom";
import { day, night } from "./palette";
import { icon } from "./ui";

const key="lissajous.studio.theme";
// Paused sessions and comparison charts have their own canvas layers.
export const appearanceChanges=new EventTarget();

export type Theme="system"|"light"|"dark";
export function preference(value:string|null|undefined):Theme {
  return value==="light" || value==="dark" ? value : "system";
}

export function isDark(choice:Theme,systemDark:boolean) {
  return choice==="system" ? systemDark : choice==="dark";
}

/** The early script in index.html handles first paint. This preference belongs
 * to the browser, outside the performance, undo history and saved pieces. */
export function appearance(redraw:()=>void) {
  const root=document.documentElement;
  const media=matchMedia("(prefers-color-scheme: dark)");
  const toggle=button("theme-toggle");
  const choices=el("theme-choices").querySelectorAll("button");
  const tint=document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
  let choice=preference(root.dataset.theme);
  let enabled:boolean|undefined;

  function apply() {
    const dark=!!enabled && isDark(choice,media.matches);
    const changed=root.classList.contains("dark")!==dark;
    root.classList.toggle("dark",dark);
    tint.content=enabled ? (dark ? night : day).paper : "#081518";
    toggle.innerHTML=icon(dark ? "sun" : "moon");
    toggle.title=dark ? "Switch to light mode" : "Switch to dark mode";
    toggle.setAttribute("aria-label",toggle.title);
    choices.forEach(b=>pressed(b,b.value===choice));
    return changed;
  }
  function update() {
    if(!apply()) return;
    redraw();
    appearanceChanges.dispatchEvent(new Event("change"));
  }
  function choose(next:Theme) {
    choice=next;
    if(next==="system") delete root.dataset.theme;
    else root.dataset.theme=next;
    try {
      if(next==="system") localStorage.removeItem(key);
      else localStorage.setItem(key,next);
    } catch { /* File URLs and private browsers can still switch in this tab. */ }
    // A preview link may set a starting theme. A manual choice wins on reload.
    const url=new URL(location.href);
    if(url.searchParams.has("theme") && location.protocol!=="file:") {
      url.searchParams.delete("theme");
      history.replaceState(history.state,"",url);
    }
    update();
  }
  toggle.onclick=()=>choose(isDark(choice,media.matches) ? "light" : "dark");
  choices.forEach(b=>b.onclick=()=>choose(preference(b.value)));
  media.addEventListener("change",()=>{
    if(choice==="system") update();
  });

  // A saved piece can take the user to an earlier edition and back again.
  return (studio:boolean)=>{
    if(studio===enabled) return;
    enabled=studio;
    apply();
  };
}
