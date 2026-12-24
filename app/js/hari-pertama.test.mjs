import test from 'node:test';
import assert from 'node:assert/strict';
import { bukaProgres, urutHari1, WAJIB_HARI_1 } from './progres.mjs';
import { kataDipelajari, kataTes } from './sesi.mjs';
import { bankDipelajari } from './bunpou-soal.mjs';
import { paketTesKemarin } from './tes-kemarin.mjs';
import { wajibHari, semuaLangkah, sisaTambahan } from './layar-peta.mjs';
import { perluKenalan, adaLangkah } from './kenalan.mjs';

const kata = (i) => ({ front: `語${i}`, back: `かな${i} - arti${i}\n\n【Contoh Kalimat】\n例${i}。\n(contoh ${i}.)`, jenis: 'kotoba', kata_kana: `かな${i}`, kata_kanji: `語${i}` });
const semua = Array.from({ length: 90 }, (_, i) => kata(i));
const bank = { lengkapi: [1, 2, 3].map((d) => ({ d, k: `文${d}＿。`, p: ['あ', 'い', 'う', 'え'], t: 'x' })), bintang: [1, 2, 3].map((d) => ({ d, pre: String(d), c: ['a', 'b', 'c', 'd'], post: '', t: 'x' })) };
const data = { jumlahHari: 80, bunpouSoal: bank, semua, hari: (n) => ({ kotoba: semua.slice((n - 1) * 30, n * 30), bunpou: [{}], adaDokkai: true }) };
const progres = (p) => { let s = JSON.stringify(p); return bukaProgres({ baca: () => s, tulis: (x) => { s = x; } }); };

test('Hari 1: wajib hanya sesi pagi dan kuis, sisanya tambahan berurutan; hari lain tetap lengkap', () => {
  assert.deepEqual(wajibHari(data, 1), ['sesi1', 'kuis']);
  assert.deepEqual(semuaLangkah(data, 1), ['sesi1', 'kuis', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai']);
  assert.deepEqual(wajibHari(data, 2), semuaLangkah(data, 2)); assert.equal(wajibHari(data, 2).at(-1), 'kuis');
  assert.deepEqual(urutHari1(['kuis']), WAJIB_HARI_1);
});
test('sisaTambahan: baru ditawarkan setelah yang wajib beres', () => {
  assert.deepEqual(sisaTambahan(data, progres({ 1: ['sesi1'] })), []);
  assert.equal(sisaTambahan(data, progres({ 1: ['sesi1', 'kuis'] })).length, 6);
  assert.deepEqual(sisaTambahan(data, progres({ 1: semuaLangkah(data, 1) })), []);
});
test('kataDipelajari: hanya sesi yang sudah dibuka, hanya untuk Hari 1', () => {
  const p = progres({ 1: ['sesi1', 'kuis', 'sesi3'] });
  assert.deepEqual(kataDipelajari(data, 1, p).map((k) => k.front), [...semua.slice(0, 10), ...semua.slice(20, 30)].map((k) => k.front));
  assert.equal(kataDipelajari(data, 2, p).length, 30); assert.equal(kataDipelajari(data, 1, null).length, 30);
  assert.equal(kataTes(data, 3, progres({ 1: ['sesi1', 'kuis'] })).length, 40); assert.equal(kataTes(data, 4, progres({})).length, 60);
});
test('Tes Hari 3 setelah Hari 1 ringan: tidak menanyakan kata atau bunpou Hari 1 yang belum dibuka', () => {
  const belum = new Set(semua.slice(10, 30).map((k) => k.front));
  for (let i = 0; i < 30; i++) {
    const p = paketTesKemarin({ data, hari: 3, kolam: semua, progres: progres({ 1: ['sesi1', 'kuis'] }) });
    assert.ok(p.length >= 15); assert.ok(p.every((s) => !belum.has(s.kunci) && s.d !== 1), JSON.stringify(p.find((s) => belum.has(s.kunci) || s.d === 1)));
  }
  assert.equal(bankDipelajari(bank, progres({ 1: ['bunpou'] })), bank); assert.equal(bankDipelajari(null, progres({})), null);
});
test('perluKenalan: hanya akun tanpa progres, sekali saja, lanjut dari layar 2 setelah ganti tingkat', () => {
  assert.equal(perluKenalan({ nilai: null, adaProgres: false }), 1); assert.equal(perluKenalan({ nilai: '2', adaProgres: false }), 2);
  assert.equal(perluKenalan({ nilai: '1', adaProgres: false }), 0); assert.equal(perluKenalan({ nilai: null, adaProgres: true }), 0);
  assert.equal(perluKenalan({ nilai: null, adaProgres: false, gagalSinkron: true }), 0);
  assert.equal(adaLangkah({}, { 1: [] }), false); assert.equal(adaLangkah({}, { 1: ['kartu'] }), true); assert.equal(adaLangkah(null), false);
});
