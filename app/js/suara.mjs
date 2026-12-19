// Efek suara dengan Web Audio (tanpa berkas audio). Konteks dibuat malas,
// karena browser (iPhone) baru mengizinkannya setelah sentuhan pengguna.

export function buatSuara({ aktif, buatKonteks }) {
  let c;
  const konteks = () => {
    if (c === undefined) c = buatKonteks() || null;
    if (c && c.state === 'suspended') c.resume();
    return c;
  };

  function nada(f, t0, dur, tipe, vol, f2) {
    const k = konteks();
    if (!k) return;
    const o = k.createOscillator(), g = k.createGain(), lp = k.createBiquadFilter();
    o.type = tipe || 'sine';
    o.frequency.setValueAtTime(f, k.currentTime + t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, k.currentTime + t0 + dur);
    lp.type = 'lowpass';
    lp.frequency.value = 3600;
    g.gain.setValueAtTime(0.0001, k.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, k.currentTime + t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, k.currentTime + t0 + dur);
    o.connect(lp); lp.connect(g); g.connect(k.destination);
    o.start(k.currentTime + t0);
    o.stop(k.currentTime + t0 + dur + 0.05);
  }

  const SUARA = {
    benar() { nada(659.25, 0, 0.16, 'triangle', 0.28); nada(987.77, 0.09, 0.32, 'triangle', 0.28); nada(1318.5, 0.09, 0.32, 'sine', 0.08); },
    salah() { nada(196, 0, 0.22, 'triangle', 0.3, 160); nada(147, 0.14, 0.3, 'triangle', 0.28, 120); },
    langkah() { nada(523.25, 0, 0.14, 'triangle', 0.26); nada(659.25, 0.1, 0.14, 'triangle', 0.26); nada(783.99, 0.2, 0.34, 'triangle', 0.28); },
    hari() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nada(f, i * 0.11, 0.28, 'triangle', 0.26));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => nada(f, 0.5, 0.8, 'sine', 0.1));
    },
    klik() { nada(1500, 0, 0.04, 'square', 0.07); },
    pop() { nada(320, 0, 0.14, 'sine', 0.3, 720); },
  };

  return {
    bunyi(nama) { if (aktif() && SUARA[nama]) SUARA[nama](); },
    bukaKunci() { if (aktif()) konteks(); },
  };
}
