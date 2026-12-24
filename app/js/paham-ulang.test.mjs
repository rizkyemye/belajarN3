import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soalDokkai, ulangDokkai, ulangChoukai, kunciKata } from './paham-ulang.mjs';
import { paketChoukai } from './choukai.mjs';
import { bukaSalah } from './sesi.mjs';

const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const dokkai = baca('dokkai-n3.json'), ch = baca('choukai-harian.json');
const data = { dokkai: (n) => dokkai.find((e) => e.hari === n) || null };
const harian = { dialog: ch.dialog.N3, cepat: ch.cepat.N3 };
const buka = () => { let a = '[]', b = '{}'; const o = { h: 1 }; o.s = bukaSalah({ baca: () => a, tulis: (v) => { a = v; } }, { baca: () => b, tulis: (v) => { b = v; }, hariIni: () => o.h }); return o; };

test('kunciKata: hanya kosakata', () => {
  assert.deepEqual(['睡眠', 'bp:x', 'kj:x', 'kl:x', 'dk:1:0', 'ck:1:d'].filter(kunciKata), ['睡眠']);
});
test('soalDokkai: jawaban tetap cocok; bacaan tanpa hari tidak punya kunci', () => {
  for (const e of dokkai) e.soal.forEach((q, i) => { const s = soalDokkai(e, i); assert.equal(s.pilihan[s.benar], q.pilihan[q.benar]); assert.equal(s.kunci, `dk:${e.hari}:${i}`); });
  const { hari, ...lepas } = dokkai[0];
  assert.equal(soalDokkai(lepas, 0).kunci, '');
});
test('soal pemahaman: benar sejak awal tidak dijadwalkan, yang salah kembali besok lalu makin jarang', () => {
  const o = buka();
  o.s.benar('dk:1:0'); o.s.tambah('dk:1:1'); o.s.tambah('ck:1:d');
  assert.deepEqual(o.s.daftarTempo(), []);
  o.h = 2;
  assert.deepEqual(ulangDokkai({ data, tempo: o.s.daftarTempo(), hari: 2 }).map((s) => s.kunci), ['dk:1:1']);
  assert.deepEqual(ulangChoukai({ harian, tempo: o.s.daftarTempo(), hari: 2 }).map((s) => s.suaraId), [harian.dialog[0].id]);
  o.s.benar('dk:1:1');
  o.h = 3; assert.ok(!o.s.daftarTempo().includes('dk:1:1'));
  o.h = 4; assert.ok(o.s.daftarTempo().includes('dk:1:1'));
});
test('ulangDokkai: membawa bacaannya, paling banyak `maks`, melewati hari ini dan kunci yang tidak dikenal', () => {
  const p = ulangDokkai({ data, tempo: ['dk:5:0', 'dk:3:1', 'dk:4:0', 'dk:2:0', 'dk:999:0', 'dk:3:99', '睡眠'], hari: 2 });
  assert.deepEqual(p.map((s) => s.kunci), ['dk:3:1', 'dk:4:0']);
  assert.ok(p.every((s) => s.bacaan.teks && /^Ulang Hari/.test(s.label)));
});
test('ulangChoukai: soal yang sama dengan choukai harian, dua jenis; tanpa bank -> []', () => {
  const asli = paketChoukai({ hari: 7, harian, kotoba: [] }), p = ulangChoukai({ harian, tempo: ['ck:7:d', 'ck:7:c', 'ck:7:x', 'ck:900:d'] });
  assert.deepEqual(p.map((s) => [s.kunci, s.suaraId]), asli.map((s) => [s.kunci, s.suaraId]));
  assert.ok(p.every((s) => s.pilihan[s.benar] !== undefined));
  assert.deepEqual(ulangChoukai({ harian: null, tempo: ['ck:7:d'] }), []);
});
