// Progres harian per langkah. Murni; penyimpanan disuntikkan.

/** Langkah wajib satu hari, berurutan. `tes` baru ada mulai hari ke-3. */
export function langkahWajib(hari, { adaBunpou, adaDokkai }) {
  return [
    ...(hari >= 3 ? ['tes'] : []),
    'sesi1', 'sesi2', 'sesi3',
    ...(adaBunpou ? ['bunpou'] : []),
    ...(adaDokkai ? ['dokkai'] : []),
    'kuis',
  ];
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
