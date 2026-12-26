/** An offline lab. Never add this entry to the Studio release. */
import {build} from "vite";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {join} from "node:path";

const root=fileURLToPath(new URL("../",import.meta.url));
const folder=join(root,"portable");
const target=join(folder,"Seven-Sweeps.html");
const {output}=await build({root,configFile:false,base:"./",publicDir:false,logLevel:"warn",
  build:{target:"es2022",assetsInlineLimit:()=>true,write:false,modulePreload:false,cssCodeSplit:false,
    rollupOptions:{input:join(root,"research","lab","index.html"),output:{inlineDynamicImports:true}}}});
const scripts=output.filter(x=>x.type==="chunk");
const web=output.find(x=>x.fileName.endsWith(".html"));
const styles=output.filter(x=>x.fileName.endsWith(".css"));
if(!web || scripts.length!==1 || !styles.length || output.length!==styles.length+2) throw Error("Unexpected bundle");
const program=scripts[0].code.replace(/<\/script/gi,"<\\/script");
const css=styles.map(x=>x.source).join("\n");
const licenses=await Promise.all(["newsreader","dm-sans"].map(f=>
  readFile(join(root,"node_modules","@fontsource-variable",f,"LICENSE"),"utf8")));
const html=web.source
  .replace(/<script type="module"[^>]*src="[^"]+"[^>]*><\/script>/,()=>'<script type="module">'+program+"</script>")
  .replace(/<link rel="stylesheet"[^>]+>/,()=>"<style>"+css+"</style>")
  .replace("</head>",()=>"<!-- Font licenses\n"+licenses.join("\n").replaceAll("--","–")+"\n-->\n</head>");
if(!html.includes(program.slice(0,64)) || /<script[^>]*\ssrc=|<link rel="stylesheet"/i.test(html))
  throw Error("External dependency left in standalone lab");
await mkdir(folder,{recursive:true});
await writeFile(target,html);
console.log(target,Math.round(Buffer.byteLength(html)/1024),"KiB");
