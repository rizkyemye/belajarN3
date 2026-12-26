import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OBROLAN, OBROLAN_N5, OBROLAN_N3, LAYANAN_N5, LAYANAN, TEBAK, KEJADIAN } from './obrolan.mjs';
import { pilihKejadian, susunShift, hitungHasil, mendarat, bacaHarga, ruby, polos, bacaan, semuaUcapan } from './konbini.mjs';
import { TEMPAT_KERJA, PUJI, BERIKUT } from './tempat-kerja.mjs';
import { PANGKAT, pangkatDari, aturan, TOKO, rapikan, saldo, catatShift, beli, pakai, gabungGame } from './karier.mjs';

const benih = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, KANJI = /[\u3400-\u9fff]/;
const bahan = { kata: Array.from({ length: 20 }, (_, i) => ({ kunci: 'k' + i, jp: 'かな' + 'あいうえおかきくけこさしすせそたちつてと'[i], kana: 'x' + i, arti: 'arti ' + i })), bunpou: [{ kunci: 'bp:1', k: 'ここ＿ある', p: ['に', 'で', 'を', 'が'], t: 't' }], tulis: [{ jp: 'ねこ', kana: 'ねこ', arti: 'kucing', cara: 'kana', huruf: [{ k: 'ね', s: ['M0,0'] }] }, { jp: '山[やま]', kana: 'やま', arti: 'gunung', cara: 'kanji', huruf: [{ k: '山', s: ['M0,0'] }] }] };
test('susunShift: selalu bisa diselesaikan, beragam, dan semua ucapannya ada di daftar rekaman, untuk semua tempat dan pangkat', () => {
  const daftar = new Set(semuaUcapan().map((u) => u.v + '|' + u.jp)), pola = new Set(), jenis = new Set();
  for (const tempat of Object.keys(TEMPAT_KERJA)) for (let pangkat = 0; pangkat < 5; pangkat++) for (let i = 1; i <= 150; i++) {
    const T = TEMPAT_KERJA[tempat], t = susunShift({ tempat, tingkat: ['N5', 'N4', 'N3'][i % 3 ? i % 5 % 3 : 0], pangkat, bahan: i % 3 ? bahan : {}, acara: [null, 'sibuk', 'kucing', 'gelap'][i % 4], pertama: i % 10 === 0, acak: benih(i * 7919 + pangkat) }); pola.add(t.map((x) => x.siapa + x.jenis).join()); assert.ok(t.length >= 7 && t.length <= 30, String(t.length)); assert.equal(t.filter((x) => x.jenis === 'obrol').length, 1); assert.equal(t.some((x) => x.jenis === 'kucing'), i % 4 === 2); let ada = false;
    for (const x of t) {
      jenis.add(x.jenis); const tamu = 'wl'.includes(x.siapa) && !x.telepon; assert.ok(tamu || x.telepon || T.atasan[x.siapa]); assert.ok(daftar.has(x.siapa + '|' + x.jp), `belum ada rekaman: ${x.siapa} ${x.jp}`); if (!tamu) assert.ok(!/ください/.test(x.jp), 'atasan harus santai: ' + x.jp);
      if (x.masuk) { assert.ok(!ada); ada = true; } if (tamu) assert.ok(ada, 'tamu belum masuk');
      assert.ok(x.arti && x.kata.length && !/[{}]|undefined/.test(x.jp + x.arti + x.kata.flat().join()), x.jp + x.arti); for (const s of [x.jp, ...x.kata.map((k) => k[0])]) assert.ok(!KANJI.test(bacaan(s)), s);
      if (x.jenis === 'pilih') { assert.equal(new Set(x.opsi.map((o) => o.jp)).size, 3); assert.ok(x.opsi.some((o) => o.jp === x.benar)); for (const v of ['pw', 'pl']) assert.ok(daftar.has(v + '|' + x.benar), x.benar); if (x.harga) assert.equal(x.benar, bacaHarga(x.harga) + 'です。'); }
      if (x.jenis === 'ambil') { assert.equal(new Set(x.daftar.map((d) => d.dari)).size, x.daftar.length, x.jp); for (const d of x.daftar) { assert.equal(new Set(d.isi).size, 4); assert.ok(d.isi.includes(d.barang) && T.rak[d.dari] && T.rak[x.ke]); assert.ok(x.jp.includes(T.barang[d.barang].jp)); if (d.dari !== 'gudang') assert.equal(d.dari, T.barang[d.barang].rak); } }
      if (x.jenis === 'tunjuk') { assert.ok(x.pilihan.includes(x.rak)); for (const v of ['pw', 'pl']) assert.ok(daftar.has(`${v}|${T.rak[x.rak][0]}です。`)); }
      if (x.jenis === 'tumpuk') for (const u of x.urutan) { assert.equal(new Set([u.arti, ...u.salah.map((s) => s.arti)]).size, 3, JSON.stringify(u)); } if (x.jenis === 'arti' || x.jenis === 'memo' || x.jenis === 'sebut') assert.ok(x.kunci && x.opsi.includes(x.benar) && new Set(x.opsi).size >= 3);
      if (x.jenis === 'obrol') for (const g of x.giliran) { assert.ok(daftar.has(x.siapa + '|' + g.jp)); assert.equal(new Set(g.opsi.map((o) => o.jp)).size, 3); assert.ok(g.opsi.some((o) => o.jp === g.benar)); for (const v of ['pw', 'pl']) assert.ok(daftar.has(v + '|' + g.benar)); }
      if (x.jenis === 'tebak') assert.ok(x.isi.includes(x.barang) && new Set(x.isi).size === 4); if (x.jenis === 'urut') assert.ok(new Set(x.isi).size === 4 && x.urutan.every((k) => x.isi.includes(k) && x.jp.includes(T.barang[k].jp))); if (x.jenis === 'orang') assert.ok(new Set(x.orang).size === 3 && x.orang.includes(x.benar)); if (x.jenis === 'telepon') assert.ok(new Set(x.opsi).size === 3 && x.opsi.includes(x.benar));
      if (x.pulang) ada = false;
    }
    assert.ok(!ada);
  }
  assert.ok(pola.size > 1000, `pola ${pola.size}`); assert.deepEqual([...jenis].sort(), ['ambil', 'arti', 'bersih', 'kucing', 'memo', 'obrol', 'orang', 'pilih', 'sebut', 'tebak', 'telepon', 'tulis', 'tumpuk', 'tunjuk', 'urut']);
});
test('tiap tempat kerja: 10 barang di rak yang ada, pasangan selalu dari rak berbeda', () => {
  for (const [n, T] of Object.entries(TEMPAT_KERJA)) { assert.equal(Object.keys(T.barang).length, 10); for (const b of Object.values(T.barang)) assert.ok(T.rak[b.rak] && (b.hilang || b.harga >= 100), n); for (const [x, y] of T.pasang) assert.ok(T.barang[x].rak !== T.barang[y].rak && !T.barang[x].hilang && !T.barang[y].hilang, `${n} ${x} ${y}`); }
});
test('rekaman ucapan game: semuanya ada', async () => {
  const { kerjaGame } = await import('../../tools/buat-suara.mjs'), ada = new Set(JSON.parse(readFileSync(new URL('../../aset/suara/indeks.json', import.meta.url), 'utf8'))), k = kerjaGame();
  assert.equal(new Set(k.map((x) => x.berkas)).size, k.length); assert.deepEqual(k.filter((x) => !ada.has(x.berkas)).map((x) => x.teks), []); assert.ok(Object.values(PUJI).flat().length && Object.keys(BERIKUT).length === 3);
});
test('bacaHarga: bunyi khusus 300, 600, 800, dan ribuan', () => { assert.deepEqual([130, 300, 650, 800, 1100].map(bacaHarga), ['ひゃくさんじゅうえん', 'さんびゃくえん', 'ろっぴゃくごじゅうえん', 'はっぴゃくえん', 'せんひゃくえん']); });
test('ruby dan polos', () => { assert.equal(ruby('水[みず]を'), '<ruby>水<rt>みず</rt></ruby>を'); assert.equal(polos('お茶[ちゃ]です'), 'お茶です'); });
test('hitungHasil dan mendarat', () => {
  assert.deepEqual(hitungHasil({ tugas: 8, salah: 0, bantuan: 0, nyawa: 3 }), { lulus: true, bintang: 3, gaji: 140 }); assert.equal(hitungHasil({ tugas: 8, salah: 0, bantuan: 0, nyawa: 3, pangkat: 2, beres: true }).gaji, 360); assert.equal(hitungHasil({ tugas: 8, salah: 2, bantuan: 0, nyawa: 1 }).bintang, 2);
  assert.deepEqual(hitungHasil({ tugas: 3, salah: 3, bantuan: 0, nyawa: 0 }), { lulus: false, bintang: 0, gaji: 15 }); assert.ok(mendarat(150, 110, 80) && !mendarat(170, 110, 80));
});
test('karier: pangkat naik sesuai bintang, aturan makin ketat, tempat kerja terbuka sesuai pangkat', () => {
  assert.deepEqual([0, 5, 6, 15, 30, 49, 50, 999].map(pangkatDari), [0, 0, 1, 2, 3, 3, 4, 4]); assert.deepEqual(PANGKAT.map((_, i) => aturan(i).dengar), [false, false, true, true, true]); assert.deepEqual(PANGKAT.map((_, i) => aturan(i).furigana), [true, true, true, false, false]); assert.deepEqual(Object.values(TEMPAT_KERJA).map((t) => t.pangkat), [0, 1, 2]);
});
test('karier: beli mengurangi saldo sekali, tidak bisa bila koin kurang, pakai dan lepas', () => {
  let g = rapikan(null); assert.equal(saldo(g), 0); assert.equal(beli(g, 'baju-merah', 1), g); g = catatShift(g, { bintang: 3, gaji: 500 }, 1); g = beli(g, 'baju-merah', 2); assert.equal(saldo(g), 300); assert.equal(g.pakai.baju, 'baju-merah'); assert.equal(beli(g, 'baju-merah', 3), g);
  g = beli(g, 'hias-daruma', 3); assert.equal(saldo(g), 0); assert.deepEqual(g.pakai.hias, ['hias-daruma']); g = pakai(g, 'hias-daruma', 4); assert.deepEqual(g.pakai.hias, []); assert.equal(pakai(g, 'baju-merah', 5).pakai.baju, null); assert.equal(pakai(g, 'topi-koki', 5), g); assert.equal(new Set(TOKO.map((t) => t.id)).size, TOKO.length);
});
test('karier: gabungan dua perangkat tidak menghilangkan apa pun dan bebas urutan', () => {
  const a = { bintang: 9, dapat: 900, shift: 4, beli: ['baju-merah'], pakai: { baju: 'baju-merah' }, waktu: 10 }, b = { bintang: 7, dapat: 1000, shift: 5, beli: ['topi-koki'], pakai: { topi: 'topi-koki' }, waktu: 20 }, g = gabungGame(a, b);
  assert.deepEqual(g, gabungGame(b, a)); assert.deepEqual([g.bintang, g.dapat, g.shift, g.beli, g.pakai.topi, g.pakai.baju], [9, 1000, 5, ['baju-merah', 'topi-koki'], 'topi-koki', null]); assert.deepEqual(gabungGame(null, null), {}); assert.deepEqual(gabungGame(g, g), g); assert.equal(rapikan({ beli: ['palsu'], dapat: -5 }).beli.length, 0);
});

