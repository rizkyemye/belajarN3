// Pengulangan berjarak (Leitner) untuk daftar kata yang salah. Murni: keadaan = { kata: { kotak, jatuh } }, jatuh = nomor hari.

export const INTERVAL = [1, 2, 4, 8, 16];             // jeda hari per kotak; lulus setelah menjawab benar di kotak terakhir

/** Kata salah: kembali ke kotak 0, jatuh tempo besok. */
export const catatSalah = (state, kata, hari) => ({ ...state, [kata]: { kotak: 0, jatuh: hari + INTERVAL[0] } });

/** Kata dijawab benar: naik kotak. `lulus` = true bila keluar dari daftar. Kata tanpa jadwal dianggap lulus. Kata lulus tetap dicatat (kotak = INTERVAL.length) agar sinkron tidak menghidupkannya lagi. */
export function catatBenar(state, kata, hari) {
  const e = state[kata];
  if (!e) return { state, lulus: true };
  const kotak = e.kotak + 1;
  const sisa = { ...state };
  if (kotak >= INTERVAL.length) { sisa[kata] = { kotak: INTERVAL.length, jatuh: Math.max(e.jatuh, hari) }; return { state: sisa, lulus: true }; }
  sisa[kata] = { kotak, jatuh: hari + INTERVAL[kotak] };
  return { state: sisa, lulus: false };
}

/** Kata dari `daftar` yang perlu diulang pada `hari`: sudah jatuh tempo atau belum pernah dijadwalkan. */
export const sudahLulus = (state, kata) => !!state[kata] && state[kata].kotak >= INTERVAL.length;
export const jatuhTempo = (state, daftar, hari) => daftar.filter((k) => !sudahLulus(state, k) && (!state[k] || state[k].jatuh <= hari));

/** Kata yang dijawab benar tanpa pernah salah: jadwalkan ulang besok (kotak 0). Kata yang sudah terjadwal tidak diubah. */
export const jadwalkan = (state, kata, hari) => (state[kata] ? state : { ...state, [kata]: { kotak: 0, jatuh: hari + INTERVAL[0] } });
