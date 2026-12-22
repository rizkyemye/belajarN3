import test from 'node:test';
import assert from 'node:assert/strict';
import { ujianBerikut, hitungPeta } from './peta.mjs';

const tgl = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

test('ujianBerikut: setelah ujian Desember 2026 -> 4 Juli 2027', () => {
  assert.equal(tgl(ujianBerikut(new Date(2026, 11, 19))), '2027-7-4');
});

test('ujianBerikut: tepat di hari ujian (6 Des 2026) tetap hari itu', () => {
  assert.equal(tgl(ujianBerikut(new Date(2026, 11, 6))), '2026-12-6');
});

const dasar = { jumlahHari: 80, hariIni: 13, hariUjianKe: 211, selesai: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12] };
const status = (p, h) => p.node.find((n) => n.hari === h);

test('hitungPeta: status tiap node, persen, sisa hari', () => {
  const p = hitungPeta(dasar);
  assert.equal(status(p, 10).status, 'tertinggal');
  assert.equal(status(p, 11).status, 'selesai');
  assert.equal(status(p, 12).status, 'selesai');
  assert.equal(status(p, 13).status, 'hari-ini');
  assert.equal(status(p, 14).status, 'terkunci');
  assert.equal(status(p, 81).fase, 'ulang');
  assert.equal(status(p, 80).fase, 'materi');
  assert.deepEqual(p.node.at(-1), { hari: 211, status: 'ujian', fase: 'ulang' });
  assert.equal(p.persen, 16);
  assert.equal(p.sisaHari, 198);
  assert.equal(p.fase, 'materi');
});

test('hitungPeta: hari ini di fase ulang', () => {
  const p = hitungPeta({ ...dasar, hariIni: 85, selesai: [] });
  assert.equal(p.fase, 'ulang');
  assert.equal(status(p, 85).status, 'hari-ini');
  assert.equal(p.persen, 100);
});

test('hitungPeta: sudah lewat tanggal ujian tidak melempar dan fase lewat', () => {
  const p = hitungPeta({ ...dasar, hariIni: 215, hariUjianKe: 211, selesai: [] });
  assert.equal(p.fase, 'lewat');
  assert.ok(p.node.length > 0);
  assert.equal(p.sisaHari, 0);
});

test('hitungPeta: ujian lebih cepat dari akhir materi -> node ujian di hari jumlahHari+1', () => {
  const p = hitungPeta({ ...dasar, hariUjianKe: 50 });
  assert.deepEqual(p.node.at(-1), { hari: 81, status: 'ujian', fase: 'ulang' });
  assert.equal(p.node.length, 81);
});

import { nomorHari, selisihHari } from './peta.mjs';

test('nomorHari: tanggal mulai = hari 1, besoknya hari 2, minimal 1', () => {
  assert.equal(nomorHari('2026-12-07', '2026-12-07'), 1);
  assert.equal(nomorHari('2026-12-07', '2026-12-19'), 13);
  assert.equal(nomorHari('2026-12-19', '2026-12-07'), 1);
  assert.equal(nomorHari('2026-12-30', '2027-01-02'), 4);
});

test('selisihHari: selisih hari kalender, tahan pergantian jam musim', () => {
  assert.equal(selisihHari(new Date(2026, 11, 19), new Date(2027, 6, 4)), 197);
  assert.equal(selisihHari(new Date(2026, 2, 28), new Date(2026, 3, 1)), 4);
});

import { tataLetak } from './peta.mjs';

test('tataLetak: semua node dan labelnya muat di lebar 320..520', () => {
  for (const lebar of [320, 360, 375, 390, 402, 414, 430, 520]) {
    const pos = tataLetak(40, lebar);
    assert.equal(pos.length, 40);
    for (const { cx } of pos) {
      const s = 84;                                   // node terbesar (ujian)
      assert.ok(cx - s / 2 >= 0 && cx + s / 2 <= lebar, `node keluar di lebar ${lebar}: cx=${cx}`);
      const kiri = cx > lebar / 2;                    // label di sisi berlawanan
      const tepiLabel = kiri ? cx - 46 / 2 - 10 - 96 : cx + 46 / 2 + 10 + 96;
      assert.ok(kiri ? tepiLabel >= 0 : tepiLabel <= lebar, `label keluar di lebar ${lebar}: cx=${cx}`);
    }
  }
});

test('tataLetak: baris berjarak tetap dan simpangan membesar mengikuti lebar', () => {
  const a = tataLetak(5, 320), b = tataLetak(5, 430);
  assert.equal(b[1].cy - b[0].cy, 84);
  const sim = (p, l) => Math.max(...p.map((x) => Math.abs(x.cx - l / 2)));
  assert.ok(sim(b, 430) > sim(a, 320));
});

import { hariGeser } from './peta.mjs';
test('hariGeser: jumlah hari yang digeser agar hari ini = hari pertama yang belum beres; nol bila tertinggal kurang dari 3 hari', () => {
  assert.equal(hariGeser(20, 12), 8);
  assert.equal(hariGeser(20, 18), 0);
  assert.equal(hariGeser(20, 20), 0);
  assert.equal(hariGeser(20, null), 0);
});
