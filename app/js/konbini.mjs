// Aturan game kerja: menyusun satu shift, daftar semua ucapan, menghitung hasil. Murni, tanpa layar. Isinya di tempat-kerja.mjs.
import { TEMPAT_KERJA, POLA, TETAP, TANYA, PUJI, BERIKUT, DATANG, SERAHKAN, HARGA, PAMIT, TAWAR, SAMBUT, KETEMU, SALAH } from './tempat-kerja.mjs';

const TANDA = /([\u3400-\u9fff々]+)\[([^\]]+)\]/g;
export const ruby = (t) => t.replace(TANDA, '<ruby>$1<rt>$2</rt></ruby>');
export const polos = (t) => t.replace(TANDA, '$1');
export const bacaan = (t) => t.replace(TANDA, '$2');

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ambil = (a, n, acak) => kocok(a, acak).slice(0, n), satu = (a, acak) => a[Math.floor(acak() * a.length)];
const TIGA = { 1: 'ひゃく', 2: 'にひゃく', 3: 'さんびゃく', 4: 'よんひゃく', 5: 'ごひゃく', 6: 'ろっぴゃく', 7: 'ななひゃく', 8: 'はっぴゃく', 9: 'きゅうひゃく' };
const PULUH = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
/** Bacaan harga 100-1990 yen, kelipatan sepuluh. */
export const bacaHarga = (n) => (n >= 1000 ? 'せん' : '') + (TIGA[Math.floor(n / 100) % 10] || '') + PULUH[Math.floor(n / 10) % 10] + 'えん';
const isi = (t, nilai) => t.replace(/\{(\w)\}/g, (_, k) => nilai[k]);
const barangJp = (T, k) => T.barang[k].jp, barangId = (T, k) => T.barang[k].id;
const suaraPasang = (i) => (i % 2 ? 'l' : 'w');

/** Semua ucapan yang mungkin muncul: [{ v: suara, jp }]. Dipakai untuk merekam; test memastikan tidak ada ucapan di luar daftar ini. */
export function semuaUcapan() {
  const m = new Map(), t = (v, jp) => m.set(v + '|' + jp, { v, jp }), pemain = (jp) => { t('pw', jp); t('pl', jp); };
  for (const T of Object.values(TEMPAT_KERJA)) {
    const harga = new Set();
    for (const [k, b] of Object.entries(T.barang)) {
      const n = { b: b.jp, r: T.rak[b.rak][0] }; for (const p of [...POLA.ambil, ...POLA.tata, ...POLA.dimana, ...(b.hilang ? POLA.hilang : POLA.minta)]) t(p[0], isi(p[1], n)); if (!b.hilang) harga.add(b.harga);
    }
    T.pasang.forEach(([x, y], i) => { const n = { x: barangJp(T, x), y: barangJp(T, y) }; t('a', isi(POLA.dua[0][1], n)); t('c', isi(POLA.bukan[0][1], n)); t(suaraPasang(i), isi(POLA.mintaDua[0][1], n)); harga.add(T.barang[x].harga + T.barang[y].harga); });
    for (const h of harga) pemain(bacaHarga(h) + 'です。'); for (const r of Object.values(T.rak)) pemain(r[0] + 'です。');
  }
  for (const j of Object.values(TETAP)) for (const [v, x] of Object.entries(j)) t(v, x[0]); for (const [v, jp, , jawab] of TANYA) { t(v, jp); pemain(jawab); }
  for (const [v, d] of Object.entries(PUJI)) for (const x of d) t(v, x); for (const [v, x] of Object.entries(BERIKUT)) t(v, x); for (const [v, x] of DATANG) t(v, x);
  for (const v of ['w', 'l']) { t(v, SERAHKAN[0]); t(v, HARGA[0]); for (const p of PAMIT) t(v, p[0]); } for (const p of PAMIT) pemain(p[2]); for (const x of Object.values(TAWAR)) pemain(x[0]); pemain(SAMBUT[0]); pemain(KETEMU[0]);
  return [...m.values()];
}

