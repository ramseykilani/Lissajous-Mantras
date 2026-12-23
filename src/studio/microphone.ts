import { measure, type Reading } from "./listen";

/** Opt-in, short-lived analysis. Never route the mic to the destination,
 * save the stream, or retain samples beyond the current frame. */
export class Microphone {
  private id=0;
  private request=0;
  private timer=0;
  private context?:AudioContext;
  private stream?:MediaStream;
  private frame=0;
  private active=false;
  get listening() { return this.active; }

  stop() {
    this.active=false;
    this.id++;
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach(t=>t.stop());
    this.stream = undefined;
    void this.context?.close().catch(()=>{});
    this.context = undefined;
  }

  async start(receive:(reading:Reading)=>void, finish:(error?:string)=>void, maxSeconds=14,ready=()=>{}) {
    this.stop();
    const token = this.id;
    this.active = true;
    const done = (error?:string) => {
      if (this.id !== token) return;
      this.stop();
      finish(error);
    };
    if (!navigator.mediaDevices?.getUserMedia) {
      done("Microphone access needs HTTPS or localhost. You can load an audio clip instead.");
      return;
    }
    try {
      const context = this.context = new AudioContext({sampleRate:48000});
      await context.resume();
      if (this.id !== token) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false},
      });
      // A request can resolve after the dialog closes or the tab hides.
      if (this.id!==token || document.hidden) {
        stream.getTracks().forEach(t=>t.stop());
        done();
        return;
      }
      this.stream = stream;
      const analyzer = context.createAnalyser();
      analyzer.fftSize=4096;
      context.createMediaStreamSource(stream).connect(analyzer);
      const data = new Float32Array(analyzer.fftSize);
      ready();
      const start = performance.now();
      this.request = start;
      stream.getAudioTracks()[0].onended = ()=>done("The microphone disconnected.");
      this.timer = window.setTimeout(()=>done(),maxSeconds*1000);
      const loop = (now:number) => {
        if (token!==this.id) return;
        if (now-this.request>=43) {
          this.request=now;
          analyzer.getFloatTimeDomainData(data);
          receive(measure(data,context.sampleRate,(now-start)/1000));
        }
        this.frame=requestAnimationFrame(loop);
      };
      this.frame=requestAnimationFrame(loop);
    } catch { done("Microphone unavailable. Try a local clip or the example hum."); }
  }
}
