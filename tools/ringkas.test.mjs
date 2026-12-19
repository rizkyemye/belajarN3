import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ringkas } from './bangun-ringkas.mjs';

test('ringkas.json sinkron dengan data v2 (jalankan: node tools/bangun-ringkas.mjs)', () => {
  const ada = JSON.parse(fs.readFileSync(new URL('../aset/v2/ringkas.json', import.meta.url), 'utf8'));
  assert.deepEqual(ada, ringkas());
});
test('ringkas: jumlah hari per level sesuai rencana', () => {
  const r = ringkas();
  assert.deepEqual([r.N3.jumlahHari, r.N4.jumlahHari, r.N5.jumlahHari], [80, 33, 34]);
  assert.equal(r.N3.dokkai.length, 80);
});
