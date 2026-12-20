// Latar Peta: makin ke atas makin jauh dari bumi (padang -> langit -> senja -> malam -> angkasa). Murni, tanpa DOM.

/** Zona dari posisi vertikal t (0 = paling bawah/Hari 1, 1 = paling atas/ujian). */
export function zonaPeta(t) {
  if (t < 0.12) return 'padang';
  if (t < 0.4) return 'langit';
  if (t < 0.62) return 'senja';
  if (t < 0.85) return 'malam';
  return 'angkasa';
}

const WARNA_LATAR = [['#bfe9a0', 0], ['#d8f3ff', 14], ['#8fd3f8', 28], ['#5aa9ef', 42], ['#6b5fc9', 55], ['#3d2f94', 67], ['#1f1860', 79], ['#0e0a3a', 90], ['#060420', 100]];
const LANGKAH = 42;                                           // jumlah perhentian: cukup rapat agar tidak terlihat berpita

const heks = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lembut = (t) => t * t * (3 - 2 * t);                    // smoothstep: awal dan akhir tiap segmen melandai
function warnaDi(n) {
  for (let i = 1; i < WARNA_LATAR.length; i++) {
    const [w1, n1] = WARNA_LATAR[i];
    if (n <= n1) {
      const [w0, n0] = WARNA_LATAR[i - 1], t = lembut((n - n0) / (n1 - n0)), a = heks(w0), b = heks(w1);
      return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * t).toString(16).padStart(2, '0')).join('');
    }
  }
  return WARNA_LATAR[WARNA_LATAR.length - 1][0];
}

/** Gradasi dari bawah ke atas. f = bagian tinggi yang ditempati perjalanan materi (padang sampai malam); di atasnya angkasa pekat. */
export function gradienPeta(f = 1) {
  const k = Math.max(0.05, Math.min(1, f));
  const stop = [];
  for (let i = 0; i <= LANGKAH; i++) { const n = (100 * i) / LANGKAH; stop.push(`${warnaDi(n)} ${+(n * k).toFixed(2)}%`); }
  return 'linear-gradient(to top,' + stop.join(',') + ')';
}
export const GRADIEN_PETA = gradienPeta(1);

const acak = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

/**
 * Hiasan latar. f = bagian tinggi untuk perjalanan materi (dari bawah). Awan di separuh bawah perjalanan,
 * bintang mulai dari 42% perjalanan sampai puncak, lalu bulan, planet bercincin dan planet kecil. Deterministik.
 */
export function hiasanLatar(lebar, tinggi, f = 1) {
  const r = acak(2026 + Math.round(tinggi));
  const ruang = tinggi * Math.max(0.05, Math.min(1, f));
  const di = (frak) => tinggi - ruang * frak;                 // y pada fraksi perjalanan materi
  const hasil = [];
  const nAwan = Math.max(3, Math.round(ruang / 380));
  for (let i = 0; i < nAwan; i++) {
    const frak = 0.1 + 0.4 * (i + r() * 0.8) / nAwan;
    hasil.push({ jenis: 'awan', x: r() * lebar, y: di(frak), ukuran: 0.7 + r() * 0.7, opasitas: Math.max(0.12, Math.min(0.9, (0.55 - frak) / 0.2)) });   // memudar saat naik
  }
  const nBintang = Math.min(320, Math.max(36, Math.round(ruang / 12)));
  const bawahBintang = ruang * 0.42, landai = ruang * 0.16;
  for (let i = 0; i < nBintang; i++) {
    const dalam = i < nBintang * 0.8;                         // 80% di zona perjalanan materi, sisanya di angkasa atasnya
    const u = dalam ? bawahBintang + (ruang - bawahBintang) * r() : ruang + (tinggi - ruang) * r();
    const kedip = r();
    hasil.push({ jenis: 'bintang', x: r() * lebar, y: tinggi - u, ukuran: 0.8 + r() * 1.8, kedip, opasitas: Math.min(1, 0.08 + (u - bawahBintang) / landai) * (0.6 + kedip * 0.4) });   // memudar masuk dari bawah
  }
  hasil.push({ jenis: 'bulan', x: lebar * 0.78, y: di(0.62), ukuran: 1 });
  hasil.push({ jenis: 'cincin', x: lebar * 0.2, y: di(0.8), ukuran: 1 });
  hasil.push({ jenis: 'planet', x: lebar * 0.72, y: di(0.94), ukuran: 1 });
  // penghuni bergerak
  hasil.push({ jenis: 'burung', x: lebar * 0.25, y: di(0.2), ukuran: 1 }, { jenis: 'burung', x: lebar * 0.7, y: di(0.34), ukuran: 0.8 });
  hasil.push({ jenis: 'roket', x: lebar * 0.12, y: di(0.7), ukuran: 1, kedip: 0 }, { jenis: 'roket', x: lebar * 0.86, y: Math.max(60, di(1.02)), ukuran: 0.85, kedip: 0.5 });
  hasil.push({ jenis: 'ufo', x: lebar * 0.4, y: di(0.9), ukuran: 1 });
  [[0.55, 0.74], [0.9, 0.84], [0.35, 0.96], [0.75, 1.04]].forEach(([fx, frak], i) => hasil.push({ jenis: 'meteor', x: lebar * fx, y: Math.max(40, di(frak)), ukuran: 1, kedip: i / 4 }));
  return hasil;
}

