import test from 'node:test';
import assert from 'node:assert/strict';
import { senin, catatAktif, catatJawab, catatKataSalah, catatBeres, gabungRekap, ringkasRekap, htmlRekap } from './rekap.mjs';
import { gabung, keBaris, dariBaris } from './sinkron.mjs';

const isi = (tgl, tipe, benar, total, awal = {}) => { let s = awal; for (let i = 0; i < total; i++) s = catatJawab(s, tgl, tipe, i < benar); return s; };

test('senin: awal minggu, juga di batas bulan dan tahun', () => {
  assert.deepEqual(['2026-12-21', '2026-12-24', '2026-12-27', '2026-12-28', '2027-01-01'].map(senin), ['2026-12-21', '2026-12-21', '2026-12-21', '2026-12-28', '2026-12-28']);
});
test('catatan per minggu dan ringkasannya: hari belajar, hari beres, akurasi, selisih, kata tersering, bagian terlemah', () => {
  let s = isi('2026-12-15', 'jp-id', 5, 10);
  s = isi('2026-12-21', 'jp-id', 9, 10, s); s = isi('2026-12-22', 'dengar', 4, 10, s);
  for (const k of ['睡眠', '睡眠', '立場']) s = catatKataSalah(s, '2026-12-22', k);
  s = catatBeres(s, '2026-12-22', [6]); s = catatAktif(s, '2026-12-24');
  const r = ringkasRekap(s, '2026-12-24');
  assert.deepEqual(r.hari, [true, true, false, true, false, false, false]); assert.equal(r.beres, 1); assert.equal(r.soal, 20); assert.equal(r.akurasi, 65); assert.equal(r.selisih, 15);
  assert.deepEqual(r.kata, [{ kata: '睡眠', n: 2 }, { kata: '立場', n: 1 }]); assert.equal(r.lemah.kunci, 'mendengar'); assert.ok(r.saran.teks); assert.ok(r.rajin);
  const l = ringkasRekap(s, '2026-12-24', 1); assert.equal(l.awal, '2026-12-14'); assert.equal(l.soal, 10); assert.equal(l.selisih, null); assert.equal(l.rajin, false);
  assert.equal(ringkasRekap(s, '2026-12-24', 3).ada, false); assert.equal(ringkasRekap(null, '2026-12-24').ada, false);
});
test('soal sedikit tidak dinilai lemah; semua di atas 90% tidak dibilang lemah', () => {
  assert.equal(ringkasRekap(isi('2026-12-24', 'dengar', 0, 9), '2026-12-24').lemah, null);
  assert.equal(ringkasRekap(isi('2026-12-24', 'dengar', 10, 10), '2026-12-24').lemah, null);
});
test('gabungRekap: angka terbesar menang, isi tidak sah dibuang, hanya 8 minggu, tidak berubah bila diulang', () => {
  const a = catatKataSalah(isi('2026-12-22', 'dengar', 3, 5), '2026-12-22', 'x'), b = isi('2026-12-23', 'dengar', 4, 4);
  const g = gabungRekap(a, b)['2026-12-21']; assert.deepEqual(g.a, ['2026-12-22', '2026-12-23']); assert.deepEqual(g.s.mendengar, { b: 4, t: 5 }); assert.deepEqual(g.w, { x: 1 });
  assert.deepEqual(gabungRekap({ buruk: 1, '2026-12-21': { a: 'x', b: ['1'], s: { kanji: 3 }, w: { y: '<b>' } } }, null), { '2026-12-21': { a: [], b: [], s: {}, w: {} } });
  let s = {}; for (let i = 0; i < 12; i++) s = catatAktif(s, new Date(Date.UTC(2026, 0, 5 + 7 * i)).toISOString().slice(0, 10)); assert.equal(Object.keys(s).length, 8);
  assert.deepEqual(gabungRekap(g, g), gabungRekap(gabungRekap(g, g), g));
});
test('sinkron: rekap ikut ke akun dan kembali, dan akun tanpa rekap tidak berubah', () => {
  const k = { mulai: null, hari: {}, salah: [], cek: [] }, s = isi('2026-12-24', 'dengar', 1, 2);
  const { hasil, perluDorong } = gabung({ ...k, rekap: s }, k); assert.ok(perluDorong); assert.deepEqual(hasil.rekap, gabungRekap(s, {}));
  assert.deepEqual(dariBaris(keBaris(hasil)).rekap, hasil.rekap); assert.equal(gabung(hasil, dariBaris(keBaris(hasil))).perluDorong, false); assert.equal('rekap' in gabung(k, k).hasil, false);
});
test('htmlRekap: kata dari data dijinakkan; minggu kosong punya pesan', () => {
  const h = htmlRekap(ringkasRekap(catatKataSalah({}, '2026-12-24', '<img>'), '2026-12-24'), 0, () => 'arti');
  assert.ok(!h.includes('<img>') && h.includes('21–27 Des') && h.includes('1×')); assert.match(htmlRekap(ringkasRekap({}, '2026-12-30'), 0), /Belum ada catatan/); assert.ok(htmlRekap(ringkasRekap({}, '2026-12-30'), 0).includes('28 Des – 3 Jan'));
});
test('rajin: hari sebelum pencatatan dimulai tidak dihitung bolos', () => {
  assert.equal(ringkasRekap(catatAktif({}, '2026-12-24'), '2026-12-24').rajin, true);
  assert.equal(ringkasRekap(catatAktif({}, '2026-12-21'), '2026-12-24').rajin, false);
});
