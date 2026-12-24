import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kataRekam, idKalimat, pecahKalimat } from '../app/js/dengar.mjs';
import { uraiKata } from '../app/js/soal.mjs';
import { susunPekerjaan, gabungBahan, kerjaKalimat, kerjaTeks, kerjaJenis, pilihSuara } from './buat-suara.mjs';
import { bangun, bangunJenis, NAMA } from './bangun-choukai.mjs';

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

test('pilihSuara: suara menurut jenis dan nama; nama sama = suara sama; tanpa ID -> null', () => {
  const s = { W: ['w1', 'w2', 'w3'], L: ['l1', 'l2'], A: 'a', B: 'b', Q: 'q' };
  assert.deepEqual(['A', 'B', 'Q'].map((p) => pilihSuara(p, s)), ['a', 'b', 'q']);
  assert.equal(pilihSuara('W:佐藤', s), pilihSuara('W:佐藤', s));
  assert.equal(new Set(NAMA.W.map((n) => pilihSuara('W:' + n, s))).size, 3);
  assert.equal(new Set(NAMA.L.map((n) => pilihSuara('L:' + n, s))).size, 2);
  assert.ok(s.W.includes(pilihSuara('W:お客さん', s)));
  assert.equal(pilihSuara('L:店員', { W: ['w1'], L: [] }), null);
});

test('percakapan panjang: sesuai sumbernya, satu per hari, 4 pilihan, kosakata hari itu, nama yang ditanyakan terdengar', () => {
  const baca = (f) => JSON.parse(readFileSync(new URL('../aset/v2/' + f, import.meta.url), 'utf8')), j = baca('choukai-panjang.json'), { hasil, catatan } = bangun();
  assert.deepEqual(j, hasil, 'jalankan node tools/bangun-choukai.mjs'); assert.deepEqual(catatan, []);
  for (const lv of ['N5', 'N4', 'N3']) {
    const kotoba = baca(`data-${lv.toLowerCase()}.json`).filter((k) => k.jenis === 'kotoba');
    assert.deepEqual(j[lv].map((d) => d.id), Array.from({ length: Math.max(...kotoba.map((k) => k.day)) }, (_, i) => `hp-${lv.toLowerCase()}-${i + 1}`));
    j[lv].forEach((d, i) => {
      assert.ok(d.baris.length >= 5, d.id); assert.equal(new Set(d.pilihan).size, 4, d.id); assert.equal(new Set(d.baris.map((b) => b.p)).size, 2, d.id);
      assert.ok(d.baris.every((b) => 'WL'.includes(b.s) && b.a && !/[{}]/.test(b.t + b.a)), d.id);
      assert.ok(d.kata.length >= 2 && d.kata.every((k) => kotoba.some((x) => x.day === i + 1 && x.front === k)), d.id);
    });
  }
  const kerja = susunPekerjaan(gabungBahan(baca('dengar-dialog.json'), baca('tanggap-cepat.json'), baca('choukai-harian.json'), j).dialog);
  assert.equal(new Set(kerja.map((k) => k.berkas)).size, kerja.length);
});

test('rekaman: semua baris dan pertanyaan percakapan panjang sudah ada di indeks', () => {
  const baca = (f) => JSON.parse(readFileSync(new URL('../aset/' + f, import.meta.url), 'utf8')), ada = new Set(baca('suara/indeks.json'));
  assert.deepEqual(susunPekerjaan(baca('v2/choukai-panjang.json')).map((k) => k.berkas).filter((f) => !ada.has(f)), []);
});

test('rekaman: semua kosakata, contoh kalimat, soal bunpou, dokkai, dan kata Kana sudah ada; id tidak bentrok', () => {
  const baca = (f) => JSON.parse(readFileSync(new URL('../aset/' + f, import.meta.url), 'utf8')), ada = new Set(baca('suara/indeks.json')), isi = new Map(), soal = baca('v2/bunpou-soal.json'), kurang = [];
  for (const lv of ['N5', 'N4', 'N3']) {
    const l = lv.toLowerCase();
    for (const k of kerjaTeks({ data: baca(`v2/data-${l}.json`), bunpouSoal: soal[lv], dokkai: baca(`v2/dokkai-${l}.json`), kana: lv === 'N5' ? baca('v2/kana-n5.json') : null })) {
      assert.ok(!isi.has(k.berkas) || isi.get(k.berkas) === k.teks, k.teks); isi.set(k.berkas, k.teks);
      if (k.berkas.startsWith('kt-')) assert.match(k.teks, /^[ぁ-んァ-ヶー]+$/);
      if (!ada.has(k.berkas)) kurang.push(k.teks);
    }
  }
  assert.ok(isi.size > 9000); assert.deepEqual(kurang, []);
});

test('pecahKalimat: dipotong di titik, tidak di dalam kutipan, tanpa huruf yang hilang', () => {
  assert.deepEqual(pecahKalimat('兄は「行く。どうぞ」と言った。はい！\n次。'), ['兄は「行く。どうぞ」と言った。', 'はい！', '次。']);
});

test('soal situasi dan inti: sesuai sumbernya dan semua rekamannya ada', () => {
  const baca = (f) => JSON.parse(readFileSync(new URL('../aset/' + f, import.meta.url), 'utf8')), j = baca('v2/choukai-jenis.json'), { hasil, catatan } = bangunJenis(), ada = new Set(baca('suara/indeks.json'));
  assert.deepEqual(j, hasil, 'jalankan node tools/bangun-choukai.mjs'); assert.deepEqual(catatan, []);
  assert.deepEqual(Object.values(j).flatMap(kerjaJenis).map((k) => k.berkas).filter((f) => !ada.has(f)), []);
});
