import { visibleLight } from "../math/optics";

/** Paper pigments are a display interpretation of the CIE observer data.
 * Keep the spectral hue in Oklab. Use a printable lightness and chroma,
 * instead of hard clipping long intervals of the spectrum to one primary.
 * Matrices from https://www.w3.org/TR/css-color-4/#color-conversion-code */
const hex = (c: number) => {
  const v = Math.round(255 * (1.055 * c ** (1 / 2.4) - .055));
  return (v < 16 ? "0" : "") + v.toString(16);
};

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
  const dL = .396337777 * u + .215803757 * v;
  const dM = -.105561346 * u - .063854173 * v;
  const dS = -.089484178 * u - 1.291485548 * v;
  // Reduce only chroma until the pigment fits sRGB, with a little headroom.
  let lo=0, hi=.195;
  for(let i=0;i<10;i++) {
    const mid=(lo+hi)*.5;
    const lv = lightness + mid * dL, L = lv * lv * lv;
    const mv = lightness + mid * dM, M = mv * mv * mv;
    const sv = lightness + mid * dS, S = sv * sv * sv;
    const r = 4.076741662 * L - 3.307711591 * M + .230969929 * S;
    const g = -1.268438005 * L + 2.609757401 * M - .341319397 * S;
    const bl = -.004196086 * L - .703418615 * M + 1.707614701 * S;
    if(r>=.004 && r<=.99 && g>=.004 && g<=.99 && bl>=.004 && bl<=.99) lo=mid;
    else hi=mid;
  }
  const lv = lightness + lo * dL, L = lv * lv * lv;
  const mv = lightness + lo * dM, M = mv * mv * mv;
  const sv = lightness + lo * dS, S = sv * sv * sv;
  const r = 4.076741662 * L - 3.307711591 * M + .230969929 * S;
  const g = -1.268438005 * L + 2.609757401 * M - .341319397 * S;
  const bl = -.004196086 * L - .703418615 * M + 1.707614701 * S;
  return "#"+hex(r)+hex(g)+hex(bl);
}

let lastLightHeight = NaN;
let lastLightResult: { height: number; thz: number; nm: number; XYZ: readonly [number, number, number]; color: string } | undefined;

/** The wash, indicator and readout share this one prediction. */
export function lightAt(height:number) {
  if (height === lastLightHeight && lastLightResult) return lastLightResult;
  const light=visibleLight(height);
  lastLightHeight = height;
  lastLightResult = {...light,color:pigmentColor(light.XYZ)};
  return lastLightResult;
}

export type Light=ReturnType<typeof lightAt>;
export function lightLabel(light:Light,precision=0) {
  return light.thz.toFixed(precision)+" THz · "+light.nm.toFixed(precision)+" nm";
}

const lightState = new WeakMap<HTMLElement, { color?: string; text?: string; hidden?: boolean }>();

/** At rest the previous height must disappear with the drawing. */
export function showLight(host:HTMLElement,label:HTMLElement,height:number|undefined,fixedInk=false) {
  const light=height===undefined || fixedInk ? undefined : lightAt(height);
  const text=light ? lightLabel(light) : "";
  const color=light?.color;
  let state = lightState.get(host);
  if (!state) { state = {}; lightState.set(host, state); }
  if(state.hidden!==fixedInk) { label.hidden=fixedInk; state.hidden=fixedInk; }
  if(state.text!==text) { label.textContent=text; state.text=text; }
  if(state.color!==color) {
    if(color) host.style.setProperty("--live-ink",color);
    else host.style.removeProperty("--live-ink");
    state.color=color;
  }
}
