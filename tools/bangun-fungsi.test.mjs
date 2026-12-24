import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bangunFungsi } from './bangun-fungsi.mjs';

test('bunpou-fungsi: semua pola punya tepat satu kelompok dan berkasnya terbaru (node tools/bangun-fungsi.mjs)', () => {
  const h = bangunFungsi(); assert.deepEqual(JSON.parse(readFileSync(new URL('../aset/v2/bunpou-fungsi.json', import.meta.url), 'utf8')), h);
  assert.equal(h.N3['〜せいで'], 'sebab'); assert.equal(h.N4['〜なら'], 'syarat'); assert.equal(h.N5['〜のに'], 'lawan');
});
