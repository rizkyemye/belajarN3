// Mode sibuk: 10 soal ulang sebagai ganti materi hari ini. Jadwal digeser satu hari, jadi materinya pindah ke besok dan runtun tidak putus. Murni.
import { bagiSesi } from './sesi.mjs';
import { senin } from './rekap.mjs';

export const SOAL_SIBUK = 10, MAKS_SIBUK = 2;   // maksimal per minggu (Senin-Minggu)
const HARI_LALU = 7;

/** Tanggal mode sibuk minggu ini (tersimpan di rekap mingguan, bidang `p`, jadi ikut tersinkron). */
const dipakai = (rekap, tgl) => ((rekap || {})[senin(tgl)] || {}).p || [];
export const sibukHariIni = (rekap, tgl) => dipakai(rekap, tgl).includes(tgl);
export const sisaSibuk = (rekap, tgl) => Math.max(0, MAKS_SIBUK - dipakai(rekap, tgl).length);

/** Kata untuk mode sibuk: yang jatuh tempo diulang dulu, lalu kata acak dari sesi yang sudah dikerjakan di 7 hari terakhir. Tanpa materi baru. */
export function kataSibuk(data, hari, progres, tempo = [], acak = Math.random) {
  const peta = new Map(data.semua.map((k) => [k.front, k])), hasil = new Map();
  for (const f of tempo) if (peta.has(f) && hasil.size < SOAL_SIBUK) hasil.set(f, peta.get(f));
  const lama = [];
  for (let h = Math.max(1, hari - HARI_LALU); h < hari; h++) {
    const sudah = progres.selesaiLangkah(h);
    bagiSesi(data.hari(h).kotoba).forEach((kata, i) => { if (sudah.includes('sesi' + (i + 1))) lama.push(...kata); });
  }
  for (const k of lama.map((x) => [acak(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1])) if (hasil.size < SOAL_SIBUK) hasil.set(k.front, k);
  return [...hasil.values()];
}

/** Boleh ditawarkan? Hanya bila materi hari ini belum beres, jatah masih ada, dan ada kata yang bisa diulang. */
export const bolehSibuk = ({ rekap, tgl, hari, jumlahHari, beres, adaKata }) => hari >= 2 && hari <= jumlahHari && !beres && adaKata && !sibukHariIni(rekap, tgl) && sisaSibuk(rekap, tgl) > 0;
