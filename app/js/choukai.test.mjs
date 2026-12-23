import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paketChoukai } from './choukai.mjs';
import { langkahWajib } from './progres.mjs';

const benih = (s = 5) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const dialog = ['d1', 'd2'].map((id) => ({ id, baris: [{ p: 'A', t: id + 'です。' }], tanya: 'どれ？' + id, pilihan: ['い', 'ろ', 'は', 'に'], benar: 0 }));
const cepat = [1, 2, 3].map((n) => ({ id: 'cp-' + n, u: '問' + n, b: '良', s: ['悪', '否'] }));
const kata = Array.from({ length: 6 }, (_, i) => ({ front: 'k' + i, back: `x - y${i}\n\n【Contoh Kalimat】\n文${i}。\n(Arti ${i}.)`, jenis: 'kotoba' }));
const dokkai = (n) => ({ hari: n, judul: 'J' + n, teks: `一つ目の文${n}。二つ目の文。`, soal: [{ tanya: 'なに' + n, pilihan: ['a', 'b', 'c', 'd'], benar: 1, jelas: 'karena' }] });
const susun = (hari, x = {}) => paketChoukai({ hari, dialog, cepat, dokkai, kotoba: kata, kolam: kata, ...x }, benih());

test('langkahWajib: choukai setelah dokkai, sebelum kuis', () => {
  assert.deepEqual(langkahWajib(1, { adaBunpou: true, adaDokkai: true, adaBunpouSoal: true, adaChoukai: true }).slice(-3), ['dokkai', 'choukai', 'kuis']);
});
test('paketChoukai: 3 soal (percakapan, tanggapan cepat, kalimat dari kata hari itu), semuanya soal dengar', () => {
  const p = susun(1);
  assert.deepEqual(p.map((s) => s.label), ['Dengarkan percakapan', 'Tanggapan cepat', 'Dengarkan, lalu pilih artinya']);
  assert.ok(p.every((s) => s.tipe === 'dengar' && s.suara && s.pilihan[s.benar] !== undefined));
  assert.equal(p[0].suaraId, 'd1'); assert.equal(p[1].suaraId, 'cp-1');
});
test('paketChoukai: bahan maju tiap hari dan tetap untuk hari yang sama', () => {
  assert.equal(susun(2)[0].suaraId, 'd2'); assert.equal(susun(2)[1].suaraId, 'cp-2'); assert.equal(susun(4)[1].suaraId, 'cp-1');
});
test('paketChoukai: percakapan habis -> bacaan lama didengarkan, per kalimat, jawaban benar ikut teracak', () => {
  const s = susun(3)[0];
  assert.equal(s.label, 'Dengarkan cerita'); assert.match(s.tanya, /なに1/);
  assert.deepEqual(s.suara.map((b) => b.t), ['一つ目の文1。', '二つ目の文。']);
  assert.equal(s.pilihan[s.benar], 'b');
});
test('paketChoukai: bahan gagal dimuat -> tetap ada soal kalimat; tanpa bahan sama sekali -> []', () => {
  assert.equal(susun(1, { dialog: null, cepat: null, dokkai: () => null }).length, 1);
  assert.deepEqual(paketChoukai({ hari: 1 }, benih()), []);
});
test('bank nyata: 40 tanggapan cepat per tingkat, id unik, 3 balasan berbeda, tanpa kalimat ganda', () => {
  const j = baca('tanggap-cepat.json');
  for (const lv of ['N5', 'N4', 'N3']) {
    assert.equal(j[lv].length, 40, lv);
    assert.equal(new Set(j[lv].map((x) => x.id)).size, 40); assert.equal(new Set(j[lv].map((x) => x.u)).size, 40);
    for (const x of j[lv]) assert.equal(new Set([x.b, ...x.s]).size, 3, x.u);
  }
});
test('bank nyata: tiap hari tiap tingkat menghasilkan 3 soal', () => {
  const d = baca('dengar-dialog.json'), c = baca('tanggap-cepat.json');
  for (const lv of ['N5', 'N4', 'N3']) {
    const dok = new Map(baca(`dokkai-${lv.toLowerCase()}.json`).map((e) => [e.hari, e]));
    const semua = baca(`data-${lv.toLowerCase()}.json`).filter((k) => k.jenis !== 'bunpou');
    const maks = Math.max(...semua.filter((k) => k.jenis === 'kotoba').map((k) => k.day));
    for (let h = 1; h <= maks; h++) assert.equal(paketChoukai({ hari: h, dialog: d[lv], cepat: c[lv], dokkai: (n) => dok.get(n) || null, kotoba: semua.filter((k) => k.day === h), kolam: semua }, benih(h)).length, 3, `${lv} hari ${h}`);
  }
});