test('rekaman game: kata lepas dan kalimat kebanyakan kanji dikirim sebagai kana, supaya tidak dibaca Mandarin', async () => {
  const { kerjaGame, teksGame } = await import('../../tools/buat-suara.mjs'), n = (t, r) => (t.match(r) || []).length; assert.equal(teksGame('冷蔵庫[れいぞうこ]。'), 'れいぞうこ。'); assert.equal(teksGame('次[つぎ]は、上野[うえの]、上野[うえの]です。'), 'つぎは、うえの、うえのです。');
  for (const { teks } of kerjaGame()) { const k = n(teks, /[\u3400-\u9fff々]/g); assert.ok(!k || n(teks, /[\u3041-\u3096\u30a1-\u30fa]/g) > k + 2, teks); }
});

test('shift: obrolan dan permintaan tamu tidak berulang sampai semuanya pernah keluar', () => {
  const n = {}, pernah = (k) => n[k] || 0, obrol = []; let barusan = [];
  for (let i = 0; i < OBROLAN.length; i++) { const t = susunShift({ tempat: 'konbini', tingkat: 'N4', pangkat: 1, bahan, pernah, barusan }); for (const x of t) if (x.jejak) { n[x.jejak] = pernah(x.jejak) + 1; if (/^obrol/.test(x.jejak)) obrol.push(x.jejak); } barusan = t.map((x) => x.jenis); }
  assert.equal(new Set(obrol).size, OBROLAN.length); { const j = LAYANAN.konbini.map((x) => pernah('layanan:' + x[1])); assert.ok(Math.max(...j) - Math.min(...j) <= 1 && Math.min(...j) > 0, j.join()); } for (const T of Object.values(TEMPAT_KERJA)) for (const k of Object.keys(T.barang)) assert.ok(TEBAK[k]);
});
test('kejadian: tidak di dua shift pertama, tidak berturut-turut, mati lampu mulai pangkat kedua', () => {
  assert.equal(pilihKejadian({ pangkat: 4, shift: 1, acak: () => 0 }), null); assert.equal(pilihKejadian({ pangkat: 4, shift: 9, lalu: 'sibuk', acak: () => 0 }), null); const a = new Set(), b = new Set(); for (let i = 0; i < 300; i++) { a.add(pilihKejadian({ pangkat: 0, shift: 5 })); b.add(pilihKejadian({ pangkat: 1, shift: 5 })); } assert.deepEqual([a.size, b.size, a.has('gelap'), b.has('gelap')], [3, 4, false, true]); assert.equal(Object.keys(KEJADIAN).length, 3);
});

