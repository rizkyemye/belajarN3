import test from 'node:test';
import assert from 'node:assert/strict';
import { skorTulisan, LULUS_TULIS } from './tulis.mjs';

// garis lurus dari (20,20) ke (80,20), disampel tiap 2 satuan
const garis = Array.from({ length: 31 }, (_, i) => ({ x: 20 + i * 2, y: 20 }));
const panduan = { titik: garis, jumlahGoresan: 1 };

test('menjiplak tepat pada panduan: skor tinggi dan lulus', () => {
  const r = skorTulisan(panduan, [garis.map((p) => ({ ...p, y: p.y + 1 }))]);
  assert.ok(r.skor >= 90, String(r.skor));
  assert.equal(r.lulus, true);
});
test('menggambar jauh dari panduan: skor rendah dan tidak lulus', () => {
  const r = skorTulisan(panduan, [garis.map((p) => ({ ...p, y: p.y + 40 }))]);
  assert.ok(r.skor < 20, String(r.skor));
  assert.equal(r.lulus, false);
});
test('kosong: skor 0', () => {
  assert.equal(skorTulisan(panduan, []).skor, 0);
  assert.equal(skorTulisan(panduan, [[]]).lulus, false);
});
test('hanya separuh panduan tertutup: tidak lulus', () => {
  const r = skorTulisan(panduan, [garis.slice(0, 12)]);
  assert.equal(r.lulus, false);
});
test('jumlah goresan berbeda: tidak lulus walau bentuknya mengena', () => {
  const dua = [garis.slice(0, 15), garis.slice(15)];
  const r = skorTulisan(panduan, dua);
  assert.equal(r.goresanSama, false);
  assert.equal(r.lulus, false);
});
test('coretan liar di luar panduan menurunkan skor', () => {
  const rapi = skorTulisan(panduan, [garis]);
  const liar = [garis, Array.from({ length: 60 }, (_, i) => ({ x: 10 + i, y: 90 }))];
  assert.ok(skorTulisan({ ...panduan, jumlahGoresan: 2 }, liar).skor < rapi.skor);
});
test('ambang lulus bernilai wajar', () => { assert.ok(LULUS_TULIS >= 40 && LULUS_TULIS <= 80); });
