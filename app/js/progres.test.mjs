import test from 'node:test';
import assert from 'node:assert/strict';
import { langkahWajib, bukaProgres, simpananLokal } from './progres.mjs';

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
test('langkahTerkunci: sesi menunggu Tes kemarin, lalu sesi sebelumnya', () => {
  assert.equal(langkahTerkunci('sesi1', W3, []), true);
  assert.equal(langkahTerkunci('sesi1', W3, ['tes']), false);
  assert.equal(langkahTerkunci('sesi2', W3, ['tes']), true);
  assert.equal(langkahTerkunci('sesi2', W3, ['tes', 'sesi1']), false);
  assert.equal(langkahTerkunci('sesi3', W3, ['tes', 'sesi1']), true);
  assert.equal(langkahTerkunci('sesi3', W3, ['tes', 'sesi1', 'sesi2']), false);
});
test('langkahTerkunci: Hari 1-2 tanpa tes; bunpou, kuis, tes tidak pernah terkunci', () => {
  assert.equal(langkahTerkunci('sesi1', W1, []), false);
  assert.equal(langkahTerkunci('sesi2', W1, []), true);
  for (const l of ['tes', 'bunpou', 'kuis']) assert.equal(langkahTerkunci(l, W3, []), false);
});
test('pintuMasuk: mengarahkan ke prasyarat pertama yang belum selesai', () => {
  assert.equal(pintuMasuk('sesi3', W3, []), 'tes');
  assert.equal(pintuMasuk('sesi3', W3, ['tes']), 'sesi1');
  assert.equal(pintuMasuk('sesi3', W3, ['tes', 'sesi1']), 'sesi2');
  assert.equal(pintuMasuk('sesi2', W1, ['sesi1']), 'sesi2');
  assert.equal(pintuMasuk('kuis', W3, []), 'kuis');
});
