import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Microphone } from "./microphone";

describe("permission and microphone lifecycle with a simulated device",()=>{
  let mic:Microphone;
  let track:{stop:ReturnType<typeof vi.fn>;onended?:()=>void};
  let stream:{getTracks:()=>typeof track[];getAudioTracks:()=>typeof track[]};
  let getUserMedia:ReturnType<typeof vi.fn>;
  let close:ReturnType<typeof vi.fn>;
  let finish:ReturnType<typeof vi.fn>;
  let receive:ReturnType<typeof vi.fn>;
  let frame:FrameRequestCallback;
  let connect:ReturnType<typeof vi.fn>;
  const ready=vi.fn();
  const analyzer={
    fftSize:0,getFloatTimeDomainData:(data:Float32Array)=>{
      for (let i=0;i<data.length;i++) data[i]=.08*Math.sin(2*Math.PI*176*i/48000);
    },
  };
  beforeEach(()=>{
    vi.useFakeTimers();
    ready.mockClear();
    track={stop:vi.fn()};
    stream={getTracks:()=>[track],getAudioTracks:()=>[track]};
    getUserMedia=vi.fn(async()=>stream);
    close=vi.fn(async()=>{});
    finish=vi.fn();
    receive=vi.fn();
    connect=vi.fn();
    vi.stubGlobal("navigator",{mediaDevices:{getUserMedia}});
    vi.stubGlobal("document",{hidden:false});
    vi.stubGlobal("window",globalThis);
    vi.stubGlobal("requestAnimationFrame",(callback:FrameRequestCallback)=>{frame=callback;return 1;});
    vi.stubGlobal("cancelAnimationFrame",vi.fn());
    vi.stubGlobal("AudioContext",class {
      sampleRate=48000;
      resume=async()=>{};
      close=close;
      createAnalyser=()=>analyzer;
      createMediaStreamSource=()=>({connect});
    });
    mic=new Microphone();
  });
  afterEach(()=>{
    mic.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it("is inert on creation and wires only the analyser after an explicit request",async()=>{
    expect(getUserMedia).not.toHaveBeenCalled();
    await mic.start(receive,finish,14,ready);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(ready).toHaveBeenCalledTimes(1);
    expect(mic.listening).toBe(true);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(connect).toHaveBeenCalledWith(analyzer);
    frame(performance.now()+100);
    expect(receive.mock.calls[0][0].hz).toBeCloseTo(176,0);
    vi.advanceTimersByTime(14000);
    expect(mic.listening).toBe(false);
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(finish).toHaveBeenCalledTimes(1);
  });
  it("releases a stream granted after a dialog was closed",async()=>{
    let release!:(s:typeof stream)=>void;
    getUserMedia.mockReturnValue(new Promise(resolve=>release=resolve));
    const pending=mic.start(receive,finish,14,ready);
    await Promise.resolve();
    expect(getUserMedia).toHaveBeenCalled();
    mic.stop();
    release(stream);
    await pending;
    expect(connect).not.toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
    expect(ready).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });
  it("cleans up a denied request without leaving a running clock",async()=>{
    getUserMedia.mockRejectedValue(new Error("denied"));
    await mic.start(receive,finish);
    expect(finish).toHaveBeenCalledWith(expect.stringMatching(/unavailable/));
    expect(mic.listening).toBe(false);
    expect(close).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("stops on disappearance of the input device and ignores late callbacks",async()=>{
    await mic.start(receive,finish);
    track.onended?.();
    frame(performance.now()+110);
    vi.advanceTimersByTime(15000);
    expect(receive).not.toHaveBeenCalled();
    expect(finish).toHaveBeenCalledTimes(1);
    expect(mic.listening).toBe(false);
  });
});
