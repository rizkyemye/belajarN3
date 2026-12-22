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

const BACAAN = { on: { label: 'Onyomi (音読み): bacaan yang benar?', bidang: 'on' }, kun: { label: 'Kunyomi (訓読み): bacaan yang benar?', bidang: 'kun' } };
const ada = (t) => !!t && t !== '-';
const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/**
 * Kuis bacaan kanji (terpisah dari kuis kosakata harian): tiap kanji ditanya onyomi dan/atau kunyomi-nya.
 * `info(k)` = rincianKanji; `kolam` = kanji lain sebagai bahan pengecoh. Soal tanpa 3 pengecoh dilewati.
 * Bentuk soal sama dengan soal.mjs, jadi bisa dijalankan alur kuis yang ada.
 */
export function paketBacaan(huruf, info, kolam, jumlah, acak = Math.random, sering = []) {
  const calon = [];
  for (const k of huruf) {
    const i = info(k);
    if (!i) continue;
    for (const tipe of ['on', 'kun']) if (ada(i[tipe])) calon.push({ k, i, tipe });
  }
  const hasil = [];
  const tempo = new Set(sering), urut = kocok(calon, acak);
  for (const c of [...urut.filter((x) => tempo.has(`kj:${x.k}:${x.tipe}`)), ...urut.filter((x) => !tempo.has(`kj:${x.k}:${x.tipe}`))]) {
    if (hasil.length >= jumlah) break;
    const benar = c.i[c.tipe];
    const pengecoh = [];
    for (const lain of kocok(kolam, acak)) {
      if (pengecoh.length === 3) break;
      if (lain === c.k) continue;
      const t = (info(lain) || {})[c.tipe];
      if (ada(t) && t !== benar && !pengecoh.includes(t)) pengecoh.push(t);
    }
    if (pengecoh.length < 3) continue;
    const pilihan = kocok([benar, ...pengecoh], acak);
    const k0 = c.i.kata && c.i.kata[0];
    hasil.push({ tipe: c.tipe, label: BACAAN[c.tipe].label, tanya: c.k, pilihan, benar: pilihan.indexOf(benar), kunci: `kj:${c.k}:${c.tipe}`, contoh: k0 ? `${k0.w}: ${k0.a}` : '', contohArti: c.i.arti || '' });
  }
  return hasil;
}

/**
 * Kuis bacaan untuk langkah tambahan di alur harian. Kanji hari ke-N mengikuti hari Peta;
 * N5 baru mulai setelah kana selesai (hari 8 = daftar kanji hari 1). `kb` = {harian, contoh, kanji}.
 */
export function paketKanjiHari(kb, level, hari, mulaiHari = 1, jumlah = 10, acak = Math.random, sering = []) {
  const idx = hari - mulaiHari + 1;
  if (!kb || idx < 1) return [];
  const semua = kanjiPerHari(kb.harian, level);
  const h = semua.find((x) => x.hari === idx);
  if (!h) return [];
  return paketBacaan(h.huruf, (k) => rincianKanji(k, kb.contoh, kb.kanji), semua.flatMap((x) => x.huruf), jumlah, acak, sering);
}

/** Ada daftar kanji untuk hari Peta `hari` (mengikuti `mulaiHari`, lihat paketKanjiHari)? */
export function adaKanjiHari(kb, level, hari, mulaiHari = 1) {
  const idx = hari - mulaiHari + 1;
  return !!kb && idx >= 1 && kanjiPerHari(kb.harian, level).some((x) => x.hari === idx && x.huruf.length > 0);
}
