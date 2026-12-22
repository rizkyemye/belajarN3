import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paketBunpou, jumlahTersedia, jelaskanBunpou } from './bunpou-soal.mjs';

const benih = (s = 11) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const bank = {
  lengkapi: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, k: `文${d}＿です。`, p: [`あ${d}`, 'い', 'う', 'え'], t: `arti ${d}` })),
  bintang: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, pre: '前', c: [`a${d}`, `b${d}`, `c${d}`, `d${d}`], post: '後。', t: `arti ${d}` })),
};

test('paketBunpou: 5 lengkapi lalu 5 bintang, tiap soal 4 pilihan dan jawaban benar sesuai kunci', () => {
  const p = paketBunpou(bank, 7, {}, benih());
  assert.equal(p.length, 10);
  assert.deepEqual(p.map((s) => s.tipe), [...Array(5).fill('lengkapi'), ...Array(5).fill('bintang')]);
  for (const s of p) { assert.equal(s.pilihan.length, 4); assert.equal(new Set(s.pilihan).size, 4); }
  const l = p[0], d = Number(/文(\d)/.exec(l.tanya)[1]);
  assert.equal(l.pilihan[l.benar], `あ${d}`);
  assert.match(l.contoh, new RegExp(`文${d}あ${d}です。`));
  const b = p[5], e = Number(/前.*後/.test(b.tanya) && /([a-d])(\d)/.exec(b.contoh)[2]);
  assert.equal(b.pilihan[b.benar], `c${e}`);
  assert.match(b.tanya, /★/);
  assert.equal(b.contoh, `前a${e}b${e}c${e}d${e}後。`);
});

test('paketBunpou: hanya soal yang sudah terbuka (d <= hari), tanpa pengulangan', () => {
  const p = paketBunpou(bank, 3, {}, benih());
  assert.equal(p.filter((s) => s.tipe === 'lengkapi').length, 3);
  assert.equal(p.filter((s) => s.tipe === 'bintang').length, 3);
  assert.equal(new Set(p.map((s) => s.tanya)).size, p.length);
});

test('paketBunpou: bank kosong atau hari 0 -> []; jumlahTersedia menghitung per jenis', () => {
  assert.deepEqual(paketBunpou(null, 5), []);
  assert.deepEqual(paketBunpou(bank, 0, {}, benih()), []);
  assert.deepEqual(jumlahTersedia(bank, 4), { lengkapi: 4, bintang: 4 });
});

test('bank nyata: tiap tingkat valid (4 pilihan unik, ★ di slot ketiga dari 4 potongan, tanda ＿ tepat satu)', () => {
  const j = JSON.parse(readFileSync(new URL('../../aset/v2/bunpou-soal.json', import.meta.url), 'utf8'));
  for (const lv of ['N5', 'N4', 'N3']) {
    assert.ok(j[lv].lengkapi.length >= 15 && j[lv].bintang.length >= 10, lv);
    for (const x of j[lv].lengkapi) { assert.equal(x.k.split('＿').length, 2, x.k); assert.equal(new Set(x.p).size, 4, x.k); assert.ok(x.t); }
    for (const x of j[lv].bintang) { assert.equal(x.c.length, 4); assert.equal(new Set(x.c).size, 4, x.c.join()); assert.ok(x.t); }
  }
});

test('paketBunpou: tiap soal punya kunci bp:..., dan soal yang jatuh tempo (sering) didahulukan', () => {
  const semua = paketBunpou(bank, 7, { lengkapi: 7, bintang: 7 }, benih());
  assert.ok(semua.every((s) => /^bp:/.test(s.kunci)));
  assert.equal(new Set(semua.map((s) => s.kunci)).size, 14);
  const target = semua.filter((s) => s.tipe === 'lengkapi')[3].kunci, tb = semua.filter((s) => s.tipe === 'bintang')[5].kunci;
  const paket = paketBunpou(bank, 7, { lengkapi: 1, bintang: 1 }, benih(3), [target, tb]);
  assert.deepEqual(paket.map((s) => s.kunci), [target, tb]);
});

test('jelaskanBunpou: pola hari itu yang muncul di kalimat dipilih, lengkap dengan arti dan rumus; tanpa kecocokan pakai semua pola hari itu', () => {
  const polaHari = [{ front: '〜あまり', back: 'terlalu banyak\n\n【Contoh Kalimat】x' }, { front: '〜ために', back: 'untuk\n\nx' }];
  const rumus = (f) => ({ '〜あまり': 'N + の + あまり', '〜ために': 'V + ために' })[f] || '';
  const s = { d: 3, contoh: '心配のあまり泣いた。' };
  assert.equal(jelaskanBunpou(s, polaHari, rumus), 'Pola: 〜あまり — terlalu banyak\nRumus: N + の + あまり');
  const lain = jelaskanBunpou({ d: 3, contoh: '全然ちがう文。' }, polaHari, rumus);
  assert.match(lain, /〜あまり/); assert.match(lain, /〜ために/);
  assert.equal(jelaskanBunpou(s, [], rumus), '');
});
test('paketBunpou: tiap soal membawa hari terbukanya (d) untuk penjelasan', () => {
  assert.ok(paketBunpou(bank, 7, { lengkapi: 3, bintang: 3 }, benih()).every((s) => Number.isInteger(s.d)));
});
