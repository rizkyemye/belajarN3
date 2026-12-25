import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soalBunpou, susunUjian, nilaiUjian, sisaDetik, BATAS_TOTAL, BATAS_BAGIAN, dialogUjian } from './ujian.mjs';

const bun = (front, arti, day = 1) => ({ front, jenis: 'bunpou', day, back: `${arti}\n\n【Contoh Kalimat】\nJP ${front}\n(ID ${arti})` });
const kolamB = [bun('〜について', 'Tentang'), bun('〜べきだ', 'Seharusnya'), bun('〜ように', 'Supaya'), bun('〜ながら', 'Sambil'), bun('〜ので', 'Karena')];

test('soalBunpou: 4 pilihan, jawaban benar = arti pola, pengecoh dari pola lain', () => {
  const s = soalBunpou(kolamB[0], kolamB, () => 0.3);
  assert.equal(s.tipe, 'bunpou'); assert.equal(s.tanya, '〜について'); assert.equal(s.pilihan.length, 4);
  assert.equal(s.pilihan[s.benar], 'Tentang'); assert.equal(new Set(s.pilihan).size, 4);
  assert.match(s.contoh, /JP/);
});
test('soalBunpou: kolam terlalu kecil -> null', () => { assert.equal(soalBunpou(kolamB[0], kolamB.slice(0, 2)), null); });

const kata = (front, day, i) => ({ front, jenis: 'kotoba', day, kata_kanji: front, kata_kana: 'かな' + i, back: `かな${i} - arti${i}\n\n【Contoh Kalimat】\n文${i}\n(kal${i})` });
function dataPalsu(hari = 5) {
  const kotoba = Array.from({ length: hari * 10 }, (_, i) => kata('語' + i, Math.floor(i / 10) + 1, i));
  const bunpou = Array.from({ length: hari * 3 }, (_, i) => bun('文型' + i, 'arti-bunpou' + i, Math.floor(i / 3) + 1));
  const dok = (n) => ({ hari: n, judul: 'j' + n, teks: 'teks' + n, soal: [0, 1, 2].map((q) => ({ tanya: `t${n}-${q}`, pilihan: ['a', 'b', 'c', 'd'], benar: 1, jelas: 'x' })) });
  return {
    jumlahHari: hari, semua: kotoba,
    hari: (n) => ({ kotoba: kotoba.filter((k) => k.day === n), bunpou: bunpou.filter((b) => b.day === n) }),
    dokkai: (n) => (n >= 1 && n <= hari ? dok(n) : null),
  };
}
test('susunUjian: tiga bagian dengan jumlah soal dan waktu sesuai tingkat', () => {
  const u = susunUjian(dataPalsu(20), 'N3', 20);
  assert.deepEqual(u.bagian.map((b) => b.id), ['goi', 'bunpou', 'dokkai']);
  assert.equal(u.bagian[0].paket.length, 35); assert.equal(u.bagian[1].paket.length, 18); assert.equal(u.bagian[2].paket.length, 12);
  assert.deepEqual(u.bagian.map((b) => b.detik), [1200, 900, 1500]);
});
test('susunUjian: soal bacaan membawa teks bacaan dan satu bacaan = tiga soal berurutan', () => {
  const u = susunUjian(dataPalsu(20), 'N5', 20), d = u.bagian[2].paket;
  assert.equal(d.length, 9);
  assert.ok(d.every((s) => s.bacaan && s.bacaan.teks));
  assert.equal(d[0].bacaan.judul, d[2].bacaan.judul); assert.notEqual(d[0].bacaan.judul, d[3].bacaan.judul);
});
test('susunUjian hanya memakai materi sampai hari yang terbuka', () => {
  const u = susunUjian(dataPalsu(20), 'N3', 3);
  assert.ok(u.bagian[2].paket.every((s) => ['j1', 'j2', 'j3'].includes(s.bacaan.judul)));
  assert.ok(u.bagian[1].paket.length <= 9);
});
test('nilaiUjian: lulus bila total >= 60% dan tiap bagian >= 19/60', () => {
  const ok = nilaiUjian([{ id: 'goi', benar: 24, total: 35 }, { id: 'bunpou', benar: 12, total: 18 }, { id: 'dokkai', benar: 8, total: 12 }]);
  assert.equal(ok.lulus, true); assert.equal(ok.total.benar, 44); assert.equal(ok.total.total, 65);
});
test('nilaiUjian: gagal bila satu bagian di bawah batas walau total tinggi', () => {
  const r = nilaiUjian([{ id: 'goi', benar: 35, total: 35 }, { id: 'bunpou', benar: 18, total: 18 }, { id: 'dokkai', benar: 1, total: 12 }]);
  assert.ok(r.total.persen > BATAS_TOTAL); assert.equal(r.bagian[2].lulus, false); assert.equal(r.lulus, false);
});
test('nilaiUjian: bagian kosong tidak membuat pembagian nol', () => {
  const r = nilaiUjian([{ id: 'goi', benar: 0, total: 0 }]);
  assert.equal(r.lulus, false); assert.equal(r.total.persen, 0);
});
test('sisaDetik tidak pernah negatif', () => {
  assert.equal(sisaDetik(1000, 60, 1000 + 20000), 40); assert.equal(sisaDetik(1000, 60, 1000 + 99000), 0);
  assert.ok(BATAS_BAGIAN > 0.31 && BATAS_BAGIAN < 0.32);
});

