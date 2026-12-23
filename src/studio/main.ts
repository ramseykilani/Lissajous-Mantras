import { fourierPanel } from "./fourier-panel";
import { compareMaps } from "./map-panel";
import { compareMu } from "./mu-panel";
import { hypothesis, fitShape, chooseSound } from "./hypothesis";
import { observe, journal, testFit } from "./observe";
import { button, el } from "../dom";
import { arrange } from "./arrange";
import { library, save } from "./archive";
import { compare } from "./compare";
import { exportPanel } from "./exports";
import { personalMap, reflect } from "./feedback";
import { hum } from "./hum";
import { explore, guide, help, mathPanel, soundPanel } from "./inspect";
import { projection } from "./projection";
import { practice } from "./practice";
import { spectrumPanel } from "./spectrum";
import { stage } from "./stage";
import { Studio } from "./studio";
import { icons } from "./ui";
import { inkReady } from "./ink";
import { lightPanel } from "./light-panel";

icons();
// A path back to the host site without changing the offline and root builds.
if(location.pathname.startsWith("/mantras/")) {
  const seal=document.querySelector("h1 .seal")!;
  const home=document.createElement("a");
  home.href="../";
  home.className="site-home";
  home.title="Back to Ramsey Kilani";
  home.setAttribute("aria-label",home.title);
  seal.replaceWith(home);
  home.append(seal);
}
const app=new Studio();
const editor=arrange(app);
const redraw=stage(app);
const panels:Record<string,(app:Studio)=>void>={
  spectrum:app=>app.design.axis ? hypothesis(app) : spectrumPanel(app),
  "spectrum-score":app=>app.design.axis ? hypothesis(app) : spectrumPanel(app),
  "one-seed":app=>app.design.axis ? fitShape(app,text=>testFit(app,text)) : spectrumPanel(app,true),
  light:lightPanel,fourier:fourierPanel,help,legend:projection,practice,compare,hum,save,library,guide,
  "compare-maps":compareMaps,"compare-mu":compareMu,
  reflect:app=>app.design.axis ? observe(app) : reflect(app),
  "blind-check":app=>observe(app),
  "my-map":app=>app.design.axis ? journal(app) : personalMap(app),
  "more-seeds":app=>app.design.axis ? chooseSound(app) : explore(app),
  "audio-settings":soundPanel,equations:app=>app.design.axis ? hypothesis(app) : mathPanel(app),export:exportPanel,
};
for (const [id,open] of Object.entries(panels)) {
  button(id).onclick=()=>open(app);
  button(id).setAttribute("aria-haspopup","dialog");
}
button("to-map").onclick=()=>{el("stage").classList.add("map-open");button("to-art").focus();};
button("to-art").onclick=()=>{el("stage").classList.remove("map-open");button("to-map").focus();};

app.start(()=>{editor();redraw();});
// Also refresh an initially paused frame when the local wash decodes.
void inkReady.then(()=>app.plotUpdate());
const view=new URL(location.href).searchParams.get("view");
if (app.design.spectrum && view==="spectrum") spectrumPanel(app);
if (app.design.axis && view==="test") observe(app);
if (app.design.axis && view==="light") lightPanel(app,.5);
if (app.design.axis && view==="hypothesis") hypothesis(app);
if (app.design.axis && view==="fourier") fourierPanel(app);
if (app.design.axis && view==="maps") compareMaps(app);
if (app.design.axis && view==="mu") compareMu(app);
