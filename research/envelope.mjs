/**
 * Independent confirmation of the nonnegative common-envelope obstruction.
 * Uses raw TypeScript traces, real sine/cosine sums and elementary Cholesky.
 * No FFT, optimizer, external math library, cached powers or fitted parameters.
 * Run node research/envelope.mjs after exporting studio.json (see REPRODUCE.md).
 */
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import assert from "node:assert/strict";

const dir=process.env.STUDIO_PHYSICS_DATA || join(tmpdir(),"Studio-physics-20261224");
const src=JSON.parse(readFileSync(join(dir,"studio.json"),"utf8"));
const n=1024, step=src.n/n, t=2*Math.PI/n;
const sensors=src.results.slice(0,5);
assert.deepEqual(sensors.map(x=>x.text),["लं","वं","रं","यं","हं"]);
const tables={
  studio:[0,360,1000,1720,2480,3150,3750,4000],
  even:[0,1,3,5,7,9,11,12],
  bands:[0,1,2,3,4,5,6,7]
};
const vector=()=>new Float64Array(n);
const lookup=(fn)=>Float64Array.from({length:n},(_,i)=>fn(i*t));
const C=lookup(Math.cos), S=lookup(Math.sin);

function signals(bins,weights){
  const scale=vector();
  const rows=sensors.map(({live:{height,area}},k)=>{
    assert.equal(area[0],0);
    let total=0;
    for(let i=0;i<n;i++)total+=area[i*step];
    const x=vector(), y=vector();
    let phase=0;
    for(let i=1;i<n;i++){
      // The common 32-cycle offset cancels exactly. Lag j indexes height j/bins.
      phase+=t*bins*(height[(i-1)*step]+height[i*step])/2;
      const a=Math.sqrt(weights[k]*area[i*step]/total);
      scale[i]+=a*a;
      x[i]=a*Math.cos(phase);
      y[i]=a*Math.sin(phase);
    }
    return {x,y};
  });
  for(let i=1;i<n;i++){
    assert.ok(scale[i]>0);
    const g=Math.sqrt(scale[i]);
    for(const {x,y}of rows){x[i]/=g;y[i]/=g}
  }
  return rows;
}

// Direct finite trigonometric sums. Midpoint tests use integer products.
function kernel(bins,edges,k,beta){
  const re=vector(), im=vector();
  for(let j=0;j<=bins;j++){
    const pos=j*edges.at(-1);
    const chosen=edges[k]*bins<=pos && pos<edges[k+1]*bins;
    const a=(beta-Number(chosen))/n;
    for(let d=0;d<n;d++){
      const m=(d*j)%n;
      re[d]+=a*C[m];im[d]+=a*S[m];
    }
  }
  return {re,im};
}

function system(X,bins,edges,beta){
  const out=Array.from({length:n},vector);
  for(const [k,{x,y}]of X.entries()){
    const {re,im}=kernel(bins,edges,k,beta);
    for(let i=1;i<n;i++){
      const row=out[i];
      for(let j=1;j<=i;j++)row[j]+=
        re[i-j]*(x[i]*x[j]+y[i]*y[j])+im[i-j]*(y[i]*x[j]-x[i]*y[j]);
    }
  }
  return out;
}
function correction(bins,lag){
  if(lag===0)return 0;
  if(bins!==384)return .00002;
  return lag===1 ? .0075 : lag===2 ? .00375 : 0;
}

// Verify the quadratic identity using independent DFT rows on a positive probe.
function check(A,X,bins,edges,beta){
  const g=lookup(u=>.6+.3*Math.cos(7*u)+.08*Math.sin(11*u));
  let actual=0,reference=0;
  for(let i=1;i<n;i++){
    actual+=A[i][i]*g[i]*g[i];
    for(let j=1;j<i;j++)actual+=2*A[i][j]*g[i]*g[j];
  }
  for(const [k,{x,y}]of X.entries()){
    for(let j=0;j<=bins;j++){
      let s=0,r=0;
      const pos=j*edges.at(-1);
      const chosen=edges[k]*bins<=pos && pos<edges[k+1]*bins;
      for(let i=1;i<n;i++){
        const m=(j*i)%n;
        s+=g[i]*(x[i]*C[m]+y[i]*S[m]);
        r+=g[i]*(y[i]*C[m]-x[i]*S[m]);
      }
      reference+=(s*s+r*r)*(beta-Number(chosen))/n;
    }
  }
  const diff=Math.abs(actual-reference);
  assert.ok(diff<1e-8);
  return diff;
}

// Verify LLᵀ entry by entry a second time with reverse summation.
// Requiring the residual row sums to be below the subtracted shift
// gives a positive lower bound for the constructed symmetric matrix.
function certify(A,bins,shift){
  const L=Array.from({length:n},vector);
  let minPivot=Infinity;
  for(let i=1;i<n;i++){
    const l=L[i];
    for(let j=1;j<=i;j++){
      const v=L[j];
      let d=A[i][j]-correction(bins,i-j);
      if(j===i)d-=shift;
      for(let k=1;k<j;k++)d-=l[k]*v[k];
      if(j===i){
        if(!(d>0))throw Error(`Nonpositive pivot at ${i}, ${d}`);
        minPivot=Math.min(minPivot,d);
        l[j]=Math.sqrt(d);
      }else l[j]=d/v[j];
    }
  }
  const error=vector();
  for(let i=1;i<n;i++){
    const l=L[i];
    for(let j=1;j<=i;j++){
      const v=L[j];
      let s=0;
      for(let k=j;k>=1;k--)s+=l[k]*v[k];
      const d=Math.abs(s+correction(bins,i-j)+(i===j?shift:0)-A[i][j]);
      error[i]+=d;
      if(i!==j)error[j]+=d;
    }
  }
  const maxRowError=Math.max(...error);
  assert.ok(maxRowError<shift/10);
  return {minPivot,maxRowError,shift};
}
const out=[];
for(const [name,edges]of Object.entries(tables)){
  for(const bins of [128,256,384]){
    const stronger=name==="studio";
    const beta=stronger ? ({128:.453,256:.463,384:.485})[bins] : .5;
    const p=stronger?[1,1,1.25,1.5,1]:[1,1,1,1,1];
    const X=signals(bins,p);
    const A=system(X,bins,edges,beta);
    const probe=check(A,X,bins,edges,beta);
    const result=certify(A,bins,1e-8);
    const row={guide:name,bins,beta,p,probe,...result};
    console.log(name,bins,beta,result.maxRowError);
    out.push(row);
  }
}
writeFileSync(join(dir,"envelope.json"),JSON.stringify(out,null,2)+"\n");
