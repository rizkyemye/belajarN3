import { test } from 'node:test';
import assert from 'node:assert/strict';
import { susunShift, hitungHasil, mendarat, bacaHarga, ruby, polos, bacaan, BARANG, RAK } from './konbini.mjs';

const benih = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
test('susunShift: 8 tugas yang selalu bisa diselesaikan, untuk 300 acakan', () => {
  for (let i = 1; i <= 300; i++) {
    const t = susunShift(benih(i)); assert.deepEqual(t.map((x) => x.jenis), ['pilih', 'ambil', 'tunjuk', 'ambil', 'tumpuk', 'ambil', 'pilih', 'pilih']);
    for (const x of t) {
      assert.ok(x.jp && x.arti && x.kata.length); assert.ok(!/[\u3400-\u9fff]/.test(bacaan(x.jp)), x.jp);
      if (x.jenis === 'pilih') { assert.equal(new Set(x.opsi).size, 3); assert.ok(x.opsi.includes(x.benar)); }
      if (x.jenis === 'ambil') { assert.equal(new Set(x.isi).size, 4); assert.ok(x.isi.includes(x.barang) && RAK[x.dari] && RAK[x.ke]); assert.ok(polos(x.jp).includes(polos(BARANG[x.barang].jp))); if (x.dari !== 'gudang') assert.equal(x.dari, BARANG[x.barang].rak); }
      if (x.jenis === 'tunjuk') assert.ok(x.pilihan.includes(x.rak));
      if (x.jenis === 'tumpuk') assert.equal(new Set(x.urutan).size, 4);
    }
    assert.equal(t[6].benar, bacaHarga(BARANG[t[5].barang].harga) + 'です。');
  }
});
test('bacaHarga: bunyi khusus 300, 600, 800', () => { assert.deepEqual([130, 300, 650, 800].map(bacaHarga), ['ひゃくさんじゅうえん', 'さんびゃくえん', 'ろっぴゃくごじゅうえん', 'はっぴゃくえん']); });
test('ruby dan polos', () => { assert.equal(ruby('水[みず]を'), '<ruby>水<rt>みず</rt></ruby>を'); assert.equal(polos('お茶[ちゃ]です'), 'お茶です'); });
test('hitungHasil dan mendarat', () => {
  assert.deepEqual(hitungHasil({ tugas: 8, salah: 0, bantuan: 0, nyawa: 3 }), { lulus: true, bintang: 3, gaji: 140 }); assert.equal(hitungHasil({ tugas: 8, salah: 2, bantuan: 0, nyawa: 1 }).bintang, 2);
  assert.deepEqual(hitungHasil({ tugas: 3, salah: 3, bantuan: 0, nyawa: 0 }), { lulus: false, bintang: 0, gaji: 15 }); assert.ok(mendarat(150, 110, 80) && !mendarat(170, 110, 80));
});
