import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bahanKerja, bahanAwal, KATA_AWAL, rubyKata, artiPendek } from './bahan-kerja.mjs';
import { idKata, bacaanKata } from './dengar.mjs';
const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8')), kartu = baca('data-n3.json'), bank = baca('bunpou-soal.json').N3;
test('bahanKerja: hanya yang sudah dipelajari, kata jatuh tempo dan lupa paling depan, hari terakhir berikutnya', () => {
  const penuh = ['sesi1', 'sesi2', 'sesi3', 'bunpou'], h1 = kartu.filter((k) => k.jenis === 'kotoba' && k.day === 1).map((k) => k.front), h9 = kartu.find((k) => k.jenis === 'kotoba' && k.day === 9).front;
  const b = bahanKerja({ kartu, bank, langkah: { 1: penuh, 2: penuh, 3: ['sesi1'] }, tempo: [h1[4], h9, 'bp:x'], lupa: [h1[7]] }), hari = (f) => kartu.find((k) => k.front === f).day;
  assert.equal(b.hari, 3); assert.deepEqual(b.kata.slice(0, 2).map((x) => x.kunci).sort(), [h1[4], h1[7]].sort()); assert.ok(!b.kata.some((x) => x.kunci === h9)); assert.equal(b.kata.filter((x) => hari(x.kunci) === 3).length >= 9, true); assert.equal(new Set(b.kata.map((x) => x.arti)).size, b.kata.length); assert.ok(b.bunpou.length === 3 && b.bunpou.every((x) => bank.lengkapi.find((y) => y.k === x.k).d === 2));
  assert.deepEqual(bahanKerja({ kartu, bank }), { kata: [], bunpou: [], hari: 0 });
});
test('rubyKata: okurigana tidak ikut diberi furigana', () => { assert.equal(rubyKata('食べる', 'たべる'), '<ruby>食<rt>た</rt></ruby>べる'); assert.equal(rubyKata('お茶', 'おちゃ'), 'お<ruby>茶<rt>ちゃ</rt></ruby>'); assert.equal(rubyKata('ノート', 'ノート'), 'ノート'); assert.equal(rubyKata('日本', 'にほん'), '<ruby>日本<rt>にほん</rt></ruby>'); });
test('rubyKata dan artiPendek: huruf dan bacaan utuh untuk semua kosakata', () => { for (const lv of ['n5', 'n4', 'n3']) for (const k of baca(`data-${lv}.json`).filter((x) => x.jenis === 'kotoba')) { const r = rubyKata(k.front, k.kata_kana); assert.equal(r.replace(/<rt>.*?<\/rt>|<[^>]+>/g, ''), k.front); assert.ok(artiPendek(k.back.split('\n')[0]).length > 0); } assert.equal(artiPendek('sekitar; kira-kira (waktu)'), 'sekitar'); });

test('bahanAwal: kata dasar N5 untuk yang belum belajar, semua ada di data dan punya rekaman, kata yang tadi salah paling depan', () => {
  const n5 = baca('data-n5.json'), indeks = new Set(JSON.parse(readFileSync(new URL('../../aset/suara/indeks.json', import.meta.url), 'utf8'))), b = bahanAwal({ kartu: n5, lupa: ['猫', '合格'], maks: 200 });
  assert.equal(b.kata.length, KATA_AWAL.length); assert.ok(KATA_AWAL.length >= 60 && new Set(KATA_AWAL).size === KATA_AWAL.length); assert.equal(new Set(b.kata.map((x) => x.arti)).size, KATA_AWAL.length);
  for (const x of b.kata) assert.ok(indeks.has(`${idKata(bacaanKata(x.kana))}-1.mp3`), x.jp);
  assert.equal(b.kata[0].kunci, '猫'); assert.equal(b.awal, true); assert.deepEqual(b.bunpou, []); assert.equal(bahanAwal({ kartu: n5 }).kata.length, 26);
});
