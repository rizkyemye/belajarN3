import test from 'node:test';
import assert from 'node:assert/strict';
import { langkahWajib, bukaProgres, simpananLokal, migrasiWajibBaru } from './progres.mjs';

const memori = (awal = null) => { let s = awal; return { baca: () => s, tulis: (x) => { s = x; }, ambil: () => s }; };

test('langkahWajib: hari 1 dengan bunpou tanpa dokkai', () => {
  assert.deepEqual(langkahWajib(1, { adaBunpou: true, adaDokkai: false }), ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'kuis']);
});

test('langkahWajib: hari 3 diawali tes, dokkai ikut bila ada', () => {
  assert.deepEqual(langkahWajib(3, { adaBunpou: false, adaDokkai: true }), ['tes', 'sesi1', 'sesi2', 'sesi3', 'dokkai', 'kuis']);
  assert.equal(langkahWajib(2, { adaBunpou: false, adaDokkai: false })[0], 'sesi1');
});

test('tandai idempoten, batal menghapus', () => {
  const p = bukaProgres(memori());
  p.tandai(5, 'sesi1'); p.tandai(5, 'sesi1');
  assert.deepEqual(p.selesaiLangkah(5), ['sesi1']);
  p.batal(5, 'sesi1');
  assert.deepEqual(p.selesaiLangkah(5), []);
});

test('hariBeres hanya bila semua langkah wajib tertandai', () => {
  const p = bukaProgres(memori());
  const wajib = ['sesi1', 'sesi2'];
  p.tandai(1, 'sesi1');
  assert.equal(p.hariBeres(1, wajib), false);
  p.tandai(1, 'sesi2');
  assert.equal(p.hariBeres(1, wajib), true);
});

test('data bertahan bila dibuka ulang dengan simpanan sama', () => {
  const m = memori();
  bukaProgres(m).tandai(2, 'kuis');
  assert.deepEqual(bukaProgres(m).selesaiLangkah(2), ['kuis']);
});

test('JSON rusak -> kosong, tandai tetap bisa menulis', () => {
  const m = memori('{rusak');
  const p = bukaProgres(m);
  assert.deepEqual(p.selesaiLangkah(1), []);
  p.tandai(1, 'sesi1');
  assert.deepEqual(bukaProgres(m).selesaiLangkah(1), ['sesi1']);
});

test('simpananLokal: localStorage tidak ada/melempar -> baca null, tulis diam', () => {
  const asli = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('diblokir'); } });
  try {
    const s = simpananLokal('k');
    assert.equal(s.baca(), null);
    assert.doesNotThrow(() => s.tulis('x'));
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: asli });
  }
});

import { langkahTerkunci, pintuMasuk } from './progres.mjs';
const W3 = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'kuis'], W1 = ['sesi1', 'sesi2', 'sesi3', 'kuis'];
test('langkahTerkunci: tiap langkah baru terbuka setelah SEMUA langkah sebelumnya selesai', () => {
  assert.equal(langkahTerkunci('tes', W3, []), false);          // langkah pertama selalu terbuka
  assert.equal(langkahTerkunci('sesi1', W3, []), true);
  assert.equal(langkahTerkunci('sesi1', W3, ['tes']), false);
  assert.equal(langkahTerkunci('sesi3', W3, ['tes', 'sesi1']), true);
  assert.equal(langkahTerkunci('bunpou', W3, ['tes', 'sesi1', 'sesi2']), true);
  assert.equal(langkahTerkunci('bunpou', W3, ['tes', 'sesi1', 'sesi2', 'sesi3']), false);
  assert.equal(langkahTerkunci('kuis', W3, ['tes', 'sesi1', 'sesi2', 'sesi3']), true);
  assert.equal(langkahTerkunci('kuis', W3, ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou']), false);
});
test('langkahTerkunci: Hari 1-2 tanpa tes; langkah yang sudah selesai tidak pernah terkunci', () => {
  assert.equal(langkahTerkunci('sesi1', W1, []), false);
  assert.equal(langkahTerkunci('sesi2', W1, []), true);
  assert.equal(langkahTerkunci('kuis', W1, ['kuis']), false);   // hari lama yang kuisnya sudah selesai
  assert.equal(langkahTerkunci('ulang', ['ulang'], []), false);
});
test('pintuMasuk: mengarahkan ke langkah pertama yang belum selesai bila langkah diminta terkunci', () => {
  assert.equal(pintuMasuk('sesi3', W3, []), 'tes');
  assert.equal(pintuMasuk('sesi3', W3, ['tes']), 'sesi1');
  assert.equal(pintuMasuk('kuis', W3, ['tes', 'sesi1', 'sesi2', 'sesi3']), 'bunpou');
  assert.equal(pintuMasuk('sesi2', W1, ['sesi1']), 'sesi2');
  assert.equal(pintuMasuk('kuis', W3, ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou']), 'kuis');
});

test('langkahWajib: soal bunpou jadi langkah wajib tepat setelah Bunpou; tidak ada kuis kanji', () => {
  const p = { adaBunpou: true, adaDokkai: true, adaBunpouSoal: true };
  assert.deepEqual(langkahWajib(1, p), ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'kuis']);
  assert.deepEqual(langkahWajib(3, { ...p, adaBunpou: false, adaBunpouSoal: false }), ['tes', 'sesi1', 'sesi2', 'sesi3', 'dokkai', 'kuis']);
  assert.ok(!langkahWajib(5, { ...p, adaKanjiSoal: true }).includes('kanji-soal'));
  assert.deepEqual(langkahWajib(2, { adaBunpou: true, adaDokkai: false }), ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'kuis']);
});

test('migrasiWajibBaru: hari lama yang sudah beres tidak jadi belum beres; hari sesudah batas tidak disentuh', () => {
  let simpan = '{}';
  const pr = bukaProgres({ baca: () => simpan, tulis: (v) => { simpan = v; } });
  const lama = (h) => ['sesi1', 'kuis'], baru = (h) => ['sesi1', 'bunpou-soal', 'kuis'];
  pr.tandai(1, 'sesi1'); pr.tandai(1, 'kuis');      // hari 1 beres (lama)
  pr.tandai(2, 'sesi1');                              // hari 2 belum beres
  pr.tandai(3, 'sesi1'); pr.tandai(3, 'kuis');       // hari 3 beres tetapi di atas batas
  migrasiWajibBaru(pr, { jumlahHari: 3, batas: 2, wajibLama: lama, wajibBaru: baru });
  assert.equal(pr.hariBeres(1, baru(1)), true);
  assert.equal(pr.hariBeres(2, baru(2)), false);
  assert.equal(pr.hariBeres(3, baru(3)), false);
  assert.deepEqual(pr.selesaiLangkah(2), ['sesi1']);
});
