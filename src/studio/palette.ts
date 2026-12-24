import { areaInk, paper } from "../render/ellipse";

// Canvas equivalents of the paper, writing and construction lines. The live
// pigment comes from lightAt in both themes and never passes through here.
export const day = {
  paper, ink:"#332d27", dim:"#62574c", rule:"#655240", accent:"#af4029", marker:areaInk,
  trace:"#665342", thread:"#6c4234", phase:"#315953", target:"#41352c",
};
export const night:typeof day = {
  paper:"#161b28", ink:"#f3e7d5", dim:"#c6bdb3", rule:"#e3d9ca", accent:"#f2a179", marker:"#ffae83",
  trace:"#e7d6be", thread:"#f3af82", phase:"#b9cbee", target:"#f1e3ce",
};

export function palette() {
  return typeof document!=="undefined" && document.documentElement.classList.contains("dark") ? night : day;
}
