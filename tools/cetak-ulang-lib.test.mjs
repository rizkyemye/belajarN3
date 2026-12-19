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
