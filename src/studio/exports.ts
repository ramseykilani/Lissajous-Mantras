import { shapeCSV } from "./shape-csv";
import { palette } from "./palette";
import { spectrumCSV } from "../math/spectrum-csv";
import ToneWorker from "./tone.worker?worker&inline";
import { download, el } from "../dom";
import { json } from "./archive";
import { figure } from "./figure";
import { inkReady } from "./ink";
import type { Sound } from "./model";
import type { Performance } from "./score";
import type { Studio } from "./studio";
import { capture } from "./takes";
import { program, wav } from "./tone";
import { icon, toast } from "./ui";

export function filename(score:Performance) {
  return score.parsed.romanization.replace(/[^\p{L}\p{M}\d-]+/gu,"-").slice(0,76) || "Mantra";
}

/** Export the same synthesis program as the live player, including the
 * room and drone, at full file level. No audio device is opened. */
export function audioFile(score:Performance,sound:Sound,signal:AbortSignal,rounds=1,rest=0) {
  return new Promise<Blob>((resolve,reject)=>{
    signal.throwIfAborted();
    const worker=new ToneWorker();
    const cancel=()=>{
      worker.terminate();
      reject(signal.reason);
    };
    signal.addEventListener("abort",cancel,{once:true});
    const cleanup=()=>{
      signal.removeEventListener("abort",cancel);
      worker.terminate();
    };
    worker.onmessage=({data}:{data:{pcm:Float32Array}})=>{
      cleanup();
      try { resolve(new Blob([wav(data.pcm,rounds,rest)],{type:"audio/wav"})); }
      catch (error) {reject(error);}
    };
    worker.onerror=event=>{cleanup();reject(event);};
    try {worker.postMessage({program:program(score,sound),id:1});}
    catch (error) {cleanup();reject(error);}
  });
}

function artwork(app:Studio,dpr:number) {
  const out=document.createElement("canvas");
  const w=480,h=480;
  out.width=out.height=w*dpr;
  const ctx=out.getContext("2d",{willReadFrequently:dpr===1})!;
  ctx.scale(dpr,dpr);
  const score=app.score,view={...app.view};
  // Hold the same paper through every frame even if the system theme changes.
  const colors=palette();
  const caption=app.omLabels ? "om" : score.parsed.romanization;
  const print=(t:number)=>{
    ctx.fillStyle=score.parsed.axis ? colors.paper : "#081518";
    ctx.fillRect(0,0,w,h);
    figure({ctx,w,h:app.hideLetters ? h : h-67,dpr},score,score.pose(t),view,true,colors);
    if(app.hideLetters) return;
    const {label}=score.parsed;
    ctx.textAlign="center";
    ctx.fillStyle=score.parsed.axis ? colors.ink : "#f6e5be";
    ctx.font='24px "Nirmala UI",serif';
    ctx.fillText(label,w/2,h-41,w-38);
    ctx.fillStyle=score.parsed.axis ? colors.dim : "#b6e0d6";
    ctx.font="italic 18px Georgia,serif";
    ctx.fillText(caption,w/2,h-15,w-38);
  };
  return {out,ctx,print};
}

export async function still(app:Studio) {
  const t=app.player.moment().t;
  if(app.score.parsed.axis) await inkReady;
  const {out,print}=artwork(app,4);
  print(t);
  return new Promise<Blob>((resolve,reject)=>out.toBlob(file=>file ? resolve(file) : reject(),"image/png"));
}

