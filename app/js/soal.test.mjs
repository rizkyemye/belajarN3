import test from 'node:test';
import assert from 'node:assert/strict';
import { uraiKata, tipeTersedia, buatSoal, buatPaket, hariMulaiKanji, TIPE } from './soal.mjs';

const acakBenih = (s = 7) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const k = (front, back, extra = {}) => ({ front, back: back + '\n\n【Contoh Kalimat】\n例文です。\n(Ini contoh.)', jenis: 'kotoba', day: 1, ...extra });

const DAFTAR = [
  k('立場', 'たちば - Posisi', { kata_kana: 'たちば', kata_kanji: '立場' }),
  k('睡眠', 'tidur', { kata_kana: 'すいみん', kata_kanji: '睡眠' }),
  k('就く', 'menempati'),
  k('なかなか', 'cukup; dengan mudah'),
  k('ガソリン', 'bensin', { kata_kana: 'ガソリン' }),
  k('約束', 'janji', { kata_kana: 'やくそく', kata_kanji: '約束' }),
  k('学校', 'がっこう - Sekolah'),
  k('勉強', 'べんきょう - Belajar'),
  k('電車', 'densha: kereta', { kata_kana: 'でんしゃ' }),
  k('果物', 'buah', { kata_kana: 'くだもの' }),
  k('机', 'meja', { kata_kana: 'つくえ' }),
  k('猫', 'kucing', { kata_kana: 'ねこ' }),
];

test('uraiKata: "kana - arti" dipecah', () => {
  const u = uraiKata(DAFTAR[0]);
  assert.deepEqual([u.kanji, u.kana, u.arti], ['立場', 'たちば', 'Posisi']);
  assert.equal(u.contoh, '例文です。');
  assert.equal(u.contohArti, 'Ini contoh.');
});
test('uraiKata: hanya arti, kana dari kata_kana', () => {
  const u = uraiKata(DAFTAR[1]);
  assert.deepEqual([u.kanji, u.kana, u.arti], ['睡眠', 'すいみん', 'tidur']);
});
test('uraiKata: kanji tanpa data kana -> kana null', () => {
  const u = uraiKata(DAFTAR[2]);
  assert.deepEqual([u.kanji, u.kana], ['就く', null]);
});
test('uraiKata: kata kana-saja -> kanji null, kana = kata itu', () => {
  const u = uraiKata(DAFTAR[3]);
  assert.deepEqual([u.kanji, u.kana, u.arti], [null, 'なかなか', 'cukup; dengan mudah']);
});

test('tipeTersedia: kana-saja hanya jp-id dan id-jp', () => {
  assert.deepEqual(tipeTersedia(DAFTAR[3]).sort(), ['id-jp', 'jp-id']);
});
test('tipeTersedia: kanji tanpa kana tidak dapat kanji-kana maupun id-jp', () => {
  const t = tipeTersedia(DAFTAR[2]);
  assert.ok(!t.includes('kanji-kana') && !t.includes('id-jp'));
  assert.ok(t.includes('arti-kanji') && t.includes('kanji-arti') && t.includes('jp-id'));
});
test('tipeTersedia: kata lengkap dapat kelima jenis', () => {
  assert.deepEqual(tipeTersedia(DAFTAR[0]).sort(), [...TIPE].sort());
});

for (const tipe of TIPE) {
  test(`buatSoal ${tipe}: 4 pilihan unik, jawaban benar valid, pengecoh tidak sama artinya`, () => {
    const kata = DAFTAR[0];
    const s = buatSoal(kata, tipe, DAFTAR, acakBenih(3));
    assert.equal(s.tipe, tipe);
    assert.equal(s.pilihan.length, 4);
    assert.equal(new Set(s.pilihan).size, 4);
    assert.ok(s.benar >= 0 && s.benar < 4);
    assert.ok(s.pilihan.every((p) => typeof p === 'string' && p.length > 0));
    assert.ok(s.tanya.length > 0);
    assert.equal(s.kunci, '立場');
    const benarTeks = s.pilihan[s.benar];
    const harap = { 'jp-id': 'Posisi', 'id-jp': 'たちば', 'kanji-kana': 'たちば', 'arti-kanji': '立場', 'kanji-arti': 'Posisi' }[tipe];
    assert.equal(benarTeks, harap);
  });
}
test('buatSoal: kolam terlalu sedikit -> null, bukan soal rusak', () => {
  assert.equal(buatSoal(DAFTAR[0], 'jp-id', DAFTAR.slice(0, 2), acakBenih()), null);
});
test('buatSoal: tipe yang tak tersedia untuk kata -> null', () => {
  assert.equal(buatSoal(DAFTAR[3], 'kanji-kana', DAFTAR, acakBenih()), null);
});

test('buatPaket: jumlah tepat, tiap soal valid, memakai beberapa jenis', () => {
  const paket = buatPaket(DAFTAR, 12, DAFTAR, acakBenih(11));
  assert.equal(paket.length, 12);
  assert.ok(paket.every((s) => s.pilihan.length === 4 && s.benar >= 0));
  assert.ok(new Set(paket.map((s) => s.tipe)).size >= 4);
});
test('buatPaket: tidak mengulang kata selama kata cukup', () => {
  const paket = buatPaket(DAFTAR, 12, DAFTAR, acakBenih(5));
  assert.equal(new Set(paket.map((s) => s.kunci)).size, 12);
});
test('buatPaket: kata yang sering salah lebih sering terpilih', () => {
  let n = 0;
  for (let s = 1; s <= 200; s++) {
    const paket = buatPaket(DAFTAR, 4, DAFTAR, acakBenih(s), ['猫']);
    if (paket.some((x) => x.kunci === '猫')) n++;
  }
  assert.ok(n > 200 * (4 / 12) + 15, `猫 muncul ${n}/200`);
});
test('buatPaket: jumlah lebih besar dari kata -> kata diulang, soal tetap valid', () => {
  const paket = buatPaket(DAFTAR.slice(0, 5), 8, DAFTAR, acakBenih(2));
  assert.equal(paket.length, 8);
});
test('buatPaket: kata semuanya mustahil dibuat soal -> berhenti, bukan menggantung', () => {
  assert.deepEqual(buatPaket([k('x', '')], 5, DAFTAR, acakBenih()), []);
});

test('buatPaket tanpaKanji: tidak ada soal tipe kanji, kata berkanji tetap dipertanyakan lewat kana', () => {
  const paket = buatPaket(DAFTAR.slice(0, 8), 40, DAFTAR, acakBenih(3), [], { tanpaKanji: true });
  assert.ok(paket.length >= 8);
  for (const s of paket) assert.ok(['jp-id', 'id-jp'].includes(s.tipe), s.tipe);
  assert.ok(paket.every((s) => !/[\u4e00-\u9fff]/.test(s.tanya) || s.tipe === 'jp-id'));
});

test('buatPaket tanpa opsi: tipe kanji tetap muncul (perilaku lama)', () => {
  const paket = buatPaket(DAFTAR.slice(0, 8), 40, DAFTAR, acakBenih(3));
  assert.ok(paket.some((s) => s.tipe.includes('kanji')));
});

test('hariMulaiKanji: N5 baru membuka soal kanji setelah kana (hari 8), tingkat lain dari awal', () => {
  assert.equal(hariMulaiKanji('N5'), 8);
  assert.equal(hariMulaiKanji('N4'), 1);
  assert.equal(hariMulaiKanji('N3'), 1);
});
