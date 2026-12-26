// Offline hypothesis test. Run with npx vitest run tests/bija.test.ts
import {expect, test} from "vitest";
import {bodyAt, fullAxis, heightLimit, trajectoryVisits, verticalityAt} from "../src/math/ellipse";
import {sweepThrough} from "../src/math/sweep";
import {carrierFourier} from "../src/math/fourier";
import {S_DANTA, S_OSHTHA} from "../src/phonetics/registry";
import {ipa} from "../src/phonetics/notation";
import {defaultDesign} from "../src/studio/model";
import {perform, type Performance} from "../src/studio/score";
import {nameAt} from "../src/studio/centers";

const read=(text:string)=>perform({...defaultDesign(),text,source:"text",personal:false,axis:fullAxis});
type Trial={scale?:number[]; distance?:boolean; refine?:boolean; exponent?:number; onset?:number; vowel?:number};

// Restricted to three simple gestures. No assumptions about connected speech.
function trial(score:Performance,{scale,distance=true,refine=true,exponent=3,onset=1,vowel=1}:Trial={}) {
  const marks=trajectoryVisits(score.parsed);
  const phones=score.parsed.timed.slice(1,-1);
  if(marks.length!==3 || phones.length!==3 || marks.some((m,i)=>m.index!==i))
    throw Error("Expected three gestures without glides");
  const oral=phones.map(({target:g})=>g.p<1 && !g.nasal);
  if(oral[1] || oral[2]) throw Error("Only an initial oral constriction is modeled");
  const [first,second]=marks;
  if(oral[0]){
    const p=phones[0];
    const labiodental=/^[ʋvf]/u.test(p.phone ?? ipa[p.id]);
    const dental=scale?.[3] ?? S_DANTA;
    const place=refine && labiodental ? (dental+S_OSHTHA)/2 : (scale?.[4*p.target.s] ?? p.target.s);
    if(distance){
      const h=heightLimit+(1-2*heightLimit)*Math.abs(place-dental);
      first.v=verticalityAt(h,fullAxis);
    }
    first.t*=onset;
    second.t*=vowel;
  }
  const path=sweepThrough(marks);
  const a=first.t,b=second.t;
  return (t:number)=>{
    // Ease into and out of contact without adding a fixed interval.
    let u=t;
    if(oral[0] && exponent!==1 && t<b){
      u=t<a ? a*(1-(1-t/a)**exponent) : a+(b-a)*((t-a)/(b-a))**exponent;
    }
    const ellipse=path(u);
    return {ellipse,focus:bodyAt(ellipse.v,fullAxis),area:ellipse.area};
  };
}

const reference=(score:Performance)=>(t:number)=>{
  const p=score.pose(t);
  return {ellipse:p.ellipse!,focus:p.focus,area:p.ellipse!.area};
};
const cases=["लं","वं","रं","यं","हं"].map(read);
const expected=["Root","Sacral","Navel","Heart","Throat"];
function peaks(opts:Trial={},bins=256){
  return cases.map(s=>carrierFourier(trial(s,opts),1024,32,bins).peaks[0].h);
}
const regions=(hs:number[])=>hs.map(h=>nameAt("chakras",h));
const percent=(hs:number[])=>hs.map(h=>(h*100).toFixed(2)).join("  ");

test("Om keeps every sampled ellipse, height, area and Fourier bin",()=>{
  for(const spelling of ["ॐ","Om","AUM"]){
    const score=read(spelling), base=reference(score), candidate=trial(score);
    for(let j=0;j<=1024;j++) expect(candidate(j/1024)).toEqual(base(j/1024));
    expect(carrierFourier(candidate)).toEqual(carrierFourier(base));
  }
});
test("compare full-pass peaks with and without each assumption",()=>{
  const live=cases.map(s=>carrierFourier(reference(s)).peaks[0].h);
  expect(peaks({distance:false,exponent:1})).toEqual(live);
  console.log("Live",percent(live));
  for(const [name,opts] of Object.entries({
    "Distance only":{exponent:1},"Timing only":{distance:false},
    "Without IPA refinement":{refine:false},"Quadratic":{exponent:2},"Cubic":{}
  }))console.log(name,percent(peaks(opts)));
  console.log("Observed regions",regions(peaks()));
});
test("report sensitivity without choosing the best settings",()=>{
  for(const exponent of [2,3]) for(const bins of [128,256,384]){
    const results=[.9,1,1.1].flatMap(onset=>[.9,1,1.1].map(vowel=>peaks({onset,vowel,exponent},bins)));
    const hits=cases.map((_,i)=>results.filter(hs=>regions(hs)[i]===expected[i]).length);
    console.log("Exponent",exponent,"span",bins,"nominal",percent(peaks({exponent},bins)),"hits out of 9",hits,
      "all five",results.filter(hs=>regions(hs).every((r,i)=>r===expected[i])).length);
    expect(results.flat().every(h=>h>=0 && h<=1)).toBe(true);
    expect(results.flat().every(Number.isFinite)).toBe(true);
  }
  for(const text of ["तं","दं","पं","कं","शं","सं"]){
    const score=read(text);
    console.log(text,percent([carrierFourier(trial(score)).peaks[0].h]));
  }
});

test("compare illustrative marker spacing with ordinal place",()=>{
  // Approximate centers in the supplied Sanskrit Academy vowel illustration.
  // Transfer of vowel classes to consonants is an experimental assumption.
  const pts=[[1124,1083],[1260,821],[1587,730],[1939,786],[2033,918]];
  const arc=[0];
  for(let i=1;i<pts.length;i++) arc.push(arc[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  const scales=[[0,.25,.5,.75,1],arc.map(x=>x/arc[4]),pts.map(p=>(p[0]-pts[0][0])/(pts[4][0]-pts[0][0]))];
  const om=read("ॐ");
  for(const scale of scales){
    const hs=peaks({scale});
    console.log("Places",percent(scale),"peaks",percent(hs),regions(hs));
    expect(carrierFourier(trial(om,{scale}))).toEqual(carrierFourier(reference(om)));
    expect(hs.every(Number.isFinite)).toBe(true);
  }
});
