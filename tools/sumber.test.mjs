import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { periksa, buangKembar } from './cetak-ulang-lib.mjs';

const baca = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const LEVEL = { N5: '../aset/data-n5.json', N4: '../aset/data-n4.json', N3: '../aset/data.json' };
const BERKAS = [
  ['onomatope-n5.json', 'N5', 100], ['tambahan-n5.json', 'N5', 27],
  ['onomatope-n4.json', 'N4', 70], ['tambahan-n4.json', 'N4', 28],
  ['tambahan-n3.json', 'N3', 4],
];

for (const [nama, lv, jumlah] of BERKAS) {
  test(`${nama}: ${jumlah} entri sah, tanpa kembar dengan data ${lv}`, () => {
    const kartu = baca('./sumber/' + nama);
    assert.equal(kartu.length, jumlah);
    for (const k of kartu) {
      assert.equal(k.jenis, 'kotoba');
      assert.equal(k.sumber, 'Disusun sendiri');
      if (nama.startsWith('onomatope')) assert.equal(k.kategori, 'onomatope', k.front);
    }
    const lama = buangKembar(baca(LEVEL[lv]));
    const dasar = new Set(periksa(lama, { perHari: null }));
    const baru = periksa([...lama, ...kartu.map((k) => ({ ...k, day: 1 }))], { perHari: null })
      .filter((m) => !dasar.has(m));
    assert.deepEqual(baru, []);
    const bacaan = new Set(lama.flatMap((l) => [l.front, l.kata_kana].filter(Boolean)));
    const bentrok = kartu.filter((k) => bacaan.has(k.kata_kana) || bacaan.has(k.front)).map((k) => k.front);
    assert.deepEqual(bentrok, [], 'bacaan sama dengan kata yang sudah ada di data ' + lv);
  });
}

test('onomatope tidak sama antar level (data lama + sumber)', () => {
  const lihat = new Map();
  const tambah = (lv, k) => {
    if (k.kategori !== 'onomatope') return;
    const kunci = k.kata_kana || k.front;
    assert.ok(!lihat.has(kunci) || lihat.get(kunci) === lv, `onomatope ${kunci} ada di ${lihat.get(kunci)} dan ${lv}`);
    lihat.set(kunci, lv);
  };
  for (const [lv, p] of Object.entries(LEVEL)) baca(p).forEach((k) => tambah(lv, k));
  for (const [nama, lv] of BERKAS) baca('./sumber/' + nama).forEach((k) => tambah(lv, k));
});
