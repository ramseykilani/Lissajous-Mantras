import { binCenter, binIndex, GRID, rebin, type QuantizationLevel } from "../math/normalized";
import type { Resolution } from "./body";

// Regions are taken from the cited traditions. Exact heights and boundaries
// are conventions for the seated drawing. They never feed the sound model.
export type Center = Readonly<{name:string; y:number; place:string}>;
function at(y:number,name:string,place=name):Center {return {y,name,place};}
const root=at(0,"Root","Pelvic floor"), belly=at(.18,"Sacral","Lower belly");
const navel=at(.32,"Navel"),heart=at(.54,"Heart","Chest"),throat=at(.70,"Throat");
const brow=at(.875,"Brow","Between the eyes"), head=at(.9,"Head"), crown=at(1,"Crown");
export const traditions = {
  chakras:{name:"Chakras",title:"Seven chakras",centers:[root,belly,navel,heart,throat,brow,crown]},
  dantian:{name:"Dantian",title:"Daoist dantian",centers:[
    at(belly.y,"Lower","Lower belly"),at(heart.y,"Middle","Chest"),at(head.y,"Upper","Head")
  ]},
  hevajra:{name:"Hevajra",title:"Hevajra wheels",centers:[navel,heart,throat,head]},
} as const;
export const traditionIds=["chakras","dantian","hevajra"] as const;
export type Tradition=keyof typeof traditions;
export const maps=[...traditionIds,"continuous","thirds","sevenths"] as const;
export type CenterMap=typeof maps[number];
export function isCenterMap(key:unknown):key is CenterMap {
  return typeof key==="string" && (maps as readonly string[]).includes(key);
}

export const mapTitles:Record<CenterMap,string>={
  chakras:"7 Chakras",dantian:"3 Dantian",hevajra:"4 Hevajra wheels",continuous:"∞ Continuous",
  thirds:"3 Bands",sevenths:"7 Equal bands",
};
export function levelFor(map:CenterMap):Resolution {
  if(map==="thirds" || map==="dantian") return 3;
  if(map==="sevenths" || map==="chakras") return 7;
  return 101;
}
export function mapFor(scene:{centers?:CenterMap;level:number}):CenterMap {
  return scene.centers ?? (scene.level===3 ? "thirds" : scene.level===7 ? "sevenths" : "continuous");
}
const bands=(n:3|7)=>Array.from({length:n},(_,i)=>at(binCenter(i,n),"Band "+(i+1)));
const guides:Record<CenterMap,readonly Center[]>={
  chakras:traditions.chakras.centers,dantian:traditions.dantian.centers,hevajra:traditions.hevajra.centers,
  continuous:[at(0,"Base"),at(.25,"25%"),at(.5,"50%"),at(.75,"75%"),at(1,"Crown")],
  thirds:bands(3),sevenths:bands(7),
};
export function centersOf(map:CenterMap) {return guides[map];}
const resolution=(map:CenterMap):QuantizationLevel=>map==="thirds" ? 3 : map==="sevenths" ? 7 : "continuous";

// Between two named landmarks take the nearer. Exact midpoint ties go up.
export function indexAt(map:CenterMap,y:number) {
  const level=resolution(map);
  if(map==="continuous" || level!=="continuous") return binIndex(y,level);
  const list=guides[map];
  let i=0;
  while(i+1<list.length && y>=(list[i].y+list[i+1].y)/2) i++;
  return i;
}

export function nameAt(map:CenterMap,y:number) {
  if(map==="continuous") return y===0 ? "Base" : y===1 ? "Crown" : "Height";
  const point=guides[map][indexAt(map,y)];
  return map==="dantian" ? point.name+" dantian" : point.name;
}

/** Aggregate existing mass for display only. No resampling, snapping,
 * or refitting of individual predictions or body targets. */
export function sharesFor(map:CenterMap,mass:ArrayLike<number>) {
  if(mass.length!==GRID.length) throw new RangeError("Expected a "+GRID.length+"-point spectrum");
  const level=resolution(map);
  if(map==="continuous" || level!=="continuous") return rebin(mass,level);
  const bins=new Float64Array(guides[map].length);
  GRID.forEach((y,j)=>bins[indexAt(map,y)]+=mass[j]);
  return bins;
}
