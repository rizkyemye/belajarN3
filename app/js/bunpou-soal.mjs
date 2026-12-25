// Latihan bunpou gaya JLPT: lengkapi kalimat (＿) dan soal bintang (★ = satu dari empat potongan, biasanya yang ketiga). Murni.
// `bank` = { lengkapi: [{d, k, p:[benar, salah, salah, salah], t}], bintang: [{d, pre, c:[4 potongan berurutan benar], post, t}] }.
// `d` = hari soal itu terbuka (pola tata bahasanya sudah dipelajari). `pola` (opsional) = pola dari hari lain yang diuji, untuk penjelasan.

import { INTERVAL } from './srs.mjs';

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const terbuka = (daftar, hari) => (daftar || []).filter((x) => x.d <= hari);
/**
 * Pilih `jumlah` soal. `sejarah` = { srs, salah }: srs = { kunci: { kotak, jatuh } } (semua soal yang pernah dijawab),
 * salah = kunci yang pernah salah dan sudah waktunya diulang. Urutan:
 *   1) yang pernah salah, paling banyak `maksUlang`  2) yang belum pernah muncul, pola terbaru dulu  3) yang paling lama tidak muncul.
 * Tanpa ini soal kemarin selalu terpilih lagi, karena jawaban benar pun dijadwalkan ulang besok.
 */
const pilihSoal = (daftar, kunciDari, jumlah, maksUlang, sejarah, acak) => {
  const srs = (sejarah && sejarah.srs) || {}, salah = new Set((sejarah && sejarah.salah) || []);
  const terakhir = (x) => { const e = srs[kunciDari(x)]; return e.jatuh - (INTERVAL[Math.min(e.kotak, INTERVAL.length - 1)] || 0); };
  const a = kocok(daftar, acak);
  const ulang = a.filter((x) => salah.has(kunciDari(x))).slice(0, maksUlang);
  const sisa = a.filter((x) => !ulang.includes(x)), baru = sisa.filter((x) => !srs[kunciDari(x)] && !salah.has(kunciDari(x))), lama = sisa.filter((x) => !baru.includes(x));
  const kapan = (x) => (srs[kunciDari(x)] ? terakhir(x) : -Infinity);
  return [...ulang, ...baru.sort((x, y) => y.d - x.d), ...lama.sort((x, y) => kapan(x) - kapan(y))].slice(0, jumlah);
};
const kunciLengkapi = (x) => `bp:${x.k}`;
const kunciBintang = (x) => `bp:${x.pre}${x.c.join('')}${x.post}`;

/** Bank tanpa soal Hari 1 selama bunpou Hari 1 (tambahan, tidak wajib) belum dibaca: yang belum dipelajari tidak diujikan di gerbang nilai. */
export function bankDipelajari(bank, progres) {
  if (!bank || !progres || progres.selesaiLangkah(1).includes('bunpou')) return bank;
  const buang = (daftar) => daftar.filter((x) => x.d !== 1);
  return { ...bank, lengkapi: buang(bank.lengkapi), bintang: buang(bank.bintang) };
}

export const jumlahTersedia = (bank, hari) => (bank ? { lengkapi: terbuka(bank.lengkapi, hari).length, bintang: terbuka(bank.bintang, hari).length } : { lengkapi: 0, bintang: 0 });

function soalLengkapi(x, acak) {
  const pilihan = kocok(x.p, acak);
  return { tipe: 'lengkapi', label: 'Lengkapi kalimat', tanya: x.k, pilihan, benar: pilihan.indexOf(x.p[0]), kunci: kunciLengkapi(x), d: x.d, contoh: x.k.replace('＿', x.p[0]), contohArti: x.t, pola: x.pola };
}

/** `slot` = tempat ★ (0..3). Bawaannya slot ketiga; soal yang muncul lagi memakai slot lain supaya jawabannya tidak bisa dihafal. */
function soalBintang(x, acak, slot = 2) {
  const pilihan = kocok(x.c, acak);
  return { tipe: 'bintang', label: 'Soal bintang ★: pilih yang masuk ke ★', tanya: `${x.pre}${[0, 1, 2, 3].map((i) => (i === slot ? '★' : '＿')).join(' ')}${x.post}`, pilihan, benar: pilihan.indexOf(x.c[slot]), urutan: x.c, slot, kunci: kunciBintang(x), d: x.d, contoh: x.pre + x.c.join('') + x.post, contohArti: x.t, pola: x.pola };
}

