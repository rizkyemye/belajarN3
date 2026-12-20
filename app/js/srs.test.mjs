import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERVAL, catatSalah, catatBenar, jatuhTempo } from './srs.mjs';
import { bukaSalah } from './sesi.mjs';

test('catatSalah: kata mulai dari kotak 0 dan jatuh tempo besok', () => {
  assert.deepEqual(catatSalah({}, '猫', 100), { 猫: { kotak: 0, jatuh: 101 } });
});
test('catatBenar: naik kotak, jeda sesuai INTERVAL, lulus (dihapus) setelah kotak terakhir', () => {
  let s = catatSalah({}, '猫', 100);
  s = catatBenar(s, '猫', 101).state; assert.deepEqual(s['猫'], { kotak: 1, jatuh: 101 + INTERVAL[1] });
  let hasil;
  for (let k = 0; k < INTERVAL.length; k++) hasil = catatBenar(s, '猫', 200 + k), s = hasil.state;
  assert.equal(hasil.lulus, true); assert.equal(s['猫'].kotak, INTERVAL.length);   // tetap tercatat supaya sinkron antar perangkat tidak menghidupkannya lagi
});
test('catatBenar: kata tak dikenal dianggap lulus langsung (perilaku lama)', () => {
  assert.deepEqual(catatBenar({}, '犬', 5), { state: {}, lulus: true });
});
test('catatSalah lagi mengembalikan kata ke kotak 0', () => {
  const s = catatSalah({ 猫: { kotak: 3, jatuh: 500 } }, '猫', 200);
  assert.deepEqual(s['猫'], { kotak: 0, jatuh: 201 });
});
test('jatuhTempo: kata yang sudah lulus tidak ikut', () => {
  assert.deepEqual(jatuhTempo({ 猫: { kotak: INTERVAL.length, jatuh: 3 } }, ['猫', '犬'], 50), ['犬']);
});
test('jatuhTempo: hanya kata di daftar salah yang jatuh tempo atau belum terjadwal', () => {
  const s = { 猫: { kotak: 1, jatuh: 110 }, 犬: { kotak: 0, jatuh: 105 } };
  assert.deepEqual(jatuhTempo(s, ['猫', '犬', '鳥'], 105), ['犬', '鳥']);
  assert.deepEqual(jatuhTempo(s, ['猫'], 105), []);
});
test('bukaSalah dengan srs: benar belum menghapus sampai lulus; daftarTempo memakai jadwal', () => {
  let a = '[]', b = '{}', hari = 10;
  const s = bukaSalah({ baca: () => a, tulis: (v) => { a = v; } }, { baca: () => b, tulis: (v) => { b = v; }, hariIni: () => hari });
  s.tambah('猫');
  assert.deepEqual(s.daftarTempo(), []);          // jatuh tempo besok
  hari = 11; assert.deepEqual(s.daftarTempo(), ['猫']);
  s.benar('猫'); assert.deepEqual(s.daftar(), ['猫']); assert.deepEqual(s.daftarTempo(), []);
  for (let i = 0; i < 6; i++) { hari += 20; s.benar('猫'); }
  assert.deepEqual(s.daftar(), []);
  b = JSON.stringify({ ...JSON.parse(b) }); a = '["猫"]';   // daftar salah dihidupkan kembali oleh sinkron lama
  assert.deepEqual(s.daftar(), []);                          // tetapi kata lulus tetap tersaring
  s.tambah('猫'); assert.deepEqual(s.daftar(), ['猫']);        // salah lagi = mulai dari awal
});
test('bukaSalah tanpa srs: benar = hapus (perilaku lama)', () => {
  let a = '["猫"]';
  const s = bukaSalah({ baca: () => a, tulis: (v) => { a = v; } });
  s.benar('猫'); assert.deepEqual(s.daftar(), []); assert.deepEqual(s.daftarTempo(), []);
});
