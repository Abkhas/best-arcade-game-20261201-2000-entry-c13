// VOID FLIP — main.ts (my own hand-in program, Node 22, standard library only)
//
// What it does, in plain words: it takes the game in game/ and the four
// screenshots in screenshots/ from beside this file, copies both into the
// output directory the grader reads, and writes /output/dossier.json — the
// summary the judge reads — with the vendored make.fun library. That is all.
// It never fetches the network, never writes anywhere else, and never trusts
// a relative path: the grader runs `node /bot/main.ts` with cwd `/`, so every
// path here is resolved from import.meta.url, the location of this file.
//
// Run it locally the same way the grader does:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// and read out/dossier.json. If buildDossier refuses, the run prints why and
// exits 1 — fix the entry, do not ship around the refusal.

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Beside this file, wherever the grader put it — never the working directory.
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps, from the bounty's gate.json. Only text_max_bytes
// shapes the bytes; the rest refuse an entry the scorer would refuse — more
// than 4 screenshots or one over 256 KiB, more than 993 files in game/ or
// 48 MiB of game files in all, or a path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(out, 'dossier.json');
try {
  // buildDossier returns the dossier bytes; write them directly, never through
  // JSON.stringify. The mode is set twice on purpose: writeFileSync's mode is
  // masked by the umask, so the explicit chmod is what guarantees 0644.
  writeFileSync(dossierPath, buildDossier(out, caps), { mode: 0o644 });
  chmodSync(dossierPath, 0o644);
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
