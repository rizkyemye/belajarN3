// Logika sesi belajar: pembagian sesi, antrian kartu, skor lulus, bahan Tes kemarin, daftar kata salah.
import { soalPaham } from './paham-ulang.mjs';
import { catatSalah, catatBenar, jatuhTempo, sudahLulus, jadwalkan } from './srs.mjs';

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

/** Batas lulus kuis/tes sebelum membuka hari atau pelajaran berikutnya: 90% (18 dari 20). */
export const BATAS_LULUS = 0.9;
export const butuhBenar = (total, batas = BATAS_LULUS) => Math.ceil(total * batas - 1e-9);
export const lulus = (benar, total, batas = BATAS_LULUS) => total > 0 && benar >= butuhBenar(total, batas);

/** Kata satu hari yang sudah dibuka di sesi kartu. Hanya Hari 1 yang boleh selesai tanpa ketiga sesinya (lihat WAJIB_HARI_1). */
export function kataDipelajari(data, hari, progres) {
  const kata = data.hari(hari).kotoba;
  if (hari !== 1 || !progres) return kata;
  const sudah = progres.selesaiLangkah(1);
  return bagiSesi(kata).filter((_, i) => sudah.includes('sesi' + (i + 1))).flat();
}

/** Kata Tes kemarin untuk `hari`: kosakata dua hari sebelumnya; Hari 1-2 tanpa tes. Materi Hari 1 yang belum dibuka tidak diujikan. */
export function kataTes(data, hari, progres = null) {
  if (hari < 3) return [];
  return [...kataDipelajari(data, hari - 2, progres), ...data.hari(hari - 1).kotoba];
}

/** Kata yang pernah salah, disimpan di `simpan` ({baca, tulis}). Data rusak dibaca sebagai kosong. */
export function bukaSalah(simpan, srs) {
  const muat = () => {
    try { const a = JSON.parse(simpan.baca() || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  };
  const muatSrs = () => {
    if (!srs) return {};
    try { const o = JSON.parse(srs.baca() || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
  };
  const simpanSrs = (o) => { if (srs) srs.tulis(JSON.stringify(o)); };
  const hapus = (kunci) => simpan.tulis(JSON.stringify(muat().filter((x) => x !== kunci)));
  return {
    /** Kata yang pernah salah dan belum lulus (bobot soal 'sering salah'). */
    sering: () => (srs ? muat().filter((k) => !sudahLulus(muatSrs(), k)) : muat()),
    /** Semua kata yang masih dalam jadwal ulang: yang pernah salah dan yang dijawab benar lalu dijadwalkan. */
    daftar: () => {
      if (!srs) return muat();
      const st = muatSrs();
      return [...new Set([...muat(), ...Object.keys(st)])].filter((k) => !sudahLulus(st, k));
    },
    /** Kata yang perlu diulang sekarang (jatuh tempo, atau salah lama yang belum punya jadwal). Tanpa srs = seluruh daftar salah. */
    daftarTempo: () => {
      if (!srs) return muat();
      const st = muatSrs(), h = srs.hariIni();
      return [...new Set([...jatuhTempo(st, muat(), h), ...Object.keys(st).filter((k) => !sudahLulus(st, k) && st[k].jatuh <= h)])];
    },
    tambah(kunci) { const a = muat(); if (!a.includes(kunci)) simpan.tulis(JSON.stringify([...a, kunci])); if (srs) simpanSrs(catatSalah(muatSrs(), kunci, srs.hariIni())); },
    hapus,
    /** Untuk memilih soal: semua yang pernah dijawab (srs) dan yang pernah salah serta sudah jatuh tempo (salah). */
    sejarah: () => { const st = muatSrs(); return { srs: st, salah: srs ? jatuhTempo(st, muat(), srs.hariIni()) : muat() }; },
    /** Dijawab benar: dengan srs naik kotak dan baru keluar dari daftar setelah lulus; tanpa srs langsung dihapus. */
    benar(kunci) {
      if (!srs) return hapus(kunci);
      if (!muatSrs()[kunci] && soalPaham(kunci)) return;   // dokkai/choukai diulang hanya kalau pernah salah
      if (!muatSrs()[kunci]) { simpanSrs(jadwalkan(muatSrs(), kunci, srs.hariIni())); return; }   // benar sejak awal: jadwalkan, tidak masuk daftar salah
      const { state, lulus } = catatBenar(muatSrs(), kunci, srs.hariIni());
      simpanSrs(state);
      if (lulus) hapus(kunci);
    },
  };
}
