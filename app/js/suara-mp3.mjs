// Pemutar suara percakapan dari mp3 (ElevenLabs, dibuat dengan tools/buat-suara.mjs). Bila mp3 belum ada atau gagal diputar,
// jatuh ke suara bawaan peramban (ucap.mjs), jadi aman dipakai sebelum berkasnya dibuat.
import { ucapJepang } from './ucap.mjs';

const DASAR = new URL('../../aset/suara/', import.meta.url).href;

/** Daftar url mp3 untuk soal dialog bila SEMUA barisnya ada di indeks; selain itu null. Murni. */
export function urlBerkas(soal, indeks, dasar = DASAR) {
  if (!soal || !soal.suaraId || !Array.isArray(soal.suara) || !Array.isArray(indeks)) return null;
  const nama = soal.suara.map((_, i) => `${soal.suaraId}-${i + 1}.mp3`);
  if (!nama.every((n) => indeks.includes(n))) return null;
  const tanya = `${soal.suaraId}-tanya.mp3`;
  return [...nama, ...(indeks.includes(tanya) ? [tanya] : [])].map((n) => dasar + n);   // pertanyaan di akhir bila ada
}

let indeksP = null;
const muatIndeks = () => (indeksP ||= fetch(DASAR + 'indeks.json').then((r) => (r.ok ? r.json() : null)).catch(() => null));
let aktif = [];
const hentikan = () => { for (const a of aktif) { try { a.pause(); } catch (e) { /* abaikan */ } } aktif = []; };

/** Hentikan semua suara soal (mp3 dan suara bawaan). */
export function hentikanSuara() {
  hentikan();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** Putar suara soal: mp3 bila ada, kalau tidak suara bawaan. */
export async function ucapSoal(soal) {
  hentikan();
  if (typeof Audio === 'undefined') return ucapJepang(soal.suara);
  const urls = urlBerkas(soal, await muatIndeks());
  if (!urls) return ucapJepang(soal.suara);
  try {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    const token = (aktif = []);
    for (const u of urls) {
      if (aktif !== token) return true;            // diputar ulang / dihentikan
      const a = new Audio(u);
      token.push(a);
      await new Promise((ok, gagal) => { a.addEventListener('ended', ok, { once: true }); a.addEventListener('error', gagal, { once: true }); a.play().catch(gagal); });
    }
    return true;
  } catch (e) {
    hentikan();
    return ucapJepang(soal.suara);
  }
}
