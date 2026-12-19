import test from 'node:test';
import assert from 'node:assert/strict';
import { buatAcak, kocok, bagiHari } from './cetak-ulang-lib.mjs';

const kartu = (i, ono = false) => ({
  front: 'k' + i, back: 'b', day: 0, furi: 'f', jenis: 'kotoba', kata_kana: 'k' + i, kata_kanji: '',
  ...(ono ? { kategori: 'onomatope' } : {}),
});
const buat = (biasa, ono) => [
  ...Array.from({ length: biasa }, (_, i) => kartu(i)),
  ...Array.from({ length: ono }, (_, i) => kartu(1000 + i, true)),
];
const perHari = (hasil) => {
  const m = new Map();
  for (const k of hasil) m.set(k.day, [...(m.get(k.day) || []), k]);
  return m;
};

test('buatAcak: seed sama memberi urutan sama, seed beda berbeda', () => {
  const a = buatAcak(1), b = buatAcak(1), c = buatAcak(2);
  const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((x) => x >= 0 && x < 1));
});

test('kocok: tidak mengubah input dan memuat elemen yang sama', () => {
  const asal = [1, 2, 3, 4, 5, 6, 7, 8];
  const salin = [...asal];
  const hasil = kocok(asal, buatAcak(7));
  assert.deepEqual(asal, salin);
  assert.deepEqual([...hasil].sort(), salin);
});

test('bagiHari: 90 kartu (6 onomatope) -> 3 hari x 30, tiap hari 2 onomatope', () => {
  const hasil = bagiHari(buat(84, 6), { perHari: 30, seed: 1 });
  const m = perHari(hasil);
  assert.equal(hasil.length, 90);
  assert.deepEqual([...m.keys()].sort(), [1, 2, 3]);
  for (const [, ks] of m) {
    assert.equal(ks.length, 30);
    assert.equal(ks.filter((k) => k.kategori === 'onomatope').length, 2);
  }
  assert.equal(new Set(hasil.map((k) => k.front)).size, 90);
});

test('bagiHari: jumlah bukan kelipatan 30 melempar error', () => {
  assert.throws(() => bagiHari(buat(25, 0), { perHari: 30, seed: 1 }), /kelipatan 30/);
});

test('bagiHari: deterministik untuk input dan seed sama', () => {
  const a = bagiHari(buat(54, 6), { perHari: 30, seed: 5 });
  const b = bagiHari(buat(54, 6), { perHari: 30, seed: 5 });
  assert.deepEqual(a, b);
});

test('bagiHari: tanpa onomatope, 60 kartu -> 2 hari x 30', () => {
  const m = perHari(bagiHari(buat(60, 0), { perHari: 30, seed: 3 }));
  assert.equal(m.size, 2);
  for (const [, ks] of m) assert.equal(ks.length, 30);
});

test('bagiHari: 30 onomatope pada 80 hari -> 0 atau 1 per hari, total 30', () => {
  const m = perHari(bagiHari(buat(2370, 30), { perHari: 30, seed: 20261219 }));
  assert.equal(m.size, 80);
  let total = 0;
  for (const [, ks] of m) {
    assert.equal(ks.length, 30);
    const n = ks.filter((k) => k.kategori === 'onomatope').length;
    assert.ok(n === 0 || n === 1, 'onomatope per hari ' + n);
    total += n;
  }
  assert.equal(total, 30);
});

import { periksa } from './cetak-ulang-lib.mjs';

const sah = (front, kana, kanji = front) => ({
  front, kata_kana: kana, kata_kanji: kanji, jenis: 'kotoba', day: 1,
  back: `${kana} - arti\n\n【Contoh Kalimat】\n車が${front}。\n(Terjemahan.)`,
  furi: `<ruby>車<rt>くるま</rt></ruby>が<ruby>${front}<rt>${kana}</rt></ruby>。`,
});
const dua = (a, b, c, d) => [{ ...a, day: 1 }, { ...b, day: 1 }, { ...c, day: 2 }, { ...d, day: 2 }];

test('periksa: data sah -> tidak ada masalah', () => {
  const k = dua(sah('回る', 'まわる'), sah('水', 'みず'), sah('山', 'やま'), sah('川', 'かわ'));
  assert.deepEqual(periksa(k, { perHari: 2 }), []);
});

