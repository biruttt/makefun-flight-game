// Senja Run — make.fun hand-in program.
// Copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR
// outside the grader, /output inside it) and writes dossier.json there using
// the kit's vendored buildDossier, byte for byte as the gate rebuilds it.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The bounty's caps: 160 KiB of dossier text, at most 4 screenshots of at
// most 256 KiB each, and the game tree limits from the competition rules.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const destination = join(outputDir, name);
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(repoDir, name), destination, { recursive: true });
  console.log("copied " + name + "/ -> " + destination);
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

const dossier = buildDossier(repoDir, caps);
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("wrote dossier.json (" + dossier.length + " bytes) to " + outputDir);
console.log("Senja Run is ready: open game/index.html in Chrome and chase the sunset.");
