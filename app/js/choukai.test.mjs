import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paketChoukai } from './choukai.mjs';
import { langkahWajib } from './progres.mjs';
import { soalJenis, jenisUjian } from './choukai-jenis.mjs';
import { ulangChoukai } from './paham-ulang.mjs';

const benih = (s = 5) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8'));
const dialog = ['d1', 'd2'].map((id) => ({ id, baris: [{ p: 'A', t: id + 'です。' }], tanya: 'どれ？' + id, pilihan: ['い', 'ろ', 'は', 'に'], benar: 0 }));
const cepat = [1, 2, 3].map((n) => ({ id: 'cp-' + n, u: '問' + n, b: '良', s: ['悪', '否'] }));
const kata = Array.from({ length: 6 }, (_, i) => ({ front: 'k' + i, back: `x - y${i}\n\n【Contoh Kalimat】\n文${i}。\n(Arti ${i}.)`, jenis: 'kotoba' }));
const harian = { dialog: [{ id: 'hd-1', baris: [{ p: 'A', t: 'k0です。' }], tanya: 'どれ？', pilihan: ['い', 'ろ', 'は', 'に'], benar: 0, kata: ['k0', 'k1'] }], cepat: [{ id: 'hc-1', u: 'k2？', b: '良', s: ['悪', '否'], kata: ['k2', 'tidak-ada'] }] };
const susun = (hari, x = {}) => paketChoukai({ hari, harian, dialog, cepat, kotoba: kata, kolam: kata, ...x }, benih());