test('periksa: hari dengan jumlah salah dilaporkan beserta hari dan jumlahnya', () => {
  const k = [{ ...sah('水', 'みず'), day: 1 }, { ...sah('山', 'やま'), day: 1 }, { ...sah('川', 'かわ'), day: 2 }];
  const m = periksa(k, { perHari: 2 }).join('\n');
  assert.match(m, /hari 2/);
  assert.match(m, /1/);
});

test('periksa: kata kembar dilaporkan', () => {
  const k = dua(sah('水', 'みず'), sah('水', 'みず'), sah('山', 'やま'), sah('川', 'かわ'));
  assert.match(periksa(k, { perHari: 2 }).join('\n'), /kembar.*水/);
});

test('periksa: homofon beda kanji bukan kembar', () => {
  const k = dua(sah('回る', 'まわる'), sah('周る', 'まわる'), sah('山', 'やま'), sah('川', 'かわ'));
  assert.deepEqual(periksa(k, { perHari: 2 }), []);
});

test('periksa: furi berbeda dari kalimat contoh dilaporkan', () => {
  const rusak = { ...sah('水', 'みず'), furi: '<ruby>犬<rt>いぬ</rt></ruby>が走る。' };
  const k = dua(rusak, sah('山', 'やま'), sah('川', 'かわ'), sah('空', 'そら'));
  assert.match(periksa(k, { perHari: 2 }).join('\n'), /furi.*水/);
});

test('periksa: hari tidak berurutan dari 1 dilaporkan', () => {
  const k = [{ ...sah('水', 'みず'), day: 2 }, { ...sah('山', 'やま'), day: 2 }];
  assert.match(periksa(k, { perHari: 2 }).join('\n'), /hari 1/);
});

test('periksa: kolom kosong dilaporkan; kata kana saja (tanpa kanji) tetap sah', () => {
  const kosong = { ...sah('水', 'みず'), back: '' };
  assert.match(periksa(dua(kosong, sah('山', 'やま'), sah('川', 'かわ'), sah('空', 'そら')), { perHari: 2 }).join('\n'), /kolom.*back/);
  const kanaSaja = { ...sah('ふわふわ', 'ふわふわ', ''), furi: '<ruby>車<rt>くるま</rt></ruby>がふわふわ。', back: 'ふわふわ - empuk\n\n【Contoh Kalimat】\n車がふわふわ。\n(x)' };
  assert.deepEqual(periksa(dua(kanaSaja, sah('山', 'やま'), sah('川', 'かわ'), sah('空', 'そら')), { perHari: 2 }), []);
});

test('periksa: perHari null melewati pemeriksaan jumlah dan urutan hari, kembar tetap diperiksa', () => {
  const tanpaHari = [sah('水', 'みず'), sah('山', 'やま'), sah('川', 'かわ')];
  assert.deepEqual(periksa(tanpaHari, { perHari: null }), []);
  assert.match(periksa([...tanpaHari, sah('水', 'みず')], { perHari: null }).join('\n'), /kembar/);
});

import { buangKembar } from './cetak-ulang-lib.mjs';

test('periksa: kalimat contoh satu baris dengan judul 【Contoh Kalimat】 tetap dikenali', () => {
  const k = { ...sah('水', 'みず'), back: 'みず - air\n\n【Contoh Kalimat】車が水。\n(x)' };
  assert.deepEqual(periksa([{ ...k, day: 1 }], { perHari: 1 }), []);
});

test('buangKembar: simpan entri pertama (hari terkecil), buang kembarannya, bunpou tak tersentuh', () => {
  const a = { ...sah('お兄さん', 'おにいさん'), day: 1 };
  const b = { ...sah('おにいさん', 'おにいさん', 'お兄さん'), day: 33 };
  const c = { ...sah('山', 'やま'), day: 2 };
  const bunpou = { front: '〜について', jenis: 'bunpou', day: 1, back: 'x', furi: 'x' };
  const hasil = buangKembar([b, c, a, bunpou, { ...bunpou }]);
  assert.deepEqual(hasil.filter((k) => k.jenis === 'kotoba').map((k) => k.front), ['山', 'お兄さん']);
  assert.equal(hasil.filter((k) => k.jenis === 'bunpou').length, 2);
});
