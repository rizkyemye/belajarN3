import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bangunKana } from './bangun-kana.mjs';

test('kana-n5.json sinkron dengan pembangun (jalankan: node tools/bangun-kana.mjs)', () => {
  const ada = JSON.parse(fs.readFileSync(new URL('../aset/v2/kana-n5.json', import.meta.url), 'utf8'));
  assert.deepEqual(ada, bangunKana());
});
test('kana: setiap huruf punya romaji, dan contoh kata lengkap (kata, baca, arti) bila ada', () => {
  for (const p of bangunKana().pelajaran) for (const i of p.item) {
    assert.ok(i.k && i.r, `${p.id}: huruf/romaji kosong`);
    if (i.w) assert.ok(i.wr && i.wa, `${p.id} ${i.k}: contoh tidak lengkap`);
  }
});
test('kana: pelajaran hiragana 1-4 tidak memakai contoh dengan huruf kecil yang belum diajarkan', () => {
  for (const p of bangunKana().pelajaran.slice(0, 4)) for (const i of p.item) assert.ok(!i.w || !/[ゃゅょっー]/.test(i.w), `${p.id} ${i.k} ${i.w}`);
});
