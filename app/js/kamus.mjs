// Kamusku: kata yang disimpan sendiri, dengan jadwal ulang. Keadaan = { tulisan: { k: kana, a: arti, w: waktu ubah (ms), kotak, jatuh, h?: 1 bila dihapus } }. Murni.
import { INTERVAL } from './srs.mjs';

export const MAKS_KAMUS = 500;
const sah = (e) => e && typeof e === 'object' && typeof e.a === 'string' && typeof e.k === 'string' && Number.isFinite(e.w);

export const simpanKata = (state, { tulis, kana = '', arti }, hari, kini) => ({ ...state, [tulis]: { k: kana, a: arti, w: kini, kotak: 0, jatuh: hari + 1 } });
/** Penanda hapus disimpan supaya kata tidak hidup lagi dari perangkat lain. */
export const hapusKata = (state, tulis, kini) => (state[tulis] ? { ...state, [tulis]: { k: '', a: '', w: kini, h: 1 } } : state);
export const tersimpan = (state, tulis) => !!state[tulis] && !state[tulis].h;

/** Hasil latihan: salah = kembali ke awal (besok), benar = jeda makin panjang. */
export function catatLatihan(state, tulis, betul, hari, kini) {
  if (!tersimpan(state, tulis)) return state;
  const e = state[tulis], kotak = betul ? Math.min(INTERVAL.length, (e.kotak || 0) + 1) : 0;
  return { ...state, [tulis]: { ...e, w: kini, kotak, jatuh: hari + INTERVAL[Math.min(kotak, INTERVAL.length - 1)] } };
}

/** Terbaru dulu. */
export const daftarKamus = (state) => Object.keys(state || {}).filter((t) => tersimpan(state, t)).map((t) => ({ tulis: t, kana: state[t].k, arti: state[t].a, hafal: (state[t].kotak || 0) >= INTERVAL.length, w: state[t].w, jatuh: state[t].jatuh || 0 })).sort((a, b) => b.w - a.w);
export const tempoKamus = (state, hari) => daftarKamus(state).filter((e) => e.jatuh <= hari).sort((a, b) => a.jatuh - b.jatuh);
/** Bentuk kartu kosakata, supaya bisa dipakai pembuat soal. */
export const kartuKamus = (e) => ({ front: e.tulis, back: e.kana ? `${e.kana} - ${e.arti}` : e.arti, kata_kana: e.kana, kata_kanji: e.tulis, jenis: 'kotoba' });

/** Gabungan dua perangkat: perubahan terakhir menang; paling banyak MAKS_KAMUS catatan terbaru. */
export function gabungKamus(a, b) {
  const hasil = {};
  for (const s of [a, b]) for (const [t, e] of Object.entries(s && typeof s === 'object' && !Array.isArray(s) ? s : {})) if (t && sah(e) && (!hasil[t] || e.w > hasil[t].w)) hasil[t] = e;
  return Object.fromEntries(Object.entries(hasil).sort((x, y) => y[1].w - x[1].w).slice(0, MAKS_KAMUS).sort((x, y) => (x[0] < y[0] ? -1 : 1)));
}

const UNIT = /<ruby>([^<]*)<rt>[^<]*<\/rt><\/ruby>|&[a-z]+;|[\s\S]/gu;
/** Bungkus kata di html satu baris (boleh ber-ruby). `letak` = [[mulai, panjang, nomor], ...] menurut teks polos. Ruby yang terpotong ikut utuh. */
export function htmlKetuk(html, letak) {
  if (!letak || !letak.length) return html;
  let h = '', pos = 0, i = 0, buka = false;
  for (const m of html.matchAll(UNIT)) {
    const panjang = m[1] === undefined ? 1 : m[1].length;
    while (i < letak.length && letak[i][0] + letak[i][1] <= pos) { if (buka) { h += '</span>'; buka = false; } i++; }
    if (!buka && i < letak.length && letak[i][0] < pos + panjang) { h += `<span class="ketuk" role="button" tabindex="0" data-kata="${letak[i][2]}">`; buka = true; }
    h += m[0]; pos += panjang;
  }
  return h + (buka ? '</span>' : '');
}
