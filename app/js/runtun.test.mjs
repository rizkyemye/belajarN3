import test from 'node:test';
import assert from 'node:assert/strict';
import { runtun } from './peta.mjs';

test('runtun: hari-hari berurutan sampai hari ini', () => { assert.deepEqual(runtun([1, 2, 3, 4], 4), { sekarang: 4, terbaik: 4 }); });
test('runtun: hari ini belum beres tidak memutus selama kemarin beres', () => { assert.equal(runtun([1, 2, 3], 4).sekarang, 3); });
test('runtun: kemarin terlewat = runtun sekarang 0, rekor tetap', () => { assert.deepEqual(runtun([1, 2, 3, 4], 6), { sekarang: 0, terbaik: 4 }); });
test('runtun: rekor diambil dari deretan terpanjang', () => { assert.deepEqual(runtun([1, 2, 3, 5, 6], 6), { sekarang: 2, terbaik: 3 }); });
test('runtun: kosong dan urutan tak terurut', () => {
  assert.deepEqual(runtun([], 5), { sekarang: 0, terbaik: 0 });
  assert.deepEqual(runtun([3, 1, 2], 3), { sekarang: 3, terbaik: 3 });
});
