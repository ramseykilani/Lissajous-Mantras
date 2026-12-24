import portrait from "./art/meditator.jpg";
import silver from "./art/meditator-night.jpg";
import { areaInk } from "../render/ellipse";

/** The drawing and the interactive overlay use the same SVG viewport.
 * Only the ink layer blends into the paper, so the marker stays visible
 * over dark hair. Crown and base are still at 25 and 301. */
export const bodyViewport="-120 -1 478 339";

export function seatedFigure() {
  const drawing=document.createElementNS("http://www.w3.org/2000/svg","svg");
  drawing.setAttribute("viewBox",bodyViewport);
  drawing.setAttribute("class","ink-portrait");
  drawing.setAttribute("aria-hidden","true");
  const image=document.createElementNS(drawing.namespaceURI,"image");
  image.setAttribute("href",portrait);
  image.setAttribute("x","-34");
  image.setAttribute("y","18.5");
  image.setAttribute("width","306");
  image.setAttribute("height","306");
  // Both prints share the very same registration and single cursor layer.
  const night=image.cloneNode() as SVGImageElement;
  night.setAttribute("href",silver);
  night.setAttribute("class","night-print");
  drawing.append(image,night);
  return drawing;
}

export const overlay=`<g data-guides></g>
  <g data-knots></g>
  <g data-cursor pointer-events="none">
    <circle r="6.8" fill="${areaInk}" stroke="#fffaf1" stroke-width="2"/>
  </g>`;
