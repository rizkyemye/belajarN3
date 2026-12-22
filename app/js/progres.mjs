// Progres harian per langkah. Murni; penyimpanan disuntikkan.

/** Langkah wajib satu hari, berurutan. `tes` baru ada mulai hari ke-3. */
export function langkahWajib(hari, { adaBunpou, adaDokkai, adaBunpouSoal, adaKanjiSoal }) {
  return [
    ...(hari >= 3 ? ['tes'] : []),
    'sesi1', 'sesi2', 'sesi3',
    ...(adaBunpou ? ['bunpou'] : []),
    ...(adaBunpouSoal ? ['bunpou-soal'] : []),   // soal bintang + lengkapi kalimat
    ...(adaKanjiSoal ? ['kanji-soal'] : []),     // kuis bacaan on・kun kanji hari itu
    ...(adaDokkai ? ['dokkai'] : []),
    'kuis',
  ];
}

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

/** Sesi kosakata terkunci sampai Tes kemarin lulus (bila hari itu punya tes), lalu berurutan: siang setelah pagi, malam setelah siang. */
export function langkahTerkunci(l, wajib, sudah) {
  if (!/^sesi\d$/.test(l)) return false;
  if (wajib.includes('tes') && !sudah.includes('tes')) return true;
  const n = Number(l.slice(4));
  return n > 1 && !sudah.includes('sesi' + (n - 1));
}

/** Langkah yang benar-benar dibuka saat `l` diminta: prasyarat pertama yang belum selesai, atau `l` sendiri. */
export function pintuMasuk(l, wajib, sudah) {
  let sekarang = l;
  while (langkahTerkunci(sekarang, wajib, sudah)) {
    if (wajib.includes('tes') && !sudah.includes('tes')) return 'tes';
    sekarang = 'sesi' + (Number(sekarang.slice(4)) - 1);
  }
  return sekarang;
}
