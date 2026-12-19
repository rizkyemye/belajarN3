import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangun } from './bangun-dokkai.mjs';

for (const lv of ['n5', 'n4', 'n3']) {
  const berkas = new URL(`../aset/v2/dokkai-${lv}.json`, import.meta.url);
  test(`dokkai ${lv}: sumber lolos pemeriksaan dan berkas hasil sinkron dengan sumber`, { skip: !fs.existsSync(berkas) }, () => {
    const { hasil, masalah } = bangun(lv, { sebagian: true });
    assert.deepEqual(masalah, []);
    assert.deepEqual(JSON.parse(fs.readFileSync(berkas, 'utf8')), hasil, 'jalankan: node tools/bangun-dokkai.mjs ' + lv);
  });
}
test('dokkai n5: semua 34 hari ada', () => {
  assert.equal(bangun('n5').hilang.length, 0);
});
test('dokkai n4: semua 33 hari ada', () => {
  assert.equal(bangun('n4').hilang.length, 0);
});
test('dokkai n3: semua 80 hari ada', () => {
  assert.equal(bangun('n3').hilang.length, 0);
});
