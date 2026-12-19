import test from 'node:test';
import assert from 'node:assert/strict';
import { soalDengar, paketDengar } from './dengar.mjs';

const kata = (i) => ({ front: '語' + i, jenis: 'kotoba', day: 1, kata_kanji: '語' + i, kata_kana: 'ご' + i, back: `ご${i} - arti${i}\n\n【Contoh Kalimat】\n文${i}です。\n(Kalimat ${i}.)` });
const kolam = Array.from({ length: 10 }, (_, i) => kata(i));

test('soalDengar: kalimat Jepang diucapkan, pilihan = terjemahan Indonesia, 4 unik', () => {
  const s = soalDengar(kolam[0], kolam, () => 0.2);
  assert.equal(s.tipe, 'dengar'); assert.equal(s.suara, '文0です。');
  assert.equal(s.pilihan[s.benar], 'Kalimat 0.'); assert.equal(new Set(s.pilihan).size, 4);
  assert.ok(!s.tanya.includes('文0'));       // teks Jepang tidak boleh bocor ke layar
});
test('soalDengar: kata tanpa contoh -> null; kolam kecil -> null', () => {
  assert.equal(soalDengar({ front: 'x', jenis: 'kotoba', back: 'arti saja' }, kolam), null);
  assert.equal(soalDengar(kolam[0], kolam.slice(0, 2)), null);
});
test('paketDengar: sebanyak diminta, tiap kata sekali', () => {
  const p = paketDengar(kolam, 5, kolam);
  assert.equal(p.length, 5); assert.equal(new Set(p.map((s) => s.kunci)).size, 5);
});

import { paketDialog } from './dengar.mjs';
const dlg = [1, 2, 3, 4].map((i) => ({ id: 'd' + i, baris: [{ p: 'A', t: `あ${i}` }, { p: 'B', t: `い${i}` }], tanya: `q${i}`, pilihan: ['benar', 'x', 'y', 'z'], benar: 0 }));
test('paketDialog: soal dialog dengan suara berupa baris, pilihan diacak, transkrip jadi pembahasan', () => {
  const p = paketDialog(dlg, 3, () => 0.7);
  assert.equal(p.length, 3);
  for (const s of p) {
    assert.equal(s.tipe, 'dengar'); assert.ok(Array.isArray(s.suara) && s.suara[0].p === 'A');
    assert.equal(s.pilihan[s.benar], 'benar'); assert.equal(s.pilihan.length, 4);
    assert.match(s.contoh, /あ\d/); assert.equal(s.kunci, '');
  }
});
test('paketDialog: data kosong atau jumlah 0 -> kosong', () => {
  assert.deepEqual(paketDialog(undefined, 3), []); assert.deepEqual(paketDialog(dlg, 0), []);
});