/**
 * Satu shift yang susunannya berbeda-beda: 2 tamu dan beberapa urusan atasan.
 * bahan = { kata: [{ kunci, jp, kana, arti }], bunpou: [{ kunci, k, p, t }] } dari pelajaran pemain (kata yang perlu diulang ditaruh paling depan).
 * Tiap tugas: jenis, siapa ('a' 'b' 'c' atasan, 'w' 'l' tamu), jp, arti, kata. Tugas tamu pertama bertanda `masuk`, terakhir `pulang`. `kunci` = catatan untuk jadwal ulang.
 */
export function susunShift({ tempat = 'konbini', pangkat = 0, bahan = {}, acak = Math.random } = {}) {
  const T = TEMPAT_KERJA[tempat], semua = Object.keys(T.barang), antre = kocok(semua, acak), barang = (cocok = () => true) => { const i = antre.findIndex(cocok); return i >= 0 ? antre.splice(i, 1)[0] : satu(semua.filter(cocok), acak); }, rakLain = Object.keys(T.rak).filter((r) => r !== 'gudang' && r !== 'kasir');
  const isiRak = (x) => { const teman = semua.filter((y) => T.barang[y].rak === T.barang[x].rak).slice(0, 4); return kocok([...new Set([x, ...teman])].slice(0, 4).concat(ambil(semua.filter((y) => !teman.includes(y) && y !== x), 4, acak)).slice(0, 4), acak); };
  const kataBarang = (x) => [T.barang[x].jp, T.barang[x].id], kataRak = (r) => [...T.rak[r]], nilai = (x) => ({ b: barangJp(T, x), r: T.rak[T.barang[x].rak][0] }), nilaiId = (x) => ({ b: barangId(T, x), r: T.rak[T.barang[x].rak][1] });
  const besar = (s) => s[0].toUpperCase() + s.slice(1), dua = ([v, jp, ar, k], x, y, lebih) => ({ siapa: v, jp: isi(jp, { x: barangJp(T, x), y: barangJp(T, y) }), arti: besar(isi(ar, { x: barangId(T, x), y: barangId(T, y) })), kata: [kataBarang(x), kataBarang(y), ...k], ...lebih });
  const pilih = (siapa, jp, arti, benar, artiBenar, salah, kata, lebih = {}) => ({ jenis: 'pilih', siapa, jp, arti, benar, artiBenar, opsi: kocok([{ jp: benar, arti: artiBenar }, ...salah.map(([a, b]) => ({ jp: a, arti: b }))], acak), kata, ...lebih }), keliru = () => ambil(SALAH, 2, acak);
  const asal = (x, dari = T.barang[x].rak) => ({ barang: x, dari, isi: dari === 'gudang' ? kocok([x, ...ambil(semua.filter((y) => y !== x), 3, acak)], acak) : isiRak(x) });
  const pamit = (v) => { const [a, b, c, d] = satu(PAMIT, acak); return pilih(v, a, b, c, d, keliru(), [[c.replace('。', ''), d.replace('.', '').toLowerCase()]]); };

  const tamuBeli = () => {
    const [v, djp, dar] = satu(DATANG, acak), hasil = [pilih(v, djp, dar, SAMBUT[0], SAMBUT[1], keliru(), [['いらっしゃいませ', 'selamat datang (ke tamu)']])], psg = T.pasang.map((p, i) => [...p, i]).filter((p) => suaraPasang(p[2]) === v); let beli;
    if (acak() < 0.3 + pangkat * 0.12) { const [x, y] = satu(psg, acak); beli = [x, y]; hasil.push({ jenis: 'ambil', ke: 'kasir', daftar: beli.map((k) => asal(k)), ...dua(POLA.mintaDua[0], x, y), siapa: v }); }
    else { const x = barang(), p = satu((T.barang[x].hilang ? POLA.hilang : POLA.minta).filter((q) => q[0] === v), acak); beli = [x]; hasil.push({ jenis: 'ambil', siapa: v, ke: 'kasir', daftar: [asal(x)], jp: isi(p[1], nilai(x)), arti: besar(isi(p[2], nilaiId(x))), kata: [kataBarang(x), ...p[3]] }); }
    if (T.barang[beli[0]].hilang) { hasil.push(pilih(v, 'ありがとう。', 'Terima kasih.', KETEMU[0], KETEMU[1], keliru(), [['見[み]つかる', 'ditemukan; ketemu']], { petunjuk: 'Barangnya ketemu. Bilang apa ke tamunya?' })); return hasil; }
    const total = beli.reduce((n, k) => n + T.barang[k].harga, 0), hangat = beli.some((k) => T.barang[k].hangat);
    if (hangat || (tempat === 'konbini' && acak() < 0.4)) { const [b, a, k, petunjuk] = TAWAR[hangat ? 'hangat' : 'kantong']; hasil.push(pilih(v, SERAHKAN[0], SERAHKAN[1], b, a, keliru(), [k, ['お願[ねが]いします', 'tolong']], { petunjuk })); }
    hasil.push(pilih(v, HARGA[0], HARGA[1], bacaHarga(total) + 'です。', `${total} yen.`, ambil([total + 100, total + 50, total > 200 ? total - 100 : total + 200], 2, acak).map((n) => [bacaHarga(n) + 'です。', `${n} yen.`]), [['いくら', 'berapa (harga)'], [bacaHarga(total), `${total} yen`]], { harga: total }));
    if (acak() < 0.6) hasil.push(pamit(v)); return hasil;
  };
  const tamuTanya = () => { const x = barang(), [v, jp, ar, k] = satu(POLA.dimana, acak), r = T.barang[x].rak; return [{ jenis: 'tunjuk', siapa: v, rak: r, jp: isi(jp, nilai(x)), arti: besar(isi(ar, nilaiId(x))), pilihan: rakLain, kata: [kataBarang(x), kataRak(r), ...k] }, pamit(v)]; };
  const kataHari = [...(bahan.kata || [])], soalHari = [...(bahan.bunpou || [])];
  const urusan = {
    ambil: (w) => {
      if (w === 'a' && pangkat >= 1 && acak() < 0.55) { const [x, y] = satu(T.pasang, acak); return { jenis: 'ambil', ke: 'kasir', daftar: [asal(x), asal(y)], ...dua(POLA.dua[0], x, y) }; }
      if (w === 'c' && pangkat >= 2 && acak() < 0.55) { const [x, y] = satu(T.pasang, acak); return { jenis: 'ambil', ke: 'kasir', daftar: [asal(y)], ...dua(POLA.bukan[0], x, y) }; }
      const x = barang(), p = satu(POLA.ambil.filter((q) => q[0] === w), acak); return { jenis: 'ambil', siapa: w, daftar: [asal(x)], ke: 'kasir', jp: isi(p[1], nilai(x)), arti: besar(isi(p[2], nilaiId(x))), kata: [kataBarang(x), kataRak(T.barang[x].rak), ...p[3]] };
    },
    tata: (w) => { const p = POLA.tata.find((q) => q[0] === w), x = barang(); return { jenis: 'ambil', siapa: w, daftar: [asal(x, 'gudang')], ke: T.barang[x].rak, jp: isi(p[1], nilai(x)), arti: besar(isi(p[2], nilaiId(x))), kata: [['倉庫[そうこ]', 'gudang'], kataBarang(x), ...p[3]] }; },
    tumpuk: (w) => {                                                                             // kotak bertulisan arti; atasan menyebut kata pelajaran hari ini
      const [jp, arti, k] = TETAP.tumpuk[w], n = 3 + Math.floor(acak() * 2), pakai = kataHari.length >= 5 ? kataHari.splice(0, n).map((x) => ({ ...x, jp: x.jp })) : ambil(semua, n, acak).map((x) => ({ jp: T.barang[x].jp, arti: T.barang[x].id, barang: x })), lain = (kataHari.length >= 2 ? kataHari : semua.filter((x) => !pakai.some((p) => p.barang === x)).map((x) => ({ jp: T.barang[x].jp, arti: T.barang[x].id, barang: x })));
      return { jenis: 'tumpuk', siapa: w, urutan: pakai.map((x) => ({ ...x, salah: ambil(lain.filter((y) => y.arti !== x.arti), 2, acak) })), jp, arti, kata: [['箱[はこ]', 'kotak'], k, ...pakai.map((x) => [x.jp, x.arti])] };
    },
    bersih: (w) => { const [jp, arti, k] = TETAP.bersih[w]; return { jenis: 'bersih', siapa: w, noda: 3 + Math.floor(acak() * 2), jp, arti, kata: [['床[ゆか]', 'lantai'], ['拭[ふ]く', 'mengepel; mengelap'], k] }; },
    tanya: (w) => { const [, a, b, c, d] = satu(TANYA.filter((q) => q[0] === w), acak); return pilih(w, a, b, c, d, keliru(), [[a.replace(/[。？]$/, ''), b.replace(/[.?]$/, '') + ' (santai)'], [c.replace('。', ''), d.replace('.', '')]]); },
    arti: (w) => { const x = kataHari.shift(), [jp, arti, k] = TETAP.arti[w], salah = ambil(kataHari.filter((y) => y.arti !== x.arti), 2, acak); return { jenis: 'arti', siapa: w, jp, arti, soal: x, opsi: kocok([x, ...salah], acak), benar: x, kunci: x.kunci, kata: [[x.jp, x.arti], k] }; },
    memo: (w) => { const x = soalHari.shift(), [jp, arti, k] = TETAP.memo[w]; return { jenis: 'memo', siapa: w, jp, arti, soal: x, opsi: kocok(x.p, acak), benar: x.p[0], kunci: x.kunci, kata: [k] }; },
  };
  const jenis = [satu(['ambil', 'tata'], acak), ...ambil(['tumpuk', 'bersih', 'tanya', 'ambil'], pangkat >= 3 ? 3 : 2, acak)];
  if (kataHari.length >= 3) jenis.push('arti'); if (kataHari.length >= 12) jenis.push('arti'); if (soalHari.length) jenis.push('memo');
  const w = []; while (w.length < jenis.length) w.push(...kocok(['a', 'b', 'c'], acak)); jenis.sort((a, b) => (b === 'arti') - (a === 'arti'));
  const blokBos = jenis.map((j, i) => [urusan[j](w[i])]), tamu = kocok([tamuBeli, acak() < 0.5 ? tamuTanya : tamuBeli], acak).map((f) => { const b = f(); b[0].masuk = true; b[b.length - 1].pulang = true; return b; });
  return kocok([...blokBos, ...tamu], acak).flat();
}

export const NYAWA = 3;
/** Bintang 0-3 dan gaji dari hasil satu shift. `beres` = tugas harian hari ini sudah selesai: gaji dobel. */
export function hitungHasil({ tugas, salah, bantuan, nyawa, pangkat = 0, beres = false }) {
  const lulus = nyawa > 0, bintang = !lulus ? 0 : salah === 0 && bantuan <= 1 ? 3 : salah <= 2 ? 2 : 1, dasar = lulus ? tugas * 10 + bintang * 20 + pangkat * 20 : tugas * 5;
  return { lulus, bintang, gaji: beres ? dasar * 2 : dasar };
}
/** Tumpuk: kotak mendarat bila pusatnya tidak bergeser lebih dari 60% lebar kotak di bawahnya. */
export const mendarat = (x, dasar, lebar) => Math.abs(x - dasar) <= lebar * 0.6;
