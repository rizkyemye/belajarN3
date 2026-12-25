// Perjalanan ke tempat kerja: petunjuk arah dan kereta. Murni; larinya di lari.mjs, dunianya di konbini/jalan3d.mjs.
// Kalimat: 漢字[かな]. Suara: w = Ollie yang menemani (santai) dan pengumuman kereta, a = atasan saat tiba, pw dan pl = pemain (sopan).
import { TERIAK } from './lari.mjs';
const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }, satu = (a, acak) => a[Math.floor(acak() * a.length)], polos = (t) => t.replace(/\[[^\]]*\]/g, '');
export const KENDARAAN = { konbini: 'kaki', ramen: 'sepeda', eki: 'kereta' };
export const ARAH = { kiri: ['左[ひだり]', 'kiri'], lurus: ['まっすぐ', 'lurus'], kanan: ['右[みぎ]', 'kanan'] };
export const PATOKAN = { pos: ['郵便局[ゆうびんきょく]', 'kantor pos'], bank: ['銀行[ぎんこう]', 'bank'], bunga: ['花屋[はなや]', 'toko bunga'], buku: ['本屋[ほんや]', 'toko buku'], sakit: ['病院[びょういん]', 'rumah sakit'], taman: ['公園[こうえん]', 'taman'] };
export const STASIUN = [['上野[うえの]', 'Ueno'], ['新宿[しんじゅく]', 'Shinjuku'], ['渋谷[しぶや]', 'Shibuya'], ['品川[しながわ]', 'Shinagawa']];
const PERINTAH = {
  berikut: (a) => [`次[つぎ]の 角[かど]を ${ARAH[a][0]}に 曲[ま]がって。`, `Belok ${ARAH[a][1]} di tikungan berikutnya.`],
  lurus: () => ['このまま まっすぐ 行[い]って。', 'Lurus terus aja.'],
  patokan: (a, t) => [`${PATOKAN[t][0]}の 角[かど]を ${ARAH[a][0]}に 曲[ま]がって。`, `Belok ${ARAH[a][1]} di tikungan ${PATOKAN[t][1]}.`],
  kedua: (a) => [`二[ふた]つ目[め]の 角[かど]を ${ARAH[a][0]}に 曲[ま]がって。`, `Belok ${ARAH[a][1]} di tikungan kedua.`],
  lewat: (a, t) => [`${PATOKAN[t][0]}の 前[まえ]を 通[とお]って、次[つぎ]の 角[かど]を ${ARAH[a][0]}に 曲[ま]がって。`, `Lewatin ${PATOKAN[t][1]}, terus belok ${ARAH[a][1]} di tikungan berikutnya.`],
};
const NAIK = (n, [s, id]) => [`${n}番線[ばんせん]の 電車[でんしゃ]に 乗[の]って、${s}で 降[お]りて。`, `Naik kereta di jalur ${n}, turun di ${id}.`], BERHENTI = ([s, id]) => [`次[つぎ]は、${s}、${s}です。`, `Berikutnya, ${id}, ${id}.`], PINTU = (a) => [`お出口[でぐち]は ${a === 'kiri' ? '左側[ひだりがわ]' : '右側[みぎがわ]'}です。`, `Pintu keluar di sebelah ${a}.`];
export const LAMPU = { merah: ['赤[あか]だから、待[ま]ちます。', 'Merah, jadi aku tunggu.'], hijau: ['青[あお]だから、渡[わた]ります。', 'Hijau, jadi aku menyeberang.'] };   // lampu hijau disebut 青
export const TIBA = { tepat: ['おはよう。早[はや]いね！', 'Pagi. Cepet, ya!', 'おはようございます。', 'Selamat pagi.'], telat: ['遅[おそ]いぞ！ 何[なに] してたんだ？', 'Telat! Ngapain aja?', 'すみません、遅[おそ]くなりました。', 'Maaf, saya terlambat.'] };
const TURUN = [['降[お]ります', 'Turun'], ['まだです', 'Belum']];

/** Semua ucapan yang mungkin muncul, untuk direkam. */
export function ucapanJalan() {
  const h = [], t = (v, x) => h.push({ v, jp: x[0] }), p = (jp) => { t('pw', [jp]); t('pl', [jp]); }; t('w', PERINTAH.lurus());
  for (const a of ['kiri', 'kanan']) { t('w', PERINTAH.berikut(a)); t('w', PERINTAH.kedua(a)); t('w', PINTU(a)); for (const k of Object.keys(PATOKAN)) { t('w', PERINTAH.patokan(a, k)); t('w', PERINTAH.lewat(a, k)); } }
  for (const s of STASIUN) { t('w', BERHENTI(s)); for (const n of [1, 2, 3]) t('w', NAIK(n, s)); } for (const x of Object.values(TERIAK)) t('w', x); for (const x of Object.values(LAMPU)) p(x[0]); for (const x of Object.values(TIBA)) { t('a', x); p(x[2]); }
  return [...new Map(h.map((x) => [x.v + x.jp, x])).values()];
}
/**
 * Hasil { kendaraan, langkah }. Jenis langkah:
 *  simpang { benar, patokan: [kiri, kanan], perintah: { siapa, jp, arti }, baru, kenapa }  perintah tetap berlaku sampai belokannya; baru = diucapkan di sini
 *  lampu   (penyeberangan sebelum simpang berikutnya)
 *  peron   { perintah, benar: 1-3 }      turun { siapa, jp, arti, benar: jp, opsi, tujuan }      pintu { siapa, jp, arti, benar: 'kiri' | 'kanan' }
 */
