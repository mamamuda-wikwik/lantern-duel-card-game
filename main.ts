// Lantern Duel — make.fun entry program (Node 22+, standard library only).
//
// The game itself is the static site in game/ (index.html plus ES modules,
// no build step, no network). This program hands the entry in: it copies
// game/ and screenshots/ next to an output directory and writes
// dossier.json there using the vendored make.fun library, which is the
// summary the judge reads.
//
// Output location: MAKEFUN_OUTPUT_DIR when set, otherwise /output (the
// grader's mount). If that directory cannot be created or written — for
// example a plain laptop, a read-only container, or running as nobody
// from / — we fall back to a folder under the OS temp directory instead
// of crashing, and never to the current working directory.
//
// Local check:  MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

// Caps mirror the scorer's gate: the text budget shapes dossier.json,
// the rest refuse an entry the scorer would refuse anyway (at most 4
// screenshots of at most 256 KiB each, bounded game tree).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function pickOutputDir(): string {
  const wanted = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  try {
    mkdirSync(wanted, { recursive: true });
    return wanted;
  } catch {
    const fallback = join(tmpdir(), 'lantern-duel-out');
    mkdirSync(fallback, { recursive: true });
    console.error(`main.ts: ${wanted} is not writable, using ${fallback} instead`);
    return fallback;
  }
}

const out = pickOutputDir();

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: dossier.json (${dossier.length} bytes) written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