export async function animation(app:Studio,signal:AbortSignal,progress:(pct:number)=>void) {
  if(app.score.parsed.axis) await inkReady;
  const {GIFEncoder,quantize,applyPalette}=await import("gifenc");
  const {out,ctx,print}=artwork(app,1);
  const encoder=GIFEncoder();
  const w=out.width,h=out.height;
  const seconds=app.design.sound.seconds;
  const frames=Math.min(180,Math.round(seconds*15));
  async function sharedPalette() {
    // Quantizing every full frame independently is expensive and lets the
    // colors of static lines flicker. Sample the whole motion once. A stride
    // coprime with the canvas width visits different columns on every row.
    const views=9, stride=137, length=Math.floor(w*h/stride);
    const samples=new Uint8Array(views*length*4);
    for (let j=0;j<views;j++) {
      signal.throwIfAborted();
      print((j+.5)/views);
      const {data}=ctx.getImageData(0,0,w,h);
      for (let i=0;i<length;i++) {
        const k=4*(j+i*stride);
        samples.set(data.subarray(k,k+4),4*(j*length+i));
      }
      progress(Math.round(5*(j+1)/views));
      await new Promise(r=>window.setTimeout(r,0));
    }
    signal.throwIfAborted();
    const palette=quantize(samples,256,{format:"rgb565"});
    // One nearest-color lookup per RGB565 cell for the entire recording.
    const cells=new Uint8Array(65536*4);
    for (let i=0;i<65536;i++) {
      cells[i*4]=((i>>11)<<3)+4;
      cells[i*4+1]=((i>>5&63)<<2)+2;
      cells[i*4+2]=((i&31)<<3)+4;
      cells[i*4+3]=255;
    }
    const lookup=applyPalette(cells,palette,"rgb565");
    const index=new Uint8Array(w*h);
    return {palette,lookup,index};
  }
  // A single palette sampled at nine times misses entire regions of the
  // spectrum. Give the changing wash the full palette in each frame.
  const shared=app.score.parsed.axis && !app.view.fixedInk ? undefined : await sharedPalette();
  const start=shared ? 5 : 0;
  // Stagger integer centisecond delays to keep the exact phrase duration.
  const tick=(frame:number)=>Math.round(frame*seconds*100/frames);
  for (let i=0;i<frames;i++) {
    signal.throwIfAborted();
    print(i/frames);
    const {data}=ctx.getImageData(0,0,w,h);
    const delay=10*(tick(i+1)-tick(i));
    if(shared) {
      const {index,palette,lookup}=shared;
      for (let j=0,k=0;j<index.length;j++,k+=4) {
        index[j]=lookup[((data[k]>>3)<<11)|((data[k+1]>>2)<<5)|(data[k+2]>>3)];
      }
      encoder.writeFrame(index,w,h,{palette:i===0 ? palette : undefined,delay});
    } else {
      const palette=quantize(data,256,{format:"rgb565"});
      encoder.writeFrame(applyPalette(data,palette,"rgb565"),w,h,{palette,delay});
    }
    progress(Math.round(start+(100-start)*(i+1)/frames));
    if (i%2===0) await new Promise(r=>window.setTimeout(r,0));
  }
  encoder.finish();
  return new Blob([encoder.bytes()],{type:"image/gif"});
}

export function exportPanel(app:Studio) {
  const controller=new AbortController();
  const {signal}=controller;
  const {score,design}=app;
  const items=[
    ["WAV","Audio guide",design.sound.seconds+"s · Mono, 24 kHz, 16 bit"],
    ["PNG","Current frame","1920 × 1920 · Selected view"],
    ["GIF","Animated phrase",design.sound.seconds+"s · 480 × 480 · Silent loop"],
    ...(design.axis ? [["CSV","Shape and predictions","Time, radii, signal, height, targets and visible light · no observations"]] : []),
    ...(design.spectrum ? [["CSV","Spectrum data","All 256 positions, wavelengths, energy and Fourier power"]] : []),
    ["JSON","Editable composition","Saved take and active design, without journal entries"],
  ];
  app.show("Export",`
    <p>Save the full phrase to your device. Solo and playback volume only affect the live preview.</p>
    <div id="formats" class="list">${items.map(([type,title,desc])=>`
      <button class="entry">
        <span class="badge">${type}</span><span><strong>${title}</strong><small>${desc}</small></span>${icon("download")}
      </button>`).join("")}</div>
    <small id="export-progress" role="status">Close this panel to cancel a render.</small>
  `,"",()=>controller.abort());
  const status=el("export-progress");
  const buttons=el("formats").querySelectorAll("button");
  buttons.forEach((b,i)=>b.onclick=async()=>{
    buttons.forEach(other=>other.disabled=true);
    const type=items[i][0];
    const filenameBase=filename(score);
    status.textContent="Preparing "+type+"…";
    try {
      let blob:Blob;
      switch (type) {
        case "CSV": blob=new Blob(["\ufeff",design.axis ? shapeCSV(score,design.sound.seconds) : spectrumCSV(score.parsed,design.source==="body"?design.stops:undefined)],{type:"text/csv;charset=utf-8"});break;
        case "PNG": blob=await still(app);break;
        case "GIF": blob=await animation(app,signal,value=>status.textContent="Rendering GIF · "+value+"%");break;
        case "WAV": blob=await audioFile(score,design.sound,signal);break;
        default: blob=json({version:2,pieces:[capture(design,score,score.parsed.romanization,Date.now(),app.view)],reports:[]});
      }
      if (signal.aborted) return;
      download(blob,filenameBase+"."+type.toLowerCase());
      status.textContent=type+" ready · "+(blob.size/1024/1024).toFixed(2)+" MB";
    } catch {
      if (!signal.aborted) {
        toast("Export unavailable. Try another format.");
        status.textContent="Could not prepare "+type;
      }
    } finally {
      buttons.forEach(other=>other.disabled=false);
    }
  });
}
