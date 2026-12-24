import { bija, japaneseMu, mantras, world, type Recitation } from "../phonetics/recitations";

export const muSpelling=japaneseMu;
const titles:Record<string,string>={
  aum:"Om",bismillah:"Bismillah","sat-nam":"Sat Nam",gate:"Gate Gate",shanti:"Shanti",mu:"Mu",maat:"Ma’at","wu-wei":"Wu Wei",abraxas:"Abraxas"
};
function cards(group:Recitation[]) {
  return group.map(({id,label,reading})=>[titles[id]??reading,label]);
}
export const repertoire=[cards(mantras),cards(bija),cards(world)];
