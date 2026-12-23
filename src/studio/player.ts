import ToneWorker from "./tone.worker?worker&inline";
import type { Sound } from "./model";
import type { Performance } from "./score";
import { program, SAMPLE_RATE } from "./tone";
import { lengthOf, locate, loop, repeatPhrase, schedule, type Sequence } from "./sequence";

/** Browser-level playback controller. Each call to load invalidates the
 * previous job. Sound starts only after a deliberate user gesture. */
export class Player {
  private context?:AudioContext | OfflineAudioContext;
  // A supplied offline context lets the browser verify the entire playback
  // graph and timing without sending samples to an audio device.
  constructor(private readonly audio:()=>AudioContext|OfflineAudioContext=()=>new AudioContext()) {}
  private async resumeContext() {
    if (this.context && !("startRendering" in this.context)) await this.context.resume();
  }
  private worker?:Worker;
  private buffer?:AudioBuffer;
  private voices: {source:AudioBufferSourceNode; gain:GainNode}[] = [];
  private anchor = 0;
  private offset = 0;
  private job = 0;
  private debounce = 0;
  private clockOffset = 0;
  private score!:Performance;
  private sound!:Sound;
  private volume = .48;
  sequence = loop;
  playing = false;
  audible = false;
  loading = false;
  onerror:(message:string,cause?:unknown)=>void = (message,cause)=>console.warn(message,cause);
  onready = () => {};

  private now() {
    return this.context ? this.context.currentTime+this.clockOffset : performance.now()/1000;
  }
  elapsed() {
    return this.offset+(this.playing ? Math.max(0,this.now()-this.anchor) : 0);
  }
  moment() {
    const m=locate(this.sequence,this.sound.seconds,this.elapsed());
    // Preserve the exact closing endpoint when the user scrubs with rest off.
    if(!this.playing && !this.sequence.rounds &&
      this.offset===(this.sequence.to-this.sequence.from)*this.sound.seconds) m.t=this.sequence.to;
    return m;
  }
  load(score:Performance, sound:Sound, seq:Sequence=repeatPhrase(sound), elapsed=0) {
    const resume = this.playing;
    this.pause();
    this.score = score;
    this.sound = {...sound};
    this.sequence = seq;
    this.offset = elapsed;
    this.job++;
    this.buffer = undefined;
    if (this.audible) this.prepare();
    if (resume) this.start();
  }
  start() {
    if (this.playing) return;
    if (this.moment().segment==="done") this.offset=0;
    this.playing = true;
    this.anchor = this.now();
    if (this.audible) void this.resumeContext().catch(error=>this.fail(error));
    this.sync();
  }
  pause() {
    this.offset = this.elapsed();
    this.playing = false;
    this.silence();
  }
  seek(elapsed:number) {
    this.offset = Math.max(0,elapsed);
    this.anchor = this.now();
    this.sync();
  }
  get level() {return this.volume;}
  setVolume(value:number) {
    this.volume = value;
    for (const {gain} of this.voices) gain.gain.setTargetAtTime(value,this.context!.currentTime,.025);
  }
  async enable(enable:boolean) {
    if (!enable) {
      this.audible = this.loading = false;
      window.clearTimeout(this.debounce);
      this.job++;
      this.silence();
      return;
    }
    this.audible = true;
    try {
      if (!this.context) {
        this.context = this.audio();
        this.clockOffset = performance.now()/1000-this.context.currentTime;
      }
      await this.resumeContext();
      if (!this.audible) return;
      if (!this.buffer) this.prepare();
      else this.sync();
    } catch (error) { this.fail(error); }
  }
  dispose() {
    this.pause();
    void this.enable(false);
    this.worker?.terminate();
    this.worker=undefined;
    this.buffer=undefined;
    this.releaseContext();
  }
  private releaseContext() {
    const t=this.elapsed();
    if (this.context && !("startRendering" in this.context)) void this.context.close().catch(()=>{});
    this.context=undefined;
    this.offset=t;
    this.anchor=this.now();
  }
  private fail(cause?:unknown) {
    if (!this.audible) return;
    this.worker?.terminate();
    this.worker = undefined;
    void this.enable(false);
    this.releaseContext();
    this.onerror("Audio unavailable. Visual playback is still available.",cause);
  }
  private prepare() {
    this.loading = true;
    window.clearTimeout(this.debounce);
    this.debounce = window.setTimeout(() => {
      try {
        this.worker ??= new ToneWorker();
        this.worker.onerror = event => this.fail(new Error(event.message || "Audio worker failed"));
        this.worker.onmessage = ({data}:{data:{id:number;pcm:Float32Array}}) => {
          if (data.id !== this.job || !this.audible) return;
          const {from,to} = this.sequence;
          const pcm = data.pcm;
          const length = Math.max(1,Math.round((to-from)*pcm.length));
          const first = Math.min(pcm.length-length,Math.round(from*pcm.length));
          // Reuse the existing phrase unchanged. Only indefinite playback
          // needs a zero-filled tail. Finite sessions schedule separate passes.
          const stride=lengthOf(this.sequence,this.sound.seconds)+this.sequence.rest;
          const frames=this.sequence.rounds ? length : Math.max(length,Math.round(stride*SAMPLE_RATE));
          this.buffer = this.context!.createBuffer(1,frames,SAMPLE_RATE);
          const dst = this.buffer.getChannelData(0);
          dst.set(pcm.subarray(first,first+length));
          if (from>0 || to<1) {
            const fade=Math.min(640,Math.floor(length/2));
            for (let i=0;i<fade;i++) {
              dst[i] *= i/fade;
              dst[length-i-1] *= i/fade;
            }
          }
          this.loading = false;
          this.sync();
          this.onready();
        };
        this.worker.postMessage({id:this.job,program:program(this.score,this.sound)});
      } catch (error) { this.fail(error); }
    },65);
  }
  private silence() {
    if (!this.context) return;
    const now = this.context.currentTime;
    for (const { source,gain } of this.voices) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.005);
      source.stop(now+.04);
    }
    this.voices = [];
  }
  private sync() {
    this.silence();
    if (!this.audible || !this.playing || !this.context || !this.buffer) return;
    const ctx = this.context;
    for (const {wait,offset,repeat} of schedule(this.sequence,this.sound.seconds,this.elapsed())) {
      const source = ctx.createBufferSource();
      source.buffer = this.buffer;
      source.loop = repeat;
      // Solo regions may cover a fractional sample. Match the clock over
      // arbitrarily many loops instead of accumulating a timing error.
      if(repeat) source.playbackRate.value=this.buffer.duration/(lengthOf(this.sequence,this.sound.seconds)+this.sequence.rest);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(this.volume,ctx.currentTime,.009);
      source.connect(gain).connect(ctx.destination);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start(ctx.currentTime+wait,offset);
      this.voices.push({source,gain});
    }
  }
}
