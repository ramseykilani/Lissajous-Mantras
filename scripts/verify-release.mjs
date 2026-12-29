// SHA-256 of the Studio files committed to mantras/ at website revision cf83c03.
// Check a local production build before Cloudflare adds its analytics script.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const expected = new Map([
  ["_redirects", "8ad99417b8097e4693447e87b09f21c28fd90351a4e37e411c9176be447fe5a3"],
  ["assets/cinnabar-DTe74Ldh.jpg", "bad74b29bab1fc8bb028ae671b1bd478bc08835e2055a7d8c85383a12346e505"],
  ["assets/dm-sans-latin-ext-wght-normal-BOFOeGcA.woff2", "a5d38fe99f930275684999b462c7123faa063d9e44e73b4b241723d884aa0f49"],
  ["assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2", "9fea608a947e67020c33cad9a6fe3d60c54119dfb8cff87768a8117a15ed7543"],
  ["assets/gifenc.esm-BWxMhepS.js", "1a3ff1c6d0e90062159e126e3e7245b4db5bc7c87ecc4c15c3db98cef3c9e596"],
  ["assets/lake-DJ7VDcfr.jpg", "39f0d5bf1b044a77f53d069a549560e76e41a58d41304b18722d50eb9b2579f6"],
  ["assets/lake-night-E88DqeLt.jpg", "9fbe59c0a8daf0fb69f760e5d8d29ab2516f34052f296a3a7e24f6f61dc85f99"],
  ["assets/lake-night-portrait-BVUOQIwQ.jpg", "20d3fff8a1daff650bd83c17bc4261266ef26eec2150d5ca09bc75e4c07c7cfd"],
  ["assets/lake-portrait-UrBXzFqO.jpg", "c07feb5fc625b8f32d8d6ceedebda040cad50eaef0a489162d4586f4aa64a5dd"],
  ["assets/meditator-C8wucGO6.jpg", "61e08d6533aba854433e6aed259945501f4c4a054770920097fc5b2a94ad11fd"],
  ["assets/meditator-night-sz7LoV5V.jpg", "7ac993a740b924bc6a4691355642dd12f37ec749ad214eda48c97abda88437dd"],
  ["assets/newsreader-latin-ext-wght-italic-DFS986qL.woff2", "d8c263970d52e0b94b3d5d4250d5962fe39f8f3b6fa9ad13b406d73ff3f4b036"],
  ["assets/newsreader-latin-ext-wght-normal-C-3rgBeH.woff2", "ac6fa9ed533278f4c8fd3ae44a1fc78c7df736040237ab86fc1160d020af0af2"],
  ["assets/newsreader-latin-wght-italic-Bxi8ein9.woff2", "48bc8861b9b2ca9300747cad4fd6a3b4ac3028d364df00bd1b72097baa75e509"],
  ["assets/newsreader-latin-wght-normal-CCVVNp6i.woff2", "62981321d9a3cc7a61a73792729043703fd6112da86e8ec848bb57f088578757"],
  ["assets/newsreader-vietnamese-wght-italic-xAqemagA.woff2", "7e7b2f90f01bfa307d6536712eba7dbc9df2c89e837247281d6ff5d9c4781b74"],
  ["assets/newsreader-vietnamese-wght-normal-Czsa-EzN.woff2", "f0dcc9795666850cc4cd8d50d55c44d48d9103cc86f552b4a12f0793eb915840"],
  ["assets/readings-C7-w_9Cn.js", "f6265150e609bc4096835746ef88ef1690ccd417cc36560a2eb2391547d9b316"],
  ["assets/studio-6Rk4Z5pv.js", "41dfcffe652483c4c5b55caa5f69249be1aff5ca3e85fc94271223af0432e6b6"],
  ["assets/studio-CPs6zA1Y.css", "47f5305b3e27e3b0cfa6dd595062aec394fa88a063b8789567196bc936de5f77"],
  ["index.html", "e45a08984d3c6e221557812f55c5a56d975723e2de96324b3b3f0524915ae995"],
]);

const dist = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL("../dist/", import.meta.url));
if (!existsSync(dist)) {
  console.error("Run npm run build first.");
  process.exit(1);
}

const files = new Set(readdirSync(dist, { recursive: true })
  .filter(name => statSync(join(dist, name)).isFile())
  .map(name => name.split(sep).join("/")));

const differences = [];
for (const [name, hash] of expected) {
  if (!files.delete(name)) {
    differences.push("Missing " + name);
  } else if (createHash("sha256").update(readFileSync(join(dist, name))).digest("hex") !== hash) {
    differences.push("Changed " + name);
  }
}
for (const name of files) differences.push("Unexpected " + name);

if (differences.length) {
  console.error(differences.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`All ${expected.size} files match website release cf83c03.`);
}
