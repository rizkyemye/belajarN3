// Paket soal "Tes kemarin": kosakata dua hari terakhir, ditambah soal bunpou (bintang + lengkapi). Murni.
import { buatPaket } from './soal.mjs';
import { kataTes } from './sesi.mjs';
import { paketBunpou, bankDipelajari } from './bunpou-soal.mjs';

export const JUMLAH_TES = 20;

/** Hari < 3 tidak punya tes. Bunpou: hanya pola dua hari terakhir. Sisanya kosakata. */
export function paketTesKemarin({ data, hari, kolam, acak = Math.random, sering = [], opsiSoal = {}, sejarah = null, progres = null }) {
  const bahan = kataTes(data, hari, progres);
  if (!bahan.length) return [];
  const bunpou = paketBunpou(bankDipelajari(data.bunpouSoal, progres), hari - 1, { lengkapi: 2, bintang: 2, maksUlang: [1, 1], dari: hari - 2 }, acak, sejarah);
  const kosakata = buatPaket(bahan, JUMLAH_TES - bunpou.length, kolam, acak, sering, opsiSoal);
  return [...kosakata, ...bunpou];
}
