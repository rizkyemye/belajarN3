// Render maskot Ollie ke PNG transparan untuk widget iPhone (aset/ollie-<ekspresi>.png).
// Pakai: node tools/bangun-ollie-png.mjs   (butuh Playwright)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { maskot } from '../app/js/maskot.mjs';

const require = createRequire('/usr/lib/node_modules/');
const { chromium } = require('playwright');
const akar = new URL('../', import.meta.url);
const UKURAN = 240;
const browser = await chromium.launch();
for (const e of ['happy', 'cheer', 'party']) {
  const page = await browser.newPage({ viewport: { width: UKURAN + 40, height: Math.round(UKURAN * 146 / 120) + 40 }, deviceScaleFactor: 1 });
  await page.setContent(`<body style="margin:0;background:transparent"><div id="o" style="position:absolute;left:20px;top:20px">${maskot(e, UKURAN)}</div></body>`);
  const buf = await page.locator('#o').screenshot({ omitBackground: true });
  fs.writeFileSync(fileURLToPath(new URL(`aset/ollie-${e}.png`, akar)), buf);
  console.log('ollie-' + e + '.png', buf.length);
}
await browser.close();
