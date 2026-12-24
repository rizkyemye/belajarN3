import test from 'node:test';
import assert from 'node:assert/strict';
import { kataSibuk, bolehSibuk, sisaSibuk, sibukHariIni } from './sibuk.mjs';
import { catatSibuk, catatAktif, gabungRekap, ringkasRekap } from './rekap.mjs';
import { runtun } from './peta.mjs';

const semua = Array.from({ length: 360 }, (_, i) => ({ front: 'k' + i })), data = { semua, hari: (h) => ({ kotoba: semua.slice((h - 1) * 30, h * 30) }) };
const progres = (p) => ({ selesaiLangkah: (h) => p[h] || [] }), penuh = ['sesi1', 'sesi2', 'sesi3'];
const no = (daftar) => daftar.map((k) => Number(k.front.slice(1)));

test('kataSibuk: 10 kata, yang jatuh tempo dulu, sisanya hanya dari sesi yang sudah dikerjakan sebelum hari ini', () => {
  const p = progres({ 1: ['sesi1'], 2: penuh, 3: penuh });
  const a = no(kataSibuk(data, 3, p, ['k5', 'bukan-kata'])); assert.equal(a.length, 10); assert.equal(a[0], 5); assert.equal(new Set(a).size, 10);
  for (let i = 0; i < 40; i++) assert.ok(no(kataSibuk(data, 3, p)).every((n) => n < 10 || (n >= 30 && n < 60)));
  assert.ok(no(kataSibuk(data, 12, progres(Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, penuh]))))).every((n) => n >= 120 && n < 330));
  assert.deepEqual(kataSibuk(data, 5, progres({})), []); assert.equal(kataSibuk(data, 5, p, semua.slice(0, 40).map((k) => k.front)).length, 10);
});
test('jatah 2 kali seminggu, sekali sehari, terisi lagi hari Senin', () => {
  const o = (rekap, tgl, x = {}) => bolehSibuk({ rekap, tgl, hari: 5, jumlahHari: 80, beres: false, adaKata: true, ...x });
  let r = {}; assert.ok(o(r, '2026-12-21')); r = catatSibuk(r, '2026-12-21');
  assert.ok(sibukHariIni(r, '2026-12-21') && !o(r, '2026-12-21')); assert.ok(o(r, '2026-12-22')); assert.equal(sisaSibuk(r, '2026-12-22'), 1);
  r = catatSibuk(r, '2026-12-23'); assert.ok(!o(r, '2026-12-24')); assert.ok(o(r, '2026-12-28'));
  for (const x of [{ hari: 1 }, { hari: 81 }, { beres: true }, { adaKata: false }]) assert.ok(!o({}, '2026-12-21', x), JSON.stringify(x));
});
test('rekap: mode sibuk tersinkron, dihitung hari belajar, dan catatan lama tanpa mode sibuk tidak berubah bentuk', () => {
  const g = gabungRekap(catatSibuk({}, '2026-12-21'), catatSibuk({}, '2026-12-22'))['2026-12-21']; assert.deepEqual(g.p, ['2026-12-21', '2026-12-22']);
  assert.equal(ringkasRekap(catatSibuk({}, '2026-12-22'), '2026-12-22').hari[1], true); assert.equal('p' in gabungRekap(catatAktif({}, '2026-12-22'), {})['2026-12-21'], false);
});
test('runtun aman: setelah jadwal mundur satu hari, hari ini = hari terakhir yang beres, besoknya tidak putus', () => {
  const selesai = [1, 2, 3, 4]; assert.equal(runtun(selesai, 5).sekarang, 4);
  assert.equal(runtun(selesai, 4).sekarang, 4); assert.equal(runtun(selesai, 5).sekarang, 4); assert.equal(runtun(selesai, 6).sekarang, 0);   // tanpa mode sibuk lusa sudah putus
});
