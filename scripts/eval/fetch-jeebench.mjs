// Fetch the full JEEBench dataset (515 JEE Advanced 2016-2023 problems, MIT licence) for local evaluation.
//   node scripts/eval/fetch-jeebench.mjs <empty-output-dir>
// Downloads data.zip from github.com/dair-iitd/jeebench (raw.githubusercontent.com), extracts only
// data/dataset.json with `python3 -I` (the zip is untrusted data: nothing in it is executed) and
// prints the path. The output is NOT committed and must not be bundled into the app or shown to
// students: the MIT licence covers the dataset, while copyright in the exam papers stays with the IITs.
// In this sandbox: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node scripts/eval/fetch-jeebench.mjs <dir>
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: node scripts/eval/fetch-jeebench.mjs <new-empty-output-dir>");
  process.exit(2);
}
mkdirSync(dir, { recursive: true });
if (readdirSync(dir).length) {
  console.error(`${dir} is not empty; pass a new empty directory (downloads are treated as untrusted).`);
  process.exit(2);
}
const URL = "https://raw.githubusercontent.com/dair-iitd/jeebench/main/data.zip";
const res = await fetch(URL);
if (!res.ok) throw new Error(`download failed: ${res.status} ${URL}`);
const zip = path.join(dir, "data.zip");
writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
execFileSync("python3", [
  "-I",
  "-c",
  "import zipfile,sys; zipfile.ZipFile(sys.argv[1]).extract('data/dataset.json', sys.argv[2])",
  zip,
  dir,
]);
console.log(path.join(dir, "data", "dataset.json"));
