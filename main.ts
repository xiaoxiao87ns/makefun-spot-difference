// Twin Tide hand-in program (Node 22, standard library only).
//
// The playable game lives in game/ as plain static files (classic scripts,
// no build step, works from file://). This program copies game/ and
// screenshots/ next to the output directory and writes dossier.json - the
// summary the judge reads - using buildDossier from the vendored kit
// library. Outside the grader sandbox, MAKEFUN_OUTPUT_DIR names the output
// folder instead of /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Gate caps, mirrored from the competition scorer: the dossier text budget,
// screenshot count/size, and the game/ tree limits. buildDossier refuses
// (throws DossierError) the moment any of these is exceeded, so a local run
// is the cheapest possible pre-flight check before submitting.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  // Copy only the screenshots named in shots.json (the submitted set, in
  // order). Stale files from an earlier naming scheme must not leak into
  // the output: buildDossier refuses entries over the screenshot cap, and
  // a web-uploaded repo can carry leftovers that local deletes removed.
  const shotsPath = join(repoRoot, 'shots.json');
  let wanted: string[] | null = null;
  if (existsSync(shotsPath)) {
    try {
      const parsed = JSON.parse(readFileSync(shotsPath, 'utf8')) as { name?: unknown }[];
      const names = parsed.map((s) => s?.name).filter((n): n is string => typeof n === 'string');
      if (names.length > 0) wanted = names;
    } catch {
      wanted = null;
    }
  }
  if (wanted) {
    for (const name of wanted) {
      const src = join(repoRoot, 'screenshots', name);
      if (existsSync(src)) cpSync(src, join(outDir, 'screenshots', name));
    }
  } else {
    cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  }
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('dossier.json written to ' + outDir);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: buildDossier refused this entry: ' + err.message);
    console.error('Run locally with MAKEFUN_OUTPUT_DIR=out node main.ts to see the same refusal before submitting.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
