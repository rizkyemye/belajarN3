import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ringkas, bahanPenempatan } from './bangun-ringkas.mjs';

test('ringkas.json sinkron dengan data v2 (jalankan: node tools/bangun-ringkas.mjs)', () => {
  const ada = JSON.parse(fs.readFileSync(new URL('../aset/v2/ringkas.json', import.meta.url), 'utf8'));
  assert.deepEqual(ada, ringkas());
});
test('ringkas: jumlah hari per level sesuai rencana', () => {
  const r = ringkas();
  assert.deepEqual([r.N3.jumlahHari, r.N4.jumlahHari, r.N5.jumlahHari], [80, 33, 34]);
  assert.equal(r.N3.dokkai.length, 80);
});
test('penempatan.json sinkron dengan data dan kecil (jalankan: node tools/bangun-ringkas.mjs)', () => {
  const t = fs.readFileSync(new URL('../aset/v2/penempatan.json', import.meta.url), 'utf8'); assert.deepEqual(JSON.parse(t), JSON.parse(JSON.stringify(bahanPenempatan()))); assert.ok(t.length < 60000, String(t.length));
});
