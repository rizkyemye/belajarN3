import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bacaContoh } from './pasang-contoh.mjs';
import { uraiKata } from '../app/js/soal.mjs';

const baca = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), c = bacaContoh();
test('contoh ulang: terpasang di data, katanya ditandai sendiri dengan bacaan yang diajarkan, tanpa kanji yang belum diberi bacaan', () => {
  const data = Object.fromEntries(['N5', 'N4', 'N3'].map((l) => [l, new Map(baca(`aset/v2/data-${l.toLowerCase()}.json`).filter((k) => k.jenis === 'kotoba').map((k) => [k.front, k]))]));
  assert.equal(new Set(c.map((x) => x.level + x.kata)).size, c.length);
  for (const x of c) {
    const k = data[x.level].get(x.kata), u = uraiKata(k);
    assert.deepEqual([u.contoh, u.contohArti, u.arti, k.furi], [x.contoh, x.terjemah, x.arti, x.furi], x.kata);
    const baca1 = new RegExp(`(?<![\\u3400-\\u9fff])${x.kata}\\[([^\\]]+)\\]`).exec(x.tanda); assert.ok(baca1, `${x.kata}: harus berdiri sendiri di contohnya`);
    if (!['軒', '或'].includes(x.kata)) assert.equal(baca1[1], u.kana, x.kata);          // 三軒 = さんげん, 或る = あ.る
    assert.ok(!/[\u3400-\u9fff]/.test(x.bacaan), x.contoh);
  }
});
