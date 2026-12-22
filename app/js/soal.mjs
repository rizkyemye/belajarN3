// Pembuat soal pilihan ganda dari kartu kosakata v2. Murni: acak disuntikkan.

export const TIPE = ['jp-id', 'id-jp', 'kanji-kana', 'arti-kanji', 'kanji-arti'];

const ADA_KANJI = /[\u3400-\u9fff]/;
const KANA_SAJA = /^[\u3041-\u309f\u30a0-\u30ffー・〜～\s]+$/;
const cache = new WeakMap();

/** Pecah kartu mentah menjadi bagian yang dipakai soal. Data asli tidak seragam, jadi semua bidang bisa kosong. */
export function uraiKata(k) {
  if (cache.has(k)) return cache.get(k);
  const baris = String(k.back || '').split('\n');
  const awal = (baris[0] || '').trim();
  const m = /^(.+?) - (.+)$/.exec(awal);
  let kana = null, arti = awal;
  if (m && KANA_SAJA.test(m[1])) { kana = m[1].trim(); arti = m[2].trim(); }
  const front = String(k.front || '').trim();
  if (!kana && k.kata_kana && KANA_SAJA.test(k.kata_kana)) kana = k.kata_kana.trim();
  if (!kana && front && KANA_SAJA.test(front)) kana = front;
  const kanji = ADA_KANJI.test(front) ? front : ADA_KANJI.test(k.kata_kanji || '') ? k.kata_kanji.trim() : null;
  const i = baris.findIndex((b) => b.includes('【Contoh Kalimat】'));
  const contoh = i >= 0 ? (baris[i + 1] || '').trim() : '';
  const contohArti = i >= 0 ? (baris[i + 2] || '').trim().replace(/^\(|\)$/g, '') : '';
  const hasil = { front, kanji, kana, arti, contoh, contohArti };
  cache.set(k, hasil);
  return hasil;
}

/** Hari pertama soal bertipe kanji dibuka. N5 menunggu kana selesai dipelajari; tingkat lain langsung. */
export const hariMulaiKanji = (level) => (level === 'N5' ? 8 : 1);
const TIPE_KANJI = ['kanji-kana', 'arti-kanji', 'kanji-arti'];

export function tipeTersedia(k) {
  const u = uraiKata(k);
  if (!u.arti) return [];
  const t = [];
  if (u.kana || u.kanji) t.push('jp-id');
  if (u.kana) t.push('id-jp');
  if (u.kanji && u.kana) t.push('kanji-kana');
  if (u.kanji) t.push('arti-kanji', 'kanji-arti');
  return t;
}

const SPEC = {
  'jp-id': { tanya: (u) => u.kana || u.kanji, label: 'Apa artinya?', opsi: (u) => u.arti, sama: (a, b) => a.arti === b.arti },
  'id-jp': { tanya: (u) => u.arti, label: 'Bacaan Jepang yang tepat?', opsi: (u) => u.kana, sama: (a, b) => a.kana === b.kana },
  'kanji-kana': { tanya: (u) => u.kanji, label: 'Bagaimana cara bacanya?', opsi: (u) => u.kana, sama: (a, b) => a.kana === b.kana },
  'arti-kanji': { tanya: (u) => u.arti, label: 'Kanji yang tepat?', opsi: (u) => u.kanji, sama: (a, b) => a.kanji === b.kanji },
  'kanji-arti': { tanya: (u) => u.kanji, label: 'Apa artinya?', opsi: (u) => u.arti, sama: (a, b) => a.arti === b.arti },
};

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Satu soal 4 pilihan, atau null bila kata/kolam tidak memungkinkan. */
export function buatSoal(kata, tipe, kolam, acak = Math.random) {
  if (!tipeTersedia(kata).includes(tipe)) return null;
  const s = SPEC[tipe], u = uraiKata(kata);
  const benarTeks = s.opsi(u);
  const dipakai = new Set([benarTeks]);
  const pengecoh = [];
  for (const c of kocok(kolam, acak)) {
    if (pengecoh.length === 3) break;
    if (c === kata) continue;
    const cu = uraiKata(c), teks = s.opsi(cu);
    if (!teks || dipakai.has(teks) || s.sama(u, cu)) continue;
    dipakai.add(teks);
    pengecoh.push(teks);
  }
  if (pengecoh.length < 3) return null;
  const pilihan = kocok([benarTeks, ...pengecoh], acak);
  return { tipe, label: s.label, tanya: s.tanya(u), pilihan, benar: pilihan.indexOf(benarTeks), kunci: u.front, contoh: u.contoh, contohArti: u.contohArti };
}

/**
 * `jumlah` soal dari `daftar`. Kata di `sering` (pernah salah) berpeluang 3x lebih besar.
 * Jenis soal dibagi merata. Kata baru diulang hanya bila `jumlah` melebihi banyak kata.
 */
export function buatPaket(daftar, jumlah, kolam, acak = Math.random, sering = [], { tanpaKanji = false } = {}) {
  if (!daftar.length) return [];
  const bobot = (k) => (sering.includes(uraiKata(k).front) ? 3 : 1);
  const hasil = [], pakai = {};
  let sisa = [], gagal = 0;
  while (hasil.length < jumlah && gagal <= daftar.length * 3) {
    if (!sisa.length) sisa = [...daftar].map((k) => ({ k, kunci: acak() / bobot(k) })).sort((a, b) => a.kunci - b.kunci).map((x) => x.k);
    const kata = sisa.shift();
    const urut = kocok(tipeTersedia(kata).filter((t) => !(tanpaKanji && TIPE_KANJI.includes(t))), acak).sort((a, b) => (pakai[a] || 0) - (pakai[b] || 0));
    let soal = null;
    for (const t of urut) { soal = buatSoal(kata, t, kolam, acak); if (soal) { pakai[t] = (pakai[t] || 0) + 1; break; } }
    if (soal) hasil.push(soal); else gagal++;
  }
  return kocok(hasil, acak);
}
