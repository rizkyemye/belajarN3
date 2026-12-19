// Fase ulang (setelah materi habis): bahan ulang cerdas dan checklist H-7. Murni.

/** Tiga hari materi lama yang diulang pada hari ulang ke-(hari - jumlahHari). Deterministik, berganti tiap hari. */
export function hariLamaUlang(hari, jumlahHari) {
  const u = Math.max(1, hari - jumlahHari);
  const target = Math.min(3, jumlahHari), hasil = [];
  for (let j = 0, d = (u * 7) % jumlahHari; hasil.length < target; j++) {
    const kandidat = ((d + j * 23) % jumlahHari) + 1;
    if (!hasil.includes(kandidat)) hasil.push(kandidat);
    else d++;
  }
  return hasil;
}

/** Bahan Ulang cerdas: sampai 10 kata yang terakhir salah + kosakata 3 hari lama. */
export function kataUlang(data, hari, salah) {
  const peta = new Map(data.semua.map((k) => [k.front, k]));
  const sering = salah.filter((f) => peta.has(f)).slice(-10);
  const bahan = [], ada = new Set();
  const tambah = (k) => { if (!ada.has(k.front)) { ada.add(k.front); bahan.push(k); } };
  sering.forEach((f) => tambah(peta.get(f)));
  hariLamaUlang(hari, data.jumlahHari).forEach((d) => data.hari(d).kotoba.forEach(tambah));
  return { bahan, sering };
}

export const DAFTAR_H7 = [
  { id: 'kartu', teks: 'Kartu peserta ujian sudah dicetak dan disimpan' },
  { id: 'lokasi', teks: 'Lokasi ujian dan rute ke sana sudah dicek' },
  { id: 'identitas', teks: 'Identitas (paspor atau KTP) siap dibawa' },
  { id: 'alat', teks: 'Pensil 2B/HB, penghapus, dan rautan siap' },
  { id: 'tidur', teks: 'Jam tidur diatur supaya cukup malam sebelum ujian' },
  { id: 'berangkat', teks: 'Jam berangkat dan transportasi sudah direncanakan' },
  { id: 'ulang', teks: 'Kata dan pola yang sering salah sudah diulang sekali lagi' },
];

/** Checklist muncul pada 7 hari terakhir sebelum hari ujian. */
export const dalamH7 = (hari, hariUjian) => hari >= hariUjian - 7;
