import { readFile, access, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const base = '/green-paradise/';
const html = await readFile('dist/index.html', 'utf8');
const refs = new Set();
for (const match of html.matchAll(/(?:src|href|srcset)="([^"]+)"/g)) {
  for (const value of match[1].split(',')) {
    const url = value.trim().split(/\s/)[0];
    if (url.startsWith('/')) refs.add(url);
  }
}
for (const file of await readdir('dist/_astro')) {
  if (!file.endsWith('.css')) continue;
  for (const match of (await readFile(`dist/_astro/${file}`, 'utf8')).matchAll(/url\(["']?([^)'"\s]+)["']?\)/g)) {
    if (match[1].startsWith('/')) refs.add(match[1]);
  }
}
for (const ref of refs) {
  if (!ref.startsWith(base)) throw new Error(`Resource ignores Pages base: ${ref}`);
  const local = ref.slice(base.length).split(/[?#]/)[0];
  await access(path.join('dist', decodeURIComponent(local)));
}
const heroSize = (await stat('dist/images/family-aerial-1600.avif')).size;
const fontCss = await readFile('dist/fonts/fonts.css', 'utf8');
for (const match of fontCss.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) {
  await access(path.join('dist/fonts', match[1]));
}
if (heroSize > 350_000) throw new Error(`Hero image exceeds budget: ${heroSize} bytes`);
console.log(`Verified ${refs.size} local resource URLs; hero AVIF ${(heroSize / 1024).toFixed(0)} KiB`);
