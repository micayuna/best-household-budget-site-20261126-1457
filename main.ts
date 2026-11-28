// Hearth — make.fun entrypoint.
//
// Assembles the hand-in inside the output directory: the static site
// (app/), its screenshots (screenshots/) and the dossier that describes
// both, built from those very files. Nothing is deleted here, ever.
//
// Usage: MAKEFUN_OUTPUT_DIR=out node main.ts   (defaults to /output)

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repo = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(repo, "app"), path.join(out, "app"), { recursive: true });
fs.cpSync(path.join(repo, "screenshots"), path.join(out, "screenshots"), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};
const dossier = buildDossier(out, caps);
const target = path.join(out, "dossier.json");
fs.writeFileSync(target, dossier);
console.log("wrote " + target + " (" + Buffer.byteLength(dossier, "utf8") + " bytes)");
