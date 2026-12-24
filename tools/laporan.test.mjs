import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hitungLaporan, cetak } from './laporan.mjs';

const kini = Date.parse('2026-12-24T12:00:00Z'), hari = (n) => new Date(kini - n * 86400000).toISOString(), ring = { N3: { jumlahHari: 80, bunpou: [1, 2, 3], dokkai: [1, 2, 3] }, N5: { jumlahHari: 34, bunpou: [], dokkai: [] } };
const penuh2 = ['sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'], b = (user_id, kunci, nilai, lalu = 5, level = 'N3') => ({ user_id, level, kunci, nilai, diubah: hari(lalu) });
const profiles = ['ani', 'budi', 'cici', 'dedi', 'eka'].map((u, i) => ({ id: 'id-' + u, username: u, created_at: i < 2 ? '2026-09-10T00:00:00Z' : '2026-12-22T00:00:00Z' }));
const progres = [b('id-ani', 'mulai', 'x'), b('id-budi', 'mulai', 'x'), b('id-budi', 'hari:1', ['sesi1']), b('id-cici', 'hari:1', ['sesi1', 'kuis'], 1), b('id-cici', 'hari:2', penuh2, 1), b('id-dedi', 'hari:1', ['sesi1', 'kuis']), b('id-dedi', 'hari:2', ['sesi1', 'sesi2']), b('id-dedi', 'kana:1', ['kartu'], 5, 'N5'), b('id-hilang', 'mulai', 'x')];

test('laporan: corong, aktif, tingkat, dan tempat berhenti', () => {
  const l = hitungLaporan({ profiles, progres }, ring, kini);
  assert.deepEqual(l.corong.map((x) => x[1]), [5, 4, 3, 2, 0, 0]); assert.deepEqual(Object.values(l.aktif), [1, 3]);
  assert.deepEqual(l.tingkat, { N3: { mulai: 4, belajar: 3 }, N5: { mulai: 1, belajar: 1 } });
  assert.deepEqual(l.berhenti.sort(), [['Hari 1, sebelum Kuis harian', 1], ['Hari 2, sebelum Sesi malam', 1]]);
  assert.deepEqual(hitungLaporan({ profiles, progres }, ring, kini, '2026-12-20').corong.map((x) => x[1]), [3, 2, 2, 2, 0, 0]);
});
test('laporan: tidak memuat username atau id, dan aman saat kosong', () => {
  const t = cetak(hitungLaporan({ profiles, progres }, ring, kini)); for (const p of profiles) assert.ok(!t.includes(p.username) && !t.includes(p.id)); assert.ok(!/NaN|undefined/.test(t + cetak(hitungLaporan({ profiles: [], progres: [] }, ring, kini))));
});
