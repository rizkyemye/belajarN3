// Membangun logo Ollie ("Taman"): aset/logo.svg dan ikon PNG PWA/Apple. Jalankan: node tools/bangun-ikon.mjs
// Memerlukan Playwright (hanya untuk merender PNG). Sumber gambar: app/js/maskot.mjs.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { maskot } from '../app/js/maskot.mjs';

const dalam = maskot('cheer', 100).replace(/^<svg[^>]*>|<\/svg>$/g, '');
const petal = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0q7-5 10 2q-7 6-10-2z" fill="#ffc2da"/><path d="M0 0q5-1 10 2" stroke="#ff9ec4" stroke-width=".8" fill="none"/></g>`;

/** rx = sudut ubin (0 = penuh sampai tepi); ollie = kotak Ollie; hiasan = awan dan kelopak. */
function ikon({ rx, ollie, hiasan = true }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-labelledby="t"><title id="t">BelajarN3</title><defs><linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9f7ff"/><stop offset="1" stop-color="#eaffd6"/></linearGradient><clipPath id="k"><rect width="100" height="100" rx="${rx}"/></clipPath></defs>
<rect width="100" height="100" rx="${rx}" fill="#58a700"/><g clip-path="url(#k)"><rect width="100" height="${rx ? 96 : 100}" rx="${rx}" fill="url(#l)"/><ellipse cx="50" cy="104" rx="70" ry="22" fill="#7bdc1c"/><ellipse cx="20" cy="98" rx="30" ry="12" fill="#58cc02"/>
${hiasan ? `<circle cx="80" cy="20" r="9" fill="#fff" opacity=".85"/><circle cx="88" cy="24" r="6" fill="#fff" opacity=".85"/>${petal(14, 16, 20)}${petal(76, 44, -30, 1.1)}${petal(22, 54, 60, 0.9)}${petal(70, 12, 10, 0.8)}` : ''}
<ellipse cx="50" cy="${ollie.bayang ?? ollie.y + ollie.h - 4}" rx="${ollie.rx ?? ollie.w * 0.36}" ry="4.5" fill="#000" opacity=".12"/><svg x="${ollie.x}" y="${ollie.y}" width="${ollie.w}" height="${ollie.h}" viewBox="0 -22 120 146">${dalam}</svg></g></svg>`;
}

const BERKAS = {
  'aset/logo.svg': ikon({ rx: 22, ollie: { x: 14, y: 6, w: 72, h: 88, bayang: 88, rx: 26 } }),
  '_penuh': ikon({ rx: 0, ollie: { x: 14, y: 6, w: 72, h: 88, bayang: 88, rx: 26 } }),                     // apple-touch-icon (iOS membulatkan sendiri)
  '_aman': ikon({ rx: 0, ollie: { x: 24, y: 16, w: 52, h: 64 }, hiasan: false }),       // maskable: isi di zona aman 80%
};
fs.writeFileSync('aset/logo.svg', BERKAS['aset/logo.svg']);

const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch();
const png = async (svg, ukuran, jalur, transparan = false) => {
  const p = await b.newPage({ viewport: { width: ukuran, height: ukuran } });
  await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${ukuran}" height="${ukuran}" `)}</body>`);
  await p.screenshot({ path: jalur, omitBackground: transparan });
  await p.close();
};
await png(BERKAS['aset/logo.svg'], 192, 'aset/ikon-192.png', true);
await png(BERKAS['aset/logo.svg'], 512, 'aset/ikon-512.png', true);
await png(BERKAS._penuh, 180, 'aset/ikon-180.png');
await png(BERKAS._aman, 512, 'aset/ikon-maskable-512.png');
await b.close();
console.log('ikon dibangun');
