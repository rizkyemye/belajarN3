// Pustaka murni untuk mencetak ulang kosakata: acak deterministik dan pembagi hari.

/** Pembangkit acak mulberry32: seed tetap -> urutan tetap, hasil di [0,1). */
export function buatAcak(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates; mengembalikan array baru, input tidak berubah. */
export function kocok(arr, acak) {
  const h = [...arr];
  for (let i = h.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [h[i], h[j]] = [h[j], h[i]];
  }
  return h;
}

/**
 * Bagi kartu kotoba ke hari 1..n, tepat `perHari` per hari.
 * Onomatope (kategori === 'onomatope') dibagi merata: kuota hari i =
 * floor((i+1)*N/hari) - floor(i*N/hari). Sisa slot diisi kata biasa yang sudah dikocok.
 */
export function bagiHari(kotoba, { perHari, seed }) {
  if (kotoba.length % perHari !== 0) {
    throw new Error(`jumlah kata ${kotoba.length} bukan kelipatan ${perHari}`);
  }
  const acak = buatAcak(seed);
  const ono = kocok(kotoba.filter((k) => k.kategori === 'onomatope'), acak);
  const biasa = kocok(kotoba.filter((k) => k.kategori !== 'onomatope'), acak);
  const hari = kotoba.length / perHari;
  const hasil = [];
  let io = 0, ib = 0;
  for (let i = 0; i < hari; i++) {
    const kuota = Math.floor(((i + 1) * ono.length) / hari) - Math.floor((i * ono.length) / hari);
    const isi = [...ono.slice(io, io + kuota), ...biasa.slice(ib, ib + perHari - kuota)];
    io += kuota;
    ib += perHari - kuota;
    for (const k of kocok(isi, acak)) hasil.push({ ...k, day: i + 1 });
  }
  return hasil;
}
