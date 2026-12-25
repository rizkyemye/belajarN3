import test from 'node:test';
import assert from 'node:assert/strict';
import { paketTesKemarin } from './tes-kemarin.mjs';

const benih = (s = 3) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const kata = (i) => ({ front: `語${i}`, back: `かな${i} - arti${i}\n\n【Contoh Kalimat】\n例${i}。\n(contoh ${i}.)`, jenis: 'kotoba', day: 1, kata_kana: `かな${i}`, kata_kanji: `語${i}` });
const semua = Array.from({ length: 40 }, (_, i) => kata(i));
const bank = { lengkapi: [1, 2, 3, 4].map((d) => ({ d, k: `文${d}＿。`, p: ['あ', 'い', 'う', 'え'], t: 'x' })), bintang: [1, 2, 3, 4].map((d) => ({ d, pre: '', c: ['a', 'b', 'c', 'd'], post: '', t: 'x' })) };
const info = { 中: { k: '中', on: 'チュウ', kun: 'なか', kata: [] }, 水: { k: '水', on: 'スイ', kun: 'みず', kata: [] }, 火: { k: '火', on: 'カ', kun: 'ひ', kata: [] }, 山: { k: '山', on: 'サン', kun: 'やま', kata: [] }, 川: { k: '川', on: 'セン', kun: 'かわ', kata: [] } };
const kb = { harian: { N3: { hari: { 1: ['中', '水'], 2: ['火', '山', '川'] } } }, contoh: Object.fromEntries(Object.entries(info).map(([k, v]) => [k, { on: v.on, kun: v.kun, artiKata: '', kata: [] }])), kanji: {} };
const data = (extra = {}) => ({ level: 'N3', bunpouSoal: bank, kanjiBacaan: kb, semua, hari: (n) => ({ kotoba: semua.slice((n - 1) * 5, n * 5) }), ...extra });

test('paketTesKemarin: 20 soal campuran kosakata + bunpou (tanpa soal kanji)', () => {
  const p = paketTesKemarin({ data: data(), hari: 3, kolam: semua, acak: benih(), hariKanji: 1 });
  assert.equal(p.length, 20);
  const tipe = (t) => p.filter((s) => s.tipe === t).length;
  assert.equal(tipe('on') + tipe('kun'), 0, 'tidak ada soal kanji');
  assert.ok(tipe('lengkapi') >= 1 && tipe('bintang') >= 1, 'ada soal bunpou');
  assert.ok(p.length - tipe('lengkapi') - tipe('bintang') >= 10, 'mayoritas kosakata');
});

test('paketTesKemarin: tanpa bank bunpou/kanji tetap 20 soal kosakata; hari < 3 kosong', () => {
  const p = paketTesKemarin({ data: data({ bunpouSoal: null, kanjiBacaan: null }), hari: 3, kolam: semua, acak: benih(), hariKanji: 1 });
  assert.equal(p.length, 20);
  assert.ok(p.every((s) => !['on', 'kun', 'lengkapi', 'bintang'].includes(s.tipe)));
  assert.deepEqual(paketTesKemarin({ data: data(), hari: 2, kolam: semua, acak: benih(), hariKanji: 1 }), []);
});

test('paketTesKemarin: bunpou hanya dari dua hari terakhir, juga bila soal hari lain pernah salah', async () => {
  const { readFileSync } = await import('node:fs'), j = JSON.parse(readFileSync(new URL('../../aset/v2/bunpou-soal.json', import.meta.url), 'utf8'));
  for (const lv of ['N5', 'N4', 'N3']) for (const h of [3, 5, 7]) {
    const salah = j[lv].lengkapi.map((x) => 'bp:' + x.k), p = paketTesKemarin({ data: { ...data(), bunpouSoal: j[lv] }, hari: h, kolam: semua, acak: benih(h), sejarah: { srs: {}, salah } }).filter((s) => s.d);
    assert.equal(p.length, 4); assert.ok(p.every((s) => s.d === h - 1 || s.d === h - 2), `${lv} hari ${h}: ${p.map((s) => s.d)}`);
  }
});
