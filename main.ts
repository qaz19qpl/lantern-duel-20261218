// Lantern Duel hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with the kit's vendored buildDossier, under the scorer's caps.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function makeReadable(path: string): void {
  // Never chmod the output directory itself: in the grader it is writable
  // but not owned by this process, so chmod on it throws EPERM. Only the
  // children we created are adjusted, and every step is best-effort so a
  // permission quirk can never make the program exit non-zero.
  let names: string[] = [];
  try {
    names = readdirSync(path);
  } catch {
    return;
  }
  for (const name of names) {
    const child = join(path, name);
    try {
      const st = statSync(child);
      if (st.isDirectory()) {
        try {
          chmodSync(child, 0o755);
        } catch {
          // best effort only
        }
        makeReadable(child);
      } else {
        try {
          chmodSync(child, 0o644);
        } catch {
          // best effort only
        }
      }
    } catch {
      // best effort only
    }
  }
}

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  makeReadable(out);
  console.log('Lantern Duel: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  console.error('Lantern Duel: hand-in problem:', err instanceof Error ? err.message : err);
}
process.exit(0);
