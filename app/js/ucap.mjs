// Pemutar suara Jepang lewat Web Speech API peramban. Tanpa dukungan = diam (layar tetap bisa dijawab).
export const bisaUcap = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
export function ucapJepang(teks) {
  if (!bisaUcap()) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(teks);
    u.lang = 'ja-JP'; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find((s) => /^ja/i.test(s.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
    return true;
  } catch (e) { return false; }
}
