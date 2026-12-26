import {describe,expect,test} from "vitest";
import {durationCurve,durations,verdict,durationCSV} from "../research/hum";
import {tails} from "../research/tails";
import {cell,conditions,possibilities,candidate,regionEdges} from "../research/limits";
import {carrierFourier} from "../src/math/fourier";
import {bodyAt,fullAxis} from "../src/math/ellipse";
import {placeScale,lipRatio,baseDynamics,baseLocation,clocks,modes,position,reference,within} from "../research/paths";
import {core,oral,stimulus} from "../research/probes";
import {agrees,borders,derive,evaluate,landmarks,measure,nearest,readings,tableCSV,token,type Trial}
  from "../research/instrument";

const setup:Trial={
  model:"local",location:baseLocation,motion:baseDynamics,a:0,b:1,shared:false,sixth:"palatal",bins:256
};
const times=Array.from({length:1025},(_,i)=>i/1024);

describe("Om is the independent ascending reference",()=>{
  test.each(["ॐ","AUM","Om"])("matches the Studio score at all samples and bins for %s",name=>{
    const {live}=stimulus(name);
    const baseline=reference();
    expect(times.map(baseline)).toEqual(times.map(live));
    expect(carrierFourier(baseline)).toEqual(carrierFourier(live));
  });
  test("shortening the body interval changes neither shape nor time",()=>{
    for(const [a,b] of [[0,.95],[.16,.92],[.40,.45],[0,1]]) {
      const f=reference(a,b), path=times.map(f);
      expect(path.map(x=>x.ellipse)).toEqual(times.map(t=>reference()(t).ellipse));
      expect(Math.max(...path.map((x,i)=>Math.abs(x.focus-a-(b-a)*(1-Math.cos(Math.PI*times[i]))/2)))).toBeLessThan(1e-14);
      expect(path.every((x,i)=>i===0 || x.focus>path[i-1].focus)).toBe(true);
      expect(path[0].area).toBe(0);
      expect(path.at(-1)!.area).toBe(0);
    }
    for(const [a,b] of [[0,0],[.7,.3],[-.01,1],[.2,1.1]])expect(()=>reference(a,b)).toThrow();
  });
  test("the full carrier has mirrored lobes at every lab resolution",()=>{
    for(const bins of [128,256,384]){
      const row=measure(reference(),bins);
      expect(row.centroid).toBeCloseTo(.5,10);
      const p=row.spec.power;
      expect(Math.max(...p.map((v,i)=>Math.abs(v-p[bins-i])))).toBeLessThan(1e-9);
      expect(evaluate(row,"studio").near).toEqual([0,6]);
    }
  });
});

