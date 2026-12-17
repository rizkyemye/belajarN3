import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AMBANG, normalisasi, kemiripan, batangKata, cocokKalimat, terbaik, pecahKartu, entriCocok, kartuBicara } from './bicara.mjs';

const muat = nama => JSON.parse(readFileSync(new URL('./' + nama, import.meta.url), 'utf8'));
const data = muat('data.json');
const kartu = (front, day) => data.find(k => k.front === front && k.jenis === 'kotoba' && (day == null || k.day === day));
// entri nyata dari data.json lewat pecahKartu/entriCocok (bentuk yang sama dengan yang dipakai halaman)
const entri = (front, day) => entriCocok(pecahKartu(kartu(front, day)));
const sodan = entri('相談');
const okoru = entri('怒る');
const sabishii = entri('寂しい');

test('normalisasi menyamakan katakana, huruf lebar, tanda baca', () => {
  assert.equal(normalisasi('ソウダン'), 'そうだん');
  assert.equal(normalisasi('ＡＢＣ １２３'), 'abc123');
  assert.equal(normalisasi('上司に 相談する。'), '上司に相談する');
  assert.equal(normalisasi('「はい」、！？・'), 'はい');
  assert.equal(normalisasi('コーヒー'), 'こーひー');
});

test('normalisasi tahan non-string', () => {
  for (const v of [null, undefined, 5, {}, []]) assert.equal(normalisasi(v), '');
});

test('kemiripan identik = 1, kosong = 0, beda total rendah', () => {
  assert.equal(kemiripan('上司に相談する。', '上司に相談する'), 1);
  assert.equal(kemiripan('', ''), 0);
  assert.equal(kemiripan('あ', ''), 0);
  assert.ok(kemiripan('上司に相談する', 'ねこがすき') < 0.3);
});

test('batangKata 怒る/おこる = 怒/おこ', () => {
  assert.deepEqual(batangKata(okoru.kanji, okoru.yomi), { kanji: '怒', yomi: 'おこ' });
});
test('batangKata 寂しい/さびしい = 寂/さび', () => {
  assert.deepEqual(batangKata(sabishii.kanji, sabishii.yomi), { kanji: '寂', yomi: 'さび' });
});
test('batangKata 相談/そうだん tetap utuh', () => {
  assert.deepEqual(batangKata('相談', 'そうだん'), { kanji: '相談', yomi: 'そうだん' });
});
test('batangKata kata hiragana murni tetap utuh', () => {
  assert.deepEqual(batangKata('ちょうど', 'ちょうど'), { kanji: 'ちょうど', yomi: 'ちょうど' });
});
test('batangKata tanpa ekor sama memakai kata utuh', () => {
  assert.deepEqual(batangKata('行く', 'ゆく'), { kanji: '行', yomi: 'ゆ' });
  assert.deepEqual(batangKata('大人', 'おとな'), { kanji: '大人', yomi: 'おとな' });
});

test('cocokKalimat lolos untuk kalimat persis', () => {
  const r = cocokKalimat(sodan.jp, sodan);
  assert.equal(r.lolos, true);
  assert.equal(r.skor, 1);
  assert.equal(r.kataAda, true);
});
test('lolos tanpa tanda baca dan dengan hiragana', () => {
  const r = cocokKalimat(sodan.furi.replace('。', ''), sodan);
  assert.equal(r.kataAda, true);
  assert.ok(r.skor >= AMBANG, String(r.skor));
  assert.equal(r.lolos, true);
});
test('AMBANG bawaan 0.6', () => {
  assert.equal(AMBANG, 0.6);
});
test('kata ada tapi kalimat terlalu beda ditolak di ambang bawaan, lolos bila ambang diturunkan', () => {
  // kalimat nyata 相談 dengan bagian akhir diganti jauh: kata ada, skor di antara 0.5 dan ambang
  const u = '上司に相談したくないけれどやっぱりしなければならない';
  const r = cocokKalimat(u, sodan);
  assert.equal(r.kataAda, true);
  assert.ok(r.skor < AMBANG, String(r.skor));
  assert.equal(r.lolos, false);
  assert.equal(cocokKalimat(u, sodan, 0).lolos, true);
});
test('kata sifat-i berubah bentuk', () => {
  assert.equal(cocokKalimat('私は寂しかった', sabishii).kataAda, true);
});
test('gagal untuk kalimat tidak terkait', () => {
  assert.equal(cocokKalimat('今日は天気がいいです', sodan).lolos, false);
});
test('gagal bila kata target tidak ada meski kalimat mirip', () => {
  const u = sodan.jp.replace('相談', '連絡');
  const r = cocokKalimat(u, sodan);
  assert.ok(r.skor >= AMBANG, String(r.skor));
  assert.equal(r.kataAda, false);
  assert.equal(r.lolos, false);
});

