// "Laporkan soal": laporan disimpan dulu di perangkat, lalu dikirim ke tabel laporan_soal saat pengguna masuk akun.
export const ALASAN = [
  ['jawaban', 'Jawabannya salah'], ['ganda', 'Ada lebih dari satu jawaban benar'],
  ['arti', 'Arti atau penjelasan aneh'], ['suara', 'Suaranya bermasalah'],
];
const MAKS = 50, potong = (t, n = 500) => String(t == null ? '' : t).slice(0, n);

/** Isi satu baris laporan; null bila alasan tidak dikenal. */
export function buatLaporan({ level, hari = null, soal, pilih, alasan }) {
  if (!ALASAN.some(([id]) => id === alasan)) return null;
  const dengar = Array.isArray(soal.suara) ? soal.suara.map((b) => b.t).join(' ') : soal.suara || '';
  return {
    level, hari: Number.isInteger(hari) ? hari : null, tipe: potong(soal.tipe, 40),
    tanya: potong(dengar ? `${soal.tanya}\n${dengar}` : soal.tanya),
    pilihan: soal.pilihan.map((p) => potong(p, 200)), jawaban: potong(soal.pilihan[soal.benar], 200),
    dipilih: pilih === null || pilih === undefined ? null : potong(soal.pilihan[pilih], 200), alasan,
  };
}

/** `klien()` = klien Supabase bila pengguna masuk, selain itu null. */
export function bukaLapor(simpan, klien) {
  const id = (l) => [l.level, l.tanya, l.alasan].join('|');
  const muat = () => { try { const a = JSON.parse(simpan.baca() || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const terkirim = new Set();
  let jalan = null;
  const kirimSemua = async () => {
    for (const l of muat()) {
      const k = klien();
      if (!k) return;
      try {
        const { error } = await k.from('laporan_soal').insert(l);
        if (error && error.code !== '23505') return;         // jaringan/tabel belum siap: coba lagi nanti
      } catch (e) { return; }
      terkirim.add(id(l));
      simpan.tulis(JSON.stringify(muat().filter((x) => id(x) !== id(l))));
    }
  };
  const kirim = () => (jalan ||= kirimSemua().finally(() => { jalan = null; }));
  return {
    kirim,
    async tambah(l) {
      if (!l) return;
      const a = muat();
      if (!terkirim.has(id(l)) && !a.some((x) => id(x) === id(l))) simpan.tulis(JSON.stringify([...a, l].slice(-MAKS)));
      if (jalan) await jalan;
      await kirim();
    },
  };
}

/** Pasang tombol lapor + pilihan alasan ke `el`. `lapor(alasan)` dipanggil sekali. */
export function pasangLapor(el, lapor) {
  el.innerHTML = '<button class="lapor-buka" type="button">⚑ Laporkan soal</button>';
  el.querySelector('.lapor-buka').addEventListener('click', () => {
    el.innerHTML = `<div class="lapor-pilih" role="group" aria-label="Apa yang salah?">${ALASAN.map(([id, t]) => `<button type="button" data-alasan="${id}">${t}</button>`).join('')}</div>`;
    el.querySelectorAll('[data-alasan]').forEach((b) => b.addEventListener('click', () => {
      lapor(b.dataset.alasan);
      el.innerHTML = '<span class="lapor-ok" role="status">Makasih, laporannya sudah dicatat.</span>';
    }));
  });
}
