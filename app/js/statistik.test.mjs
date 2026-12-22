import test from 'node:test';
import assert from 'node:assert/strict';
import { kelompokSoal, catatStat, gabungStat, ringkasStat } from './statistik.mjs';

test('kelompokSoal: tipe soal dipetakan ke kemampuan', () => {
  assert.equal(kelompokSoal('jp-id'), 'kosakata');
  assert.equal(kelompokSoal('kanji-arti'), 'kosakata');
  assert.equal(kelompokSoal('on'), 'kanji');
  assert.equal(kelompokSoal('kun'), 'kanji');
  assert.equal(kelompokSoal('lengkapi'), 'bunpou');
  assert.equal(kelompokSoal('bintang'), 'bunpou');
  assert.equal(kelompokSoal('dokkai'), 'bacaan');
  assert.equal(kelompokSoal('dengar'), 'mendengar');
  assert.equal(kelompokSoal('kalimat'), 'menulis');
  assert.equal(kelompokSoal('aneh'), null);
});

test('catatStat dan gabungStat: hitung benar/total, gabungan memakai nilai terbesar per kolom', () => {
  let s = {};
  s = catatStat(s, 'lengkapi', true); s = catatStat(s, 'bintang', false); s = catatStat(s, 'jp-id', true); s = catatStat(s, 'aneh', true);
  assert.deepEqual(s, { bunpou: { b: 1, t: 2 }, kosakata: { b: 1, t: 1 } });
  const g = gabungStat({ bunpou: { b: 5, t: 9 } }, { bunpou: { b: 3, t: 12 }, kanji: { b: 2, t: 2 } });
  assert.deepEqual(g, { bunpou: { b: 5, t: 12 }, kanji: { b: 2, t: 2 } });
});

test('ringkasStat: persen per kemampuan dan fokus = yang terendah (minimal 10 soal)', () => {
  const r = ringkasStat({ kosakata: { b: 90, t: 100 }, bunpou: { b: 12, t: 20 }, kanji: { b: 1, t: 2 } });
  assert.deepEqual(r.baris.map((x) => [x.kunci, x.persen]), [['kosakata', 90], ['kanji', 50], ['bunpou', 60]]);
  assert.equal(r.fokus.kunci, 'bunpou');                       // kanji baru 2 soal, belum dihitung
  assert.equal(ringkasStat({ kanji: { b: 1, t: 2 } }).fokus, null);
});
