// Hand-in: copy the game and its screenshots into the output directory and write the dossier.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const source = join(root, name);
  if (!existsSync(source)) throw new Error(`ORBWRIGHT: missing ${name}/ beside main.ts`);
  const target = join(out, name);
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`ORBWRIGHT handed in: ${out} (${dossier.byteLength} byte dossier)`);
