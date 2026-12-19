// Penilaian latihan tulis: bandingkan goresan pengguna dengan titik-titik panduan (kotak 109 x 109). Murni.

export const LULUS_TULIS = 55;
const DEKAT = 9;          // jarak (satuan kotak 109) yang masih dianggap "mengena" panduan

const jarak2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const dekat = (p, daftar, batas) => daftar.some((q) => jarak2(p, q) <= batas * batas);

/**
 * panduan = { titik: [{x,y}], jumlahGoresan }, gambar = [[{x,y}]] (per goresan).
 * tutup = bagian panduan yang tersentuh tulisan; bersih = bagian tulisan yang berada di dekat panduan.
 * Lulus bila skor >= LULUS_TULIS dan jumlah goresan sama.
 */
export function skorTulisan(panduan, gambar) {
  const tulisan = (gambar || []).flat();
  const goresan = (gambar || []).filter((g) => g.length > 1).length;
  const goresanSama = goresan === panduan.jumlahGoresan;
  if (!tulisan.length || !panduan.titik.length) return { skor: 0, tutup: 0, bersih: 0, goresan, goresanSama, lulus: false };
  const tutup = panduan.titik.filter((p) => dekat(p, tulisan, DEKAT)).length / panduan.titik.length;
  const bersih = tulisan.filter((p) => dekat(p, panduan.titik, DEKAT * 1.4)).length / tulisan.length;
  const skor = Math.round(100 * tutup * bersih);
  return { skor, tutup, bersih, goresan, goresanSama, lulus: skor >= LULUS_TULIS && goresanSama };
}
