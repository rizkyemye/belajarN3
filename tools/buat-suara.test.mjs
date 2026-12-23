import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kataRekam, idKalimat } from '../app/js/dengar.mjs';
import { uraiKata } from '../app/js/soal.mjs';
import { susunPekerjaan, gabungBahan, kerjaKalimat } from './buat-suara.mjs';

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

test('kerjaKalimat: data nyata, cukup untuk tiap hari, id tidak bentrok antar kalimat', () => {
  const per = new Map();
  for (const lv of ['n5', 'n4', 'n3']) {
    const kotoba = JSON.parse(readFileSync(new URL(`../aset/v2/data-${lv}.json`, import.meta.url), 'utf8')).filter((k) => k.jenis === 'kotoba');
    const kerja = kerjaKalimat(kotoba), berkas = new Set(kerja.map((k) => k.berkas));
    for (const day of new Set(kotoba.map((k) => k.day))) assert.equal(kataRekam(kotoba.filter((k) => k.day === day)).filter((k) => berkas.has(idKalimat(uraiKata(k).contoh) + '-1.mp3')).length, 4, `${lv} hari ${day}`);
    for (const k of kerja) { assert.ok(!per.has(k.berkas) || per.get(k.berkas) === k.teks, k.berkas); per.set(k.berkas, k.teks); }
  }
});
