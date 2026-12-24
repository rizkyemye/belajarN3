import test from 'node:test';
import assert from 'node:assert/strict';
import { UJIAN, renderStrategi } from './strategi.mjs';
import { NAMA } from './statistik.mjs';

test('angka resmi JLPT: batas lulus, nilai minimal, dan menit tiap sesi', () => {
  assert.deepEqual(Object.entries(UJIAN).map(([lv, u]) => [lv, u.lulus, ...u.waktu]), [['N5', 80, 20, 40, 30], ['N4', 90, 25, 55, 35], ['N3', 95, 30, 70, 40]]);
  for (const u of Object.values(UJIAN)) { assert.equal(u.minimum.reduce((s, m) => s + m[2], 0), 180); assert.equal(u.bagi.reduce((s, x) => s + x, 0), u.waktu[1]); }
});
test('renderStrategi: tiap tingkat, dan setiap kemampuan terlemah punya tautan latihan', () => {
  for (const level of ['N5', 'N4', 'N3']) for (const lemah of [null, ...Object.keys(NAMA)]) {
    const el = {}; renderStrategi(el, { level, lemah });
    assert.ok(el.innerHTML.includes(`Lulus ${UJIAN[level].lulus}`) && !/undefined|NaN/.test(el.innerHTML)); assert.equal(el.innerHTML.includes('st-fokus'), !!lemah, `${level} ${lemah}`);
  }
});
