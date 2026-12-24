import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Ambil fungsi murni dari skrip Scriptable (tanpa API Scriptable) dan uji hitungannya.
const src = fs.readFileSync(new URL('../widget/belajarn3.js', import.meta.url), 'utf8');
const ambil = (nama) => new RegExp(`function ${nama}\\([\\s\\S]*?\\n}\\n`).exec(src)[0];
const { hariKe, langkahWajibTotal, ringkasPeta, susunPeta, statusNode } = new Function(
  `${ambil('hariKe')}${ambil('langkahWajibTotal')}${ambil('ringkasPeta')}${ambil('susunPeta')}${ambil('statusNode')}return { hariKe, langkahWajibTotal, ringkasPeta, susunPeta, statusNode };`)();
const ring = { jumlahHari: 80, bunpou: [1, 2, 3, 4, 5], dokkai: [1, 2, 3, 4, 5, 6] };

test('hariKe: tanggal mulai = hari 1, hari baru mulai pukul 05.00', () => {
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 20, 12, 0)), 1);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 21, 4, 59)), 1);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 21, 5, 0)), 2);
  assert.equal(hariKe('2026-12-20', new Date(2026, 11, 1, 12, 0)), 1);      // sebelum mulai: minimal 1
});
test('langkahWajibTotal: tes mulai hari 3, bunpou dan dokkai bila ada, fase ulang = 1', () => {
  assert.equal(langkahWajibTotal(1, ring), 2);        // hari pertama ringan: sesi pagi + kuis
  assert.equal(langkahWajibTotal(2, ring), 8);        // 3 sesi + bunpou + soal bunpou + dokkai + choukai + kuis
  assert.equal(langkahWajibTotal(3, ring), 9);        // + tes
  assert.equal(langkahWajibTotal(10, ring), 7);       // tanpa dokkai dan bunpou: tes + 3 sesi + soal bunpou + choukai + kuis
  assert.equal(langkahWajibTotal(81, ring), 1);
});
test('ringkasPeta: hari ini, langkah selesai, hari beres, kata salah', () => {
  const baris = [
    { kunci: 'mulai', nilai: '2026-12-20' },
    { kunci: 'hari:1', nilai: ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'] },
    { kunci: 'hari:2', nilai: ['sesi1', 'sesi2'] },
    { kunci: 'salah', nilai: ['猫', '犬'] },
  ];
  const p = ringkasPeta(baris, ring, new Date(2026, 11, 21, 12, 0));
  assert.deepEqual(p, { hari: 2, jumlahHari: 80, selesai: 2, total: 8, beres: 1, beresHari: [1], salah: 2 });
});
test('ringkasPeta: jadwal yang digeser ikut dihitung, minimal Hari 1', () => {
  const p = (libur) => ringkasPeta([{ kunci: 'mulai', nilai: '2026-12-01' }, { kunci: 'libur', nilai: libur }], ring, new Date(2026, 11, 20, 12, 0)).hari;
  assert.deepEqual([p(0), p(3), p(99), p('x')], [20, 17, 1, 20]);
});
test('ringkasPeta: Hari 1 beres dengan sesi pagi + kuis; tambahan saja tidak dihitung', () => {
  const p = (l) => ringkasPeta([{ kunci: 'mulai', nilai: '2026-12-20' }, { kunci: 'hari:1', nilai: l }], ring, new Date(2026, 11, 20, 12, 0));
  assert.equal(p(['sesi1', 'kuis']).beres, 1); assert.equal(p(['sesi1', 'sesi2', 'sesi3']).beres, 0); assert.equal(p(['sesi1', 'sesi2']).selesai, 1);
});
test('ringkasPeta: belum mulai Peta = null', () => {
  assert.equal(ringkasPeta([], ring, new Date()), null);
});

test('statusNode: selesai, hari-ini, tertinggal, terkunci, ulang', () => {
  const p = { hari: 5, jumlahHari: 80, beresHari: [1, 2, 3, 5] };
  assert.equal(statusNode(2, p), 'selesai');
  assert.equal(statusNode(4, p), 'tertinggal');
  assert.equal(statusNode(5, p), 'selesai');          // beres menang atas hari-ini, sama seperti di app
  assert.equal(statusNode(6, p), 'terkunci');
  assert.equal(statusNode(5, { hari: 5, jumlahHari: 80, beresHari: [] }), 'hari-ini');
  assert.equal(statusNode(81, { hari: 5, jumlahHari: 80, beresHari: [] }), 'ulang');
});
test('susunPeta: jendela node mengikuti hari ini dan tetap di dalam 1..jumlahHari', () => {
  const hari = (k, h, n = 80) => susunPeta(k, h, n, 338, 158).map((x) => x.hari);
  assert.deepEqual(hari('medium', 12), [11, 12, 13, 14, 15, 16]);
  assert.deepEqual(hari('medium', 1), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(hari('medium', 80), [75, 76, 77, 78, 79, 80]);
  assert.deepEqual(hari('medium', 95), [75, 76, 77, 78, 79, 80]);      // fase ulang: hari ini di luar jendela
  assert.equal(hari('small', 12).length, 4);
  assert.equal(hari('large', 12).length, 7);
  assert.deepEqual(hari('medium', 3, 4), [1, 2, 3, 4]);              // level sangat pendek
});
test('susunPeta: semua titik di dalam kanvas', () => {
  for (const [k, W, H] of [['small', 158, 158], ['medium', 338, 158], ['large', 338, 354]]) {
    for (const t of susunPeta(k, 12, 80, W, H)) {
      assert.ok(t.x - t.r >= 0 && t.x + t.r <= W, `${k} x ${t.hari}`);
      assert.ok(t.y - t.r >= 0 && t.y + t.r <= H, `${k} y ${t.hari}`);
    }
  }
});
