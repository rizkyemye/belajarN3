// XP, level, dan lencana dari statistik belajar. Murni; semua turunan dari progres yang sudah tersimpan.
export const XP_PER_LEVEL = 250;

export const LENCANA = [
  { id: 'hari-1', ikon: '🌱', nama: 'Langkah pertama', ket: 'Selesaikan 1 hari', ok: (s) => s.hariBeres >= 1 },
  { id: 'hari-7', ikon: '📅', nama: 'Seminggu penuh', ket: 'Selesaikan 7 hari', ok: (s) => s.hariBeres >= 7 },
  { id: 'hari-30', ikon: '🏔️', nama: 'Sebulan konsisten', ket: 'Selesaikan 30 hari', ok: (s) => s.hariBeres >= 30 },
  { id: 'runtun-3', ikon: '🔥', nama: 'Mulai membara', ket: 'Runtun 3 hari', ok: (s) => s.runtunTerbaik >= 3 },
  { id: 'runtun-7', ikon: '⚡', nama: 'Tak terhentikan', ket: 'Runtun 7 hari', ok: (s) => s.runtunTerbaik >= 7 },
  { id: 'runtun-14', ikon: '🚀', nama: 'Dua minggu tanpa putus', ket: 'Runtun 14 hari', ok: (s) => s.runtunTerbaik >= 14 },
  { id: 'kata-100', ikon: '📘', nama: '100 kata', ket: 'Pelajari 100 kata', ok: (s) => s.kata >= 100 },
  { id: 'kata-500', ikon: '📚', nama: '500 kata', ket: 'Pelajari 500 kata', ok: (s) => s.kata >= 500 },
  { id: 'kata-1000', ikon: '🎓', nama: '1000 kata', ket: 'Pelajari 1000 kata', ok: (s) => s.kata >= 1000 },
  { id: 'kana', ikon: 'あ', nama: 'Kana lengkap', ket: 'Tamatkan kursus Kana', ok: (s) => s.kanaSelesai >= 10 },
  { id: 'ujian-coba', ikon: '📝', nama: 'Berani mencoba', ket: 'Selesaikan 1 simulasi ujian', ok: (s) => s.ujianSelesai >= 1 },
  { id: 'ujian-lulus', ikon: '🏆', nama: 'Lulus simulasi', ket: 'Lulus simulasi ujian', ok: (s) => s.ujianLulus >= 1 },
];

export const hitungXp = (s) => s.kata * 5 + s.hariBeres * 50 + s.runtunTerbaik * 10 + s.ujianLulus * 100;

export function tinjau(stat) {
  const xp = hitungXp(stat);
  return {
    xp,
    level: { no: Math.floor(xp / XP_PER_LEVEL) + 1, xpDiLevel: xp % XP_PER_LEVEL, perlu: XP_PER_LEVEL },
    lencana: LENCANA.map(({ ok, ...l }) => ({ ...l, didapat: !!ok(stat) })),
  };
}
