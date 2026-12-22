// Paket soal "Tes kemarin": kosakata dua hari terakhir, ditambah soal kanji (on・kun) dan bunpou (bintang + lengkapi). Murni.
import { buatPaket } from './soal.mjs';
import { kataTes } from './sesi.mjs';
import { paketBunpou } from './bunpou-soal.mjs';
import { paketKanjiHari } from './kanji.mjs';

export const JUMLAH_TES = 20;

/** Hari < 3 tidak punya tes. Kanji: kanji kemarin dan kemarin lusa; bunpou: pola yang sudah dipelajari. Sisanya kosakata. */
export function paketTesKemarin({ data, hari, kolam, acak = Math.random, sering = [], opsiSoal = {}, hariKanji = 1, tempo = [] }) {
  const bahan = kataTes(data, hari);
  if (!bahan.length) return [];
  const kanji = [
    ...paketKanjiHari(data.kanjiBacaan, data.level, hari - 1, hariKanji, 2, acak, tempo),
    ...paketKanjiHari(data.kanjiBacaan, data.level, hari - 2, hariKanji, 2, acak, tempo),
  ].slice(0, 4);
  const bunpou = paketBunpou(data.bunpouSoal, hari - 1, { lengkapi: 2, bintang: 2 }, acak, tempo);
  const kosakata = buatPaket(bahan, JUMLAH_TES - kanji.length - bunpou.length, kolam, acak, sering, opsiSoal);
  return [...kosakata, ...kanji, ...bunpou];
}
