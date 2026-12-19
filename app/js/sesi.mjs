// Logika sesi belajar: pembagian sesi, antrian kartu, skor lulus, bahan Tes kemarin, daftar kata salah.

/** 3 sesi berurutan (pagi, siang, malam) isi hingga 10 kata. */
export const bagiSesi = (kata) => [0, 1, 2].map((i) => kata.slice(i * 10, i * 10 + 10));

/** Antrian kartu: kata yang dijawab Lupa diulang satu kali di akhir. */
export function antrianKartu(kata) {
  const antri = [...kata], diulang = new Set(), lupa = new Set();
  return {
    sekarang: () => antri[0] || null,
    sisa: () => antri.length,
    selesai: () => antri.length === 0,
    lupa: () => [...lupa],
    jawab(ingat) {
      const k = antri.shift();
      if (!k || ingat) return;
      lupa.add(k.front);
      if (!diulang.has(k)) { diulang.add(k); antri.push(k); }
    },
  };
}

/** Lulus bila benar >= 70% (14 dari 20). */
export const lulus = (benar, total, batas = 0.7) => total > 0 && benar >= Math.ceil(total * batas - 1e-9);

/** Kata Tes kemarin untuk `hari`: kosakata dua hari sebelumnya; Hari 1-2 tanpa tes. */
export function kataTes(data, hari) {
  if (hari < 3) return [];
  return [...data.hari(hari - 2).kotoba, ...data.hari(hari - 1).kotoba];
}

/** Kata yang pernah salah, disimpan di `simpan` ({baca, tulis}). Data rusak dibaca sebagai kosong. */
export function bukaSalah(simpan) {
  const muat = () => {
    try { const a = JSON.parse(simpan.baca() || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  };
  return {
    daftar: () => muat(),
    tambah(kunci) { const a = muat(); if (!a.includes(kunci)) simpan.tulis(JSON.stringify([...a, kunci])); },
    hapus(kunci) { simpan.tulis(JSON.stringify(muat().filter((x) => x !== kunci))); },
  };
}
