// Pemutar suara percakapan dari mp3 (ElevenLabs, dibuat dengan tools/buat-suara.mjs). Bila mp3 belum ada atau gagal diputar,
// jatuh ke suara bawaan peramban (ucap.mjs), jadi aman dipakai sebelum berkasnya dibuat.
import { ucapJepang } from './ucap.mjs';
import { idKalimat, idKata, bacaanKata } from './dengar.mjs';

const DASAR = new URL('../../aset/suara/', import.meta.url).href;

/** Daftar url mp3 untuk soal dialog bila SEMUA barisnya ada di indeks; selain itu null. Murni. */
export function urlBerkas(soal, indeks, dasar = DASAR) {
  if (soal && soal.berkas) return Array.isArray(indeks) && soal.berkas.every((n) => indeks.includes(n)) ? soal.berkas.map((n) => dasar + n) : null;
  if (!soal || !soal.suaraId || !Array.isArray(soal.suara) || !Array.isArray(indeks)) return null;
  const nama = soal.suara.map((_, i) => `${soal.suaraId}-${i + 1}.mp3`);
  if (!nama.every((n) => indeks.includes(n))) return null;
  const tanya = `${soal.suaraId}-tanya.mp3`;
  const q = indeks.includes(tanya) ? [tanya] : [];
  return [...(panjang(soal.suaraId) ? q : []), ...nama, ...q].map((n) => dasar + n);   // pertanyaan di akhir; percakapan panjang juga di awal, seperti JLPT
}
const panjang = (id) => /^hp-/.test(id);

/** Percakapan harian: yang panjang dipakai begitu semua rekamannya (baris + pertanyaan) ada, selain itu yang lama. Murni. */
export function pilihPercakapan(lama, baru, indeks) {
  const ada = new Set(indeks || []);
  return (lama || []).map((d, i) => {
    const p = (baru || [])[i];
    return p && p.baris.every((_, n) => ada.has(`${p.id}-${n + 1}.mp3`)) && ada.has(`${p.id}-tanya.mp3`) ? p : d;
  });
}

let indeksP = null;
export const muatIndeks = () => (indeksP ||= fetch(DASAR + 'indeks.json').then((r) => (r.ok ? r.json() : null)).catch(() => null));

/**
 * Pemutar berurutan dengan satu elemen audio. iPhone hanya mengizinkan elemen yang pernah diputar lewat ketukan,
 * jadi membuat elemen baru per baris akan diblokir mulai baris kedua. Hasil: 'selesai' | 'dihentikan' | 'diblokir' | 'gagal'.
 */
export function buatPemutar(buatEl) {
  let el = null, akhiri = null;
  const siap = () => {
    if (!el) {
      el = buatEl();
      el.addEventListener('ended', () => akhiri && akhiri('ok'));
      el.addEventListener('error', () => akhiri && akhiri('gagal'));
    }
    return el;
  };
  const henti = () => { const f = akhiri; akhiri = null; if (el) el.pause(); if (f) f('dihentikan'); };
  const satu = (url) => new Promise((r) => {
    const f = (h) => { if (akhiri === f) akhiri = null; r(h); };
    akhiri = f;
    el.src = url;
    Promise.resolve(el.play()).catch((e) => { if (akhiri === f) f(e && e.name === 'NotAllowedError' ? 'diblokir' : 'gagal'); });
  });
  return {
    henti,
    async putar(urls) {
      henti(); siap();
      for (const u of urls) { const h = await satu(u); if (h !== 'ok') return h; }
      return 'selesai';
    },
    /** Panggil dari ketukan pengguna: putar hening sebentar supaya elemen ini boleh dipakai otomatis sesudahnya. */
    bukaKunci() { siap(); if (akhiri) return; el.src = HENING; Promise.resolve(el.play()).catch(() => {}); },
  };
}
const HENING = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
const pemutar = buatPemutar(() => new Audio());
const adaAudio = () => typeof Audio !== 'undefined';
export function bukaKunciSuara() { if (adaAudio()) { muatIndeks(); pemutar.bukaKunci(); } }

let giliran = 0;
/** Hentikan semua suara soal (mp3 dan suara bawaan). */
export function hentikanSuara() {
  giliran++;
  pemutar.henti();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** Bahan putar untuk kalimat (satu teks atau daftar) dan kata; rekamannya dicari dari isi teksnya. */
export const bahanKalimat = (teks) => { const d = [].concat(teks); return { suaraId: 'teks', suara: d.map((t) => ({ p: 'A', t })), berkas: d.map((t) => `${idKalimat(t)}-1.mp3`) }; };
export const bahanKata = (kana) => { const b = bacaanKata(kana); return { suaraId: 'teks', suara: [{ p: 'A', t: b }], berkas: [`${idKata(b)}-1.mp3`] }; };
export const ucapKalimat = (teks) => ucapSoal(bahanKalimat(teks));
export const ucapKata = (kana) => (bacaanKata(kana) ? ucapSoal(bahanKata(kana)) : false);

/** Putar suara soal: mp3 bila ada, kalau tidak suara bawaan. Diblokir peramban = diam; tombol Putar tetap bisa ditekan. */
export async function ucapSoal(soal) {
  hentikanSuara();
  const g = giliran;
  if (!adaAudio() || !soal.suaraId) return ucapJepang(soal.suara);
  const urls = urlBerkas(soal, await muatIndeks());
  if (g !== giliran) return false;                 // sudah pindah soal selagi indeks dimuat
  if (!urls) return ucapJepang(soal.suara);
  const h = await pemutar.putar(urls);
  return h === 'gagal' && g === giliran ? ucapJepang(soal.suara) : h === 'selesai';
}
