// Kawah Runner — Volcano Mail Flight, entered for the make.fun flight game bounty.
// The game itself lives in game/ as plain static files (canvas, ES modules, no
// network, no library). This program is only the hand-in: it copies game/ and
// screenshots/ beside this file into the output directory and asks the vendored
// make.fun library to write dossier.json, the summary the judge reads.
// Locally:  MAKEFUN_OUTPUT_DIR=/tmp/flight-out node main.ts
// Play it:  node serve.ts   then open the printed local address.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer: at most four screenshots of 256 KiB each, a bounded
// game tree, and a dossier text budget the judge view is cut from.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(rootDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(rootDir, 'screenshots'))) {
    cpSync(join(rootDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): boolean {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    return true;
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: dossier refused — ${err.message}`);
    console.error('main.ts: check screenshot count/size and game/ tree limits, then run again.');
    process.exitCode = 1;
    return false;
  }
}

// Fail loudly before copying if the cover screenshots were never taken —
// a hand-in without them would be refused by the gate anyway.
if (!existsSync(join(rootDir, 'screenshots', '1-flight.jpg'))) {
  console.error('main.ts: screenshots/1-flight.jpg missing — take the shots first (see shots.json).');
  process.exitCode = 1;
} else {
  copyEntryTree();
}
if (process.exitCode !== 1 && writeDossier()) {
  console.log(`Kawah Runner handed in: game/, screenshots/ and dossier.json written to ${outputDir}`);
  console.log('main.ts: thermals charged, mail aboard — see you over Gunung Kawah.');
}
