// Mic Bicara: satu sesi SpeechRecognition ja-JP. Fitur browser dibaca hanya di dalam fungsi.
// Hasil: {teks, alternatif: string[]} | {tidakDukung} | {ditolak} | {gagal: mic/jaringan rusak}
// Tidak terdengar -> {teks: '', alternatif: []}. Promise selesai sekali, tidak pernah ditolak.
export function dengar(dep = {}) {
  const SR = dep.SR ?? globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
  if (!SR) return Promise.resolve({ tidakDukung: true });
  return new Promise((selesai) => {
    let sudah = false;
    const akhiri = (h) => { if (!sudah) { sudah = true; selesai(h); } };
    const kosong = () => ({ teks: '', alternatif: [] });
    try {
      const r = new SR();
      r.lang = 'ja-JP';
      r.interimResults = false;
      r.maxAlternatives = 3;
      r.onresult = (e) => {
        const alt = Array.from(e.results?.[0] ?? [], (a) => a?.transcript).filter((t) => typeof t === 'string' && t.trim());
        akhiri(alt.length ? { teks: alt[0], alternatif: alt.slice(1) } : kosong());
      };
      r.onerror = (e) => akhiri(
        e?.error === 'not-allowed' || e?.error === 'service-not-allowed' ? { ditolak: true }
          : e?.error === 'network' || e?.error === 'audio-capture' ? { gagal: true } : kosong());
      r.onend = () => akhiri(kosong());
      r.start();
    } catch {
      akhiri({ gagal: true });
    }
  });
}