test('terbaik memilih kandidat yang lolos dari tiga alternatif', () => {
  const lolos = sodan.furi;
  const r = terbaik([sodan.jp.replace('相談', '連絡'), lolos, '今日は天気'], sodan);
  assert.equal(r.ucapan, lolos);
  assert.equal(r.lolos, true);
});
test('terbaik tanpa yang lolos memilih skor tertinggi', () => {
  const mirip = sodan.jp.replace('相談', '連絡');
  const r = terbaik(['今日は天気', mirip], sodan);
  assert.equal(r.lolos, false);
  assert.equal(r.ucapan, mirip);
});
test('terbaik daftar kosong', () => {
  assert.deepEqual(terbaik([], sodan), { ucapan: '', lolos: false, skor: 0, kataAda: false });
});

test('batang bacaan 1 kana: kalimat dengan kanji target dibuang tidak dianggap memuat kata', () => {
  const kata = ['泣く', '煮る', '干す', '濃い', '溶ける', '濡れる', '向く', '割る', '去る', '吐く'];
  for (const k of kata) {
    const e = entri(k);
    const batang = batangKata(e.kanji, e.yomi).kanji;
    const tanpa = e.jp.split(batang).join('');
    assert.notEqual(tanpa, e.jp, k);
    assert.equal(cocokKalimat(tanpa, e).kataAda, false, `${k}: ${tanpa}`);
    assert.equal(cocokKalimat(e.jp, e).kataAda, true, k);
  }
});
test('来る (batang 来/く) tanpa 来 ditolak, dengan 来 diterima', () => {
  const e = { kanji: '来る', yomi: 'くる', jp: '友達が来ます。', furi: 'ともだちがきます。' };
  assert.equal(cocokKalimat('友達がます', e).kataAda, false);
  assert.equal(cocokKalimat('友達が来た', e).kataAda, true);
  // shortcut (diketahui): bacaan 来る berubah tak beraturan (き/こ), transkrip kana semua ditolak.
});

// ---- pecahKartu / entriCocok ----

test('pecahKartu kartu nyata hari 1 (目的)', () => {
  const p = pecahKartu(kartu('目的', 1));
  assert.equal(p.kata, '目的');
  assert.equal(p.kanji, '目的');
  assert.equal(p.yomi, 'もくてき');
  assert.equal(p.arti, 'Tujuan');
  assert.equal(p.jp, '日本に行く目的は勉強です。');
  assert.equal(p.id, 'Tujuan pergi ke Jepang adalah untuk belajar.');
  assert.equal(p.bacaan, 'にほんにいくもくてきはべんきょうです。');
  assert.equal(p.day, 1);
  assert.ok(p.furiHtml.startsWith('<ruby>日本<rt>にほん</rt></ruby>'));
  assert.deepEqual(entriCocok(p), { kanji: '目的', yomi: 'もくてき', jp: p.jp, furi: p.bacaan });
});

test('pecahKartu arti: buang awalan "<kana> - " bila ada, tapi tidak memotong arti yang memuat " - " lain', () => {
  const dasar = { jenis: 'kotoba', day: 3, kata_kana: 'もくてき', kata_kanji: '目的', furi: '' };
  assert.equal(pecahKartu({ ...dasar, front: '目的', back: 'もくてき - Tujuan\n\n【Contoh Kalimat】\n目的だ。\n(Itu tujuan.)' }).arti, 'Tujuan');
  assert.equal(pecahKartu({ ...dasar, front: '目的', back: 'Tujuan - sasaran\n\n【Contoh Kalimat】\n目的だ。\n(Itu tujuan.)' }).arti, 'Tujuan - sasaran');
});

