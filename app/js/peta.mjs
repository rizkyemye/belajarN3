// Logika peta belajar: murni, tanpa DOM.

/** Minggu pertama Juli atau Desember yang jatuh pada atau setelah `kini`. */
export function ujianBerikut(kini) {
  const awal = new Date(kini.getFullYear(), kini.getMonth(), kini.getDate());
  for (let i = 0; ; i++) {
    const d = new Date(kini.getFullYear() + (i >> 1), i % 2 ? 11 : 6, 1);
    d.setDate(1 + ((7 - d.getDay()) % 7));
    if (d >= awal) return d;
  }
}

/**
 * Bangun daftar node peta. Node 1..(hari ujian - 1) lalu satu node `ujian`.
 * Hari ujian dipaksa minimal jumlahHari + 1 supaya fase materi selalu utuh.
 */
export function hitungPeta({ jumlahHari, hariIni, hariUjianKe, selesai }) {
  const beres = new Set(selesai);
  const hariUjian = Math.max(hariUjianKe, jumlahHari + 1);
  const node = [];
  for (let hari = 1; hari < hariUjian; hari++) {
    let status = 'terkunci';
    if (beres.has(hari)) status = 'selesai';
    else if (hari === hariIni) status = 'hari-ini';
    else if (hari < hariIni) status = 'tertinggal';
    node.push({ hari, status, fase: hari <= jumlahHari ? 'materi' : 'ulang' });
  }
  node.push({ hari: hariUjian, status: 'ujian', fase: 'ulang' });
  return {
    node,
    persen: Math.round((Math.min(hariIni, jumlahHari) / jumlahHari) * 100),
    sisaHari: Math.max(0, hariUjianKe - hariIni),
    fase: hariIni >= hariUjianKe ? 'lewat' : hariIni > jumlahHari ? 'ulang' : 'materi',
  };
}

const HARI_MS = 86400000;
const polos = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

/** Selisih hari kalender b - a (bulat, tidak terpengaruh jam musim). */
export function selisihHari(a, b) {
  return Math.round((polos(b) - polos(a)) / HARI_MS);
}

/** Nomor hari dari teks 'YYYY-MM-DD': tanggal mulai = hari 1, minimal 1. */
export function nomorHari(mulai, kini) {
  const t = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  return Math.max(1, selisihHari(t(mulai), t(kini)) + 1);
}
