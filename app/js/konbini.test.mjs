import { test } from 'node:test';
import assert from 'node:assert/strict';
import { susunShift, hitungHasil, mendarat, bacaHarga, ruby, polos, bacaan, BARANG, RAK, ATASAN } from './konbini.mjs';

const benih = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
test('susunShift: selalu bisa diselesaikan dan susunannya beragam, untuk 500 acakan', () => {
  const pola = new Set(), jenis = new Set(), atasan = new Set();
  for (let i = 1; i <= 500; i++) {
    const t = susunShift(benih(i * 7919)); pola.add(t.map((x) => x.siapa[0] + x.jenis).join()); assert.ok(t.length >= 7 && t.length <= 13, String(t.length)); let ada = false;
    for (const x of t) {
      jenis.add(x.jenis); if (x.siapa !== 'tamu') { atasan.add(x.siapa); assert.ok(ATASAN[x.siapa]); assert.ok(!/ください/.test(x.jp), 'atasan harus santai: ' + x.jp); }
      if (x.masuk) { assert.ok(!ada); ada = true; } if (x.siapa === 'tamu') assert.ok(ada, 'tamu belum masuk');
      assert.ok(x.jp && x.arti && x.kata.length && !/[{}]/.test(x.jp + x.arti), x.jp); for (const s of [x.jp, ...x.kata.map((k) => k[0])].concat((x.opsi || []).map((o) => o.jp))) assert.ok(!/[\u3400-\u9fff]/.test(bacaan(s)), s);
      if (x.jenis === 'pilih') { assert.equal(new Set(x.opsi.map((o) => o.jp)).size, 3); assert.ok(x.opsi.some((o) => o.jp === x.benar)); if (x.harga) assert.equal(x.benar, bacaHarga(x.harga) + 'です。'); }
      if (x.jenis === 'ambil') { assert.equal(new Set(x.daftar.map((d) => d.dari)).size, x.daftar.length); for (const d of x.daftar) { assert.equal(new Set(d.isi).size, 4); assert.ok(d.isi.includes(d.barang) && RAK[d.dari] && RAK[x.ke]); assert.ok(x.jp.includes(BARANG[d.barang].jp)); if (d.dari !== 'gudang') assert.equal(d.dari, BARANG[d.barang].rak); } }
      if (x.jenis === 'tunjuk') assert.ok(x.pilihan.includes(x.rak)); if (x.jenis === 'tumpuk') assert.equal(new Set(x.urutan).size, x.urutan.length); if (x.pulang) ada = false;
    }
    assert.ok(!ada);
  }
  assert.ok(pola.size > 150, `pola ${pola.size}`); assert.deepEqual([...jenis].sort(), ['ambil', 'bersih', 'pilih', 'tumpuk', 'tunjuk']); assert.equal(atasan.size, 3);
});
test('bacaHarga: bunyi khusus 300, 600, 800', () => { assert.deepEqual([130, 300, 650, 800].map(bacaHarga), ['ひゃくさんじゅうえん', 'さんびゃくえん', 'ろっぴゃくごじゅうえん', 'はっぴゃくえん']); });
test('ruby dan polos', () => { assert.equal(ruby('水[みず]を'), '<ruby>水<rt>みず</rt></ruby>を'); assert.equal(polos('お茶[ちゃ]です'), 'お茶です'); });
test('hitungHasil dan mendarat', () => {
  assert.deepEqual(hitungHasil({ tugas: 8, salah: 0, bantuan: 0, nyawa: 3 }), { lulus: true, bintang: 3, gaji: 140 }); assert.equal(hitungHasil({ tugas: 8, salah: 2, bantuan: 0, nyawa: 1 }).bintang, 2);
  assert.deepEqual(hitungHasil({ tugas: 3, salah: 3, bantuan: 0, nyawa: 0 }), { lulus: false, bintang: 0, gaji: 15 }); assert.ok(mendarat(150, 110, 80) && !mendarat(170, 110, 80));
});
