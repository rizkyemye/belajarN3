import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));

test('rumus.json: setiap pola bunpou N5, N4, dan N3 punya rumus', () => {
  const rumus = baca('rumus.json');
  for (const lv of ['n3', 'n4', 'n5']) {
    const hilang = baca(`data-${lv}.json`).filter((k) => k.jenis === 'bunpou' && !rumus[k.front]).map((k) => k.front);
    assert.deepEqual(hilang, [], `${lv}: rumus belum ada untuk ${hilang.join(', ')}`);
  }
});
test('rumus.json: semua rumus berupa teks tidak kosong', () => {
  for (const [k, v] of Object.entries(baca('rumus.json'))) assert.ok(typeof v === 'string' && v.length > 3, k);
});
