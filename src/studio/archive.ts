import examples from "../../examples/compare.json?raw";
import { button, download, el, input } from "../dom";
import type { Profile } from "../profiles";
import { synthesizeMantraFromKnots } from "../math/somatic";
import { parseMantra } from "../phonetics/parse";
import { compare } from "./compare";
import { classicScene, fromClassic, merge, type Notebook } from "./storage";
import type { Studio } from "./studio";
import { capture, decodeBackup } from "./takes";
import { esc, icon, stamp, toast } from "./ui";

export function save(app:Studio) {
  const {parsed}=app.score;
  const title=parsed.romanization.slice(0,60);
  app.show("Save composition",`
    <div class="phrase"><strong lang="sa">${esc(parsed.label)}</strong><em>${esc(parsed.romanization)}</em></div>
    <label class="stack">Name<input type="text" id="piece-name" value="${esc(title)}" maxlength="80" autocomplete="off"></label>
    <small>Keep this performance and its editable composition on this browser. Each save creates a new entry.</small>
    <div class="row"><button id="to-library">Library</button><button class="accent" id="keep">Save</button></div>
  `);
  const field=input("piece-name");
  field.select();
  field.onkeydown=e=>{
    if (e.key==="Enter" && !e.isComposing) button("keep").click();
  };
  button("keep").onclick=()=>{
    const entry=capture(app.design,app.score,field.value,Date.now(),app.view);
    if (!app.changeBook(next=>next.pieces.unshift(entry))) return;
    app.close();
    toast("Saved · "+entry.title);
  };
  button("to-library").onclick=()=>library(app);
}

const classicName=(p:Profile)=> (p.mode==="body"
  ? synthesizeMantraFromKnots(p.knots,p.tuning,p.extended).parsed : parseMantra(p.text)).romanization;

export function json(data:Notebook) {
  return new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
}

function confirmImport(app:Studio,book:Notebook) {
  const local=app.library.data;
  const result=merge(local,book);
  const pieces=result.pieces.length-local.pieces.length;
  const reports=result.reports.length-local.reports.length;
  const runs=(result.runs?.length ?? 0)-(local.runs?.length ?? 0);
  app.show("Import library",`
    <div class="callout"><p>New compositions · ${pieces}</p><p>New reports · ${reports}</p><p>New observations · ${runs}</p></div>
    ${result.pieces.slice(local.pieces.length,local.pieces.length+5)
      .map(p=>`<p><strong>${esc(p.title)}</strong> · ${esc(p.phrase.slice(0,60))}</p>`).join("")}
    ${pieces>5 ? `<small>Plus ${pieces-5} more</small>` : ""}
    <p>Identical entries are skipped. Existing work stays in place.${reports ? " New reports will update the personal map." : ""}</p>
    <div class="row"><button id="no-import">Back</button><button id="yes-import" class="accent" ${pieces+reports+runs ? "":"disabled"}>Add to library</button></div>
  `);
  button("no-import").onclick=()=>library(app);
  button("yes-import").onclick=()=>{
    if (app.changeBook(data=>Object.assign(data,result))) library(app);
  };
}