export function buatPerjalanan({ tempat, pangkat = 0, acak = Math.random }) {
  const kendaraan = KENDARAAN[tempat], semua = Object.keys(PATOKAN), jadi = (x, siapa = 'w') => ({ siapa, jp: x[0], arti: x[1] }), belok = () => satu(['kiri', 'kanan'], acak);
  const tanpa = (t) => kocok(semua.filter((k) => k !== t), acak), simpang = (benar, perintah, baru, patokan, kenapa) => ({ jenis: 'simpang', benar, perintah, baru, patokan, kenapa: kenapa || `${polos(ARAH[benar][0])} (${ARAH[benar][0].replace(/.*\[|\]/g, '')}) = ${ARAH[benar][1]}.` }), nama = (t) => `${polos(PATOKAN[t][0])} (${PATOKAN[t][1]})`;
  const rute = {
    berikut: () => { const a = belok(), p = tanpa(); return [simpang(a, jadi(PERINTAH.berikut(a)), true, [p[0], p[1]])]; },
    lurus: () => { const p = tanpa(); return [simpang('lurus', jadi(PERINTAH.lurus()), true, [p[0], p[1]])]; },
    patokan: () => { const a = belok(), t = satu(semua, acak), p = tanpa(t), c = jadi(PERINTAH.patokan(a, t)), sudut = a === 'kiri' ? [t, p[0]] : [p[0], t]; return acak() < 0.5 ? [simpang('lurus', c, true, [p[1], p[2]], `Belum di sini. Cari ${nama(t)} dulu.`), simpang(a, c, false, sudut)] : [simpang(a, c, true, sudut)]; },
    kedua: () => { const a = belok(), p = tanpa(), c = jadi(PERINTAH.kedua(a)); return [simpang('lurus', c, true, [p[0], p[1]], 'Ini baru tikungan pertama. Lurus dulu.'), simpang(a, c, false, [p[2], p[3]])]; },
    lewat: () => { const a = belok(), t = satu(semua, acak), p = tanpa(t), c = jadi(PERINTAH.lewat(a, t)); return [simpang('lurus', c, true, kocok([t, p[0]], acak), `Lewati ${nama(t)} dulu, jadi lurus.`), simpang(a, c, false, [p[1], p[2]])]; },
  };
  const pola = kendaraan === 'kereta' ? ['patokan', pangkat ? 'lewat' : 'berikut'] : kendaraan === 'sepeda' ? ['patokan', 'kedua', 'lewat'] : pangkat ? ['patokan', 'kedua', 'berikut'] : ['berikut', 'lurus', 'patokan'], blok = kocok(pola, acak).map((n) => rute[n]());
  const langkah = [...blok[0], ...(blok[2] || []), { jenis: 'lampu' }, ...blok[1]];
  if (kendaraan === 'kereta') {
    const st = kocok(STASIUN, acak), n = 1 + Math.floor(acak() * 3), henti = 1 + Math.floor(acak() * 2), tujuan = st[henti], sisi = belok(), opsi = TURUN.map(([jp, arti]) => ({ jp, arti }));
    langkah.push({ jenis: 'peron', perintah: jadi(NAIK(n, tujuan)), benar: n }); for (let i = 0; i <= henti; i++) langkah.push({ jenis: 'turun', ...jadi(BERHENTI(st[i]), 'w'), benar: TURUN[i === henti ? 0 : 1][0], opsi, tujuan: tujuan[1] }); langkah.push({ jenis: 'pintu', ...jadi(PINTU(sisi), 'w'), benar: sisi });
  }
  return { kendaraan, langkah };
}
/** Jam di layar: berangkat 8.45, masuk 9.00. Tiap 12 detik = 1 menit, salah jalan = 3 menit, menabrak = 1 menit. */
export function jamKerja({ detik, salah, tabrak = 0, awal = 0 }) { const m = 45 - awal + Math.floor(detik / 12) + salah * 3 + tabrak; return { teks: `${8 + Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`, tepat: m <= 60 }; }
export const bonusTiba = ({ tepat, salah }) => (tepat ? 30 + (salah ? 0 : 20) : 0);