describe("Independent motion before any guide is applied",()=>{
  test("all oral probes use the same published implementation",()=>{
    expect(oral.length).toBe(28);
    for(const text of oral){
      const {live}=stimulus(text), f=derive(text,{...setup,model:"published"});
      expect(times.filter((_,i)=>i%64===0).map(f)).toEqual(times.filter((_,i)=>i%64===0).map(live));
    }
    for(const text of ["अं","मं","क्षं","ॐ"])expect(()=>token(text)).toThrow();
  });
  test("shared phonetic places predict collisions, even for unscored sounds",()=>{
    const cells=oral.map(t=>JSON.stringify(position(token(t).initial,baseLocation)));
    expect(new Set(cells).size).toBe(5);
    for(const [a,b] of [["यं","शं"],["रं","षं"],["तं","लं"]]){
      const x=derive(a,setup),y=derive(b,setup);
      expect(times.map(x)).toEqual(times.map(y));
    }
  });
  test("every local curve starts and ends in silence and stays inside its predicted neighborhood",()=>{
    for(const text of oral)for(const mode of modes)for(const clock of clocks){
      const g=token(text),cell=position(g.initial,baseLocation), f=within(g,cell,{clock,mode,common:0});
      expect(f(0).area).toBe(0);
      expect(f(1).area).toBe(0);
      const points=Array.from({length:65},(_,i)=>f(i/64));
      expect(points.every(p=>p.focus>=cell.from-1e-12 && p.focus<=cell.to+1e-12 &&
        p.area>=0 && p.area<=1 && p.area===p.ellipse.area)).toBe(true);
      if(mode!=="project")expect(points.every((p,i)=>i===0 || p.focus>=points[i-1].focus-1e-12)).toBe(true);
      if(mode==="local")expect(points.every(p=>Math.abs(bodyAt(p.ellipse.v,fullAxis)-p.focus)<1e-12)).toBe(true);
    }
  });
  test("the real shared vowel and hum alone preclude a narrow path",()=>{
    for(const text of oral){
      const g=token(text);
      const [,a,m]=g.visits.map(p=>p.t);
      expect(g.published(a).focus).toBeCloseTo(.025,12);
      expect(g.published(m).focus).toBeCloseTo(.975,12);
      const faded=derive(text,{...setup,model:"measured"});
      expect(faded(m)).toEqual(g.published(m));
      expect(faded(a).area).toBe(g.published(a).area);
      expect(Math.abs(faded(a).focus-g.published(a).focus)).toBeLessThan(.2);
    }
  });
  test("the guide and the limits of Om are independent of each short path",()=>{
    for(const text of core){
      const row=measure(derive(text,setup));
      const p=row.spec.power.slice(), h=row.path.map(q=>q.focus);
      for(const key of ["studio","equal","even"] as const){
        expect(evaluate(row,key).portion.reduce((a,b)=>a+b)).toBeCloseTo(1,12);
        const limits=borders(landmarks(key));
        limits.slice(1,-1).forEach((x,i)=>expect(nearest(x,limits)).toBe(i+1));
      }
      expect(row.spec.power).toEqual(p);
      const shorter={...setup,a:.10,b:.85};
      expect(times.map(derive(text,shorter)).map(x=>x.focus)).toEqual(h);
      const scaled=derive(text,{...shorter,shared:true});
      expect(Math.max(...times.map((t,i)=>Math.abs(scaled(t).focus-.10-.75*h[i])))).toBeLessThan(1e-14);
    }
  });
  test("short intervals can match five, both distinct Brow readings still fail",()=>{
    for(const sixth of ["palatal","retroflex"] as const) {
      const rows=readings({...setup,sixth});
      const hits=rows.slice(0,6).map((r,j)=>agrees(r,"studio",j,1));
      expect(hits).toEqual([true,true,true,true,true,false]);
      expect(rows[5].spec.power).toEqual(rows[sixth==="palatal"?3:2].spec.power);
      expect(agrees(rows[6],"studio",6,1)).toBe(false);
      const csv=tableCSV(rows,[...core.slice(0,5),sixth,"Om"],setup,"studio").trim().split("\r\n");
      expect(csv.length).toBe(7*1025+1);
      expect(new Set(csv.map(r=>r.split(",").length)).size).toBe(1);
    }
  });
});


describe("Reading every whole-percent placement without setting a target",()=>{
 test("exact upward ties at all decimal midpoints agree with the illustrated guide",()=>{
   const cuts=borders(landmarks("studio"));
   expect(cuts).toEqual([0,.09,.25,.43,.62,.7875,.9375,1]);
   expect(regionEdges).toEqual([0,360,1000,1720,2480,3150,3750,4000]);
   expect(nearest(.43,cuts)).toBe(3);
   const even=borders(landmarks("even"));
   expect([32,96,160,224,288,352].map(k=>nearest(k/384,even))).toEqual([1,2,3,4,5,6]);
   for(const c of possibilities){
     const marks=[.025,.5,.975].map(f=>nearest(Number(((c.low+(c.high-c.low)*f)/100).toFixed(12)),cuts));
     if(marks[0]!==c.start||marks[1]!==c.middle||marks[2]!==c.end)throw Error("Incorrect tie");
     const selected=cell((c.low+.5)/96,(100-c.high+.5)/96);
     if(selected.low!==c.low||selected.high!==c.high)throw Error("Incorrect cell");
   }
 });
 test("the two source readings can disagree about the final region",()=>{
   expect(possibilities.length).toBe(4656);
   expect(new Set(possibilities.map(p=>p.low*101+p.high)).size).toBe(4656);
   expect(Object.values(conditions).map(c=>possibilities.filter(c.test).length)).toEqual([63,1156,20,311,80]);
   expect(possibilities.filter(p=>p.navelMouth && p.entersCrown)).toHaveLength(0);
   expect(candidate(0,95)).toMatchObject({end:5,afterM:true,entersCrown:true});
   expect(candidate(0,100)).toMatchObject({end:6,afterM:false,entersCrown:true});
   expect(()=>candidate(0,4)).toThrow();
 });
});


