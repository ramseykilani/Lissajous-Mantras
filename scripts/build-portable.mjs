import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root=fileURLToPath(new URL("../",import.meta.url));
const folder=join(root,"portable");
await mkdir(folder,{recursive:true});

/** Inline every dependency, including the optional GIF encoder. */
async function bundle(input,filename) {
  const result=await build({
    root,
    configFile:false,
    base:"./",
    publicDir:false,
    logLevel:"warn",
    build:{
      target:"es2022",
      // Keep the illustrations and typefaces in the offline document.
      assetsInlineLimit:()=>true,
      write:false,
      modulePreload:false,
      cssCodeSplit:false,
      rollupOptions:{input:join(root,input),output:{inlineDynamicImports:true}},
    },
  });
  const outputs=result.output;
  const entries=outputs.filter(o=>o.type==="chunk");
  const html=outputs.find(o=>o.fileName.endsWith(".html"));
  const css=outputs.filter(o=>o.fileName.endsWith(".css"));
  if (entries.length!==1 || !html || outputs.length!==entries.length+css.length+1) {
    throw new Error("Unexpected assets in "+input+". Check inline imports.");
  }
  const script=entries[0].code.replace(/<\/script/gi,"<\\/script");
  const styles=css.map(o=>o.source).join("\n");
  const document=String(html.source)
    .replace(/<script type="module"[^>]*src="[^"]+"[^>]*><\/script>/,()=>`<script type="module">\n${script}\n</script>`)
    .replace(/<link rel="stylesheet"[^>]+>/,()=>`<style>\n${styles}\n</style>`);
  if (!document.includes(script.slice(0,60)) || /<script[^>]*\ssrc="[^"]+"|<link rel="stylesheet"/i.test(document)
      || /(?:from|import)\s*[( ]\s*["']\.\//.test(script)) {
    throw new Error("External dependency left in "+input);
  }
  await writeFile(join(folder,filename),document,"utf8");
  console.log(`${filename} · ${Math.round(Buffer.byteLength(document)/1024)} KiB`);
}
await bundle("index.html","Studio.html");
await copyFile(join(root,"examples","START.txt"),join(folder,"START.txt"));
await copyFile(join(root,"PRONUNCIATION.md"),join(folder,"Pronunciation.md"));
if (process.argv.includes("--verify-media")) await bundle("tests/studio.html","Verify.html");
