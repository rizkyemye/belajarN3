import test from 'node:test';
import assert from 'node:assert/strict';
import { hariLamaUlang, kataUlang, DAFTAR_H7, dalamH7 } from './ulang.mjs';

const kata = (day, n) => Array.from({ length: n }, (_, i) => ({ front: `k${day}-${i}`, day, jenis: 'kotoba' }));
const JUMLAH = 10;
const perHari = Object.fromEntries(Array.from({ length: JUMLAH }, (_, i) => [i + 1, kata(i + 1, 3)]));
const data = { jumlahHari: JUMLAH, hari: (n) => ({ kotoba: perHari[n] || [] }), semua: Object.values(perHari).flat() };

test('hariLamaUlang: tiga hari materi berbeda dalam rentang, berganti tiap hari ulang', () => {
  const a = hariLamaUlang(JUMLAH + 1, JUMLAH), b = hariLamaUlang(JUMLAH + 2, JUMLAH);
  for (const x of [a, b]) {
    assert.equal(x.length, 3);
    assert.equal(new Set(x).size, 3);
    assert.ok(x.every((d) => d >= 1 && d <= JUMLAH));
  }
  assert.notDeepEqual(a, b);
});
test('hariLamaUlang: materi lebih pendek dari 3 hari -> semua hari yang ada', () => {
  assert.deepEqual(hariLamaUlang(3, 2).sort(), [1, 2]);
});
test('hariLamaUlang: deterministik (hari yang sama, hasil yang sama)', () => {
  assert.deepEqual(hariLamaUlang(15, 10), hariLamaUlang(15, 10));
});

test('kataUlang: kata sering salah didahulukan (maks 10), sisanya dari hari lama, tanpa kembar', () => {
  const salah = ['k1-0', 'k2-1', 'k3-2'];
  const { bahan, sering } = kataUlang(data, JUMLAH + 1, salah);
  assert.deepEqual(sering.sort(), salah.sort());
  assert.ok(salah.every((f) => bahan.some((k) => k.front === f)));
  assert.equal(new Set(bahan.map((k) => k.front)).size, bahan.length);
  assert.ok(bahan.length >= 3 + 3);
});
test('kataUlang: terlalu banyak kata salah dibatasi 10 yang terbaru', () => {
  const salah = data.semua.map((k) => k.front);          // 30 kata
  const { sering } = kataUlang(data, JUMLAH + 1, salah);
  assert.equal(sering.length, 10);
  assert.deepEqual(sering, salah.slice(-10));
});
test('kataUlang: tanpa kata salah tetap ada bahan dari hari lama; kata salah yang tak dikenal diabaikan', () => {
  const { bahan, sering } = kataUlang(data, JUMLAH + 1, ['tidak-ada']);
  assert.deepEqual(sering, []);
  assert.ok(bahan.length >= 9);
});

test('dalamH7: tujuh hari sebelum ujian dan seterusnya, bukan sebelum itu', () => {
  assert.equal(dalamH7(36, 44), false);
  assert.equal(dalamH7(37, 44), true);
  assert.equal(dalamH7(43, 44), true);
});
test('DAFTAR_H7: id unik, tiap butir punya teks', () => {
  assert.ok(DAFTAR_H7.length >= 5);
  assert.equal(new Set(DAFTAR_H7.map((x) => x.id)).size, DAFTAR_H7.length);
  assert.ok(DAFTAR_H7.every((x) => x.teks.length > 5));
});
