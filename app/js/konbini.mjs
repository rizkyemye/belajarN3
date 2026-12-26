// Aturan game kerja: menyusun satu shift, daftar semua ucapan, menghitung hasil. Murni, tanpa layar. Isinya di tempat-kerja.mjs.
import { TEMPAT_KERJA, POLA, TETAP, TANYA, PUJI, BERIKUT, DATANG, SERAHKAN, HARGA, PAMIT, TAWAR, SAMBUT, KETEMU, SALAH } from './tempat-kerja.mjs';
import { OBROLAN, OBROLAN_N5, OBROLAN_N3, obrolanTingkat, LAYANAN, LAYANAN_N5, TANYA_N5, SURUH, TEBAK, kalimatTebak, URUT, kalimatUrut, TELEPON, kalimatTelepon, CIRI, kalimatOrang, KUCING, BAYAR, KEJADIAN, TANYA_LAIN, PUJI_LAIN } from './obrolan.mjs';
const SEMUA_TANYA = [...TANYA, ...TANYA_LAIN], kembali = (n) => bacaHarga(n) + 'の お返[かえ]しです。';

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
    for (const h of harga) { pemain(bacaHarga(h) + 'です。'); if (h < 1000) pemain(kembali(1000 - h)); } for (const r of Object.values(T.rak)) pemain(r[0] + 'です。');
  }
  for (const j of Object.values(TETAP)) for (const [v, x] of Object.entries(j)) t(v, x[0]); for (const [v, jp, , jawab] of SEMUA_TANYA) { t(v, jp); pemain(jawab); }
  for (const d of Object.values(SURUH)) for (const [v, x] of Object.entries(d)) t(v, x[0]); for (const o of [...OBROLAN, ...OBROLAN_N5, ...OBROLAN_N3]) for (const g of o.giliran) { t(o.siapa, g.jp); pemain(g.benar[0]); } for (const d of [...Object.values(LAYANAN), LAYANAN_N5]) for (const x of d) { t(x[0], x[1]); pemain(x[3]); }
  for (const [n, T] of Object.entries(TEMPAT_KERJA)) { for (const k of Object.keys(T.barang)) t('c', kalimatTebak(k)[0]); for (const u of URUT[n]) t('c', kalimatUrut(T.barang, u)[0]); for (const u of TELEPON[n] || []) t('l', kalimatTelepon(T.barang, u)[0]); }
  for (const T of Object.values(TEMPAT_KERJA)) for (const b of Object.values(T.barang)) t('w', b.jp);
  for (const k of Object.keys(CIRI)) t('a', kalimatOrang(k)[0]); t('c', KUCING[0]); t('w', BAYAR[0]); t('l', BAYAR[0]); for (const k of Object.values(KEJADIAN)) t(k.siapa, k.jp); for (const [v, d] of Object.entries(PUJI_LAIN)) for (const x of d) t(v, x);
  for (const [v, d] of Object.entries(PUJI)) for (const x of d) t(v, x); for (const [v, x] of Object.entries(BERIKUT)) t(v, x); for (const [v, x] of DATANG) t(v, x);
  for (const v of ['w', 'l']) { t(v, SERAHKAN[0]); t(v, HARGA[0]); for (const p of PAMIT) t(v, p[0]); } for (const p of PAMIT) pemain(p[2]); for (const x of Object.values(TAWAR)) pemain(x[0]); pemain(SAMBUT[0]); pemain(KETEMU[0]);
  return [...m.values()];
}

/**
 * Satu shift yang susunannya berbeda-beda: 2 tamu dan beberapa urusan atasan.
 * bahan = { kata: [{ kunci, jp, kana, arti }], bunpou: [{ kunci, k, p, t }] } dari pelajaran pemain (kata yang perlu diulang ditaruh paling depan).
 * tingkat = 'N5' | 'N4' | 'N3': menentukan susah-gampangnya percakapan dan jenis tugas; bahan.tulis = kata untuk ditulis (bahanTulis).
 * pernah(kunci) = berapa kali suatu isi sudah keluar, barusan = jenis tugas di shift sebelumnya, acara = kunci KEJADIAN, pertama = shift pertama (lebih pendek).
 * Tiap tugas: jenis, siapa ('a' 'b' 'c' atasan, 'w' 'l' tamu), jp, arti, kata. Tugas tamu pertama bertanda `masuk`, terakhir `pulang`. `kunci` = catatan untuk jadwal ulang.
 */