describe("A final part and the whole pass are different spectra",()=>{
 test("equal thirds give a majority in Brow only under the stated conventions",()=>{
   const whole=measure(reference());
   const parts=tails(0,1,256);
   expect(Math.max(...parts[0].mass.map((v,i)=>Math.abs(v-evaluate(whole, "studio").portion[i])))).toBeLessThan(1e-12);
   expect(parts[1].start).toBeCloseTo(.75,12);
   expect(parts[1].elapsed[5]).toBeCloseTo(.4324,3);
   expect(parts[1].area[5]).toBeCloseTo(.60,12);
   expect(parts[1].mass[5]).toBeCloseTo(.63594,4);
   expect(parts[1].mass[6]).toBeCloseTo(.25050,4);
   expect(parts[2].mass[5]).toBeCloseTo(.34937,4);
   expect(parts[3].mass[5]).toBeCloseTo(.29865,4);
   expect(parts[4].mass[5]).toBeCloseTo(.19861,4);
   expect(tails(0,1,256,"equal")[1].mass[6]).toBeCloseTo(.5761,3);
 });
 test("for every range entering all seven regions, the last third covers all of Brow",()=>{
  const paths=possibilities.filter(p=>p.allSeven);
  let sharp=0;
  for(const {low,high} of paths){
   const a=low/100,b=high/100;
   for(const bins of [128,256,384]){
    const rows=tails(a,b,bins);
    const m=rows[1];
    for(const r of rows){
      for(const v of [r.area,r.elapsed,r.mass])expect(v.reduce((a,b)=>a+b,0)).toBeCloseTo(1,10);
    }
    expect(m.area[5]).toBeCloseTo(.6/(b-a),11);
    expect(m.mass[5]).toBeGreaterThan(.5);
    if(bins===256 && m.near.length===1 && m.near[0]===5)sharp++;
    for(const r of rows.slice(2))expect(r.mass[5]).toBeLessThan(.5);
   }
  }
  expect(sharp).toBe(42);
 },20000);
});