import { soalIsian } from './ujian.mjs';
const bi = (front, jp, id = 'x') => ({ front, jenis: 'bunpou', day: 1, back: `arti\n\n【Contoh Kalimat】\n${jp}\n(${id})` });
const kolamI = [bi('〜について', '日本の歴史について調べる。'), bi('〜べきだ', '約束は守るべきだ。'), bi('〜ように', '忘れないようにメモする。'), bi('〜ながら', '歌いながら歩く。'), bi('〜ので', '雨なので行かない。')];
test('soalIsian: kalimat dengan bagian pola dikosongkan, pilihan berisi pola benar dan 3 pola yang tak cocok', () => {
  const s = soalIsian(kolamI[0], kolamI, () => 0.4);
  assert.equal(s.tipe, 'bunpou-isian'); assert.equal(s.tanya, '日本の歴史＿＿＿調べる。');
  assert.equal(s.pilihan[s.benar], 'について'); assert.equal(new Set(s.pilihan).size, 4);
  for (const p of s.pilihan) if (p !== 'について') assert.ok(!'日本の歴史について調べる。'.includes(p));
  assert.equal(s.contoh, '日本の歴史について調べる。');
});
test('soalIsian: pola yang tak ditemukan di kalimat contoh -> null', () => {
  assert.equal(soalIsian(bi('〜ばかり', '何も関係ない文。'), kolamI), null);
});
test('susunUjian: bagian tata bahasa memuat soal isian bila datanya mendukung', () => {
  const d = dataPalsu(20);
  const asli = d.hari;
  d.hari = (n) => { const x = asli(n); return { ...x, bunpou: x.bunpou.map((b) => { const i = Number(b.front.replace(/\D/g, '')), kk = 'あいうえおかきくけこさしすせそたちつてと', f = kk[i % 20] + kk[(i * 7 + 3) % 20] + kk[(i * 3 + 5) % 20]; return { ...b, front: '〜' + f, back: b.back.replace(/JP (\S+)/, 'これは' + f + 'です。') }; }) }; };
  const u = susunUjian(d, 'N3', 20);
  assert.ok(u.bagian[1].paket.some((s) => s.tipe === 'bunpou-isian'));
  assert.ok(u.bagian[1].paket.some((s) => s.tipe === 'bunpou'));
});

