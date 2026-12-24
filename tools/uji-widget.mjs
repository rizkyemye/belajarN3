// Pratinjau widget di komputer:  node tools/uji-widget.mjs <folder>   -> satu gambar per ukuran berisi semua gaya dan keadaan
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { jalankanWidget } from './scriptable-tiruan.mjs';
import { jaringanTiruan } from './widget-contoh.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const berkas = new URL('../widget/belajarn3.js', import.meta.url), tujuan = process.argv[2] || '.';
const png = (n) => 'data:image/png;base64,' + fs.readFileSync(new URL('../aset/' + n, import.meta.url)).toString('base64');
const jam = (h) => new Date(2026, 11, 24, h, 10);
const KEADAAN = [['bukit pagi', { hari: 6, beres: 5, jam: 7 }], ['gunung sore', { hari: 41, beres: 37, jam: 16, langkah: 4 }], ['angkasa malam', { hari: 72, beres: 72, jam: 21, langkah: 9 }], ['baru mulai', { hari: 1, beres: 0, jam: 12 }]];

const b = await chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
await p.setContent('<body style="margin:0;background:#777;font:13px sans-serif;color:#fff"><div id="k" style="display:grid;gap:14px;padding:14px;width:max-content"></div>');
await p.evaluate(() => {
  window.lukis = async (g, ollie) => {
    const c = document.createElement('canvas'); c.width = g.size.width; c.height = g.size.height; const x = c.getContext('2d'); let isi, tepi, tebal, f, warna, rata = 'left', jalur;
    const w = (o) => o.hex + Math.round(o.alpha * 255).toString(16).padStart(2, '0');
    for (const [n, a, r] of g.op) {
      if (n === 'setFillColor') isi = w(a); else if (n === 'setStrokeColor') tepi = w(a); else if (n === 'setLineWidth') tebal = a; else if (n === 'setFont') f = a; else if (n === 'setTextColor') warna = w(a);
      else if (n.startsWith('setTextAligned')) rata = n.slice(14).toLowerCase();
      else if (n === 'fillRect') { x.fillStyle = isi; x.fillRect(a.x, a.y, a.w, a.h); }
      else if (n === 'fillEllipse' || n === 'strokeEllipse') { x.beginPath(); x.ellipse(a.x + a.w / 2, a.y + a.h / 2, a.w / 2, a.h / 2, 0, 0, 7); if (n[0] === 'f') { x.fillStyle = isi; x.fill(); } else { x.strokeStyle = tepi; x.lineWidth = tebal; x.stroke(); } }
      else if (n === 'addPath') { jalur = new Path2D(); for (const [m, s, t, u] of a.d) { if (m === 'move') jalur.moveTo(s.x, s.y); else if (m === 'addLine') jalur.lineTo(s.x, s.y); else if (m === 'addQuadCurve') jalur.quadraticCurveTo(t.x, t.y, s.x, s.y); else if (m === 'addRoundedRect') jalur.roundRect(s.x, s.y, s.w, s.h, Math.min(t, s.h / 2)); else if (m === 'closeSubpath') jalur.closePath(); } }
      else if (n === 'fillPath') { x.fillStyle = isi; x.fill(jalur); } else if (n === 'strokePath') { x.strokeStyle = tepi; x.lineWidth = tebal; x.stroke(jalur); }
      else if (n === 'drawTextInRect') { x.save(); x.beginPath(); x.rect(r.x, r.y, r.w, r.h); x.clip(); x.fillStyle = warna; x.font = `${/black/.test(f.n) ? 900 : /bold/.test(f.n) ? 700 : 500} ${f.s}px "Nunito","Noto Sans CJK JP","Noto Sans JP",sans-serif`; x.textBaseline = 'top'; x.textAlign = rata; x.fillText(a, rata === 'center' ? r.x + r.w / 2 : rata === 'right' ? r.x + r.w : r.x, r.y + f.s * 0.12); x.restore(); }
      else if (n === 'drawImageInRect') { const im = new Image(); im.src = ollie[a.gambar]; await im.decode(); x.drawImage(im, r.x, r.y, r.w, r.h); }
    }
    return c;
  };
});
const ollie = Object.fromEntries(['happy', 'cheer', 'party'].map((e) => [`ollie-${e}.png`, png(`ollie-${e}.png`)]));
for (const [k, lebar] of [['small', 158], ['medium', 338], ['large', 338]]) {
  const daftar = [];
  for (const [nama, o] of KEADAAN) for (const g of ['peta', 'kartu', 'tiket', 'pohon', 'cap']) {
    const { widget } = await jalankanWidget(berkas, { keluarga: k, parameter: 'N3 ' + g, kini: jam(o.jam), akun: ['tes', 'x'], jaringan: jaringanTiruan(o, jam(o.jam)) });
    daftar.push({ nama: `${g} · ${nama}`, g: JSON.parse(JSON.stringify(widget.backgroundImage)) });
  }
  await p.evaluate(async ({ daftar, ollie, lebar }) => { const w = document.querySelector('#k'); w.innerHTML = ''; w.style.gridTemplateColumns = `repeat(5, ${lebar * 1.5}px)`; for (const d of daftar) { const e = document.createElement('div'); e.textContent = d.nama; const c = await window.lukis(d.g, ollie); c.style.cssText = `display:block;width:${lebar * 1.5}px;border-radius:33px;margin-top:4px`; e.append(c); w.append(e); } }, { daftar, ollie, lebar });
  await p.locator('#k').screenshot({ path: `${tujuan}/widget-${k}.png` });
}
await b.close();