export function susunShift({ tempat = 'konbini', tingkat = 'N3', pangkat = 0, bahan = {}, acak = Math.random, pernah = () => 0, barusan = [], acara = null, pertama = false } = {}) {
  /** Isi yang paling jarang keluar didahulukan. */
  const segar = (a, kunci) => { const n = a.map((x) => pernah(kunci(x))), m = Math.min(...n); return satu(a.filter((_, i) => n[i] === m), acak); };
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
    if (total < 1000 && acak() < 0.5) hasil.push(pilih(v, BAYAR[0], BAYAR[1], kembali(1000 - total), `Kembaliannya ${1000 - total} yen.`, ambil([1100 - total, 1050 - total, total < 900 ? 900 - total : 1200 - total].filter((n) => n !== 1000 - total), 2, acak).map((n) => [kembali(n), `Kembaliannya ${n} yen.`]), [['お返[かえ]し', 'uang kembalian'], ['千円[せんえん]', '1.000 yen']], { petunjuk: `Harganya ¥${total}, tamu bayar ¥1.000. Kembaliannya berapa?` }));
    if (acak() < 0.5) hasil.push(pamit(v)); return hasil;
  };
  const sudah = new Set(), tamuLayanan = () => { const x = segar((tingkat === 'N5' ? LAYANAN_N5 : LAYANAN[tempat]).filter((y) => !sudah.has(y)), (y) => 'layanan:' + y[1]), [v, jp, ar, b, bi, ...salah] = x; sudah.add(x); return [pilih(v, jp, ar, b, bi, salah, [[jp.replace(/[。]$/, ''), ar.replace(/[.]$/, '')], [b.replace(/[。]$/, ''), bi.replace(/[.]$/, '')]], { jejak: 'layanan:' + jp }), ...(acak() < 0.4 ? [pamit(v)] : [])]; };
  const tamuTanya = () => { const x = barang(), [v, jp, ar, k] = satu(POLA.dimana, acak), r = T.barang[x].rak; return [{ jenis: 'tunjuk', siapa: v, rak: r, jp: isi(jp, nilai(x)), arti: besar(isi(ar, nilaiId(x))), pilihan: rakLain, kata: [kataBarang(x), kataRak(r), ...k] }, pamit(v)]; };
  const kataHari = [...(bahan.kata || [])], soalHari = [...(bahan.bunpou || [])], tulisan = [...(bahan.tulis || [])];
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
    tanya: (w) => { const [, a, b, c, d] = segar(SEMUA_TANYA.filter((q) => q[0] === w && (tingkat !== 'N5' || TANYA_N5.includes(q[1]))), (q) => 'tanya:' + q[1]); return pilih(w, a, b, c, d, keliru(), [[a.replace(/[。？]$/, ''), b.replace(/[.?]$/, '') + ' (santai)'], [c.replace('。', ''), d.replace('.', '')]], { jejak: 'tanya:' + a }); },
    obrol: () => { const o = segar(obrolanTingkat(tingkat), (x) => 'obrol:' + x.id), giliran = o.giliran.map((g) => ({ jp: g.jp, arti: g.arti, benar: g.benar[0], artiBenar: g.benar[1], opsi: kocok([g.benar, ...g.salah].map(([jp, arti]) => ({ jp, arti })), acak) })); return { jenis: 'obrol', siapa: o.siapa, jp: giliran[0].jp, arti: giliran[0].arti, giliran, jejak: 'obrol:' + o.id, kata: giliran.map((g) => [g.jp.replace(/[。]$/, ''), g.arti.replace(/[.]$/, '')]) }; },
    tebak: () => { const x = segar(semua, (k) => 'tebak:' + k), [jp, arti] = kalimatTebak(x); return { jenis: 'tebak', siapa: 'c', jp, arti, barang: x, isi: kocok([x, ...ambil(semua.filter((y) => y !== x), 3, acak)], acak), jejak: 'tebak:' + x, kata: [kataBarang(x), TEBAK[x]] }; },
    urut: () => { const u = segar(URUT[tempat], (y) => `urut:${tempat}:${y}`), [jp, arti] = kalimatUrut(T.barang, u); return { jenis: 'urut', siapa: 'c', jp, arti, urutan: u, isi: kocok([...u, ...ambil(semua.filter((y) => !u.includes(y)), 1, acak)], acak), jejak: `urut:${tempat}:${u}`, kata: [['まず', 'pertama-tama'], ['次[つぎ]に', 'berikutnya'], ['最後[さいご]に', 'terakhir'], ...u.map(kataBarang)] }; },
    orang: () => { const k = segar(Object.keys(CIRI), (y) => 'orang:' + y), [jp, arti] = kalimatOrang(k); return { jenis: 'orang', siapa: 'a', jp, arti, benar: k, orang: kocok([k, ...ambil(Object.keys(CIRI).filter((y) => y !== k), 2, acak)], acak), jejak: 'orang:' + k, kata: [CIRI[k]] }; },
    kucing: () => ({ jenis: 'kucing', siapa: 'c', jp: KUCING[0], arti: KUCING[1], kali: 3, kata: [['猫[ねこ]', 'kucing'], ['捕[つか]まえる', 'menangkap']] }),
    telepon: () => { const u = segar(TELEPON[tempat], (y) => `telepon:${tempat}:${y}`), [x, n, y, m] = u, [jp, arti] = kalimatTelepon(T.barang, u), tulis = (a, b) => `${a} ${T.barang[x].id}, ${b} ${T.barang[y].id}`, lain = [[m, n], [n, m % 5 + 1], [n % 5 + 1, m]].map(([a, b]) => tulis(a, b)).filter((z) => z !== tulis(n, m)); return { jenis: 'telepon', siapa: 'l', telepon: true, jp, arti, benar: tulis(n, m), opsi: kocok([tulis(n, m), ...ambil([...new Set(lain)], 2, acak)], acak), jejak: `telepon:${tempat}:${u}`, kata: [kataBarang(x), kataBarang(y), ['もしもし', 'halo (telepon)']] }; },
    arti: (w) => { const x = kataHari.shift(), [jp, arti, k] = TETAP.arti[w], salah = ambil(kataHari.filter((y) => y.arti !== x.arti), 2, acak); return { jenis: 'arti', siapa: w, jp, arti, soal: x, opsi: kocok([x, ...salah], acak), benar: x, kunci: x.kunci, kata: [[x.jp, x.arti], k] }; },
    sebut: (w) => { const x = kataHari.shift(), [jp, arti] = SURUH.sebut[w], salah = ambil(kataHari.filter((y) => y.arti !== x.arti && y.jp !== x.jp), 2, acak); return { jenis: 'sebut', siapa: w, jp, arti, soal: x, opsi: kocok([x, ...salah], acak), benar: x, kunci: x.kunci, kata: [[x.jp, x.arti]] }; },
    tulis: (w) => { const x = tulisan.shift(), [jp, arti] = SURUH[x.cara][w]; return { jenis: 'tulis', siapa: w, jp, arti, soal: x, kata: [[x.jp, x.arti]] }; },
    memo: (w) => { const x = soalHari.shift(), [jp, arti, k] = TETAP.memo[w]; return { jenis: 'memo', siapa: w, jp, arti, soal: x, opsi: kocok(x.p, acak), benar: x.p[0], kunci: x.kunci, kata: [k] }; },
  };
  const kolam = kocok(['tumpuk', 'bersih', 'tanya', 'ambil', 'orang', ...(tingkat === 'N5' ? [] : ['tebak', 'urut']), ...(TELEPON[tempat] ? ['telepon'] : [])], acak).sort((a, b) => barusan.includes(a) - barusan.includes(b));   // yang tidak keluar di shift lalu didahulukan
  const jenis = [satu(['ambil', 'tata'], acak), ...kolam.slice(0, pertama ? 1 : pangkat >= 3 ? 3 : 2), 'obrol', ...(acara === 'kucing' ? ['kucing'] : [])];
  if (kataHari.length >= 3) jenis.push('arti'); if (kataHari.length >= 12 && (tingkat === 'N5' || pangkat >= 2)) jenis.push('arti');
  if (kataHari.length >= 14 && (tingkat !== 'N3' || acak() < 0.5)) jenis.push('sebut'); if (tulisan.length && (tingkat !== 'N3' || acak() < 0.5)) jenis.push('tulis'); if (tulisan.length > 1 && tingkat === 'N5' && !pertama) jenis.push('tulis'); if (soalHari.length) jenis.push('memo');
  const w = []; while (w.length < jenis.length) w.push(...kocok(['a', 'b', 'c'], acak)); jenis.sort((a, b) => /arti|sebut/.test(b) - /arti|sebut/.test(a));
  const blokBos = jenis.map((j, i) => [urusan[j](w[i])]), tamu = kocok([tamuBeli, tamuLayanan, ...(pertama ? [] : [satu([tamuTanya, tamuBeli, tamuLayanan], acak)]), ...(acara === 'sibuk' ? [tamuBeli, tamuTanya] : [])], acak).map((f) => { const b = f(); b[0].masuk = true; b[b.length - 1].pulang = true; return b; });
  return kocok([...blokBos, ...tamu], acak).flat();
}

/** Kejadian khusus untuk shift ini, atau null. Tidak pernah dua shift berturut-turut. */
export function pilihKejadian({ pangkat, shift, lalu, acak = Math.random }) { return shift < 2 || lalu || acak() > 0.5 ? null : satu(['sibuk', 'kucing', ...(pangkat >= 1 ? ['gelap'] : [])], acak); }

export const NYAWA = 3;
/** Bintang 0-3 dan gaji dari hasil satu shift. `beres` = tugas harian hari ini sudah selesai: gaji dobel. */
export function hitungHasil({ tugas, salah, bantuan, nyawa, pangkat = 0, beres = false }) {
  const lulus = nyawa > 0, bintang = !lulus ? 0 : salah === 0 && bantuan <= 1 ? 3 : salah <= 2 ? 2 : 1, dasar = lulus ? tugas * 10 + bintang * 20 + pangkat * 20 : tugas * 5;
  return { lulus, bintang, gaji: beres ? dasar * 2 : dasar };
}
/** Tumpuk: kotak mendarat bila pusatnya tidak bergeser lebih dari 60% lebar kotak di bawahnya. */
export const mendarat = (x, dasar, lebar) => Math.abs(x - dasar) <= lebar * 0.6;
