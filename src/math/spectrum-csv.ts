import type { ParsedMantra } from "../phonetics/types.js";
import { decompose } from "./decomposition.js";
import { GRID, projectNormalizedCoordinate } from "./normalized.js";
import { targetDistribution } from "./synthesis.js";

/** Export spatial and frequency coordinates side by side, with distinct
 * indices. No free text, notebook entries, feedback or audio leave the app.
 * The energy and power columns include quadrature weights. */
export function spectrumCSV(parsed: ParsedMantra, knots?: { y:number; weight:number }[]) {
  const { energy, spatial, power, fourier } = decompose(parsed);
  const target = knots && targetDistribution(knots);
  const header = ["position_index","s","region","nearest_sound","anchor_s","wavelength_nm",
    "relative_rate_x","relative_rate_y","phase_rad","aspect","energy_mass","energy_share",
    "target_share","cosine_mode_k","mode_power","mode_share"];
  const rows = Array.from(GRID,(s,j)=>{
    const {somatic,articulation,optical,harmonic:h} = projectNormalizedCoordinate(s);
    return [j,s,somatic.name,articulation.iast,articulation.s,optical.nm,h.x,h.y,h.phase,h.aspect,
      energy[j],spatial[j],target?.spatial[j] ?? "",j,power[j],fourier[j]].join(",");
  });
  return [header.join(","),...rows].join("\r\n")+"\r\n";
}
