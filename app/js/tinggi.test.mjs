import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const modul = { exports: null };
new Function('module', readFileSync(new URL('./tinggi.js', import.meta.url), 'utf8'))(modul);
const tinggi = (innerWidth, innerHeight, standalone = true, layar = [393, 852]) => modul.exports({ innerWidth, innerHeight, navigator: { standalone }, screen: { width: layar[0], height: layar[1] } });

test('tinggiLayar: iPhone terpasang yang kurang setinggi bilah jam memakai tinggi layar penuh', () => {
  assert.equal(tinggi(393, 793), 852);
  assert.equal(tinggi(375, 647, true, [375, 667]), 667);
  assert.equal(tinggi(393, 852), 852);           // innerHeight benar pun tetap diisi: dvh bisa salah sendiri
});
test('tinggiLayar: selain itu tidak diubah (Safari biasa, mendatar, jendela iPad)', () => {
  assert.equal(tinggi(393, 660, false), 0);
  assert.equal(tinggi(393, 660), 0);
  assert.equal(tinggi(852, 393), 0);
  assert.equal(tinggi(600, 980, true, [820, 1180]), 0);
});