test('susunUjian: opsi dengar menambah bagian mendengar di akhir', () => {
  const d = dataPalsu(20);
  assert.equal(susunUjian(d, 'N3', 20).bagian.length, 3);
  const u = susunUjian(d, 'N3', 20, Math.random, { dengar: true });
  assert.deepEqual(u.bagian.map((b) => b.id), ['goi', 'bunpou', 'dokkai', 'dengar']);
  assert.equal(u.bagian[3].detik, 720); assert.ok(u.bagian[3].paket.every((s) => s.tipe === 'dengar'));
});

test('DIALOG_UJIAN: separuh soal mendengar berupa percakapan (N5 4, N4 5, N3 6)', async () => {
  const { DIALOG_UJIAN } = await import('./ujian.mjs');
  assert.deepEqual(DIALOG_UJIAN, { N5: 4, N4: 5, N3: 6 });
});

test('susunUjian: tanggapan cepat masuk bagian mendengar, jawaban benar sesuai bank, 3 pilihan unik', () => {
  const d = dataPalsu(20);
  const cepat = [{ u: 'お名前は？', b: '田中です。', s: ['はい、そうです。', 'いいえ、ありがとう。'] }, { u: 'いま何時？', b: '三時です。', s: ['三月です。', '三人です。'] }];
  const u = susunUjian(d, 'N3', 20, Math.random, { dengar: true, cepat });
  const dg = u.bagian[3].paket.filter((s) => s.label === 'Tanggapan cepat');
  assert.equal(dg.length, 2);
  for (const s of dg) {
    assert.equal(s.tipe, 'dengar'); assert.equal(s.pilihan.length, 3); assert.equal(new Set(s.pilihan).size, 3);
    assert.equal(s.pilihan[s.benar], cepat.find((c) => c.u === s.suara[0].t).b);
  }
  assert.equal(u.bagian[3].paket.length, 12);   // jumlah soal mendengar tetap
});

test('susunUjian: bagian tata bahasa memakai soal lengkapi/bintang dari bank bila ada, jumlah tetap', () => {
  const d = dataPalsu(20);
  const bank = { lengkapi: [{ d: 1, k: '私＿学生です。', p: ['は', 'を', 'に', 'で'], t: 'x' }], bintang: [{ d: 1, pre: 'これは', c: ['私の', '友だちが', '持っている', '本'], post: 'です。', t: 'y' }] };
  const u = susunUjian(d, 'N3', 20, Math.random, { bunpouSoal: bank });
  const bp = u.bagian[1].paket;
  assert.ok(bp.some((s) => s.tipe === 'lengkapi') && bp.some((s) => s.tipe === 'bintang'));
  assert.ok(bp.length <= 18);
});

test('susunUjian: bacaan panjang menggantikan satu bacaan biasa, jumlah soal bacaan tidak melebihi bagian', () => {
  const d = dataPalsu(20);
  const panjang = [{ judul: 'Panjang', teks: 'あ'.repeat(200), soal: [1, 2, 3].map((i) => ({ tanya: 'q' + i, pilihan: ['a', 'b', 'c', 'd'], benar: 0, jelas: 'j' })) }];
  const u = susunUjian(d, 'N3', 20, Math.random, { panjang });
  const dok = u.bagian[2].paket;
  assert.ok(dok.some((s) => s.bacaan.judul === 'Panjang'));
  assert.ok(dok.length <= 12);
  assert.equal(susunUjian(d, 'N3', 20, Math.random, {}).bagian[2].paket.some((s) => s.bacaan.judul === 'Panjang'), false);
});

