import sharp from 'sharp';
import { mkdir, readdir, copyFile } from 'node:fs/promises';
import path from 'node:path';

await mkdir('public/images', { recursive: true });
await mkdir('public/fonts', { recursive: true });
const requested = new Set(process.argv.slice(2));
for (const filename of await readdir('assets/originals')) {
  if (!filename.endsWith('.png')) continue;
  const id = path.basename(filename, '.png');
  if (requested.size && !requested.has(id)) continue;
  for (const width of [640, 960, 1600]) {
    const source = sharp(`assets/originals/${filename}`).resize({ width, withoutEnlargement: true });
    await Promise.all([
      source.clone().avif({ quality: 52, effort: 4 }).toFile(`public/images/${id}-${width}.avif`),
      source.clone().webp({ quality: 78, effort: 4 }).toFile(`public/images/${id}-${width}.webp`),
    ]);
  }
  console.log(`Prepared ${id}`);
}
for (const family of ['manrope', 'lora']) {
  for (const subset of ['cyrillic', 'latin']) {
    await copyFile(`node_modules/@fontsource-variable/${family}/files/${family}-${subset}-wght-normal.woff2`, `public/fonts/${family}-${subset}.woff2`);
    if (family === 'lora') await copyFile(`node_modules/@fontsource-variable/lora/files/lora-${subset}-wght-italic.woff2`, `public/fonts/lora-${subset}-italic.woff2`);
  }
  await copyFile(`node_modules/@fontsource-variable/${family}/LICENSE`, `public/fonts/${family}-LICENSE.txt`);
}
console.log('Prepared local Cyrillic/Latin fonts and licenses');
