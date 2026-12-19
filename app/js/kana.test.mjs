import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { soalKana, paketKana, tipeKana, terbuka, selesaiPelajaran } from './kana.mjs';

const { pelajaran } = JSON.parse(fs.readFileSync(new URL('../../aset/v2/kana-n5.json', import.meta.url), 'utf8'));
const acakTetap = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

test('kursus: 10 pelajaran, hiragana 3 hari lalu dakuten, katakana 3 hari lalu dakuten dan lanjutan', () => {
  assert.equal(pelajaran.length, 10);
  assert.deepEqual(pelajaran.map((p) => p.skrip), ['hira', 'hira', 'hira', 'hira', 'hira', 'kata', 'kata', 'kata', 'kata', 'kata']);
  const hira = pelajaran.slice(0, 3).flatMap((p) => p.item.map((i) => i.k));
  assert.equal(hira.length, 46);
  assert.equal(new Set(hira).size, 46);
  const kata = pelajaran.slice(5, 8).flatMap((p) => p.item.map((i) => i.k));
  assert.equal(kata.length, 46);
  assert.equal(pelajaran[3].item.length, 25);                    // が ざ だ ば ぱ
  assert.ok(pelajaran[3].item.some((i) => i.k === 'ぱ'));
  assert.ok(pelajaran[9].item.some((i) => i.k === 'ファ') && pelajaran[9].item.some((i) => i.k === 'ティ'));
});

test('soal kana: 4 pilihan berbeda, jawaban benar sesuai, untuk semua pelajaran dan banyak undian', () => {
  for (const p of pelajaran) for (let seed = 1; seed <= 30; seed++) {
    for (const s of paketKana(p, 12, acakTetap(seed))) {
      assert.equal(s.pilihan.length, 4, `${p.id} ${s.tanya}`);
      assert.equal(new Set(s.pilihan).size, 4, `${p.id} pilihan kembar: ${s.pilihan}`);
      assert.ok(s.benar >= 0 && s.benar <= 3);
      assert.ok(s.tanya && s.label && s.tipe);
    }
  }
});

test('soal kana: kana -> romaji menjawab benar, dan pilihan salah tidak memakai romaji yang sama (じ/ぢ)', () => {
  const p = pelajaran[3];
  const item = p.item.find((i) => i.k === 'ぢ');
  const s = soalKana(p, item, 'k-r', acakTetap(3));
  assert.equal(s.pilihan[s.benar], 'ji');
  assert.equal(s.pilihan.filter((x) => x === 'ji').length, 1);
});

test('soal romaji -> kana tidak dibuat untuk huruf yang romajinya kembar di pelajaran itu', () => {
  const p = pelajaran[3];
  assert.ok(!tipeKana(p, p.item.find((i) => i.k === 'ぢ')).includes('r-k'));
  assert.ok(tipeKana(p, p.item.find((i) => i.k === 'が')).includes('r-k'));
});

test('soal kata: arti dan bacaan hanya untuk huruf yang punya contoh', () => {
  const p = pelajaran[0];
  const a = p.item.find((i) => i.k === 'あ');
  assert.ok(tipeKana(p, a).includes('w-a') && tipeKana(p, a).includes('w-r'));
  const s = soalKana(p, a, 'w-a', acakTetap(9));
  assert.equal(s.pilihan[s.benar], 'pagi');
});

test('terbuka: pelajaran 1 selalu terbuka, berikutnya setelah sebelumnya selesai', () => {
  assert.equal(terbuka(1, []), true);
  assert.equal(terbuka(2, []), false);
  assert.equal(terbuka(2, [1]), true);
  assert.equal(terbuka(4, [1, 2]), false);
});

test('selesaiPelajaran: selesai bila langkah kuis ada', () => {
  assert.equal(selesaiPelajaran(['kartu']), false);
  assert.equal(selesaiPelajaran(['kartu', 'kuis']), true);
});
