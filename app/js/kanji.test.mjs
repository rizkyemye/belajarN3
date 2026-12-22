import test from 'node:test';
import assert from 'node:assert/strict';
import { kanjiPerHari, rincianKanji, daftarTulis, paketBacaan, paketKanjiHari } from './kanji.mjs';

const harian = { N5: { hari: { 2: ['茶', '酒'], 1: ['川', '中'] } }, N4: { hari: {} } };

test('kanjiPerHari mengurutkan hari secara numerik', () => {
  assert.deepEqual(kanjiPerHari(harian, 'N5'), [{ hari: 1, huruf: ['川', '中'] }, { hari: 2, huruf: ['茶', '酒'] }]);
});
test('kanjiPerHari: tingkat tanpa data memberi daftar kosong', () => {
  assert.deepEqual(kanjiPerHari(harian, 'N4'), []);
  assert.deepEqual(kanjiPerHari(harian, 'N1'), []);
  assert.deepEqual(kanjiPerHari(null, 'N5'), []);
});
test('rincianKanji memakai contoh lalu melengkapi dari kanji.json', () => {
  const contoh = { 中: { on: 'チュウ', kun: 'なか・うち', artiKata: 'di dalam / tengah', kata: [{ w: '中学校', a: 'ちゅうがっこう - SMP' }] } };
  const kanji = { 中: { on: ['チュウ'], kun: ['なか'], arti: ['di dalam'], tiang: 4 } };
  const r = rincianKanji('中', contoh, kanji);
  assert.deepEqual(r, { k: '中', on: 'チュウ', kun: 'なか・うち', arti: 'di dalam / tengah', tiang: 4, kata: [{ w: '中学校', a: 'ちゅうがっこう - SMP' }] });
});
test('rincianKanji jatuh ke kanji.json bila contoh tak ada', () => {
  const r = rincianKanji('主', {}, { 主: { on: ['シュ', 'ス'], kun: ['ぬし'], arti: ['tuan', 'kepala'], tiang: 5, kata: [{ kata: '主張', arti: 'しゅちょう - Klaim' }] } });
  assert.equal(r.on, 'シュ・ス'); assert.equal(r.arti, 'tuan / kepala');
  assert.deepEqual(r.kata, [{ w: '主張', a: 'しゅちょう - Klaim' }]);
});
test('rincianKanji kanji tak dikenal -> null', () => { assert.equal(rincianKanji('龍', {}, {}), null); });
test('daftarTulis hanya memuat kanji yang punya data goresan', () => {
  const svg = { 中: { s: ['M0,0'] } };
  const info = (k) => ({ k, arti: 'a-' + k });
  const d = daftarTulis(['中', '龍'], svg, info);
  assert.equal(d.length, 1); assert.equal(d[0].k, '中'); assert.deepEqual(d[0].s, ['M0,0']); assert.match(d[0].r, /中/);
});

const BAC = {
  中: { k: '中', on: 'チュウ', kun: 'なか・うち', kata: [{ w: '中学校', a: 'ちゅうがっこう - SMP' }] },
  主: { k: '主', on: 'シュ・ス', kun: 'ぬし・おも', kata: [] },
  水: { k: '水', on: 'スイ', kun: 'みず', kata: [] },
  火: { k: '火', on: 'カ', kun: 'ひ', kata: [] },
  山: { k: '山', on: 'サン', kun: 'やま', kata: [] },
  円: { k: '円', on: 'エン', kun: '-', kata: [] },
};
const infoBac = (k) => BAC[k] || null;
const benih = (s = 5) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

test('paketBacaan: soal onyomi dan kunyomi, jawaban benar ada di pilihan, 4 pilihan unik', () => {
  const paket = paketBacaan(['中', '主', '水', '火', '山'], infoBac, ['中', '主', '水', '火', '山', '円'], 10, benih());
  assert.ok(paket.length >= 8);
  assert.ok(paket.some((s) => s.tipe === 'on') && paket.some((s) => s.tipe === 'kun'));
  for (const s of paket) {
    assert.equal(s.pilihan.length, 4); assert.equal(new Set(s.pilihan).size, 4);
    const i = BAC[s.tanya]; assert.equal(s.pilihan[s.benar], s.tipe === 'on' ? i.on : i.kun);
    assert.match(s.label, s.tipe === 'on' ? /On/ : /Kun/);
  }
});

test('paketBacaan: kanji tanpa kunyomi tidak ditanyai kunyomi; kanji tak dikenal dilewati', () => {
  const paket = paketBacaan(['円', '龍'], infoBac, Object.keys(BAC), 10, benih());
  assert.ok(paket.every((s) => s.tanya === '円' && s.tipe === 'on'));
});

test('paketBacaan: pengecoh kurang dari 3 -> soal itu dilewati, bukan soal rusak', () => {
  assert.deepEqual(paketBacaan(['中'], infoBac, ['中', '水'], 5, benih()), []);
});

test('paketKanjiHari: kanji hari itu; N5 menunda sampai mulaiHari; hari tanpa daftar -> []', () => {
  const kb = { harian: { N5: { hari: { 1: ['中', '主', '水', '火', '山'], 2: ['円'] } } }, contoh: Object.fromEntries(Object.values(BAC).map((v) => [v.k, { on: v.on, kun: v.kun, artiKata: '', kata: v.kata }])), kanji: {} };
  const p = paketKanjiHari(kb, 'N5', 8, 8, 10, benih());
  assert.ok(p.length >= 6 && p.every((s) => '中主水火山'.includes(s.tanya)));
  assert.deepEqual(paketKanjiHari(kb, 'N5', 7, 8), []);
  assert.deepEqual(paketKanjiHari(kb, 'N5', 30, 8), []);
  assert.deepEqual(paketKanjiHari(null, 'N5', 8, 8), []);
});

test('paketBacaan: tiap soal punya kunci jadwal ulang kj:huruf:tipe, dan soal yang jatuh tempo didahulukan', () => {
  const huruf = ['中', '主', '水', '火', '山'], kolam = [...huruf, '円'];
  const semua = paketBacaan(huruf, infoBac, kolam, 20, benih());
  assert.ok(semua.every((s) => s.kunci === `kj:${s.tanya}:${s.tipe}`));
  const paket = paketBacaan(huruf, infoBac, kolam, 2, benih(9), ['kj:山:kun', 'kj:火:on']);
  assert.deepEqual(paket.map((s) => s.kunci).sort(), ['kj:山:kun', 'kj:火:on']);
});
