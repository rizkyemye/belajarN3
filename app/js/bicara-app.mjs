// Mode Bicara di app: penyiapan kartu dan penilaian percobaan. Murni; pencocok kalimat ada di ../../aset/bicara.mjs.
import { kartuBicara } from '../../aset/bicara.mjs';

/** (percobaan ke-berapa, lolos?) -> {benar, cepat} | null. Gagal pertama belum dinilai (boleh coba lagi); gagal kedua = salah. */
export function nilaiBicara(percobaan, lolos) {
  if (lolos) return { benar: true, cepat: percobaan === 1 };
  return percobaan >= 2 ? { benar: false, cepat: false } : null;
}

/** Entri data kosakata -> kartu yang bisa diucapkan (yang tidak adil dinilai dibuang). */
export const siapkanKartu = (entri) => entri.map((e) => kartuBicara(e)).filter(Boolean);
export const kartuHari = (kartu, hari) => kartu.filter((k) => k.day === hari);
export const kartuSalah = (kartu, daftarSalah) => { const s = new Set(daftarSalah); return kartu.filter((k) => s.has(k.kata)); };
