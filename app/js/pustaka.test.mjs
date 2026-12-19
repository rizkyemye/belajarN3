import test from 'node:test';
import assert from 'node:assert/strict';
import { bahanCari } from './pustaka.mjs';

test('bahanCari menggabung bagian terisi dan huruf kecil', () => {
  assert.equal(bahanCari('食べる', 'たべる', 'Makan'), '食べる たべる makan');
});
test('bahanCari melewati bagian kosong', () => {
  assert.equal(bahanCari('A', '', null, 'B'), 'a b');
});
