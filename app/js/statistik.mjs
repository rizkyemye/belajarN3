// Statistik akurasi per kemampuan (kosakata, kanji, bunpou, bacaan, mendengar). Murni: keadaan = { kemampuan: { b: benar, t: total } }.

const PETA = { mirip: 'kosakata', pakai: 'kosakata', 'jp-id': 'kosakata', 'id-jp': 'kosakata', 'kanji-kana': 'kosakata', 'arti-kanji': 'kosakata', 'kanji-arti': 'kosakata', on: 'kanji', kun: 'kanji', lengkapi: 'bunpou', bintang: 'bunpou', dokkai: 'bacaan', dengar: 'mendengar', kalimat: 'menulis' };
export const NAMA = { kosakata: 'Kosakata', kanji: 'Kanji', bunpou: 'Bunpou', bacaan: 'Bacaan', mendengar: 'Mendengar', menulis: 'Menulis kalimat' };
export const kelompokSoal = (tipe) => PETA[tipe] || null;

export function catatStat(state, tipe, betul) {
  const k = kelompokSoal(tipe);
  if (!k) return state;
  const e = state[k] || { b: 0, t: 0 };
  return { ...state, [k]: { b: e.b + (betul ? 1 : 0), t: e.t + 1 } };
}

/** Gabungan dua perangkat: angka terbesar per kolom (hitungan hanya bertambah). */
export function gabungStat(a, b) {
  const hasil = {};
  for (const sumber of [a || {}, b || {}]) for (const [k, e] of Object.entries(sumber)) {
    if (!e || !Number.isInteger(e.b) || !Number.isInteger(e.t)) continue;
    const l = hasil[k] || { b: 0, t: 0 };
    hasil[k] = { b: Math.max(l.b, e.b), t: Math.max(l.t, e.t) };
  }
  return Object.fromEntries(Object.keys(hasil).sort().map((k) => [k, hasil[k]]));
}

/** Baris persen per kemampuan (urut tetap) dan fokus = persen terendah di antara yang sudah >= `minimal` soal. */
export function ringkasStat(state, minimal = 10) {
  const baris = Object.keys(NAMA).filter((k) => state[k] && state[k].t > 0).map((k) => ({ kunci: k, nama: NAMA[k], persen: Math.round((state[k].b / state[k].t) * 100), total: state[k].t }));
  const layak = baris.filter((x) => x.total >= minimal).sort((a, b) => a.persen - b.persen);
  return { baris, fokus: layak[0] || null };
}
