import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Ambil fungsi murni dari skrip Scriptable (tanpa API Scriptable) dan uji hitungannya.
const src = fs.readFileSync(new URL('../widget/belajarn3.js', import.meta.url), 'utf8');
const ambil = (nama) => new RegExp(`function ${nama}\\([\\s\\S]*?\\n}\\n`).exec(src)[0];
const { hariKe, langkahWajibTotal, ringkasPeta } = new Function(
  `${ambil('hariKe')}${ambil('langkahWajibTotal')}${ambil('ringkasPeta')}return { hariKe, langkahWajibTotal, ringkasPeta };`)();
const ring = { jumlahHari: 80, bunpou: [1, 2, 3, 4, 5], dokkai: [1, 2, 3, 4, 5, 6] };

test('hariKe: tanggal mulai = hari 1, hari baru mulai pukul 05.00', () => {
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 20, 12, 0)), 1);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 21, 4, 59)), 1);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 21, 5, 0)), 2);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 1, 12, 0)), 1);      // sebelum mulai: minimal 1
});
test('langkahWajibTotal: tes mulai hari 3, bunpou dan dokkai bila ada, fase ulang = 1', () => {
  assert.equal(langkahWajibTotal(1, ring), 6);        // 3 sesi + bunpou + dokkai + kuis
  assert.equal(langkahWajibTotal(3, ring), 7);        // + tes
  assert.equal(langkahWajibTotal(10, ring), 5);       // dokkai tidak ada, bunpou tidak ada: 3 sesi + tes + kuis
  assert.equal(langkahWajibTotal(81, ring), 1);
});
test('ringkasPeta: hari ini, langkah selesai, hari beres, kata salah', () => {
  const baris = [
    { kunci: 'mulai', nilai: '2026-12-20' },
    { kunci: 'hari:1', nilai: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'dokkai', 'kuis'] },
    { kunci: 'hari:2', nilai: ['sesi1', 'sesi2'] },
    { kunci: 'salah', nilai: ['猫', '犬'] },
  ];
  const p = ringkasPeta(baris, ring, new Date(2026, 11, 21, 12, 0));
  assert.deepEqual(p, { hari: 2, jumlahHari: 80, selesai: 2, total: 6, beres: 1, salah: 2 });
});
test('ringkasPeta: belum mulai Peta = null', () => {
  assert.equal(ringkasPeta([], ring, new Date()), null);
});
