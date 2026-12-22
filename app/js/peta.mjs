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

/** Geser jadwal: berapa hari digeser supaya `hariIni` = `hariPertamaBelum` (hari pertama yang belum beres). 0 bila tertinggal < 3 hari. */
export const hariGeser = (hariIni, hariPertamaBelum) => (hariPertamaBelum && hariIni - hariPertamaBelum >= 3 ? hariIni - hariPertamaBelum : 0);

/** Nomor hari dari teks 'YYYY-MM-DD': tanggal mulai = hari 1, minimal 1. */
export function nomorHari(mulai, kini) {
  const t = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  return Math.max(1, selisihHari(t(mulai), t(kini)) + 1);
}

/**
 * Posisi node (urut dari atas): zigzag yang simpangannya mengikuti lebar layar,
 * dibatasi supaya node dan labelnya tetap muat dari 320 px sampai desktop.
 */
export function tataLetak(jumlah, lebar, { baris = 84, atas = 40 } = {}) {
  const simpang = Math.min(90, Math.round(lebar * 0.185));
  return Array.from({ length: jumlah }, (_, i) => ({
    cx: Math.round(lebar / 2 + Math.sin(i * 1.1) * simpang),
    cy: atas + i * baris,
  }));
}

/** Runtun hari beres berurutan. `sekarang` berlaku bila hari ini atau kemarin beres; `terbaik` = deretan terpanjang. */
export function runtun(selesai, hariIni) {
  const s = new Set(selesai);
  let n = s.has(hariIni) ? hariIni : hariIni - 1, sekarang = 0;
  while (n >= 1 && s.has(n)) { sekarang++; n--; }
  let terbaik = 0, cur = 0;
  for (const h of [...s].sort((a, b) => a - b)) { cur = s.has(h - 1) ? cur + 1 : 1; terbaik = Math.max(terbaik, cur); }
  return { sekarang, terbaik };
}
