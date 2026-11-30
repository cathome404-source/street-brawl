// ALLEY KINGS — make.fun entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json via the vendored make.fun library.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });

const gameSrc = join(import.meta.dirname, "game");
const gameDst = join(outDir, "game");
cpSync(gameSrc, gameDst, { recursive: true });

const shotsSrc = join(import.meta.dirname, "screenshots");
const shotsDst = join(outDir, "screenshots");
if (existsSync(shotsSrc)) {
  cpSync(shotsSrc, shotsDst, { recursive: true });
} else {
  mkdirSync(shotsDst, { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_max_path: 1000,
});

writeFileSync(join(outDir, "dossier.json"), dossier);
console.log(`dossier written to ${join(outDir, "dossier.json")}`);
