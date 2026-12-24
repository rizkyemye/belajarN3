// Riwayat nilai simulasi ujian: { tgl, lulus, b: { goi: [benar, total], ... } }. Catatan lama hanya punya tgl dan lulus. Murni.
import { NAMA_BAGIAN } from './ujian.mjs';

/** 'Kosakata (語彙)' -> 'Kosakata', supaya muat di layar kecil. */
const pendek = (id) => NAMA_BAGIAN[id].split(' (')[0];
const URUT = ['goi', 'bunpou', 'dokkai', 'dengar'];
const sah = (x) => Array.isArray(x) && x.length === 2 && x.every(Number.isInteger) && x[1] > 0 && x[0] >= 0 && x[0] <= x[1];
const persen = ([benar, total]) => Math.round((benar / total) * 100);

/** Hasil `nilaiUjian` -> satu catatan. */
export const catatUjian = (hasil, tgl) => rapikanUjian({ tgl, lulus: hasil.lulus, b: Object.fromEntries(hasil.bagian.map((x) => [x.id, [x.benar, x.total]])) });

/** Buang isi yang tidak sah (data dari server atau versi lain); null bila bukan catatan. */
export function rapikanUjian(u) {
  if (!u || typeof u.tgl !== 'number') return null;
  const b = Object.fromEntries(URUT.filter((id) => u.b && sah(u.b[id])).map((id) => [id, u.b[id]]));
  return { tgl: u.tgl, lulus: !!u.lulus, ...(Object.keys(b).length ? { b } : {}) };
}

/** Bahan kartu Profil: `ujian` (lama -> baru, paling banyak `maks`, hanya yang punya nilai), `bagian` (nilai terakhir dan selisih dari ujian sebelumnya), `tanpaNilai` = catatan lama. */
export function ringkasRiwayat(daftar, maks = 10) {
  const semua = (daftar || []).map(rapikanUjian).filter(Boolean).sort((x, y) => x.tgl - y.tgl);
  const bernilai = semua.filter((u) => u.b).map((u) => {
    const isi = Object.values(u.b), jumlah = (i) => isi.reduce((a, x) => a + x[i], 0);
    return { tgl: u.tgl, lulus: u.lulus, persen: persen([jumlah(0), jumlah(1)]), bagian: Object.fromEntries(Object.entries(u.b).map(([id, x]) => [id, persen(x)])) };
  });
  const akhir = bernilai[bernilai.length - 1];
  const bagian = !akhir ? [] : URUT.filter((id) => id in akhir.bagian).map((id) => {
    const lalu = bernilai.slice(0, -1).reverse().find((u) => id in u.bagian);
    return { id, nama: pendek(id), persen: akhir.bagian[id], selisih: lalu ? akhir.bagian[id] - lalu.bagian[id] : null };
  });
  return { ujian: bernilai.slice(-maks), bagian, tanpaNilai: semua.length - bernilai.length };
}

const tanggal = (t) => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const panah = (s) => (s === null ? '' : s === 0 ? '= tetap' : `${s > 0 ? '▲ naik' : '▼ turun'} ${Math.abs(s)}`);

/** HTML kartu "Nilai simulasi ujian". Batang = nilai total, garis putus-putus = batas lulus 60%. Tabel di bawahnya memuat semua angkanya. */
export function htmlRiwayat({ ujian, bagian, tanpaNilai }) {
  const kepala = '<div class="kartu" id="riwayat-ujian"><div class="redup">Nilai simulasi ujian</div>';
  if (!ujian.length) return `${kepala}<p class="redup">${tanpaNilai ? 'Nilai ujianmu yang lama belum tersimpan. Mulai ujian berikutnya, nilainya tercatat di sini.' : 'Belum ada. Kerjakan Simulasi ujian di tab Latihan, nilainya tercatat di sini.'}</p></div>`;
  const kolom = [...new Set(ujian.flatMap((u) => Object.keys(u.bagian)))].sort((a, b) => URUT.indexOf(a) - URUT.indexOf(b));
  return `${kepala}
    <div class="rw-grafik" role="img" aria-label="Nilai total ${ujian.length} ujian terakhir: ${ujian.map((u) => u.persen + '%').join(', ')}. Batas lulus 60%."><span class="rw-batas">lulus 60%</span>
      ${ujian.map((u, i) => `<div class="rw-kolom" title="${tanggal(u.tgl)}: ${u.persen}%, ${u.lulus ? 'lulus' : 'belum lulus'}"><i style="height:${Math.max(2, u.persen)}%">${i === ujian.length - 1 ? `<b>${u.persen}%</b>` : ''}</i></div>`).join('')}</div>
    <div class="rw-kaki" aria-hidden="true">${ujian.map((u) => `<small>${u.lulus ? '✓' : '✕'}</small>`).join('')}</div>
    <div class="redup">✓ lulus · ✕ belum lulus. Lulus juga butuh minimal 32% di tiap bagian.</div>
    <div class="rw-bagian">${bagian.map((x) => `<div class="kmp"><span>${x.nama}</span><div class="kmp-bar"><i style="width:${x.persen}%"></i></div><b>${x.persen}%</b>${x.selisih === null ? '' : `<small>${panah(x.selisih)}</small>`}</div>`).join('')}</div>
    <details class="rw-tabel"><summary>Lihat semua nilai</summary><div class="rw-gulir"><table><thead><tr><th>Tanggal</th><th>Total</th><th>Hasil</th>${kolom.map((id) => `<th>${pendek(id)}</th>`).join('')}</tr></thead>
      <tbody>${[...ujian].reverse().map((u) => `<tr><td>${tanggal(u.tgl)}</td><td><b>${u.persen}%</b></td><td>${u.lulus ? '✓ Lulus' : '✕ Belum'}</td>${kolom.map((id) => `<td>${id in u.bagian ? u.bagian[id] + '%' : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details></div>`;
}