test('per tingkat: N5 hanya kalimat gampang dan selalu menulis kana, N4 menulis kanji, N3 dapat obrolan N3 dulu', () => {
  const baru = (tingkat, b = bahan) => Array.from({ length: 60 }, () => susunShift({ tingkat, pangkat: 1, bahan: b })), ada = (d, o) => o.giliran[0].jp === d.jp; for (const t of baru('N5')) { assert.ok(OBROLAN_N5.some((o) => ada(t.find((x) => x.jenis === 'obrol'), o))); assert.equal(t.filter((x) => x.jenis === 'tulis').length, 2); assert.ok(t.filter((x) => x.jenis === 'arti').length === 2 && t.some((x) => x.jenis === 'sebut')); assert.ok(!t.some((x) => ['tebak', 'urut'].includes(x.jenis))); for (const x of t) if (/^layanan/.test(x.jejak)) assert.ok(LAYANAN_N5.some((y) => y[1] === x.jp)); }
  for (const t of baru('N4')) { assert.ok(OBROLAN.some((o) => ada(t.find((x) => x.jenis === 'obrol'), o))); assert.equal(t.filter((x) => x.jenis === 'tulis').length, 1); } const n3 = new Set(baru('N3').map((t) => t.find((x) => x.jenis === 'obrol').jp)); assert.ok(OBROLAN_N3.some((o) => n3.has(o.giliran[0].jp)));
});
