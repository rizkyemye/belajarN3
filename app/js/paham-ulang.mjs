// Ulang soal pemahaman yang salah: Dokkai (`dk:<hari>:<nomor soal>`) dan Choukai (`ck:<hari>:d|c|k` = percakapan | tanggapan cepat | situasi atau inti pembicaraan). Murni.
// Jadwalnya memakai daftar salah dan srs yang sama dengan kosakata; soal ini hanya masuk jadwal kalau pernah salah.
import { paketDialog } from './dengar.mjs';
import { paketCepat } from './ujian.mjs';
import { soalJenis } from './choukai-jenis.mjs';

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export const kunciDokkai = (hari, i) => `dk:${hari}:${i}`;
export const kunciChoukai = (hari, jenis) => `ck:${hari}:${jenis}`;
export const soalPaham = (kunci) => /^(dk|ck):/.test(kunci);
/** Kunci milik kosakata (bukan bunpou, kanji, kalimat, dokkai, atau choukai). */
export const kunciKata = (kunci) => !/^(bp|kj|kl|dk|ck):/.test(kunci);

/** Soal ke-`i` dari satu bacaan. Bacaan tanpa `hari` (bacaan panjang ujian) tidak punya kunci. `denganTeks` menyertakan bacaannya. */
export function soalDokkai(e, i, acak = Math.random, denganTeks = false) {
  const q = e.soal[i], urut = kocok([0, 1, 2, 3], acak);
  return {
    tipe: 'dokkai', label: 'Soal bacaan', ...(denganTeks ? { bacaan: { judul: e.judul, teks: e.teks } } : {}),
    tanya: q.tanya, pilihan: urut.map((n) => q.pilihan[n]), benar: urut.indexOf(q.benar),
    kunci: Number.isInteger(e.hari) ? kunciDokkai(e.hari, i) : '', contoh: q.jelas || '', contohArti: '',
  };
}

const urai = (tempo, awalan) => tempo.filter((k) => k.startsWith(awalan)).map((k) => { const [, h, x] = k.split(':'); return { hari: Number(h), x }; }).sort((a, b) => a.hari - b.hari);
const tandai = (s, hari, nama) => ({ ...s, label: `Ulang Hari ${hari} · ${nama}`, hari });

/** Soal bacaan yang jatuh tempo, dari hari terlama. `hari` = hari yang sedang dikerjakan (soalnya sendiri tidak diulang). */
export function ulangDokkai({ data, tempo, hari = null, maks = 2 }, acak = Math.random) {
  const hasil = [];
  for (const { hari: h, x } of urai(tempo, 'dk:')) {
    const e = h === hari ? null : data.dokkai(h);
    if (hasil.length < maks && e && e.soal[Number(x)]) hasil.push(tandai(soalDokkai(e, Number(x), acak, true), h, 'bacaan'));
  }
  return hasil;
}

/** Soal choukai yang jatuh tempo. `harian` = { dialog, cepat, jenis } tingkat ini. */
export function ulangChoukai({ harian, tempo, hari = null, maks = 2 }, acak = Math.random) {
  const hasil = [];
  for (const { hari: h, x } of urai(tempo, 'ck:')) {
    if (x === 'k') {
      const e = h !== hari && harian && harian.jenis && harian.jenis[h];
      if (hasil.length < maks && e) hasil.push(tandai({ ...soalJenis(e, acak), kunci: kunciChoukai(h, 'k') }, h, e.j === 'g' ? 'inti' : 'situasi'));
      continue;
    }
    const daftar = harian && { d: harian.dialog, c: harian.cepat }[x], e = h !== hari && daftar && daftar[h - 1];
    if (hasil.length < maks && e) hasil.push(tandai({ ...(x === 'd' ? paketDialog : paketCepat)([e], 1, acak)[0], kunci: kunciChoukai(h, x) }, h, x === 'd' ? 'percakapan' : 'tanggapan'));
  }
  return hasil;
}
