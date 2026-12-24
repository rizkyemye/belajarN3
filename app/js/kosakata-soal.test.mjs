import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soalKosakata, kosakataUjian } from './kosakata-soal.mjs';
import { jelaskanSalah } from './bunpou-soal.mjs';
import { susunUjian } from './ujian.mjs';
import { bangunKosakata } from '../../tools/bangun-kosakata.mjs';

const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const bank = baca('kosakata-soal.json').N3, benih = (s = 5) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

test('bank nyata: 80 hari, sesuai sumber, kata dari hari itu, dua kata berbeda, 4 pilihan unik, penjelasan lengkap', () => {
  assert.deepEqual(baca('kosakata-soal.json'), bangunKosakata(), 'jalankan node tools/bangun-kosakata.mjs');
  const semua = baca('data-n3.json').filter((k) => k.jenis === 'kotoba');
  for (let h = 1; h <= 80; h++) {
    const kata = new Set(semua.filter((k) => k.day === h).map((k) => k.front)), { m, u } = bank[h];
    for (const x of [m, u]) { assert.ok(kata.has(x.k), `${h} ${x.k}`); assert.equal(new Set(x.p.map((p) => p.t)).size, 4, `${h} ${x.k}`); }
    assert.notEqual(m.k, u.k, String(h)); assert.match(m.q, /^[^【】]*【[^【】]+】[^【】]*$/); assert.ok(m.a && m.p.every((p) => p.a), m.k);
    const akar = /する$/.test(u.k) ? u.k.slice(0, -2) : /[うくすつぬむるぐぶい]$/.test(u.k) && u.k.length > 1 ? u.k.slice(0, -1) : u.k;
    assert.ok(u.p.every((p) => p.t.includes(akar)), `${h} ${u.k}`); assert.ok(u.p[0].a && u.p.slice(1).every((p) => p.b && p.b !== u.k), `${h} ${u.k}`);
  }
});
test('soalKosakata: satu mirip dan satu pakai, jawaban cocok, yang salah masuk jadwal ulang katanya', () => {
  for (let h = 1; h <= 80; h++) {
    const [m, u] = soalKosakata(bank, h, benih(h));
    assert.equal(m.pilihan[m.benar], bank[h].m.p[0].t); assert.equal(u.pilihan[u.benar], bank[h].u.p[0].t);
    assert.deepEqual([m.kunci, u.kunci], [bank[h].m.k, bank[h].u.k]);
    for (const b of bank[h].u.p.slice(1)) assert.ok(jelaskanSalah(u, 0, null).includes(b.b));
  }
  assert.deepEqual(soalKosakata(null, 1), []); assert.deepEqual(soalKosakata(bank, 99), []);
});
test('kosakataUjian: hanya hari yang terbuka, 5 per jenis; jumlah soal kosakata ujian tetap', () => {
  const u = kosakataUjian(bank, 20, 5, benih()), terbuka = new Set(Array.from({ length: 20 }, (_, i) => [bank[i + 1].m.k, bank[i + 1].u.k]).flat());
  assert.deepEqual(u.map((s) => s.tipe), [...Array(5).fill('mirip'), ...Array(5).fill('pakai')]); assert.ok(u.every((s) => terbuka.has(s.kunci)));
  assert.equal(kosakataUjian(bank, 3, 5).length, 6); assert.deepEqual(kosakataUjian(null, 20, 5), []);
  const semua = baca('data-n3.json').filter((k) => k.jenis === 'kotoba'), data = { semua, kosakataSoal: bank, dokkai: () => null, hari: (n) => ({ kotoba: semua.filter((k) => k.day === n), bunpou: [] }) };
  const goi = susunUjian(data, 'N3', 20, benih()).bagian[0].paket;
  assert.equal(goi.length, 35); assert.equal(goi.filter((s) => s.tipe === 'mirip' || s.tipe === 'pakai').length, 10);
});