/**
 * Paket latihan: `lengkapi` soal lengkapi kalimat, lalu `bintang` soal bintang, dari soal hari `dari`..`hari`. `sejarah`: lihat pilihSoal.
 * Bawaan `dari` = 1 (semua yang sudah terbuka). Satu kalimat tidak muncul di dua jenis sekaligus selama soal lain masih cukup.
 */
export function paketBunpou(bank, hari, { lengkapi = 5, bintang = 5, maksUlang = [2, 2], dari = 1 } = {}, acak = Math.random, sejarah = null) {
  if (!bank || !(hari >= 1)) return [];
  const srs = (sejarah && sejarah.srs) || {}, buka = (daftar) => terbuka(daftar, hari).filter((x) => x.d >= dari && !(dari > 1 && x.u));
  const a = pilihSoal(buka(bank.lengkapi), kunciLengkapi, lengkapi, maksUlang[0], sejarah, acak);
  const teks = new Set(a.map((x) => x.k.replace('＿', x.p[0]))), semua = buka(bank.bintang), lain = semua.filter((x) => !teks.has(x.pre + x.c.join('') + x.post));
  return [
    ...a.map((x) => soalLengkapi(x, acak)),
    ...pilihSoal(lain.length >= bintang ? lain : semua, kunciBintang, bintang, maksUlang[1], sejarah, acak).map((x) => soalBintang(x, acak, srs[kunciBintang(x)] ? [1, 3, 2, 0][Math.floor(acak() * 4)] : 2)),
  ];
}
/** Soal bunpou harian: hanya pola hari itu. Hari tanpa pola baru (`adaPola` false) = ulangan: soal hari itu dulu, lalu pola lama. */
export const paketHarian = (bank, hari, adaPola, acak = Math.random, sejarah = null) => paketBunpou(bank, hari, { dari: adaPola ? hari : 1 }, acak, sejarah);

/** Penjelasan jawaban: pola hari `s.d` yang muncul di kalimat benar (atau semua pola hari itu), dengan arti dan rumusnya. `polaHari` = [{front, back}]. */
export function jelaskanBunpou(s, polaHari, rumus) {
  if (!polaHari || !polaHari.length) return '';
  const tepat = s.pola && polaHari.filter((p) => p.front === s.pola);   // soal menyebut polanya sendiri
  const batang = (f) => String(f).replace(/[〜～]/g, '').split(/[／/・]/).map((x) => x.trim()).filter(Boolean);
  const cocok = tepat && tepat.length ? tepat : polaHari.filter((p) => batang(p.front).some((b) => String(s.contoh || '').includes(b)));
  return (cocok.length ? cocok : polaHari).map((p) => {
    const r = rumus ? rumus(p.front) : '';
    return `Pola: ${p.front} — ${String(p.back).split('\n\n')[0]}${r ? `\nRumus: ${r}` : ''}`;
  }).join('\n');
}

/** Kenapa pilihan ke-`pilih` salah. Lengkapi: fungsi, rumus, dan contoh pengecohnya (`kamus['salah>benar']` menang atas `kamus.salah`). Bintang: urutan benar dan slot potongan itu. '' bila benar, kosong, atau tak ada datanya. */
export function jelaskanSalah(s, pilih, kamus) {
  if (s.alasan) return s.alasan;   // soal kosakata membawa penjelasannya sendiri, ditampilkan juga saat benar
  if (pilih === null || pilih === undefined || pilih === s.benar) return '';
  const p = s.pilihan[pilih], benar = s.pilihan[s.benar];
  if (s.tipe === 'bintang' && s.urutan) {
    const i = s.urutan.indexOf(p);
    const tetangga = i > 0 ? `sesudah 「${s.urutan[i - 1]}」` : `sebelum 「${s.urutan[1]}」`;
    return `Urutan benar: ${s.urutan.map((x, n) => (n === (s.slot ?? 2) ? '★' : '') + x).join(' → ')}\n「${p}」 masuk ke slot ${i + 1}, ${tetangga}, jadi bukan di ★.`;
  }
  const e = s.tipe === 'lengkapi' && kamus && (kamus[`${p}>${benar}`] || kamus[p]);
  return e ? `Kenapa bukan 「${p}」? 「${p}」 ${e.f}.\nRumus 「${p}」: ${e.r}\nContoh: ${e.c} (${e.a})` : '';
}
