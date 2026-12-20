import test from 'node:test';
import assert from 'node:assert/strict';
import { zonaPeta, hiasanLatar, gradienPeta, svgLatar, GRADIEN_PETA } from './latar-peta.mjs';

test('zonaPeta: makin ke atas makin jauh: padang -> langit -> senja -> malam -> angkasa', () => {
  assert.deepEqual([0, 0.2, 0.5, 0.7, 0.95].map(zonaPeta), ['padang', 'langit', 'senja', 'malam', 'angkasa']);
  assert.equal(zonaPeta(-1), 'padang'); assert.equal(zonaPeta(2), 'angkasa');
});
test('GRADIEN_PETA: css linear-gradient dari bawah ke atas dengan banyak warna', () => {
  assert.match(GRADIEN_PETA, /^linear-gradient\(to top,/);
  assert.ok(GRADIEN_PETA.split('#').length > 6);
});
test('hiasanLatar: deterministik, di dalam kanvas, awan di bawah, bintang di atas', () => {
  const a = hiasanLatar(390, 3000), b = hiasanLatar(390, 3000);
  assert.deepEqual(a, b);
  for (const h of a) { assert.ok(h.x >= 0 && h.x <= 390, h.jenis + ' x'); assert.ok(h.y >= 0 && h.y <= 3000, h.jenis + ' y'); }
  const awan = a.filter((h) => h.jenis === 'awan'), bintang = a.filter((h) => h.jenis === 'bintang');
  assert.ok(awan.length >= 3 && bintang.length >= 30);
  assert.ok(awan.every((h) => h.y > 3000 * 0.45), 'awan hanya di separuh bawah');
  assert.ok(bintang.every((h) => h.y < 3000 * 0.62), 'bintang hanya di bagian atas');
  for (const j of ['bulan', 'planet', 'cincin']) assert.equal(a.filter((h) => h.jenis === j).length, 1, j);
});
test('hiasanLatar: peta pendek tetap menghasilkan hiasan tanpa error', () => {
  assert.ok(hiasanLatar(300, 400).length > 0);
});

test('gradienPeta(f): warna bumi sampai malam memenuhi f bagian bawah, sisanya angkasa pekat', () => {
  assert.equal(gradienPeta(1), GRADIEN_PETA);
  const g = gradienPeta(0.4);
  assert.match(g, /#bfe9a0 0%/); assert.match(g, /#060420 40%\)$/);
  assert.equal(gradienPeta(5), GRADIEN_PETA);                 // f dibatasi 1
});
test('hiasanLatar(f): peta panjang (f kecil) menaruh awan di bawah, bintang di atasnya sampai ke puncak', () => {
  const T = 10000, f = 0.4, a = hiasanLatar(390, T, f);
  assert.ok(a.filter((h) => h.jenis === 'awan').every((h) => h.y > T - 0.5 * f * T - 1));
  const bintang = a.filter((h) => h.jenis === 'bintang');
  assert.ok(bintang.every((h) => h.y < T - 0.42 * f * T + 1));
  assert.ok(bintang.some((h) => h.y < T * 0.2), 'bintang juga di puncak');
  assert.ok(bintang.length <= 320, 'jumlah bintang dibatasi agar ringan');
});

test('gradienPeta: transisi halus, banyak perhentian warna tanpa loncatan besar antar perhentian', () => {
  const g = gradienPeta(1), stop = [...g.matchAll(/#([0-9a-f]{6}) ([\d.]+)%/g)].map((m) => [parseInt(m[1], 16), +m[2]]);
  assert.ok(stop.length >= 30, 'minimal 30 perhentian');
  assert.equal(stop[0][1], 0); assert.equal(stop[stop.length - 1][1], 100);
  const kanal = (c, i) => (c >> (16 - 8 * i)) & 255;
  for (let k = 1; k < stop.length; k++) {
    assert.ok(stop[k][1] > stop[k - 1][1], 'posisi menaik');
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(kanal(stop[k][0], i) - kanal(stop[k - 1][0], i)) <= 40, `loncatan warna di perhentian ${k}`);
  }
});
test('hiasanLatar: awan memudar ke atas, bintang memudar masuk dari bawah (opasitas bertahap)', () => {
  const a = hiasanLatar(390, 10000, 0.4);
  const awan = a.filter((h) => h.jenis === 'awan'), bintang = a.filter((h) => h.jenis === 'bintang');
  assert.ok(awan.every((h) => h.opasitas > 0 && h.opasitas <= 1) && bintang.every((h) => h.opasitas > 0 && h.opasitas <= 1));
  const terendah = bintang.reduce((m, h) => (h.y > m.y ? h : m)), tertinggi = bintang.reduce((m, h) => (h.y < m.y ? h : m));
  assert.ok(terendah.opasitas < tertinggi.opasitas + 1e-9 && terendah.opasitas < 0.6, 'bintang terendah paling samar');
});
test('hiasanLatar: ada penghuni bergerak: roket, UFO, meteor, burung, semuanya di dalam kanvas', () => {
  const a = hiasanLatar(390, 10000, 0.4);
  const n = (j) => a.filter((h) => h.jenis === j);
  assert.ok(n('roket').length >= 2 && n('ufo').length >= 1 && n('meteor').length >= 3 && n('burung').length >= 2);
  for (const h of [...n('roket'), ...n('ufo'), ...n('meteor'), ...n('burung')]) { assert.ok(h.x >= 0 && h.x <= 390 && h.y >= 0 && h.y <= 10000, h.jenis); }
  assert.ok(n('burung').every((h) => h.y > 10000 - 0.45 * 0.4 * 10000), 'burung di langit bawah');
  assert.ok(n('roket').every((h) => h.y < 10000 - 0.5 * 0.4 * 10000), 'roket di langit malam/angkasa');
});
test('svgLatar: gerak hanya bila tidak diam', () => {
  const hidup = svgLatar(390, 6000, { f: 0.5 }), diam = svgLatar(390, 6000, { f: 0.5, diam: true });
  assert.match(hidup, /class="gerak-roket"/); assert.match(hidup, /class="gerak-meteor"/); assert.match(hidup, /class="gerak-awan"/);
  assert.doesNotMatch(diam, /gerak-|animation/);
  assert.match(diam, /data-hiasan="roket"/);                 // tetap digambar, hanya diam
});
