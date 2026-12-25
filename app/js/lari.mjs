// Lari ke tempat kerja: simulasi murni (tanpa gambar). Pemain lari sendiri; geser jari untuk belok, pindah jalur, lompat, dan menunduk.
// Dunia 3D-nya di konbini/jalan3d.mjs, langkahnya dari perjalanan.mjs.
export const TERIAK = {                                                                            // [Jepang, arti, geseran, petunjuk]
  lompat: ['跳[と]んで！', 'Lompat!', 'atas', 'Geser ke atas'], tunduk: ['しゃがんで！', 'Nunduk!', 'bawah', 'Geser ke bawah'],
  kiri: ['左[ひだり]に よけて！', 'Menghindar ke kiri!', 'kiri', 'Geser ke kiri'], kanan: ['右[みぎ]に よけて！', 'Menghindar ke kanan!', 'kanan', 'Geser ke kanan'],
  berhenti: ['止[と]まって！', 'Berhenti!', 'bawah', 'Lampu merah. Geser ke bawah'], jalan: ['渡[わた]って！', 'Menyeberang!', 'atas', 'Lampu hijau. Geser ke atas'],
};
export const LAJU = { kaki: 7.4, kereta: 7.4, sepeda: 9 }, JALUR = 1.55, ZONA = 13, LAMA_LOMPAT = 0.78, LAMA_TUNDUK = 0.85, TINGGI_LOMPAT = 1.7;
const satu = (a, acak) => a[Math.floor(acak() * a.length)];
/** Ruas jalan: { simpang?, L, lampu?, rintangan: [{ jenis, d, jalur: [jalur yang tertutup], teriak }], koin: [{ d, jalur }] }. d = jarak dari awal ruas. */
export function susunRuas({ langkah, acak = Math.random }) {
  const ruas = [], halang = (d) => { const j = satu(['lompat', 'tunduk', 'hindar', 'hindar'], acak); if (j !== 'hindar') return { jenis: j, d, jalur: [-1, 0, 1], teriak: j }; const bebas = satu([-1, 1], acak); return { jenis: 'hindar', d, jalur: [-1, 0, 1].filter((x) => x !== bebas), teriak: bebas < 0 ? 'kiri' : 'kanan' }; }, koin = (d) => { const j = satu([-1, 0, 1], acak); return [0, 1, 2, 3].map((i) => ({ d: d + i * 1.5, jalur: j })); };
  let lampu = false; for (const l of langkah) {
    if (l.jenis === 'lampu') { lampu = true; continue; } if (l.jenis !== 'simpang') continue;
    ruas.push(lampu ? { simpang: l, L: 54, lampu: 30, rintangan: [], koin: koin(12) } : { simpang: l, L: 54, rintangan: l.baru ? [halang(38)] : [halang(20), halang(38)], koin: koin(l.baru ? 11 : 26) }); lampu = false;
  }
  ruas.push({ L: 34, akhir: true, lampu: lampu ? 22 : undefined, rintangan: lampu ? [] : [halang(20)], koin: lampu ? [] : koin(6) }); return ruas;
}
/**
 * kabar(jenis, isi): perintah (ruas baru), zona (boleh memilih belokan), belok { benar, arah }, teriak (nama di TERIAK), tabrak, koin, lampu 'merah' | 'hijau', terobos, tiba.
 * pelan = pertama kali main: melambat menunggu geseran pertama di tiap tantangan.
 */