/** Markup SVG hiasan (lebar penuh). `diam` = tanpa kedip. */
export function svgLatar(lebar, tinggi, { diam = false, f = 1 } = {}) {
  const anim = (kelas, dur, tunda) => (diam ? '' : ` class="${kelas}" style="animation-duration:${dur}s;animation-delay:${tunda}s"`);
  const bagian = hiasanLatar(lebar, tinggi, f).map((h, i) => {
    const x = h.x.toFixed(1), y = h.y.toFixed(1), sk = (h.ukuran || 1).toFixed(2);
    if (h.jenis === 'awan') {
      return `<g transform="translate(${x} ${y}) scale(${sk})" opacity="${h.opasitas.toFixed(2)}"><g${anim('gerak-awan', 14 + (i % 5) * 3, -(i % 7))} fill="#fff"><ellipse cx="0" cy="0" rx="26" ry="11"/><ellipse cx="16" cy="-8" rx="18" ry="12"/><ellipse cx="-14" cy="-6" rx="14" ry="9"/></g></g>`;
    }
    if (h.jenis === 'bintang') {
      const gaya = diam || i > 140 ? '' : ` style="animation:kedip ${(2 + h.kedip * 3).toFixed(1)}s ease-in-out ${(h.kedip * 4).toFixed(1)}s infinite"`;
      return `<circle cx="${x}" cy="${y}" r="${h.ukuran.toFixed(1)}" fill="#fff" opacity="${h.opasitas.toFixed(2)}"${gaya}/>`;
    }
    if (h.jenis === 'bulan') return `<g transform="translate(${x} ${y})"><circle r="26" fill="#fff6c9"/><circle cx="-8" cy="-6" r="5" fill="#eadf9e"/><circle cx="9" cy="8" r="7" fill="#eadf9e"/><circle cx="8" cy="-12" r="3" fill="#eadf9e"/></g>`;
    if (h.jenis === 'cincin') return `<g transform="translate(${x} ${y}) rotate(-18)"><ellipse rx="44" ry="10" fill="none" stroke="#f9c4ff" stroke-width="5" opacity=".8"/><circle r="22" fill="#ff9ad5"/><path d="M-20 -4q20 8 40 0" stroke="#e96bb5" stroke-width="3" fill="none"/><path d="M-44 0a44 10 0 0 0 88 0" fill="none" stroke="#f9c4ff" stroke-width="5"/></g>`;
    if (h.jenis === 'burung') return `<g transform="translate(${x} ${y}) scale(${sk})" opacity=".75"><g${anim('gerak-burung', 26, -i * 4)} fill="none" stroke="#35506b" stroke-width="2.2" stroke-linecap="round"><path d="M0 0q6-7 12 0q6-7 12 0"/><path d="M30 -10q5-6 10 0q5-6 10 0"/><path d="M-26 8q4-5 8 0q4-5 8 0"/></g></g>`;
    if (h.jenis === 'roket') return `<g data-hiasan="roket" transform="translate(${x} ${y}) scale(${sk})"><g${anim('gerak-roket', 15 + h.kedip * 6, -h.kedip * 14)}><path d="M-5 26q5 20 10 0z" fill="#ff9600"><animate attributeName="opacity" values="1;.4;1" dur=".35s" repeatCount="indefinite"/></path><path d="M-9 8l-9 17 9-4zM9 8l9 17-9-4z" fill="#ff4b4b"/><path d="M0-30c-11 9-13 26-9 52h18c4-26 2-43-9-52z" fill="#fff" stroke="#c9c2ff" stroke-width="1.5"/><path d="M0-30c-6 5-9 11-10 17h20c-1-6-4-12-10-17z" fill="#ff4b4b"/><circle cy="-2" r="5" fill="#1cb0f6" stroke="#fff" stroke-width="2"/></g></g>`;
    if (h.jenis === 'ufo') return `<g transform="translate(${x} ${y})"><g${anim('gerak-ufo', 22, 0)}><ellipse cy="4" rx="22" ry="7" fill="#9aa3c7"/><path d="M-11 2a11 11 0 0 1 22 0z" fill="#8ff0ff" opacity=".9"/><circle cx="-12" cy="5" r="2" fill="#ffc800"/><circle cy="6" r="2" fill="#ffc800"/><circle cx="12" cy="5" r="2" fill="#ffc800"/></g></g>`;
    if (h.jenis === 'meteor') return `<g transform="translate(${x} ${y}) rotate(135)"><g${anim('gerak-meteor', 7 + h.kedip * 4, -h.kedip * 9)}><path d="M0 0L-70 0" stroke="url(#ekor)" stroke-width="2.4" stroke-linecap="round"/><circle r="2.6" fill="#fff"/></g></g>`;
    return `<g transform="translate(${x} ${y})"><circle r="15" fill="#6fe3d0"/><circle cx="-4" cy="-3" r="4" fill="#4cc4b0"/><circle cx="6" cy="6" r="3" fill="#4cc4b0"/></g>`;
  });
  const defs = '<defs><linearGradient id="ekor" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>';
  return `<svg class="latar-hiasan" width="${lebar}" height="${tinggi}" viewBox="0 0 ${lebar} ${tinggi}" aria-hidden="true">${defs}${bagian.join('')}</svg>`;
}
