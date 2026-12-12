// MOONFURROW hand-in program. The repository beside this file holds a static
// browser game in game/ and its screenshots in screenshots/. Running this
// file copies both folders into the output directory (MAKEFUN_OUTPUT_DIR
// when set, otherwise /output) and asks the vendored make.fun library to
// summarise them as dossier.json for the judge. Nothing is written back
// into the repository, which the grader mounts read-only.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the sealed gate: four screenshots of at most 256 KiB, a game
// tree of at most 993 entries / 48 MiB, paths up to 1000 bytes, and a
// dossier text budget of 160 KiB.
const gateCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(name: string): void {
  cpSync(join(repoRoot, name), join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTreeIntoOutput('game');
copyTreeIntoOutput('screenshots');
// The dossier is derived only from the copied trees, so two runs over the
// same repository write byte-identical output, as the grader requires.
const dossier = buildDossier(outputDir, gateCaps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('MOONFURROW: game, screenshots and dossier.json (' + dossier.length + ' bytes) written to ' + outputDir);