export function buatLari({ ruas, kendaraan, pangkat = 0, pelan = false, kabar = () => {}, cepat = 1 }) {
  const s = { i: 0, d: 0, jalur: 0, x: 0, y: 0, lompat: 0, tunduk: 0, lambat: 0, pilihan: null, zona: false, lampu: null, tahan: 0, selesai: false, ruas, koin: 0 }, laju = LAJU[kendaraan] * (1 + pangkat * 0.04), jarakTeriak = Math.min(16.5, laju * 2.1); let tunggu = null, mulai = true;
  const kini = () => ruas[s.i], beres = (a) => { if (tunggu === a) tunggu = null; }, pilih = (a) => { const l = kini().simpang; s.pilihan = l.benar; const benar = a === l.benar; if (!benar) s.lambat = 1.1; tunggu = null; kabar('belok', { arah: a, benar, langkah: l }); };
  return {
    s, get laju() { return laju; },
    /** Geseran yang benar sekarang, atau null. Untuk tombol petunjuk dan tes. */
    saran() {
      const r = kini(); if (s.selesai) return null; if (s.lampu === 'merah') return s.tahan ? null : 'bawah'; if (s.lampu === 'hijau') return 'atas'; if (s.zona && !s.pilihan) return { kiri: 'kiri', kanan: 'kanan', lurus: 'atas' }[r.simpang.benar];
      const o = r.rintangan.find((x) => !x.lewat && x.d > s.d); if (!o || !o.sudah) return null; if (o.jenis === 'hindar') { const bebas = [-1, 0, 1].find((j) => !o.jalur.includes(j)); return s.jalur === bebas ? null : bebas > s.jalur ? 'kanan' : 'kiri'; } const t = (o.d - s.d) / laju; if (t > 0.45) return null; return o.jenis === 'lompat' ? (s.lompat ? null : 'atas') : s.tunduk ? null : 'bawah';
    },
    geser(a) {
      const r = kini(); if (s.selesai) return; beres('geser'); if (s.lampu === 'merah') { if (a === 'bawah' && !s.tahan) { s.tahan = 1.5; kabar('henti'); } return; } if (s.lampu === 'hijau') { if (a === 'atas') { s.lampu = null; r.lampuBeres = true; kabar('jalan'); } return; }
      if (s.zona && !s.pilihan && a !== 'bawah') return pilih(a === 'atas' ? 'lurus' : a); if (a === 'kiri' || a === 'kanan') { if (!s.pilihan && !(r.akhir && s.d > r.L - 9)) s.jalur = Math.max(-1, Math.min(1, s.jalur + (a === 'kiri' ? -1 : 1))); return; }
      if (a === 'atas' && !s.lompat) { s.lompat = LAMA_LOMPAT; s.tunduk = 0; kabar('lompat'); } if (a === 'bawah') { s.tunduk = LAMA_TUNDUK; s.lompat = 0; }
    },
    maju(dt0) {
      if (s.selesai) return; const dt = dt0 * cepat, r = kini(); if (mulai) { mulai = false; kabar('perintah', r); }
      s.lompat = Math.max(0, s.lompat - dt); s.tunduk = Math.max(0, s.tunduk - dt); s.lambat = Math.max(0, s.lambat - dt); s.y = s.lompat ? Math.sin(s.lompat / LAMA_LOMPAT * Math.PI) * TINGGI_LOMPAT : 0; s.x += (s.jalur * JALUR - s.x) * Math.min(1, dt * 11);
      if (s.lampu) { if (s.tahan) { s.tahan = Math.max(0, s.tahan - dt); if (!s.tahan) { s.lampu = 'hijau'; kabar('lampu', 'hijau'); } return; } if (s.lampu === 'hijau') { s.hijau = (s.hijau || 0) + dt; if (s.hijau < 5) return; s.lampu = null; r.lampuBeres = true; kabar('jalan'); } }
      s.d += laju * dt * (s.lambat ? 0.3 : 1) * (tunggu ? 0.3 : 1);
      if (r.lampu && !r.lampuBeres) { if (!s.lampu && s.d > r.lampu - 11) { s.lampu = 'merah'; if (pelan) tunggu = 'geser'; kabar('lampu', 'merah'); } if (s.lampu === 'merah' && !s.tahan && s.d >= r.lampu - 2.6) { s.d = r.lampu - 2.6; s.tahan = 1.5; kabar('terobos'); } }
      for (const o of r.rintangan) { if (!o.sudah && s.d > o.d - jarakTeriak) { o.sudah = true; if (pelan) tunggu = 'geser'; kabar('teriak', o.teriak); } if (!o.lewat && Math.abs(s.d - o.d) < 0.55) { const kena = o.jenis === 'lompat' ? s.y < 0.5 : o.jenis === 'tunduk' ? !s.tunduk : o.jalur.some((j) => Math.abs(j * JALUR - s.x) < 1); if (kena) { o.lewat = true; s.lambat = 0.8; tunggu = null; kabar('tabrak', o); } } if (s.d > o.d + 0.55) o.lewat = true; }
      for (const k of r.koin) if (!k.ambil && Math.abs(k.d - s.d) < 0.7 && Math.abs(k.jalur * JALUR - s.x) < 0.8 && s.y < 1.2) { k.ambil = true; s.koin++; kabar('koin', k); }
      if (r.simpang && !s.zona && s.d > r.L - ZONA) { s.zona = true; s.jalur = 0; if (pelan) tunggu = 'geser'; kabar('zona', r); } if (s.zona && !s.pilihan && s.d > r.L - 2.4) pilih('lurus');
      if (r.akhir && s.d > r.L - 9) s.jalur = -0.5;                                                // memberi tempat untuk atasan yang menunggu
      if (r.akhir && s.d >= r.L - 2.8) { s.d = r.L - 2.8; s.selesai = true; return kabar('tiba'); }
      if (r.simpang && s.d >= r.L) { Object.assign(s, { i: s.i + 1, d: s.d - r.L, zona: false, pilihan: null, jalur: 0, belok: r.simpang.benar }); kabar('ruas', s.i); kabar('perintah', kini()); }
    },
  };
}
