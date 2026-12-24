import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { petaFurigana, htmlFurigana, htmlNaskah } from './furigana.mjs';
import { paketDialog } from './dengar.mjs';
import { paketCepat } from './ujian.mjs';
import { uraiKata } from './soal.mjs';

const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const KANJI = /[\u3400-\u9fff]/;

test('petaFurigana/htmlFurigana: kanji diberi ruby, kana tetap, teks asing tampil polos dan aman', () => {
  const p = petaFurigana(['雨[あめ]が降[ふ]る。'], [{ furi: '<ruby>本<rt>ほん</rt></ruby>です。' }]);
  assert.equal(htmlFurigana('雨が降る。', p), '<ruby>雨<rt>あめ</rt></ruby>が<ruby>降<rt>ふ</rt></ruby>る。');
  assert.equal(htmlFurigana('本です。\n<b>', p), '<ruby>本<rt>ほん</rt></ruby>です。<br>&lt;b&gt;');
  assert.equal(htmlFurigana('雨', null), '雨');
});
test('naskah: percakapan dan tanggapan cepat membawa terjemahan tiap baris', () => {
  const [d] = paketDialog([{ id: 'x', baris: [{ p: 'A', t: 'はい', a: 'ya' }], tanya: 'q', pilihan: ['1', '2', '3', '4'], benar: 0 }], 1);
  assert.match(htmlNaskah(d.naskah, null), /<b>A<\/b><span lang="ja">はい<\/span><small>ya<\/small>/);
  const [c] = paketCepat([{ id: 'y', u: 'どう', b: 'いい', s: ['a', 'b'], ua: 'gimana', ba: 'baik' }], 1);
  assert.deepEqual(c.naskah.map((b) => b.a), ['gimana', 'baik']);
});
test('bank nyata: semua teks dokkai dan choukai yang ber-kanji punya furigana', () => {
  for (const l of ['n5', 'n4', 'n3']) {
    const L = l.toUpperCase(), peta = petaFurigana(baca(`furigana-${l}.json`), baca(`data-${l}.json`)), kurang = new Set();
    const cek = (t) => { for (const b of t.split('\n')) if (KANJI.test(b) && !peta.has(b)) kurang.add(b); };
    for (const e of baca(`dokkai-${l}.json`)) { cek(e.judul); cek(e.teks); for (const s of e.soal) [s.tanya, s.jelas, ...s.pilihan].forEach(cek); }
    const h = baca('choukai-harian.json');
    for (const d of [...h.dialog[L], ...baca('choukai-panjang.json')[L], ...baca('dengar-dialog.json')[L]]) [...d.baris.map((b) => b.t), d.tanya, ...d.pilihan].forEach(cek);
    for (const x of Object.values(baca('choukai-jenis.json')[L])) [...(x.baris || []).map((b) => b.t), x.t, x.tanya, ...x.p.map((p) => p.t)].filter(Boolean).forEach(cek);
    for (const c of [...h.cepat[L], ...baca('tanggap-cepat.json')[L]]) [c.u, c.b, ...c.s].forEach(cek);
    assert.deepEqual([...kurang], [], l + ': jalankan tools/bangun-furigana.py');
    for (const k of baca(`data-${l}.json`).filter((x) => x.jenis === 'kotoba')) assert.ok(!KANJI.test(uraiKata(k).contoh) || peta.has(uraiKata(k).contoh), k.front);
  }
});
test('bank nyata: tiap baris percakapan dan tanggapan punya terjemahan; bacaan kosakata hanya kana', () => {
  const h = baca('choukai-harian.json');
  for (const d of [...Object.values(h.dialog).flat(), ...Object.values(baca('choukai-panjang.json')).flat(), ...Object.values(baca('dengar-dialog.json')).flat()]) for (const b of d.baris) assert.ok(b.a, d.id);
  for (const c of [...Object.values(h.cepat).flat(), ...Object.values(baca('tanggap-cepat.json')).flat()]) assert.ok(c.ua && c.ba, c.id);
  for (const l of ['n5', 'n4', 'n3']) for (const k of baca(`data-${l}.json`)) if (k.kata_kana) assert.match(k.kata_kana, /^[ぁ-んァ-ヶー・、／/()〜～\s]+$/, `${l} ${k.front}`);
});
