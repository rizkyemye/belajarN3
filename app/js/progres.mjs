// Progres harian per langkah. Murni; penyimpanan disuntikkan.

/** Langkah wajib satu hari, berurutan. `tes` baru ada mulai hari ke-3. */
export function langkahWajib(hari, { adaBunpou, adaDokkai, adaBunpouSoal, adaChoukai }) {
  return [
    ...(hari >= 3 ? ['tes'] : []),
    'sesi1', 'sesi2', 'sesi3',
    ...(adaBunpou ? ['bunpou'] : []),
    ...(adaBunpouSoal ? ['bunpou-soal'] : []),   // soal bintang + lengkapi kalimat
    ...(adaDokkai ? ['dokkai'] : []),
    ...(adaChoukai ? ['choukai'] : []),          // 3 soal dengar
    'kuis',
  ];
}

/** Hari 1 sengaja ringan: hanya langkah ini yang wajib. Langkah lain di Hari 1 jadi tambahan sesudahnya, tetap berurutan. */
export const WAJIB_HARI_1 = ['sesi1', 'kuis'];
export const urutHari1 = (langkah) => [...WAJIB_HARI_1, ...langkah.filter((l) => !WAJIB_HARI_1.includes(l))];

/**
 * Hari yang sudah beres sebelum soal bunpou/kuis kanji jadi wajib tidak boleh mendadak belum beres:
 * hari <= `batas` yang langkah lamanya lengkap diberi langkah barunya. Idempoten.
 */
export function migrasiWajibBaru(progres, { jumlahHari, batas, wajibLama, wajibBaru }) {
  for (let h = 1; h <= Math.min(jumlahHari, batas); h++) {
    if (!progres.hariBeres(h, wajibLama(h))) continue;
    for (const l of wajibBaru(h)) progres.tandai(h, l);
  }
}

/** Simpanan di localStorage; gagal (mode privat, diblokir) = baca null, tulis diam. */
export function simpananLokal(kunci) {
  return {
    baca() { try { return localStorage.getItem(kunci); } catch (e) { return null; } },
    tulis(s) { try { localStorage.setItem(kunci, s); } catch (e) { /* abaikan */ } },
  };
}

export function bukaProgres(simpan) {
  const muat = () => {
    try {
      const d = JSON.parse(simpan.baca() || '{}');
      return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    } catch (e) { return {}; }
  };
  const selesaiLangkah = (hari) => (Array.isArray(muat()[hari]) ? [...muat()[hari]] : []);
  const ubah = (hari, fn) => {
    const d = muat();
    d[hari] = fn(selesaiLangkah(hari));
    simpan.tulis(JSON.stringify(d));
  };
  return {
    selesaiLangkah,
    tandai: (hari, langkah) => ubah(hari, (a) => (a.includes(langkah) ? a : [...a, langkah])),
    batal: (hari, langkah) => ubah(hari, (a) => a.filter((x) => x !== langkah)),
    hariBeres: (hari, wajib) => wajib.every((l) => selesaiLangkah(hari).includes(l)),
  };
}

/** Langkah terkunci sampai SEMUA langkah wajib sebelumnya selesai. Langkah yang sudah selesai tidak pernah terkunci. */
export function langkahTerkunci(l, wajib, sudah) {
  const i = wajib.indexOf(l);
  if (i < 0 || sudah.includes(l)) return false;
  return wajib.slice(0, i).some((x) => !sudah.includes(x));
}

/** Langkah yang benar-benar dibuka saat `l` diminta: `l` sendiri bila terbuka, selain itu langkah pertama yang belum selesai. */
export function pintuMasuk(l, wajib, sudah) {
  return langkahTerkunci(l, wajib, sudah) ? wajib.find((x) => !sudah.includes(x)) : l;
}
