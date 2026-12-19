import test from 'node:test';
import assert from 'node:assert/strict';
import { batangKata, kataMuncul, periksaEntri, kembangkan } from './dokkai-lib.mjs';

test('batangKata: kanji murni utuh, kata kerja dipotong okurigana, kana panjang dipotong satu', () => {
  assert.equal(batangKata('有名'), '有名');
  assert.equal(batangKata('食べる'), '食');
  assert.equal(batangKata('遅れる'), '遅');
  assert.equal(batangKata('おいしい'), 'おいし');
  assert.equal(batangKata('ここ'), 'ここ');
  assert.equal(batangKata('はをみがく'), 'はをみが');
});
test('kataMuncul: cocok pada bentuk berubah, tidak cocok pada kata lain', () => {
  assert.equal(kataMuncul('食べる', '私は毎朝パンを食べます。'), true);
  assert.equal(kataMuncul('有名', 'この店は有名です。'), true);
  assert.equal(kataMuncul('飛行機', 'バスに乗ります。'), false);
});

const KATA = ['有名', '約束', '飛行機', '準備', '行く', '父'].map((front) => ({ front, jenis: 'kotoba', day: 1, back: 'x' }));
const bagus = () => ({
  hari: 1, judul: 'テスト', teks: '父は有名な人です。飛行機に乗る約束をしました。準備をして行きます。明日が楽しみです。みんなで空港へ行きます。',
  arti: 'Ayah orang terkenal.', kata: ['有名', '約束', '飛行機', '準備', '行く'],
  soal: [{ tanya: 'Siapa yang terkenal?', pilihan: ['Ayah', 'Ibu', 'Kakak', 'Adik'], benar: 0, jelas: 'Teks: 父は有名.' }, { tanya: 'Mau naik apa?', pilihan: ['Pesawat', 'Bus', 'Kereta', 'Kapal'], benar: 0, jelas: '飛行機' }],
});
const syarat = { minKata: 5, panjang: [30, 300], minSoal: 2 };

test('periksaEntri: entri baik -> tanpa masalah', () => {
  assert.deepEqual(periksaEntri(bagus(), KATA, syarat), []);
});
test('periksaEntri: kata yang tidak ada di hari itu, tidak muncul di teks, atau kurang dari minimum', () => {
  const e = bagus(); e.kata = ['有名', '約束', 'ほげ'];
  const m = periksaEntri(e, KATA, syarat).join('|');
  assert.match(m, /ほげ.*bukan kata hari/);
  assert.match(m, /minimal 5 kata/);
  const f = bagus(); f.kata = ['有名', '約束', '飛行機', '準備', '父']; f.teks = f.teks.replace('父', 'お父');
  assert.deepEqual(periksaEntri(f, KATA, syarat), []);
  const g = bagus(); g.teks = '有名な人です。約束をしました。準備をしました。行きます。天気がいいです。楽しい旅行になります。'; 
  assert.match(periksaEntri(g, KATA, syarat).join('|'), /飛行機.*tidak muncul/);
});
test('periksaEntri: soal rusak (pilihan kembar, benar di luar rentang, kurang soal, tanpa penjelasan)', () => {
  const e = bagus(); e.soal[0].pilihan = ['A', 'A', 'B', 'C']; e.soal[1].benar = 4; delete e.soal[1].jelas;
  const m = periksaEntri(e, KATA, syarat).join('|');
  assert.match(m, /soal 1.*kembar/); assert.match(m, /soal 2.*benar/); assert.match(m, /soal 2.*penjelasan/);
  const f = bagus(); f.soal = f.soal.slice(0, 1);
  assert.match(periksaEntri(f, KATA, syarat).join('|'), /minimal 2 soal/);
});
test('periksaEntri: teks terlalu pendek atau panjang, judul/arti kosong', () => {
  const e = bagus(); e.teks = '父です。'; e.arti = ''; e.judul = '';
  const m = periksaEntri(e, KATA, syarat).join('|');
  assert.match(m, /teks terlalu pendek/); assert.match(m, /arti kosong/); assert.match(m, /judul kosong/);
});
test('kembangkan: kunci singkat t/p/b/j menjadi nama lengkap', () => {
  const k = kembangkan({ hari: 1, judul: 'a', teks: 'b', arti: 'c', kata: ['x'], soal: [{ t: 'q', p: ['1', '2', '3', '4'], b: 2, j: 'z' }] });
  assert.deepEqual(k.soal[0], { tanya: 'q', pilihan: ['1', '2', '3', '4'], benar: 2, jelas: 'z' });
});
