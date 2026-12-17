// Mic Bicara: SpeechRecognition ja-JP yang BERHENTI HANYA kalau user menekan "Kirim voice".
// Diam sebentar tidak mengakhiri rekaman: kalau browser menutup sesinya sendiri (diam lama, batas
// waktu browser), sesi dibuka lagi dan ucapan sebelumnya tetap disimpan.
// Pakai:  const p = dengar();   p.kirim()  -> berhenti & kirim hasil;   p.batal()  -> buang
// Hasil: {teks, alternatif: string[]} | {tidakDukung} | {ditolak} | {gagal: mic/jaringan rusak}
// Tidak terdengar -> {teks: '', alternatif: []}. Promise selesai sekali, tidak pernah ditolak.
export function dengar(dep = {}) {
  const SR = dep.SR ?? globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
  let kirim = () => {};
  let batal = () => {};
  const p = !SR ? Promise.resolve({ tidakDukung: true }) : new Promise((selesai) => {
    const batasMs = dep.batasMs ?? 180000;      // jaga-jaga: mic lupa dimatikan
    const jedaUlang = dep.jedaUlang ?? 100;
    const tungguStop = dep.tungguStop ?? 3000;  // stop() tidak membalas -> kirim apa yang ada
    const mulai = Date.now();
    const ucapan = [];                          // tiap elemen: alternatif satu ucapan [terbaik, ...]
    let r = null, jalan = false, sudah = false, diminta = false, sesi = null;

    const akhiri = (h) => { if (!sudah) { sudah = true; selesai(h); } };
    const rakit = () => {
      if (!ucapan.length) return { teks: '', alternatif: [] };
      const gabung = [];
      for (let k = 0; k < 3; k++) {
        const t = ucapan.map((u) => u[k] ?? u[0]).join('');
        if (t.trim() && !gabung.includes(t)) gabung.push(t);
      }
      return gabung.length ? { teks: gabung[0], alternatif: gabung.slice(1) } : { teks: '', alternatif: [] };
    };
    const simpanSesi = (e) => {
      for (const res of Array.from(e?.results ?? [])) {
        const alt = Array.from(res ?? [], (a) => a?.transcript).filter((t) => typeof t === 'string' && t.trim());
        if (alt.length) ucapan.push(alt);
      }
    };

    const buka = () => {
      try {
        r = new SR();
        sesi = null;
        r.lang = 'ja-JP';
        r.continuous = true;                    // tidak berhenti sendiri saat user diam
        r.interimResults = false;
        r.maxAlternatives = 3;
        r.onresult = (e) => { sesi = e; };
        r.onerror = (e) => {
          if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') akhiri({ ditolak: true });
          else if (e?.error === 'network' || e?.error === 'audio-capture') akhiri({ gagal: true });
          // no-speech / aborted: bukan alasan berhenti — onend yang memutuskan
        };
        r.onend = () => {
          jalan = false;
          if (sesi) { simpanSesi(sesi); sesi = null; }
          if (sudah) return;
          if (diminta || Date.now() - mulai > batasMs) return akhiri(rakit());
          setTimeout(() => { if (!sudah && !diminta) buka(); else if (!sudah) akhiri(rakit()); }, jedaUlang);
        };
        jalan = true;
        r.start();
      } catch {
        jalan = false;
        akhiri(ucapan.length ? rakit() : { gagal: true });
      }
    };

    kirim = () => {
      if (sudah || diminta) return;
      diminta = true;
      if (jalan) {
        try { r.stop(); } catch { /* sudah berhenti */ }
        setTimeout(() => { if (sesi) { simpanSesi(sesi); sesi = null; } akhiri(rakit()); }, tungguStop);
      } else akhiri(rakit());
    };
    batal = () => {
      if (sudah) return;
      diminta = true;
      try { r?.abort?.(); } catch { /* sudah berhenti */ }
      akhiri({ teks: '', alternatif: [] });
    };
    buka();
  });
  p.kirim = () => kirim();
  p.batal = () => batal();
  return p;
}
