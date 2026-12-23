import { bound, defaultRest, restOf, type Sound } from "./model";

export type Sequence = {
  /** Fractional region of the phrase being rehearsed. */
  from:number;
  to:number;
  lead:number;
  rest:number;
  /** 0 repeats indefinitely. The same inter-phrase rest applies. */
  rounds:number;
};
export const loop:Sequence = { from:0,to:1,lead:0,rest:defaultRest,rounds:0 };
export const repeatPhrase=(sound:Sound):Sequence=>({...loop,rest:restOf(sound)});
export const lengthOf = (s:Sequence, seconds:number) => (s.to-s.from)*seconds;
export const durationOf = (s:Sequence, seconds:number) =>
  s.rounds === 0 ? Infinity : s.lead+(s.rounds-1)*s.rest + s.rounds*lengthOf(s,seconds);

export type Moment = {
  t:number;
  round:number;
  segment:"prepare"|"sound"|"rest"|"done";
  left:number;
};

export function locate(sequence:Sequence, seconds:number, elapsed:number):Moment {
  const { from,to,lead,rest,rounds } = sequence;
  if (elapsed < lead) return { t:from,round:1,segment:"prepare",left:lead-elapsed };
  if (elapsed >= durationOf(sequence,seconds)) return {t:to,round:rounds,segment:"done",left:0};
  const duration = lengthOf(sequence,seconds);
  const stride = duration+rest;
  const pass = Math.floor((elapsed-lead)/stride);
  const offset = elapsed-lead-pass*stride;
  const round = pass+1;
  if (offset >= duration) return {t:to,round,segment:"rest",left:stride-offset};
  return {t:bound(from+offset/seconds,from,to),round,segment:"sound",left:duration-offset};
}

/** Source offsets and times use the same origin as locate(). A paused
 * countdown or rest can resume without compressing the next phrase. */
export function schedule(seq:Sequence, seconds:number, elapsed:number) {
  const time = lengthOf(seq,seconds);
  if (!seq.rounds) {
    // A repeating source carries exactly one silent tail. Resuming during
    // the gap waits for its remainder instead of starting another voice.
    const m=locate(seq,seconds,elapsed);
    return m.segment==="sound" ? [{wait:0,offset:Math.max(0,time-m.left),repeat:true}] :
      [{wait:m.left,offset:0,repeat:true}];
  }
  return Array.from({length:seq.rounds},(_,i)=>seq.lead + i*(time+seq.rest) - elapsed)
    .filter(wait=>wait > -time)
    .map(wait=>({ wait:Math.max(0,wait), offset:Math.max(0,-wait), repeat:false }));
}
