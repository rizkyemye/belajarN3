import { test } from 'node:test';
import assert from 'node:assert/strict';
import { susunPekerjaan, gabungBahan } from './buat-suara.mjs';

const dlg = { N5: [{ id: 'n5-1', baris: [{ p: 'A', t: 'こんにちは' }, { p: 'B', t: 'はい' }], tanya: 'どうしますか。' }], N4: [{ id: 'n4-1', baris: [{ p: 'A', t: 'どうも' }], tanya: 'なに？' }] };

test('susunPekerjaan: satu file per baris + satu untuk pertanyaan, bisa disaring per level', () => {
  const semua = susunPekerjaan(dlg);
  assert.deepEqual(semua.map((k) => k.berkas), ['n5-1-1.mp3', 'n5-1-2.mp3', 'n5-1-tanya.mp3', 'n4-1-1.mp3', 'n4-1-tanya.mp3']);
  assert.deepEqual(susunPekerjaan(dlg, 'N4').map((k) => k.pembicara), ['A', 'Q']);
});

test('susunPekerjaan: tanggapan cepat ikut, satu file per kalimat', () => {
  assert.deepEqual(susunPekerjaan(dlg, 'N4', { N4: [{ id: 'cp-n4-1', u: 'どうぞ' }] }).map((k) => k.berkas), ['n4-1-1.mp3', 'n4-1-tanya.mp3', 'cp-n4-1-1.mp3']);
});

test('gabungBahan: bank umum + choukai harian, tanpa nama file ganda', () => {
  const g = gabungBahan({ N5: [{ id: 'a' }] }, { N5: [{ id: 'b' }] }, { dialog: { N5: [{ id: 'c' }] }, cepat: { N5: [{ id: 'd' }] } });
  assert.deepEqual(g.dialog.N5.map((x) => x.id), ['a', 'c']); assert.deepEqual(g.cepat.N5.map((x) => x.id), ['b', 'd']);
});
