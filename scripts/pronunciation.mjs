import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

// Use the same TypeScript modules as Studio, including the syllable checks.
const root=fileURLToPath(new URL("../",import.meta.url));
const vite=await createServer({root,configFile:false,appType:"custom",
  server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
try {
  const {collections,presetName}=await vite.ssrLoadModule("/src/studio/presets.ts");
  const {sources}=await vite.ssrLoadModule("/src/phonetics/sources.ts");
  const path=new URL("../PRONUNCIATION.md",import.meta.url);
  const original=await readFile(path,"utf8");
  const start="<!-- readings:start -->",end="<!-- readings:end -->";
  if(!original.includes(start) || original.indexOf(start)>=original.indexOf(end)) {
    throw new Error("Missing table markers in PRONUNCIATION.md");
  }
  const headings={hindu:"Hindu",buddhist:"Buddhist",world:"Other traditions and comparisons"};
  const count=collections.reduce((n,g)=>n+g.entries.length,0);
  const lines=[start,"",count+" readings in "+collections.length+" collections.",""];
  let last="";
  const citations=new Set();
  for(const {tradition,name,entries} of collections) {
    if(last!==tradition) {
      lines.push("## "+headings[tradition],"");
      last=tradition;
    }
    lines.push("### "+name,"","| Reading | Selected IPA | Choice or limitation | Evidence |","| --- | --- | --- | --- |");
    for(const {reading:r,ipa} of entries) {
      const url="https://www.ramseykilani.ca/mantras/?set="+tradition+"&mantra="+encodeURIComponent(r.label);
      const title=presetName(r);
      const spelling=title===r.label ? "" : "<br>"+r.label;
      const words=r.title ? "<br>"+r.reading : "";
      const links=r.sources.map(key=>{
        citations.add(key);
        return "["+sources[key][0]+"][source-"+key+"]";
      });
      const cells=["["+title+"]("+url+")"+spelling+words+"<br>"+r.language,"["+ipa+"]",r.note,links.join(" · ")];
      lines.push("| "+cells.map(s=>s.replaceAll("|","\\|")).join(" | ")+" |");
    }
    lines.push("");
  }
  for(const key of [...citations].sort()) lines.push("[source-"+key+"]: "+sources[key][1]);
  lines.push("",end);
  const updated=original.slice(0,original.indexOf(start))+lines.join("\n")+original.slice(original.indexOf(end)+end.length);
  if(original!==updated) await writeFile(path,updated);
  console.log("PRONUNCIATION.md · "+count+" readings · "+citations.size+" sources");
} finally {
  await vite.close();
}
