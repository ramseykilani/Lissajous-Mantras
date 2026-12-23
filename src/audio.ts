import { DEFAULT_VOICE, pitchForCoordinate } from "./math/normalized.js";
import type { Frame } from "./math/curve.js";

/** Two resonances color a quiet harmonic source. No microphone, recording
 * or speech service. Frequency changes follow the same frame as the orbit. */
export function voice(f:Frame) {
  const open = f.p * (1 - .65*f.nasal);
  const rounded = f.s;
  return {
    pitch: f.harmonic ? pitchForCoordinate(f.focus,DEFAULT_VOICE) : (105 + 31*f.focus - 19*f.nasal + 9*f.prana) * (1+.014*Math.sin(f.theta+f.phi)),
    first: 265 + 490*open*(1-.65*rounded),
    second: 950 + 1150*(1-rounded) + 350*open - 390*f.nasal,
    gain: .14*f.E*(.32+.68*f.ghosa)*(.6+.4*open),
    air: .05*f.E*(f.prana + .28*(1-f.ghosa)),
  };
}

export class Drone {
  private ctx: BaseAudioContext;
  private source: OscillatorNode;
  private filters: BiquadFilterNode[];
  private level: GainNode;
  private breath: GainNode;

  constructor(ctx:BaseAudioContext) {
    this.ctx = ctx;
    this.source = ctx.createOscillator();
    this.filters = [ctx.createBiquadFilter(),ctx.createBiquadFilter()];
    this.level = ctx.createGain();
    this.breath = ctx.createGain();
    this.level.gain.value = this.breath.gain.value = 0;
    this.source.type = "sawtooth";
    for (const filter of this.filters) {
      filter.type = "bandpass";
      filter.Q.value = 5;
      this.source.connect(filter).connect(this.level);
    }
    const noise = this.ctx.createBufferSource();
    const buffer = this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
    noise.buffer = buffer;
    noise.loop = true;
    const air = this.ctx.createBiquadFilter();
    air.type = "bandpass";
    air.frequency.value = 1400;
    noise.connect(air).connect(this.breath).connect(this.ctx.destination);
    this.level.connect(this.ctx.destination);
    this.source.start();
    noise.start();
  }

  update(f: Frame, audible: boolean, now = this.ctx.currentTime) {
    const v = voice(f);
    const smooth = (param: AudioParam, value: number) => param.setTargetAtTime(value,now,.022);
    smooth(this.source.frequency,v.pitch);
    smooth(this.filters[0].frequency,v.first);
    smooth(this.filters[1].frequency,v.second);
    smooth(this.level.gain,audible ? v.gain : 0);
    smooth(this.breath.gain,audible ? v.air : 0);
  }
}
