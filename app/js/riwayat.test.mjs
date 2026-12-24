import test from 'node:test';
import assert from 'node:assert/strict';
import { catatUjian, rapikanUjian, ringkasRiwayat, htmlRiwayat } from './riwayat.mjs';
import { nilaiUjian } from './ujian.mjs';
import { gabung } from './sinkron.mjs';

const u = (tgl, goi, dengar, lulus = true) => ({ tgl, lulus, b: { goi: [goi, 10], ...(dengar === null ? {} : { dengar: [dengar, 10] }) } });

test('catatUjian: menyimpan nilai per bagian; bagian kosong dilewati', () => {
  const n = nilaiUjian([{ id: 'goi', benar: 8, total: 10 }, { id: 'dokkai', benar: 0, total: 0 }]);
  assert.deepEqual(catatUjian(n, 5), { tgl: 5, lulus: n.lulus, b: { goi: [8, 10] } });
});
test('rapikanUjian: isi tidak sah dibuang', () => {
  assert.equal(rapikanUjian({ lulus: true }), null); assert.equal(rapikanUjian(null), null);
  assert.deepEqual(rapikanUjian({ tgl: 1, lulus: 1, b: { goi: [11, 10], dokkai: ['<b>', 3], x: [1, 2], bunpou: [1, 2] } }), { tgl: 1, lulus: true, b: { bunpou: [1, 2] } });
});
test('ringkasRiwayat: urut waktu, selisih dari ujian sebelumnya yang punya bagian itu, catatan lama dihitung terpisah', () => {
  const r = ringkasRiwayat([u(30, 9, 5), u(10, 6, 7), { tgl: 1, lulus: false }, u(20, 7, null)]);
  assert.deepEqual(r.ujian.map((x) => x.persen), [65, 70, 70]);
  assert.deepEqual(r.bagian.map((x) => [x.id, x.persen, x.selisih]), [['goi', 90, 20], ['dengar', 50, -20]]);
  assert.equal(r.tanpaNilai, 1);
  assert.equal(ringkasRiwayat(Array.from({ length: 14 }, (_, i) => u(i + 1, 5, 5))).ujian.length, 10);
});
test('htmlRiwayat: kosong, catatan lama saja, dan terisi', () => {
  assert.match(htmlRiwayat(ringkasRiwayat([])), /Belum ada/);
  assert.match(htmlRiwayat(ringkasRiwayat([{ tgl: 1, lulus: true }])), /yang lama belum tersimpan/);
  const h = htmlRiwayat(ringkasRiwayat([u(1, 5, 5, false), u(2, 8, 5)]));
  assert.equal(h.match(/rw-kolom/g).length, 2); assert.match(h, /▲ naik 30/); assert.match(h, /= tetap/);
});
test('sinkron: nilai per bagian ikut, dan tidak hilang oleh catatan tanpa nilai dari perangkat lama', () => {
  const k = { mulai: null, hari: {}, salah: [], cek: [] }, polos = { tgl: 1, lulus: true };
  assert.deepEqual(gabung({ ...k, ujian: [u(1, 8, 8)] }, { ...k, ujian: [polos] }).hasil.ujian, [u(1, 8, 8)]);
  assert.deepEqual(gabung({ ...k, ujian: [polos] }, { ...k, ujian: [u(1, 8, 8)] }).hasil.ujian, [u(1, 8, 8)]);
});