test('pecahKartu: null untuk bunpou, tanpa contoh, tanpa jp/id, tanpa kanji/yomi, input aneh', () => {
  const ok = { front: '目的', back: 'もくてき - Tujuan\n\n【Contoh Kalimat】\n目的だ。\n(Itu tujuan.)', day: 1, furi: '', jenis: 'kotoba', kata_kana: 'もくてき', kata_kanji: '目的' };
  assert.notEqual(pecahKartu(ok), null);
  assert.equal(pecahKartu({ ...ok, jenis: 'bunpou' }), null);
  assert.equal(pecahKartu({ ...ok, back: 'もくてき - Tujuan' }), null);
  assert.equal(pecahKartu({ ...ok, back: undefined }), null);
  assert.equal(pecahKartu({ ...ok, back: 'x\n\n【Contoh Kalimat】\n' }), null);
  assert.equal(pecahKartu({ ...ok, back: 'x\n\n【Contoh Kalimat】\n目的だ。' }), null); // tanpa terjemahan
  assert.equal(pecahKartu({ ...ok, back: 'x\n\n【Contoh Kalimat】\n\n(Itu tujuan.)' }), null); // tanpa jp
  assert.equal(pecahKartu({ ...ok, front: '', kata_kanji: '' }), null);
  assert.equal(pecahKartu({ ...ok, kata_kana: '', front: '目的', kata_kanji: '目的' }), null); // front berkanji, bacaan tak diketahui
  for (const v of [null, undefined, 5, 'x', {}]) assert.equal(pecahKartu(v), null);
});

test('pecahKartu: tanpa furi tetap kembali dengan bacaan kosong (jp tetap bisa dicocokkan)', () => {
  const p = pecahKartu({ front: '目的', back: 'もくてき - Tujuan\n\n【Contoh Kalimat】\n日本に行く目的は勉強です。\n(Tujuan.)', day: 1, jenis: 'kotoba', kata_kana: 'もくてき', kata_kanji: '目的' });
  assert.equal(p.bacaan, '');
  assert.equal(p.furiHtml, '');
  assert.equal(cocokKalimat(p.jp, entriCocok(p)).lolos, true);
});

test('pecahKartu: kata_kana/kata_kanji kosong memakai front (kartu OpenJLPT berfront kana)', () => {
  const k = kartu('アイロン');
  assert.equal(k.kata_kana, '');
  const p = pecahKartu(k);
  assert.equal(p.yomi, 'アイロン');
  assert.equal(p.kanji, 'アイロン');
});

test('pecahKartu: front dengan 〜 dan kurung tanpa kata_kanji dibersihkan untuk kanji, kata tetap apa adanya', () => {
  const p = pecahKartu({ front: '〜君', back: 'x\n\n【Contoh Kalimat】\n田中君は来た。\n(Tanaka datang.)', day: 22, furi: '', jenis: 'kotoba', kata_kana: 'くん', kata_kanji: '' });
  assert.equal(p.kata, '〜君');
  assert.equal(p.kanji, '君');
  const q = pecahKartu({ front: '（お）金', back: 'x\n\n【Contoh Kalimat】\nお金がない。\n(Tidak ada uang.)', day: 1, furi: '', jenis: 'kotoba', kata_kana: 'おかね', kata_kanji: '' });
  assert.equal(q.kanji, '金');
});

test('pecahKartu: bacaan mendekode entitas dan membuang tag lain seperti <b>', () => {
  const p = pecahKartu({ front: '犬', back: 'x\n\n【Contoh Kalimat】\n犬より猫が好き。\n(Suka kucing.)', day: 1, jenis: 'kotoba', kata_kana: 'いぬ',
    furi: '<ruby>犬<rt>いぬ</rt></ruby><b>より</b><ruby>猫<rt>ねこ</rt></ruby>が&amp;&lt;&gt;&quot;&#39;&#x3042;<ruby>好<rt>す</rt></ruby>き。' });
  assert.equal(p.bacaan, 'いぬよりねこが&<>"\'あすき。');
});

