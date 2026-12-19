// Data kanji untuk tab Belajar: jatah harian per tingkat, rincian satu kanji, dan daftar untuk latihan tulis. Murni (tanpa DOM).

/** `harian` = isi aset/kanji-harian.json. Mengembalikan [{hari, huruf}] terurut menurut hari. */
export function kanjiPerHari(harian, level) {
  const hari = harian && harian[level] && harian[level].hari;
  if (!hari) return [];
  return Object.keys(hari).map(Number).sort((a, b) => a - b).map((h) => ({ hari: h, huruf: hari[h].slice() }));
}

const gabung = (a, pemisah) => (Array.isArray(a) ? a.join(pemisah) : a || '');

/** Rincian satu kanji; `contoh` (kanji-contoh.json) diutamakan, `kanji` (kanji.json) melengkapi. Tak dikenal -> null. */
export function rincianKanji(k, contoh, kanji) {
  const c = (contoh && contoh[k]) || null, j = (kanji && kanji[k]) || null;
  if (!c && !j) return null;
  const kata = c && c.kata ? c.kata.slice() : (j && j.kata ? j.kata.map((x) => ({ w: x.kata, a: x.arti })) : []);
  return {
    k,
    on: c ? c.on : gabung(j.on, '・'),
    kun: c ? c.kun : gabung(j.kun, '・'),
    arti: c ? c.artiKata : gabung(j.arti, ' / '),
    tiang: (c && c.tiang) || (j && j.tiang) || null,
    kata,
  };
}

/** Bahan untuk `mulaiTulis`: hanya kanji yang punya data goresan. `info(k)` memberi rincian. */
export function daftarTulis(huruf, svg, info) {
  return huruf.filter((k) => svg && svg[k] && svg[k].s && svg[k].s.length).map((k) => {
    const i = info(k) || {};
    return { k, r: `${k}　${i.arti || ''}`.trim(), s: svg[k].s };
  });
}
