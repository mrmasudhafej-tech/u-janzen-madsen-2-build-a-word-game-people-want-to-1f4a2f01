// Word Sprout — the entrypoint the grader runs (Node 22, standard
// library only). It hands the game in: copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the
// vendored make.fun dossier library. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The gate's own caps: the dossier text cap shapes the bytes, and
// the others refuse an entry the gate scorer would refuse (more
// than 4 screenshots or one over 256 KiB; game/ over 993 entries
// or 48 MiB, or a path over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
} catch (err) {
  // buildDossier refuses input the gate would refuse (too many or
  // too large screenshots, game/ over its caps): say so plainly
  // and fail the run instead of handing in a broken dossier.
  console.error(`Word Sprout: no dossier.json written: ${(err as Error).message}`);
  process.exitCode = 1;
  throw err;
}
console.log(`Word Sprout handed in: game/ + screenshots/ + dossier.json in ${out}`);