// ---- semua kartu kotoba nyata ----

// kartuBicara melewati kartu yang contohnya tidak bisa membuktikan katanya (lihat komentar di bicara.mjs).
// Jumlah dilewati dipatok persis supaya perubahan matcher atau data langsung terlihat.
const DILEWATI = { 'data.json': 128, 'data-n4.json': 27, 'data-n5.json': 45 };

for (const nama of Object.keys(DILEWATI)) {
  test(`${nama}: kartuBicara tidak melempar, hasilnya lolos dua jalur, dilewati ${DILEWATI[nama]} (< 8%)`, () => {
    const semua = muat(nama).filter(k => k.jenis === 'kotoba');
    let dilewati = 0;
    for (const k of semua) {
      const p = kartuBicara(k);
      if (!p) { dilewati++; continue; }
      const e = entriCocok(p);
      assert.equal(cocokKalimat(p.jp, e).lolos, true, `${p.kata} jp`);
      assert.equal(cocokKalimat(p.bacaan, e).lolos, true, `${p.kata} bacaan`);
    }
    assert.equal(dilewati, DILEWATI[nama]);
    assert.ok(dilewati < 0.08 * semua.length);
  });
}

test('kartuBicara: null untuk input aneh dan kartu yang contohnya tidak membuktikan katanya', () => {
  for (const v of [null, undefined, 5, {}]) assert.equal(kartuBicara(v), null);
  assert.equal(kartuBicara(kartu('目的', 1)).kata, '目的');
  const k = data.find(x => x.front === '位' && x.jenis === 'kotoba');
  assert.notEqual(pecahKartu(k), null);
  assert.equal(kartuBicara(k), null);
});

// Satu tes per kelas dilewati/dipertahankan, supaya ALASANNYA yang diuji.
const cariDi = (nama, front) => muat(nama).find(k => k.front === front && k.jenis === 'kotoba');

test('kelas: kata kana murni yang di kalimat dikonjugasi/ditulis kanji dilewati (のむ, あける di N5)', () => {
  for (const f of ['のむ', 'あける']) {
    const k = cariDi('data-n5.json', f);
    assert.notEqual(pecahKartu(k), null, f);
    assert.equal(kartuBicara(k), null, f);
  }
});
test('kelas: kata_kanji berbentuk ganda dipertahankan dan kanji = bentuk yang terpilih (丸い/円い)', () => {
  const k = cariDi('data-n5.json', '丸い');
  assert.equal(pecahKartu(k).kanji, '丸い/円い'); // pecahKartu tetap mentah
  assert.equal(kartuBicara(k).kanji, '丸い');
  assert.equal(kartuBicara(cariDi('data-n5.json', '円い')).kanji, '円い');
  assert.equal(kartuBicara(cariDi('data-n5.json', '見る 観る')).kanji, '観る');
});
test('kelas: rendaku (深い -> ぶかい di N4) dilewati', () => {
  assert.equal(kartuBicara(cariDi('data-n4.json', '深い')), null);
});
test('kelas: kanji tunggal dalam kata majemuk berbacaan lain (位) dilewati', () => {
  assert.equal(kartuBicara(cariDi('data.json', '位')), null);
});
test('pecahKartu: jp multi-baris digabung dengan spasi, baris terakhir = terjemahan (sintetis, tak ada di data nyata)', () => {
  const p = pecahKartu({ front: '目的', back: 'x\n\n【Contoh Kalimat】\n目的は\n勉強です。\n(Tujuannya belajar.)', day: 1, furi: '', jenis: 'kotoba', kata_kana: 'もくてき', kata_kanji: '目的' });
  assert.equal(p.jp, '目的は 勉強です。');
  assert.equal(p.id, 'Tujuannya belajar.');
});
