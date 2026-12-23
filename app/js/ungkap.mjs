// Circular reveal: layar belajar terbuka melingkar dari titik yang diketuk. Lingkaran warna mendahului, isinya menyusul.
// Isi halaman tetap diganti seketika; ini hanya hiasan di atasnya, jadi boleh gagal atau dimatikan tanpa akibat.
export const WARNA = { tes: '#ff9600', bunpou: '#1cb0f6', 'bunpou-soal': '#1cb0f6', dokkai: '#ffc800', choukai: '#a56eff', kuis: '#ff4b4b' };
const HIJAU = '#58cc02', LAMA = 520, JEDA = 130;

/** Lingkaran dari titik (x, y) yang menutup seluruh kotak {left, top, width, height}, dalam koordinat kotak itu. Murni. */
export function lingkaran({ left, top, width, height }, x, y) {
  const cx = Math.min(width, Math.max(0, x - left)), cy = Math.min(height, Math.max(0, y - top));
  return { cx, cy, r: Math.ceil(Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy))) };
}

// Titik ketukan terakhir. Tombol keyboard memberi koordinat 0,0: pakai tengah tombolnya.
let titik = null;
if (typeof document !== 'undefined') document.addEventListener('click', (e) => {
  if (e.clientX || e.clientY) { titik = { x: e.clientX, y: e.clientY }; return; }
  const k = e.target.getBoundingClientRect && e.target.getBoundingClientRect();
  titik = k ? { x: k.left + k.width / 2, y: k.top + k.height / 2 } : null;
}, true);

const boleh = (el) => typeof el.animate === 'function' && !document.body.classList.contains('diam') && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

/** Buka `el` melingkar. `alas` = induk lapisan warna di belakang `el`. */
export function ungkap(el, { alas = el.parentNode, warna = HIJAU } = {}) {
  if (!alas || !boleh(el)) return;
  const k = el.getBoundingClientRect(), t = titik || { x: k.left + k.width / 2, y: k.top + k.height / 2 };
  const jalan = (benda, kotak, delay) => {
    const c = lingkaran(kotak, t.x, t.y), di = `at ${c.cx}px ${c.cy}px`;
    return benda.animate([{ clipPath: `circle(0px ${di})` }, { clipPath: `circle(${c.r}px ${di})` }], { duration: LAMA, delay, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
  };
  alas.querySelectorAll(':scope > .ungkap-warna').forEach((x) => x.remove());
  const lapis = document.createElement('div');
  lapis.className = 'ungkap-warna'; lapis.setAttribute('aria-hidden', 'true'); lapis.style.background = warna;
  alas.insertBefore(lapis, el);
  setTimeout(() => lapis.remove(), 1500);          // jaga-jaga: layar ditutup sebelum animasi selesai
  jalan(lapis, lapis.getBoundingClientRect(), 0);
  el.classList.add('terungkap');
  const isi = jalan(el, k, JEDA);
  const beres = () => { el.classList.remove('terungkap'); const f = lapis.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 }); f.onfinish = f.oncancel = () => lapis.remove(); };
  isi.onfinish = beres; isi.oncancel = () => { el.classList.remove('terungkap'); lapis.remove(); };
}

/** Buka melingkar begitu isi `badan` berikutnya terpasang (boleh sesudah menunggu data). */
export function ungkapBerikutnya(badan, opsi) {
  if (typeof MutationObserver === 'undefined') return;
  const o = new MutationObserver(() => { o.disconnect(); ungkap(badan, opsi); });
  o.observe(badan, { childList: true });
}

/** Wipe reveal: layar pembuka tersapu ke atas dan halaman di baliknya terbuka. Lapisan dalam jalan dulu, lapisan luar menyusul. */
export function sapu(el) {
  if (!el) return;
  if (!boleh(el)) { el.remove(); return; }
  el.style.pointerEvents = 'none';                 // halaman di baliknya sudah bisa dipakai
  const naik = (x, delay) => x.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 620, delay, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'both' });
  naik(el.firstElementChild, 0);
  const luar = naik(el, 140);
  luar.onfinish = luar.oncancel = () => el.remove();
  setTimeout(() => el.remove(), 2000);
}
