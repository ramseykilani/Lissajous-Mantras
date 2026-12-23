import { render, type Program } from "./tone";

self.onmessage = ({data}:{data:{id:number;program:Program}}) => {
  const pcm = render(data.program);
  self.postMessage({id:data.id,pcm},{transfer:[pcm.buffer]});
};
