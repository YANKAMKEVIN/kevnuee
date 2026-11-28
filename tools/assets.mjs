// Pipeline d'images : PNG bruts (Codex / Kling) -> WebP optimisés dans public/assets.
// Usage : node tools/assets.mjs <dossier_des_png_bruts>
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = process.argv[2];
if (!SRC || !existsSync(SRC)) {
  console.error('Usage : node tools/assets.mjs <dossier>');
  process.exit(1);
}
const OUT = 'public/assets';
mkdirSync(OUT, { recursive: true });

/** id -> [largeur, qualité] */
const SPEC = {
  titre: [1600, 78],
  prairie: [1100, 72], marais: [1100, 72], serre: [1100, 72], coeur: [1100, 72],
  mielle: [480, 80], ambre: [480, 80], bran: [480, 80], sauge: [480, 80], tiko: [480, 80], orin: [480, 80],
  reine: [640, 76], bourdon: [640, 76], merenuee: [640, 76],
};
let n = 0;
for (const [id, [w, q]] of Object.entries(SPEC)) {
  const src = join(SRC, `${id}.png`);
  if (!existsSync(src)) { console.warn('manquant', id); continue; }
  await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toFile(join(OUT, `${id}.webp`));
  n++;
}
console.log(`${n} images converties`);