export function library(app:Studio) {
  const {pieces,reports,runs=[]}=app.library.data;
  let older:Profile[]=[];
  let warning="";
  try { older=app.library.classic(); } catch { warning="Classic storage is unavailable."; }
  let active=true;
  app.show("Library",`
    <div class="row"><h3>Compositions · ${pieces.length}</h3><button id="save-fresh" class="plain highlight">${icon("plus")} Save current</button></div>
    ${pieces.length ? `<small>Compare replays the saved result. Open uses your current map settings for an editable version.</small>
    <div class="list" id="saves">
    ${pieces.map(p=>`<div class="entry">
      <div><strong>${esc(p.title)}</strong>
      <small>${p.when ? stamp(p.when) : "Classic import"} · ${p.design.sound.seconds}s · ${p.design.source}</small>
      <em>${esc(p.phrase)}</em></div>
      <div class="inline">
        <button class="plain icon" title="Compare saved take" aria-label="Compare saved take">${icon("compare")}</button>
        <button>Open</button>
        <button class="plain icon" title="Remove composition" aria-label="Remove composition">${icon("delete")}</button>
      </div>
    </div>`).join("")}
    </div>`:`<div class="callout"><strong>Keep a version you like</strong><p>Save a composition to revisit it here or compare it with a new one.</p></div>`}
    <details id="old-library"><summary>Classic · ${older.length} ${icon("down")}</summary>
      <small>${warning || "Read only. Opening a profile translates its controls to Studio and leaves the original in Classic."}</small>
      <div class="list">${older.map((p,i)=>`<div class="entry">
        <div><strong>${esc(classicName(p))}</strong><small>${p.mode} · ${p.duration}s · #${i+1}</small></div><button>Open</button>
      </div>`).join("")}</div>
      <button id="examples" class="full" data-icon="compare">Try three comparison examples</button>
      <small>Two paths and one text in Classic format. Review the entries before adding them to Studio.</small>
      <a class="classic" href="./classic/" target="_blank" rel="noopener">Open Classic ${icon("external")}</a>
    </details>
    <h3>Local backup</h3>
    <small>Import Studio or Classic JSON. Studio backups include saved targets and predictions. Personal reports and notes are optional.</small>
    ${location.pathname.startsWith("/mantras/") ? `<small>Moving from the <a class="citation" href="https://lissajous-mantras.kilani-ramsey.workers.dev/" target="_blank" rel="noopener">previous site</a>? Open its Library, choose Back up, then import the JSON here. Select “Include observations” there to bring your notes too.</small>` : ""}
    <label class="check"><input id="include-notes" type="checkbox" ${reports.length+runs.length?"":"disabled"}> Include observations, reports and notes (${reports.length+runs.length})</label>
    <div class="row">
      <input id="choose-backup" type="file" accept=".json,application/json" hidden>
      <button id="import-backup">Import JSON</button>
      <button id="backup" data-icon="download" ${pieces.length?"":"disabled"}>Back up</button>
    </div>
  `,"library",()=>{active=false;});
  button("examples").onclick=()=>{
    try { confirmImport(app,decodeBackup(examples)); }
    catch { toast("No room in the library for all three examples."); }
  };
  button("save-fresh").onclick=()=>save(app);
  document.getElementById("saves")?.querySelectorAll(".entry").forEach((entry,i)=>{
    const [test,open,del]=entry.querySelectorAll("button");
    test.onclick=()=>compare(app,String(i));
    open.onclick=()=>{
      app.load(pieces[i].design,pieces[i].scene);
      app.close();
      toast("Opened · "+pieces[i].title);
    };
    del.onclick=()=>{
      if (!del.dataset.confirm) {
        del.dataset.confirm="yes";
        del.className="danger";
        del.textContent="Remove?";
        return;
      }
      if (app.changeBook(data=>data.pieces.splice(i,1))) library(app);
    };
  });
  el("old-library").querySelectorAll<HTMLButtonElement>(".entry button").forEach((b,i)=>b.onclick=()=>{
    app.load(fromClassic(older[i]),classicScene(older[i]));
    app.close();
    toast("Opened a copy from Classic");
  });
  const include=input("include-notes"), file=input("choose-backup");
  include.onchange=()=>{button("backup").disabled=!(pieces.length || include.checked);};
  button("backup").onclick=()=>download(json({version:2,pieces,reports:include.checked ? reports : [],...(include.checked ? {runs} : {})}),"studio-library.json");
  button("import-backup").onclick=()=>file.click();
  file.onchange=async()=>{
    const f=file.files?.[0];
    if (!f) return;
    try {
      if (f.size>15*1024*1024) throw new Error("File too large");
      const raw=await f.text();
      if (active) confirmImport(app,decodeBackup(raw));
    } catch {
      if (active) {
        file.value="";
        toast("Check the backup format and size. Nothing was imported.");
      }
    }
  };
}
