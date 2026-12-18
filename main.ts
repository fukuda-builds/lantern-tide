// main.ts — Lantern Tide hand-in program (Node 22+, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json
// there with buildDossier from the vendored make.fun library, unchanged.
// Run it with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps, so a local run refuses exactly what the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

if (!existsSync(join(root, "game", "index.html"))) {
  fail("game/index.html is missing; the game must open from game/index.html");
}
const shots = existsSync(join(root, "screenshots"))
  ? readdirSync(join(root, "screenshots")).filter((name) => !name.startsWith(".")).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images; the bounty wants 3 or 4`);
}
for (const name of shots) {
  const bytes = statSync(join(root, "screenshots", name)).size;
  if (bytes > 262144) fail(`screenshots/${name} is ${bytes} bytes; the cap is 262144`);
}

// Start from an empty output so two runs write the same bytes.
rmSync(join(out, "game"), { recursive: true, force: true });
rmSync(join(out, "screenshots"), { recursive: true, force: true });
rmSync(join(out, "dossier.json"), { force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  const gameBytes = readdirSync(join(root, "game"), { recursive: true })
    .reduce((sum, name) => {
      const path = join(root, "game", String(name));
      return sum + (statSync(path).isFile() ? statSync(path).size : 0);
    }, 0);
  console.log(`Lantern Tide handed in: game/ ${gameBytes} bytes, screenshots ${shots.join(", ")}, dossier.json ${Buffer.byteLength(dossier)} bytes -> ${out}`);
} catch (err) {
  if (err instanceof DossierError) fail(`buildDossier refuses this entry: ${err.message}`);
  throw err;
}
