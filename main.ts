// Twin Tide entry point. The game itself is static HTML/CSS/JS under
// game/ (classic scripts, no build, opens from file://). Running this
// file stages a submission folder: the game tree, the approved
// screenshots, and a dossier.json built by the kit's vendor library.
//
//   node main.ts                          -> writes to /output (grader)
//   MAKEFUN_OUTPUT_DIR=out node main.ts   -> writes to ./out (local)

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Submission limits for this competition, passed straight to the kit's
// dossier builder so an over-limit entry fails here instead of later.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function approvedShots(): string[] | null {
  const manifest = join(here, 'shots.json');
  if (!existsSync(manifest)) return null;
  try {
    const entries = JSON.parse(readFileSync(manifest, 'utf8')) as { name?: unknown }[];
    const names = entries
      .map((entry) => entry?.name)
      .filter((name): name is string => typeof name === 'string');
    return names.length > 0 ? names : null;
  } catch {
    return null;
  }
}

function stageScreenshots(into: string): void {
  const sourceDir = join(here, 'screenshots');
  if (!existsSync(sourceDir)) return;
  mkdirSync(into, { recursive: true });
  const approved = approvedShots();
  if (approved === null) {
    // No manifest: stage the whole folder as-is.
    cpSync(sourceDir, into, { recursive: true });
    return;
  }
  // With a manifest, stage exactly the named shots in order. Anything
  // else in screenshots/ is stale (e.g. renamed shots that a web upload
  // could not delete) and must not reach the dossier, which caps the
  // screenshot count and would refuse the entry.
  for (const name of approved) {
    const from = join(sourceDir, name);
    if (existsSync(from)) cpSync(from, join(into, name));
  }
}

mkdirSync(destination, { recursive: true });
cpSync(join(here, 'game'), join(destination, 'game'), { recursive: true });
stageScreenshots(join(destination, 'screenshots'));

try {
  const dossier = buildDossier(destination, limits);
  writeFileSync(join(destination, 'dossier.json'), dossier);
  console.log('dossier.json written to ' + destination);
} catch (failure) {
  if (failure instanceof DossierError) {
    console.error('Refused by the dossier builder: ' + failure.message);
    console.error('Reproduce locally with: MAKEFUN_OUTPUT_DIR=out node main.ts');
    process.exitCode = 1;
  } else {
    throw failure;
  }
}
