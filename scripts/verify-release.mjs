// SHA-256 of the nine files deployed under /mantras/ at website revision 9142217.
// Check a local production build before Cloudflare adds its analytics script.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const expected = new Map([
  ["assets/classic-7tPUyvxa.css", "c510111507aebc1e8ede58d78967fcd994578158551d1ac0f0622ca9bf305572"],
  ["assets/classic-ul2tvbyl.js", "71a401827271eedaf5b610d63182b7434836c0f0075233ff93a66e6885081077"],
  ["assets/gifenc.esm-sOOlYEo8.js", "de6fe5a8a51d0ade0420ad45c30bb116f094e199da79333c67579ca7393ca2c2"],
  ["assets/preload-helper-DssKV6Jv.js", "6f23b2371602db49859d3b80d055c0c5514ca27dbe276ab2adb89bd989c7edae"],
  ["assets/preload-helper-rHqq28n1.css", "676326a2178b5cc0871338f2182e22aaaced3365daaa874834eb1f7414cb4ba3"],
  ["assets/studio-CD1ugo8J.js", "ed2a8cfcce3517089946608eae26562e2c445a9b2acd50e8d80d64a5ec2b949f"],
  ["assets/studio-CrhnYSBR.css", "c1c149456ed2099ab7c5ab9d030649019e552835e38d7171a378d8a29b9756cf"],
  ["classic/index.html", "eb3b1db235f33215f65b1940ebf7fb8eefa79a8b1a32db072375873a073ece19"],
  ["index.html", "82fdde0f60c695d17ac5fffba8bd865acb660ef01b34fd63a3200d99624d2e80"],
]);

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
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
  console.log(`All ${expected.size} files match website release 9142217.`);
}
