// CIE 2019. Standard observer (2°), DOI 10.25039/CIE.DS.xvudnb9b.
// Unmodified data under CC BY-SA 4.0. See SPECTRUM.md for attribution.
import table from "./CIE_xyz_1931_2deg.csv?raw";

type Triple = readonly [number, number, number];
const xyz = table.trim().split(/\r?\n/).map(row => row.split(",").map(Number));

/** Unit spectral power, sampled every 1 nm. Interpolate before display mapping. */
export function spectralXYZ(nm: number): Triple {
  if (!(nm >= xyz[0][0] && nm <= xyz[xyz.length - 1][0])) throw new RangeError("Outside CIE observer table");
  const low = Math.floor(nm) - xyz[0][0];
  const a = xyz[low], b = xyz[low + 1] ?? a, u = nm - a[0];
  const channel = (i: number) => a[i] + u * (b[i] - a[i]);
  return [channel(1), channel(2), channel(3)];
}

/** D65 matrix from CSS Color 4. Preserve out-of-gamut values for inspection. */
export function toLinearSRGB([x, y, z]: Triple): Triple {
  return [
    (12831 / 3959) * x - (329 / 214) * y - (1974 / 3959) * z,
    -(851781 / 878810) * x + (1648619 / 878810) * y + (36519 / 878810) * z,
    (705 / 12673) * x - (2585 / 12673) * y + (705 / 667) * z,
  ];
}

// Vacuum speed of light in nm · THz. Visible limits are conventions.
const c = 299792.458;
const red = c / 780, violet = c / 380;

/** Studio assigns equal optical frequency intervals to equal body heights.
 * Use the absolute height, even for a phrase that spans a smaller range. */
export function visibleLight(y: number) {
  const height = Math.max(0, Math.min(1, y));
  const thz = red + (violet - red) * height;
  const nm = c / thz;
  return { height, thz, nm, XYZ: spectralXYZ(nm) };
}

/** The earlier Spectrum edition uses a linear wavelength scale. */
export function opticalProjection(s: number) {
  const nm = 700 - 320 * s;
  const XYZ = spectralXYZ(nm);
  const linearRGB = toLinearSRGB(XYZ);
  // Equal peak display exposure keeps both spectral edges visible on dark UI.
  const peak = Math.max(...linearRGB);
  const rgb = linearRGB.map(channel => {
    const x = Math.max(0, channel / peak);
    return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055));
  });
  const css = "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("");
  return { nm, XYZ, linearRGB, css };
}