test('langkahWajib: choukai setelah dokkai, sebelum kuis', () => {
  assert.deepEqual(langkahWajib(1, { adaBunpou: true, adaDokkai: true, adaBunpouSoal: true, adaChoukai: true }).slice(-3), ['dokkai', 'choukai', 'kuis']);
});
test('paketChoukai: 3 soal (percakapan, tanggapan cepat, kalimat dari kata hari itu), semuanya soal dengar', () => {
  const p = susun(1);
  assert.deepEqual(p.map((s) => s.label), ['Dengarkan percakapan', 'Tanggapan cepat', 'Dengarkan, lalu pilih artinya']);
  assert.ok(p.every((s) => s.tipe === 'dengar' && s.suara && s.pilihan[s.benar] !== undefined));
  assert.equal(p[0].suaraId, 'hd-1'); assert.equal(p[1].suaraId, 'hc-1');
});
test('paketChoukai: soal membawa arti kata hari itu; kata yang tidak dikenal dilewati', () => {
  const p = susun(1);
  assert.equal(p[0].kataHari, 'k0 = x - y0 · k1 = x - y1'); assert.equal(p[1].kataHari, 'k2 = x - y2');
});
test('paketChoukai: bahan harian tidak ada -> bank umum bergiliran, tetap untuk hari yang sama', () => {
  assert.equal(susun(2)[0].suaraId, 'd2'); assert.equal(susun(2)[1].suaraId, 'cp-2');
  assert.equal(susun(4, { harian: null })[1].suaraId, 'cp-1'); assert.equal(susun(4)[0].suaraId, 'd2');
});
test('paketChoukai: semua bank gagal dimuat -> tetap ada soal kalimat; tanpa bahan sama sekali -> []', () => {
  assert.equal(susun(1, { harian: null, dialog: null, cepat: null }).length, 1);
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
test('bank nyata: tiap hari tiap tingkat 3 soal, percakapan dan tanggapan cepat memakai kata hari itu', () => {
  const j = baca('choukai-harian.json'), id = new Set();
  for (const lv of ['N5', 'N4', 'N3']) {
    const semua = baca(`data-${lv.toLowerCase()}.json`).filter((k) => k.jenis !== 'bunpou');
    const maks = Math.max(...semua.filter((k) => k.jenis === 'kotoba').map((k) => k.day));
    assert.equal(j.dialog[lv].length, maks); assert.equal(j.cepat[lv].length, maks);
    for (let h = 1; h <= maks; h++) {
      const d = j.dialog[lv][h - 1], c = j.cepat[lv][h - 1], kotoba = semua.filter((k) => k.day === h), nama = new Set(kotoba.map((k) => k.front)), di = `${lv} hari ${h}`;
      assert.ok(d.kata.length >= 2 && c.kata.length >= 1, di);
      for (const k of [...d.kata, ...c.kata]) assert.ok(nama.has(k), `${di}: ${k}`);
      assert.equal(new Set(d.pilihan).size, 4, di); assert.equal(new Set([c.b, ...c.s]).size, 3, di);
      for (const x of [d, c]) { assert.ok(!id.has(x.id)); id.add(x.id); }
      const p = paketChoukai({ hari: h, harian: { dialog: j.dialog[lv], cepat: j.cepat[lv] }, kotoba, kolam: semua }, benih(h));
      assert.equal(p.length, 3, di); assert.ok(p[0].kataHari && p[1].kataHari, di);
    }
  }
});

test('soalJenis: pilihan diacak, urutan suara mengikuti, jawaban tetap cocok', () => {
  const j = baca('choukai-jenis.json');
  for (const lv of ['N5', 'N4', 'N3']) for (const [h, e] of Object.entries(j[lv])) for (const b of [1, 2]) {
    const s = soalJenis(e, benih(Number(h) * b)), n = e.j === 'g' ? 4 : 3, akhir = s.berkas.slice(-2 * n);
    assert.equal(s.pilihan.length, n); assert.equal(new Set(s.pilihan).size, n, e.id); assert.equal(s.pilihan[s.benar], e.p[0].t);
    s.pilihan.forEach((t, i) => { assert.equal(akhir[2 * i], `no-${i + 1}.mp3`); assert.equal(e.p[Number(/-p(\d)/.exec(akhir[2 * i + 1])[1]) - 1].t, t); });
    assert.equal(s.suara.length + n, s.berkas.length); assert.ok(s.sembunyi && !s.pilihan.some((t) => s.tanya.includes(t)));
  }
});
test('bank nyata: N5 dan N4 situasi di hari genap; N3 tiap hari (genap situasi, ganjil inti)', () => {
  const j = baca('choukai-jenis.json'), hari = (lv, x) => Object.entries(j[lv]).filter(([, e]) => e.j === x).map(([h]) => Number(h));
  assert.deepEqual(hari('N5', 'h'), Array.from({ length: 17 }, (_, i) => 2 * i + 2)); assert.deepEqual(hari('N4', 'h'), Array.from({ length: 16 }, (_, i) => 2 * i + 2));
  assert.deepEqual(hari('N3', 'h'), Array.from({ length: 40 }, (_, i) => 2 * i + 2)); assert.deepEqual(hari('N3', 'g'), Array.from({ length: 40 }, (_, i) => 2 * i + 1));
  assert.equal(hari('N5', 'g').length + hari('N4', 'g').length, 0);
});
test('choukai harian, ulang, dan ujian memakai jenis baru; tanpa datanya tetap ada kalimat', () => {
  const jenis = baca('choukai-jenis.json').N3, dengan = (hari) => paketChoukai({ hari, harian: { ...harian, jenis }, dialog, cepat, kotoba: kata, kolam: kata }, benih());
  assert.deepEqual([1, 2].map((h) => dengan(h)[2].label), ['Tangkap intinya', 'Situasi dan ucapan']); assert.equal(dengan(2)[2].kunci, 'ck:2:k'); assert.equal(dengan(2).length, 3);
  assert.equal(susun(1)[2].label, 'Dengarkan, lalu pilih artinya');
  assert.deepEqual(ulangChoukai({ harian: { ...harian, jenis }, tempo: ['ck:3:k', 'ck:4:k'], hari: 9 }).map((s) => [s.kunci, s.label]), [['ck:3:k', 'Ulang Hari 3 · inti'], ['ck:4:k', 'Ulang Hari 4 · situasi']]);
  const u = jenisUjian(jenis, 6, 3, (h) => 'ck:' + h, benih()); assert.equal(u.length, 3); assert.ok(u.every((s) => Number(s.kunci.slice(3)) < 6)); assert.deepEqual(jenisUjian(null, 6, 3, String), []);
});
