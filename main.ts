// Harvest Hollow — make.fun entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts, exactly as
// the kit's starter does. Deterministic: same input, same bytes, every run.
import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname);
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function main(): void {
  mkdirSync(OUT, { recursive: true });
  // Start from a clean output directory so stale files never leak in.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    const p = join(OUT, name);
    if (existsSync(p)) rmSync(p, { recursive: true, force: true });
  }
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  // Verify: the dossier on disk must be exactly what buildDossier writes
  // from the same directory, so a second run can never drift from the first.
  const again = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  if (!Buffer.from(dossier).equals(Buffer.from(again))) {
    throw new Error('dossier.json does not match a fresh buildDossier run');
  }
  console.log('Harvest Hollow entry written to ' + OUT + ' (dossier.json ' + dossier.length + ' bytes)');
}

main();