test('susunUjian: bacaan panjang bergiliran menurut nomor ujian', () => {
  const d = { semua: [], hari: () => ({ kotoba: [], bunpou: [] }), dokkai: () => null };
  const panjang = ['a', 'b', 'c'].map((judul) => ({ judul, teks: judul, soal: [{ tanya: 'q', pilihan: ['1', '2', '3', '4'], benar: 0 }] }));
  const judul = (ke) => susunUjian(d, 'N5', 1, Math.random, { panjang, ke }).bagian.find((b) => b.id === 'dokkai').paket[0].bacaan.judul;
  assert.deepEqual([0, 1, 2, 3].map(judul), ['a', 'b', 'c', 'a']);
});
test('bank nyata: 10 bacaan panjang per tingkat, tiap kutipan penjelasan ada di teksnya, panjang naik menurut tingkat', () => {
  const j = JSON.parse(readFileSync(new URL('../../aset/v2/bacaan-panjang.json', import.meta.url), 'utf8')), rata = {};
  for (const lv of ['N5', 'N4', 'N3']) {
    assert.equal(j[lv].length, 10, lv); assert.equal(new Set(j[lv].map((x) => x.judul)).size, 10);
    rata[lv] = j[lv].reduce((n, x) => n + x.teks.length, 0) / 10;
    for (const x of j[lv].slice(2)) for (const s of x.soal) {
      assert.equal(new Set(s.pilihan).size, 4, x.judul);
      const k = s.jelas.slice(1, s.jelas.lastIndexOf('」')).replace(/『/g, '「').replace(/』/g, '」');
      assert.ok(x.teks.includes(k), `${x.judul}: ${k}`);
    }
  }
  assert.ok(rata.N5 < rata.N4 && rata.N4 < rata.N3);
});

test('dialogUjian: separuh percakapan panjang dari hari yang sudah lewat, di akhir, dan yang salah bisa diulang', () => {
  const baca = (f) => JSON.parse(readFileSync(new URL('../../aset/v2/' + f, import.meta.url), 'utf8')), umum = baca('dengar-dialog.json').N3, panjang = baca('choukai-panjang.json').N3;
  const p = dialogUjian({ umum, panjang, hariBuka: 20, jumlah: 6 });
  assert.equal(p.length, 6); assert.equal(new Set(p.map((s) => s.suaraId)).size, 6);
  assert.deepEqual(p.map((s) => /^hp-/.test(s.suaraId)), [false, false, false, true, true, true]);
  for (const s of p.slice(3)) { const h = Number(s.suaraId.split('-')[2]); assert.ok(h < 20); assert.equal(s.kunci, `ck:${h}:d`); assert.equal(s.pilihan[s.benar], panjang[h - 1].pilihan[0]); }
  const awal = dialogUjian({ umum, panjang, hariBuka: 3, jumlah: 6 });
  assert.equal(awal.length, 6); assert.deepEqual(awal.filter((s) => s.kunci).map((s) => s.kunci).sort(), ['ck:1:d', 'ck:2:d']);
  assert.equal(dialogUjian({ umum, panjang: null, hariBuka: 20, jumlah: 6 }).length, 6);
});

test('pengecoh ujian N3: pola yang artinya berdekatan tidak dipasangkan, dan semua nama di daftarnya memang pola N3', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('./ujian.mjs', import.meta.url), 'utf8');
  const kolam = JSON.parse(readFileSync(new URL('../../aset/v2/data-n3.json', import.meta.url), 'utf8')).filter((k) => k.jenis === 'bunpou'), nama = new Set(kolam.map((k) => k.front.replace(/^〜/, '').replace(/\(.*\)$/, '')));
  const daftar = src.slice(src.indexOf('const MIRIP'), src.indexOf('.map((g) => new Set')).match(/'[^']+'/g).flatMap((g) => g.slice(1, -1).split(' ')); for (const x of daftar) assert.ok(nama.has(x), x);
  const cari = (f) => kolam.find((k) => k.front === f), arti = (f) => cari(f).back.split('\n')[0];
  for (let i = 0; i < 60; i++) { const s = soalBunpou(cari('〜しかない'), kolam); assert.ok(!s.pilihan.includes(arti('〜ほかない')) && !s.pilihan.includes(arti('〜ざるを得ない'))); }
});