describe("Joint readings and the adjustable last portion",()=>{
  test("partial Fourier sums reproduce independent Studio transforms",()=>{
    for(const [a,b] of [[0,1],[.07,.99],[.27,.70],[.92,.97]]){
      for(const bins of [128,256,384]){
        const f=reference(a,b);
        for(const guide of ["studio","even","equal"] as const){
          const curve=durationCurve(a,b,bins,guide);
          const edges=borders(landmarks(guide));
          for(const d of [1/1024,.05,97/1024,1/3,.36,.487,25/64,27/64,.875,1]){
            const row=curve.at(d);
            const {power,heights}=carrierFourier(t=>{
              const p=f(t);
              return {focus:p.focus,area:t>=1-d?p.area:0};
            },1024,32,bins);
            const main=power.map((_,k)=>nearest(heights[k],edges));
            const sum=(id=-1)=>power.reduce((s,p,k)=>s+(id<0||id===main[k]?p:0),0);
            expect(row.power).toBeCloseTo(sum(5)/sum(),10);
            expect(row.crown).toBeCloseTo(sum(6)/sum(),10);
            expect(row.peak).toBe(power.every((p,k)=>p<.99||main[k]===5));
          }
        }
      }
    }
  },20000);

  test("requires the same five candidates and all seven regions under both readings",()=>{
    const curve=durationCurve(0,1,256,"studio");
    const input=readings(setup).slice(0,6).map((r,i)=>agrees(r,"studio",i,1));
    const reading=verdict(input,curve,1/3);
    expect(reading).toMatchObject({separate:false,combined:true,strict:true,lower:5});
    expect(reading.v.center).toBeCloseTo(.875,14);
    expect(verdict(input,curve,25/64).v.power).toBeCloseTo(.455,3);
    expect(verdict(input,curve,27/64).v.power).toBeCloseTo(.395,3);
    for(const timing of durations.filter(row=>row.key!=="third")){
      expect(verdict(input,curve,timing.fraction).combined).toBe(false);
    }
    const hypothetical=Array<boolean>(6).fill(true);
    expect(verdict(hypothetical,curve,1/3).separate).toBe(true);
    for(let k=0;k<5;k++){
      const failed=hypothetical.map((_,j)=>k!==j);
      expect(verdict(failed,curve,1/3)).toMatchObject({lower:4,combined:false,separate:false,strict:false});
    }
    for(const [low,high] of [[.09,1],[0,.9375],[.16,.92]]){
      const short=durationCurve(low,high,256,"studio");
      expect(verdict(hypothetical,short,1/3)).toMatchObject({combined:false,separate:false});
    }
    expect(verdict(input,durationCurve(0,1,256,"equal"),1/3).combined).toBe(false);
    expect(()=>curve.at(0)).toThrow();
    expect(()=>curve.at(1.2)).toThrow();
  });

  test("export uses each of the 1024 nonempty Fourier masks, including the whole pass",()=>{
    const curve=durationCurve(0,1,256,"studio");
    const rows=durationCSV(curve,0,1,256,"studio").trim().split(/\r?\n/).slice(1).map(x=>x.split(","));
    expect(rows.length).toBe(1024);
    expect(rows.every((x,i)=>Number(x[5])===i+1&&Number(x[4])===(i+1)/1024)).toBe(true);
    expect(Number(rows.at(-1)![9])).toBeCloseTo(.149,3);
  });
});


describe("Measured place intervals in the comparison",()=>{
  test("the 25% gap recovers the full original inventory, independent of guide",()=>{
    const adjusted={...baseLocation,spacing:"custom" as const,lipFraction:.25};
    for(const t of oral){
      expect(position(token(t).initial,adjusted)).toEqual(position(token(t).initial,baseLocation));
    }
    for(const invalid of [0,1,NaN,Infinity,-1]){
      expect(()=>placeScale({...adjusted,lipFraction:invalid})).toThrow(RangeError);
    }
  });
  test("the mouth scale constrains distances without setting a destination",()=>{
    for(const spacing of ["vowel","closure"] as const){
      const location={...baseLocation,spacing};
      const q=lipRatio(location);
      expect(q).toBeCloseTo(spacing==="vowel"?.0731008122:.0877158381,9);
      const x=placeScale(location);
      expect(x[0]).toBe(0);
      expect(x[4]).toBe(1);
      for(let i=0;i<3;i++)expect(x[i+1]-x[i]).toBeCloseTo((1-q)/3,13);
      const v=position(token("वं").initial,location);
      expect(v.from).toBeCloseTo(.025+.95*q/4,13);
      expect(v.to).toBeCloseTo(.025+.95*.75*q,13);
      const rows=readings({...setup,location});
      const unchanged=measure(reference(),setup.bins);
      expect(rows[6].path).toEqual(unchanged.path);
      expect(rows[6].spec).toEqual(unchanged.spec);
      expect(agrees(rows[0],"studio",0,1)).toBe(true);
      expect(agrees(rows[1],"studio",1,1)).toBe(false);
      const csv=tableCSV(rows,[...core.slice(0,6),"ॐ"],{...setup,location},"studio");
      expect(csv.split("\r\n")[0]).toContain("teeth_to_lips");
      expect(Number(csv.split("\r\n")[1].split(",").at(-1))).toBeCloseTo(q,13);
    }
  });
});
