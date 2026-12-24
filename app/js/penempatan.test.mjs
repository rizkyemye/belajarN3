import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KATA_INTI, paketPenempatan, jalannyaTes, LULUS } from './penempatan.mjs';
import { uraiKata } from './soal.mjs';

const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const bank = baca('penempatan.json'), kartu = { N5: bank.N5.kartu, N4: bank.N4.kartu };          // berkas yang benar-benar dipakai
const jalan = (jawaban) => { const t = jalannyaTes({ N5: Array(8).fill('n5'), N4: Array(8).fill('n4') }); let i = 0; while (t.kini()) t.jawab(jawaban(i++, t.kini())); return t.hasil(); };

test('kata inti: semuanya ada di data, punya kanji dan kana, dan artinya berbeda', () => {
  for (const lv of ['N5', 'N4']) {
    const u = KATA_INTI[lv].map((f) => uraiKata(kartu[lv].find((k) => k.jenis !== 'bunpou' && uraiKata(k).front === f) || {}));
    assert.ok(u.length >= 20 && u.every((x) => x.kanji && x.kana && x.arti), lv); assert.equal(new Set(u.map((x) => x.arti)).size, u.length);
  }
});
test('paketPenempatan: 8 soal (5 kata lima jenis + 3 bunpou), pilihan berbeda, tanpa soal kembar', () => {
  for (const lv of ['N5', 'N4']) for (let i = 0; i < 100; i++) {
    const p = paketPenempatan(lv, kartu[lv], bank[lv]);
    assert.equal(p.length, 8); assert.equal(new Set(p.slice(0, 5).map((s) => s.tipe)).size, 5); assert.ok(p.slice(5).every((s) => s.tipe === 'lengkapi'));
    assert.equal(new Set(p.map((s) => s.kunci)).size, 8); assert.ok(p.every((s) => new Set(s.pilihan).size === 4 && s.benar >= 0));
  }
});
test('jalannyaTes: saran tingkat, dan berhenti begitu hasilnya pasti', () => {
  assert.deepEqual(jalan(() => false), { level: 'N5', total: 3 });
  assert.deepEqual(jalan((i, s) => s === 'n5'), { level: 'N4', total: LULUS + 3 });
  assert.deepEqual(jalan(() => true), { level: 'N3', total: LULUS * 2 });
  assert.equal(jalan((i) => i !== 0 && i !== 3).level, 'N3'); assert.equal(jalan((i) => i > 2).level, 'N5');
});
