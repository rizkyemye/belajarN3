// Pemutar suara Jepang lewat Web Speech API peramban. Tanpa dukungan = diam (layar tetap bisa dijawab).
export const bisaUcap = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
/** `teks` = kalimat, atau daftar baris {p, t} (dialog: pembicara A dan B bergantian dengan nada berbeda). */
export function ucapJepang(teks) {
  if (!bisaUcap()) return false;
  try {
    speechSynthesis.cancel();
    const v = speechSynthesis.getVoices().find((s) => /^ja/i.test(s.lang));
    const baris = Array.isArray(teks) ? teks : [{ p: 'A', t: teks }];
    for (const b of baris) {
      const u = new SpeechSynthesisUtterance(b.t);
      u.lang = 'ja-JP'; u.rate = 0.9; u.pitch = b.s === 'L' || b.p === 'B' ? 0.8 : 1.15;
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    }
    return true;
  } catch (e) { return false; }
}
