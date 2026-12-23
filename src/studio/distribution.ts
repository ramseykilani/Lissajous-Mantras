import { binCenter, binIndex, GRID, projectNormalizedCoordinate, rebin, type QuantizationLevel } from "../math/normalized";
import { color } from "./geometry";

const percent = (m:number) => (m*100).toFixed(1)+"%";
export function shareAt(mass:Float64Array, level:QuantizationLevel, s:number) {
  return percent(rebin(mass,level)[binIndex(s,level)]);
}

/** Position and Fourier graphs share the resolution, never the axis labels.
 * A requested distribution can be overlaid at the same vertical scale. */
export function distribution(mass:Float64Array, level:QuantizationLevel, overlay?:Float64Array, modes=false) {
  const bins = rebin(mass,level);
  const other = overlay && rebin(overlay,level);
  const peak = Math.max(.0001,...bins,...(other ?? []));
  const continuous=level==="continuous";
  const title=modes ? "Fourier power by spatial mode" : "Phrase energy from root to crown";
  const curve=(values:Float64Array)=>Array.from(values,(v,i)=>`${GRID[i]*700},${126-120*v/peak}`).join(" ");
  const gradient=Array.from({length:81},(_,i)=>`<stop offset="${i/80}" stop-color="${color(i/80)}"/>`).join("");
  const pathFill=modes ? "#8be1c2" : "url(#spectrum-ramp)";
  const plot=continuous ?
    `<polygon points="0,126 ${curve(bins)} 700,126" fill="${pathFill}" stroke="${pathFill}" stroke-width="1.8"/>
    <polyline points="${curve(bins)}" stroke="#f7fff0" stroke-width="1.15" stroke-opacity=".72" fill="none"/>
    ${other ? `<polyline points="${curve(other)}" stroke="#ffdb98" stroke-width="2.7" stroke-dasharray="5 3" fill="none"/>` : ""}` :
    Array.from(bins,(v,i)=>{
      const s=binCenter(i,level);
      const w=700/bins.length-13, x=s*700-w/2, y=126-120*v/peak;
      const p=projectNormalizedCoordinate(s);
      const label=modes ? modeLabel(i,level) : p.somatic.name+" · "+p.optical.nm.toFixed(1)+" nm";
      const target=other ? 126-120*other[i]/peak : undefined;
      return `<g><title>${label} · ${percent(v)}</title>
        <rect x="${x}" y="${y}" width="${w}" height="${126-y}" fill="${modes?"#8be1c2":p.optical.css}" rx="3"/>
        ${target===undefined?"":`<path d="M${x} ${target} h${w}" stroke="#ffdb98" stroke-width="4" stroke-dasharray="9 4"/>`}
      </g>`;
    }).join("");
  const labels=continuous ? "" : Array.from(bins,(v,i)=>{
    const p=projectNormalizedCoordinate(binCenter(i,level));
    const name=modes ? modeLabel(i,level) : level===3 ? ["Lower","Middle","Upper"][i] : p.somatic.name;
    const sub=modes ? "" : `<small>${Math.round(p.optical.nm)} nm</small>`;
    return `<button data-bin="${i}"><b>${percent(v)}</b><span>${name}</span>${sub}</button>`;
  }).join("");
  return `<div class="energy-plot">
    <svg viewBox="0 0 700 130" preserveAspectRatio="none" role="img" aria-label="${title}">
      ${modes ? "" : `<defs><linearGradient id="spectrum-ramp">${gradient}</linearGradient></defs>`}
      <path d="M0 126 H700 M0 66 H700 M0 6 H700" stroke="#9edacb" stroke-opacity=".16" stroke-dasharray="5 5"/>
      ${plot}
    </svg>
    ${modes ? "" : `<i id="energy-marker"></i>`}
  </div>
  ${continuous ? `<div class="row spectrum-scale"><small>${modes?"k = 0 · uniform":"Root · 700 nm"}</small>
    <small>Peak ${percent(peak)}</small><small>${modes?"Fine · k = 255":"380 nm · Crown"}</small></div>`
    : `<div class="energy-labels">${labels}</div>`}`;
}

function modeLabel(i:number, level:QuantizationLevel) {
  const first=GRID.findIndex(x=>binIndex(x,level)===i);
  let last=first;
  while(last+1<GRID.length && binIndex(GRID[last+1],level)===i) last++;
  return `${first}–${last}`;
}
