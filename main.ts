// PARRYWELL submission packager (Node 22, standard library only).
// Copies game/ and screenshots/ into /output (or MAKEFUN_OUTPUT_DIR) and generates /output/dossier.json.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SUBMISSION_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function verifyRequiredSources(baseDir: string): void {
  const indexHtml = join(baseDir, 'game', 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error(`PARRYWELL entry missing game/index.html at ${indexHtml}`);
  }
  const shotsDir = join(baseDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    throw new Error(`PARRYWELL entry missing screenshots/ directory at ${shotsDir}`);
  }
}

function packageEntry(): void {
  verifyRequiredSources(ROOT_DIR);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(join(ROOT_DIR, 'game'), join(OUTPUT_DIR, 'game'), { recursive: true });
  mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  cpSync(join(ROOT_DIR, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), { recursive: true });

  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  const dossierJson = buildDossier(OUTPUT_DIR, SUBMISSION_CAPS);
  writeFileSync(dossierPath, dossierJson);

  const bytes = statSync(dossierPath).size;
  if (bytes <= 0) {
    throw new Error('Generated dossier.json is empty');
  }
}

try {
  packageEntry();
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`PARRYWELL dossier check failed: ${error.message}`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
}
