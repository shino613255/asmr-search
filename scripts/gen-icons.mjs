// アイコンPNGを scripts/icon.svg から生成する（Playwright を使用）
// 使い方: npx -y playwright@latest install chromium のうえで node scripts/gen-icons.mjs
// （アイコンを作り直すときだけ使う。生成済みPNGは public/icons にコミット済み）
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'scripts/icon.svg'), 'utf8');
const sizes = [
  ['apple-touch-icon-180.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
];
const browser = await chromium.launch();
for (const [name, size] of sizes) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body></html>`);
  await page.screenshot({ path: join(root, 'public/icons', name), omitBackground: false });
  await page.close();
}
await browser.close();
console.log('icons generated');
