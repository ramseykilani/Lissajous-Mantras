/** Integer arithmetic for every allowed limit pair. One unit is 1/4000.
 * These interpretations only score the path. None changes a spoken input. */
import { borders, landmarks } from "./instrument";

export const regionEdges = borders(landmarks("studio")).map(x=>Math.round(4000*x));
const group = (v:number)=>regionEdges.slice(1,-1).filter(x=>x<=v).length;

export function candidate(low:number, high:number){
  if(!Number.isInteger(low) || !Number.isInteger(high) || low<0 || high>100 || high-low<5)
    throw Error("Use whole percentages at least five points apart.");
  const a=39*low+high, u=20*(low+high), m=low+39*high;
  const [start,middle,end]=[a,u,m].map(group);
  const entersBrow=40*high>regionEdges[5] && 40*low<regionEdges[6];
  const entersCrown=40*high>regionEdges[6];
  const allSeven=40*low<regionEdges[1] && entersCrown;
  return {low,high,start,middle,end,entersBrow,entersCrown,allSeven,
    thirds:low<=33 && high>=67,
    afterM:start===0 && middle===3 && end===5 && entersCrown,
    navelMouth:start===2 && middle===3 && m>2800 && m<3500,
    navelCrown:start===2 && middle===4 && end===6};
}
export type Endpoint = ReturnType<typeof candidate>;
export const conditions = {
  allSeven:{title:"Visits all seven regions", test:(p:Endpoint)=>p.allSeven,
    text:"The curve enters Root and Crown while the oval still has area. Neither A nor M has to sit at the boundary."},
  thirds:{title:"Low third to high third",test:(p:Endpoint)=>p.thirds,
    text:"A broad rise can stop below Crown. These pairs start at or below one third and end at or above two thirds."},
  afterM:{title:"Root · Heart · Brow, then Crown",test:(p:Endpoint)=>p.afterM,
    text:"A falls in Root, U in Heart and M in Brow. The fading shape still reaches Crown after M."},
  navelMouth:{title:"Navel · Heart · Mouth",test:(p:Endpoint)=>p.navelMouth,
    text:"An interpretation of Vijñānabhairava 42. M falls between the Throat and Brow markers. Attention could continue after the sound."},
  navelCrown:{title:"Navel · Throat · Crown",test:(p:Endpoint)=>p.navelCrown,
    text:"A different teaching places A at the navel, U in the throat and M at the crown."},
};
export type Filter = keyof typeof conditions;
export const possibilities=Array.from({length:96},(_,i)=>
  Array.from({length:96-i},(_,j)=>candidate(i,i+j+5))).flat();

/** Nearest allowed cell on a triangular grid. */
export function cell(x:number,y:number){
  const bound=(q:number)=>Math.max(0,Math.min(95,Math.floor(96*q)));
  const low=bound(x), drop=bound(y);
  if(low+drop<=95)return candidate(low,100-drop);
  const projected=Math.round((low+95-drop)/2);
  return candidate(projected,projected+5);
}
