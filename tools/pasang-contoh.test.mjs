import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bacaContoh, bacaArti } from './pasang-contoh.mjs';
import { uraiKata } from '../app/js/soal.mjs';

const baca = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), c = bacaContoh();
test('contoh ulang: terpasang di data, katanya ditandai sendiri dengan bacaan yang diajarkan, tanpa kanji yang belum diberi bacaan', () => {
  const data = Object.fromEntries(['N5', 'N4', 'N3'].map((l) => [l, new Map(baca(`aset/v2/data-${l.toLowerCase()}.json`).filter((k) => k.jenis === 'kotoba').map((k) => [k.front, k]))]));
  assert.equal(new Set(c.map((x) => x.level + x.kata)).size, c.length);
  for (const x of c) {
    const k = data[x.level].get(x.kata), u = uraiKata(k);
    assert.deepEqual([u.contoh, u.contohArti, u.arti, k.furi], [x.contoh, x.terjemah, x.arti, x.furi], x.kata);
    if (/^[\u3400-\u9fff]+$/.test(x.kata)) {
      const baca1 = new RegExp(`(?<![\\u3400-\\u9fff])${x.kata}\\[([^\\]]+)\\]`).exec(x.tanda); assert.ok(baca1, `${x.kata}: harus berdiri sendiri di contohnya`);
      if (!['軒', '或'].includes(x.kata)) assert.equal(baca1[1], u.kana, x.kata);          // 三軒 = さんげん, 或る = あ.る
    } else {                                                                              // boleh berubah bentuk di ujung: 達する -> 達した
      const pangkal = (t) => (/[ぁ-ん]$/.test(t) && t.length > 1 ? t.slice(0, t.endsWith('する') ? -2 : -1) : t);
      assert.ok(x.contoh.includes(pangkal(x.kata)), `${x.kata}: tidak ada di contohnya`); assert.ok(x.bacaan.includes(pangkal(u.kana)), `${x.kata}: bacaan ${u.kana}`);
    }
    assert.ok(!/[\u3400-\u9fff]/.test(x.bacaan), x.contoh);
  }
});

test('arti ulang: terpasang di data; bacaan yang dibetulkan juga ada di furigana contohnya', () => {
  const a = bacaArti(), kata = new Set(c.map((x) => x.level + x.kata)); assert.ok(a.length > 150);
  for (const x of a) {
    assert.ok(!kata.has(x.level + x.kata), `${x.kata} dobel dengan contoh-ulang.tsv`);
    const k = baca(`aset/v2/data-${x.level.toLowerCase()}.json`).find((y) => y.jenis === 'kotoba' && y.front === x.kata), u = uraiKata(k);
    assert.equal(u.arti, x.arti); if (x.terjemah) assert.equal(u.contohArti, x.terjemah);
    if (x.kana) { assert.equal(u.kana, x.kana); assert.ok(k.furi.includes(x.kana) || u.contoh === '' || !k.furi.includes(x.kata), x.kata); }
  }
});
test('semua kosakata: arti tanpa ulangan, terjemahan contoh bukan tulisan Jepang, kata katakana tidak menumpang di kata lain', () => {
  for (const lv of ['n5', 'n4', 'n3']) for (const k of baca(`aset/v2/data-${lv}.json`).filter((x) => x.jenis === 'kotoba')) {
    const u = uraiKata(k), a = u.arti.split(/[;/]/).map((x) => x.trim().toLowerCase());
    assert.equal(new Set(a).size, a.length, `${lv} ${k.front}: ${u.arti}`); assert.ok(!/[ぁ-んァ-ヶ\u3400-\u9fff]/.test(u.contohArti), `${lv} ${k.front}: ${u.contohArti}`);
    if (/^[ァ-ヶー]+$/.test(k.front) && u.contoh && k.front !== 'カー') assert.ok(new RegExp(`(?<![ァ-ヶー])${k.front}(?![ァ-ヶー])`).test(u.contoh), `${lv} ${k.front}: ${u.contoh}`);
  }
});

test('semua kosakata: bacaan kartu sama dengan furigana di contohnya', () => {
  const beda = [], KECUALI = ['軒', '或', '勝ち', '集る'];   // 三軒 = げん; sisanya cara menulis okurigana
  for (const lv of ['n5', 'n4', 'n3']) for (const k of baca(`aset/v2/data-${lv}.json`).filter((x) => x.jenis === 'kotoba' && x.furi && /[\u3400-\u9fff]/.test(x.front) && !KECUALI.includes(x.front))) {
    const u = uraiKata(k), ruas = [...k.furi.matchAll(/<ruby>(.*?)<rt>(.*?)<\/rt><\/ruby>|([^<])/g)].map((m) => (m[1] ? [m[1], m[2]] : [m[3], m[3]])), okuri = /[ぁ-ん]$/.test(k.front) ? -1 : undefined;
    const kata = k.front.slice(0, okuri), kana = String(u.kana || '').slice(0, okuri), ada = [];
    ruas.forEach((_, i) => { let t = '', y = ''; for (let j = i; j < ruas.length && t.length < kata.length; j++) { t += ruas[j][0]; y += ruas[j][1]; } if (t === kata) ada.push(y); });
    if (ada.length && !ada.includes(kana)) beda.push(`${lv} ${k.front} ${u.kana} / ${ada}`);
  }
  assert.deepEqual(beda, []);
});
