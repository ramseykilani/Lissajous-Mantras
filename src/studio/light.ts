import { visibleLight } from "../math/optics";

/** Paper pigments are a display interpretation of the CIE observer data.
 * Keep the spectral hue in Oklab. Use a printable lightness and chroma,
 * instead of hard clipping long intervals of the spectrum to one primary.
 * Matrices from https://www.w3.org/TR/css-color-4/#color-conversion-code */
function pigmentColor([x,y,z]: readonly number[]) {
  const l=Math.cbrt(.819022438*x+.361906260*y-.128873782*z);
  const m=Math.cbrt(.032983654*x+.929286862*y+.036144666*z);
  const s=Math.cbrt(.048177189*x+.264239532*y+.633547828*z);
  const a=1.977998495*l-2.428592205*m+.450593710*s;
  const b=.025904037*l+.782771766*m-.808675766*s;
  const length=Math.hypot(a,b), u=a/length, v=b/length;
  // Compress luminance so deep reds and violets still reveal the fibers.
  // Keep yellow light enough to read as gold on the ivory paper.
  const lightness=.425+.192*y**.17+.128*Math.max(0,v)**5;
  function channels(chroma:number) {
    const A=chroma*u, B=chroma*v;
    const L=(lightness+.396337777*A+.215803757*B)**3;
    const M=(lightness-.105561346*A-.063854173*B)**3;
    const S=(lightness-.089484178*A-1.291485548*B)**3;
    return [
      4.076741662*L-3.307711591*M+.230969929*S,
      -1.268438005*L+2.609757401*M-.341319397*S,
      -.004196086*L-.703418615*M+1.707614701*S
    ];
  }
  // Reduce only chroma until the pigment fits sRGB, with a little headroom.
  let lo=0, hi=.195;
  for(let i=0;i<10;i++) {
    const mid=(lo+hi)/2;
    if(channels(mid).every(c=>c>=.004 && c<=.99)) lo=mid;
    else hi=mid;
  }
  return "#"+channels(lo).map(c=>Math.round(255*(1.055*c**(1/2.4)-.055)).toString(16).padStart(2,"0")).join("");
}

/** The wash, indicator and readout share this one prediction. */
export function lightAt(height:number) {
  const light=visibleLight(height);
  return {...light,color:pigmentColor(light.XYZ)};
}

export type Light=ReturnType<typeof lightAt>;
export function lightLabel(light:Light,precision=0) {
  return light.thz.toFixed(precision)+" THz · "+light.nm.toFixed(precision)+" nm";
}

/** At rest the previous height must disappear with the drawing. */
export function showLight(host:HTMLElement,label:HTMLElement,height:number|undefined,fixedInk=false) {
  const light=height===undefined || fixedInk ? undefined : lightAt(height);
  const text=light ? lightLabel(light) : "";
  if(label.hidden!==fixedInk) label.hidden=fixedInk;
  if(text!==label.textContent) label.textContent=text;
  if(light) {
    if(host.style.getPropertyValue("--live-ink")!==light.color) host.style.setProperty("--live-ink",light.color);
  } else host.style.removeProperty("--live-ink");
}
