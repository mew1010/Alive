// Sprite sayfalarını, pet.json'u ve tepsi simgesi PNG'lerini üretir:
//   node studio/export.mjs            → pets/cat/{<cins>[-kitten][-slim|-chubby].png,pet.json}, studio/out/icon-*.png
// Simge dosyası: magick studio/out/icon-{16,20,24,32,40,48,64,256}.png host/Alive.ico
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');   // npm i -g playwright
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(join(here, 'index.html')).href);
const png = u => Buffer.from(u.split(',')[1], 'base64');
mkdirSync(join(root, 'pets/cat'), { recursive: true });
mkdirSync(join(here, 'out'), { recursive: true });
// her kilo ayrı geçişte (sayfa belleği şişmesin); normal kiloda dosya adına ek yok
for (const w of ['normal', 'slim', 'chubby']) {
  const sheets = await page.evaluate(w => Object.fromEntries(Object.keys(COATS).flatMap(c => [false, true].map(k =>
    [c + (k ? '-kitten' : '') + (w === 'normal' ? '' : '-' + w), buildSheet(c, k, w).toDataURL()]))), w);
  for (const [n, u] of Object.entries(sheets)) writeFileSync(join(root, 'pets/cat', n + '.png'), png(u));
  console.log(w, Object.keys(sheets).length, 'sayfa');
}
const out = await page.evaluate(() => ({
  pet: petJson(),
  icons: Object.fromEntries([16, 20, 24, 32, 40, 48, 64, 256].map(s => [s, drawIcon(s).toDataURL()])),
}));
await browser.close();
writeFileSync(join(root, 'pets/cat/pet.json'), JSON.stringify(out.pet, null, 2) + '\n');
for (const [s, u] of Object.entries(out.icons)) writeFileSync(join(here, 'out', `icon-${s}.png`), png(u));
console.log('pets/cat ve studio/out yazıldı');
