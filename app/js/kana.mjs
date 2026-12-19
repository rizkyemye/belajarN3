// Kursus Kana (N5): pembuat soal dan aturan buka pelajaran. Murni; acak disuntikkan.

const LABEL = { 'k-r': 'Baca hurufnya', 'r-k': 'Pilih hurufnya', 'w-a': 'Arti kata', 'w-r': 'Bacaan kata' };

const acakUrut = (daftar, acak) => {
  const a = [...daftar];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Jenis soal yang bisa dibuat untuk satu huruf. Romaji kembar (じ/ぢ) tidak dipakai untuk "romaji -> huruf". */
export function tipeKana(pel, item) {
  const t = ['k-r'];
  if (!item.khusus && pel.item.filter((x) => x.r === item.r).length === 1) t.push('r-k');
  if (item.w) t.push('w-a', 'w-r');
  return t;
}

/** Soal satu huruf: 4 pilihan berbeda; pengecoh berasal dari huruf lain di pelajaran yang sama. */
export function soalKana(pel, item, tipe, acak = Math.random) {
  const lain = pel.item.filter((x) => x !== item);
  const ambil = (nilai, saring) => {
    const benar = nilai(item);
    const kolam = [...new Set(lain.filter(saring).map(nilai).filter((v) => v && v !== benar))];
    const pilihan = acakUrut([benar, ...acakUrut(kolam, acak).slice(0, 3)], acak);
    return { pilihan, benar: pilihan.indexOf(benar) };
  };
  let tanya, hasil;
  if (tipe === 'k-r') { tanya = item.k; hasil = ambil((x) => x.r, () => true); }
  else if (tipe === 'r-k') { tanya = item.r; hasil = ambil((x) => x.k, (x) => !x.khusus && x.r !== item.r); }
  else if (tipe === 'w-a') { tanya = item.w; hasil = ambil((x) => x.wa, (x) => x.w); }
  else { tanya = item.w; hasil = ambil((x) => x.wr, (x) => x.w); }
  return {
    tipe, label: LABEL[tipe], tanya, ...hasil, kunci: item.k,
    contoh: item.w ? `${item.w} (${item.wr}) = ${item.wa}` : '',
  };
}

/** Paket soal `jumlah` buah: tiap huruf dipakai dulu sekali sebelum diulang; jenis soal diundi. */
export function paketKana(pel, jumlah, acak = Math.random) {
  const paket = [];
  let sisa = [];
  const pakai = (item) => {
    const t = tipeKana(pel, item);
    const s = soalKana(pel, item, t[Math.floor(acak() * t.length)], acak);
    return s.pilihan.length === 4 ? s : null;
  };
  let jaga = 0;
  while (paket.length < jumlah && jaga++ < jumlah * 20) {
    if (!sisa.length) sisa = acakUrut(pel.item, acak);
    const s = pakai(sisa.shift());
    if (s) paket.push(s);
  }
  return paket;
}

export const selesaiPelajaran = (langkah) => (langkah || []).includes('kuis');
/** Pelajaran 1 selalu terbuka; berikutnya terbuka setelah pelajaran sebelumnya selesai. */
export const terbuka = (id, selesai) => id === 1 || (selesai || []).includes(id - 1);
