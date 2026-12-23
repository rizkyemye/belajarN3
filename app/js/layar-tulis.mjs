// Latihan tulis kana: lihat urutan goresan, jiplak panduan, lalu tulis sendiri; dinilai dari kemiripan dan jumlah goresan.
import { ungkap } from './ungkap.mjs';
import { skorTulisan } from './tulis.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TUTUP = Symbol('tutup');
const NS = 'http://www.w3.org/2000/svg';

/** Titik-titik sepanjang jalur SVG (tiap ~2 satuan), dihitung di peramban. */
function titikJalur(d) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  const n = p.getTotalLength();
  const hasil = [];
  for (let l = 0; l <= n; l += 2) { const t = p.getPointAtLength(l); hasil.push({ x: t.x, y: t.y }); }
  return hasil;
}

/** daftar = [{k, r, w?, wr?, wa?, s:[jalur]}]. Mengembalikan { lengkap } (semua huruf lulus tanpa dilewati). */
export async function mulaiTulis(root, { judul, daftar, suara, gerak }) {
  const el = document.createElement('div');
  el.className = 'alur';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', judul);
  el.innerHTML = `<div class="alur-atas"><button class="tutup" id="alur-tutup" type="button" aria-label="Tutup">×</button>
    <div class="bar"><i id="alur-bar" style="width:0%"></i></div></div><div class="alur-badan" id="alur-badan"></div>`;
  root.appendChild(el);
  ungkap(el, { warna: '#ff9600' });
  const badan = el.querySelector('#alur-badan'), bar = el.querySelector('#alur-bar');
  let tutup; const tutupP = new Promise((r) => { tutup = r; });
  el.querySelector('#alur-tutup').addEventListener('click', () => { suara.bunyi('klik'); tutup(); });
  const tahan = (p) => Promise.race([p, tutupP.then(() => { throw TUTUP; })]);
  const klik = (sel) => tahan(new Promise((r) => badan.querySelector(sel).addEventListener('click', r, { once: true })));
  let lengkap = true;

  const papan = (item, { panduan, nomor }) => `<div class="papan" id="papan">
      <svg class="panduan ${panduan ? '' : 'sembunyi'}" viewBox="0 0 109 109" aria-hidden="true">${item.s.map((d) => `<path d="${d}"/>`).join('')}</svg>
      <svg class="nomor" viewBox="0 0 109 109" aria-hidden="true"></svg><canvas id="kanvas" aria-label="Papan tulis"></canvas></div>`;
  const beriNomor = () => {
    const ns = badan.querySelector('.nomor'), ps = badan.querySelectorAll('.panduan path');
    ns.innerHTML = '';
    ps.forEach((p, i) => {
      const t = p.getPointAtLength(0);
      ns.insertAdjacentHTML('beforeend', `<circle cx="${t.x}" cy="${t.y}" r="4.2"/><text x="${t.x}" y="${t.y + 1.6}" text-anchor="middle">${i + 1}</text>`);
    });
  };

  async function demo(item) {
    badan.innerHTML = `<div class="tulis"><div class="kecil">Perhatikan urutan goresan</div>${papan(item, { panduan: true })}
      <div class="info"><b>${esc(item.r)}</b>${item.w ? `<small>${esc(item.w)} · ${esc(item.wr)} · ${esc(item.wa)}</small>` : ''}</div></div>
      <div class="aksi2"><button class="tombol" id="mulai-tulis" type="button">Mulai menulis</button></div>`;
    beriNomor();
    if (gerak) {                                          // goresan tergambar satu per satu
      badan.querySelectorAll('.panduan path').forEach((p, i) => {
        const n = p.getTotalLength();
        p.style.strokeDasharray = n; p.style.strokeDashoffset = n;
        p.getBoundingClientRect();                        // paksa layout sebelum transisi
        p.style.transition = 'stroke-dashoffset .5s ease';
        setTimeout(() => { p.style.strokeDashoffset = 0; }, 350 * (i + 1));
      });
    }
    await klik('#mulai-tulis');
    suara.bunyi('klik');
  }

  /** Satu putaran menulis. Mengembalikan 'lulus' | 'lewati'. */
  async function putaran(item, { panduan, label }) {
    const titik = item.s.flatMap(titikJalur);
    for (;;) {
      badan.innerHTML = `<div class="tulis"><div class="kecil">${esc(label)}</div>${papan(item, { panduan })}
          <div class="info"><b>${esc(item.r)}</b></div><div class="umpan-tulis" id="umpan-tulis" aria-live="polite"></div></div>
        <div class="aksi2"><button class="tombol abu" id="hapus" type="button">Hapus</button><button class="tombol" id="periksa" type="button">Periksa</button></div>`;
      if (panduan) beriNomor();
      const kanvas = badan.querySelector('#kanvas'), c = kanvas.getContext('2d');
      const r = kanvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      kanvas.width = Math.round(r.width * dpr); kanvas.height = Math.round(r.height * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineWidth = 11; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#3c3c3c';
      let goresan = [], sekarang = null;
      const dari = (e) => { const b = kanvas.getBoundingClientRect(); return { px: e.clientX - b.left, py: e.clientY - b.top, x: ((e.clientX - b.left) / b.width) * 109, y: ((e.clientY - b.top) / b.height) * 109 }; };
      kanvas.addEventListener('pointerdown', (e) => { e.preventDefault(); kanvas.setPointerCapture?.(e.pointerId); sekarang = [dari(e)]; goresan.push(sekarang); });
      kanvas.addEventListener('pointermove', (e) => {
        if (!sekarang) return;
        e.preventDefault();
        const a = sekarang[sekarang.length - 1], b = dari(e);
        c.beginPath(); c.moveTo(a.px, a.py); c.lineTo(b.px, b.py); c.stroke();
        sekarang.push(b);
      });
      const angkat = () => { sekarang = null; };
      kanvas.addEventListener('pointerup', angkat); kanvas.addEventListener('pointercancel', angkat);
      badan.querySelector('#hapus').addEventListener('click', () => { c.clearRect(0, 0, kanvas.width, kanvas.height); goresan = []; suara.bunyi('klik'); });
      await tahan(new Promise((res) => badan.querySelector('#periksa').addEventListener('click', res, { once: true })));
      const h = skorTulisan({ titik, jumlahGoresan: item.s.length }, goresan.map((g) => g.map(({ x, y }) => ({ x, y }))));
      suara.bunyi(h.lulus ? 'benar' : 'salah');
      const um = badan.querySelector('#umpan-tulis');
      um.className = 'umpan-tulis ' + (h.lulus ? 'ok' : 'gagal');
      um.innerHTML = h.lulus ? `Bagus! Kemiripan ${h.skor}%`
        : !h.goresanSama ? `Jumlah goresan ${h.goresan}, seharusnya ${item.s.length}. Lihat nomor urutannya lagi.` : `Kemiripan ${h.skor}%. Ikuti garis panduan lebih rapat.`;
      badan.querySelector('.aksi2').innerHTML = h.lulus
        ? '<button class="tombol" id="lanjut-tulis" type="button">Lanjut</button>'
        : '<button class="tombol abu" id="lewati" type="button">Lewati</button><button class="tombol" id="ulangi" type="button">Coba lagi</button>';
      if (h.lulus) { await klik('#lanjut-tulis'); return 'lulus'; }
      const pilih = await tahan(new Promise((res) => {
        badan.querySelector('#ulangi').addEventListener('click', () => res('ulang'), { once: true });
        badan.querySelector('#lewati').addEventListener('click', () => res('lewati'), { once: true });
      }));
      if (pilih === 'lewati') return 'lewati';
    }
  }

  try {
    for (let i = 0; i < daftar.length; i++) {
      bar.style.width = Math.round((i / daftar.length) * 100) + '%';
      const item = daftar[i];
      await demo(item);
      const a = await putaran(item, { panduan: true, label: `Jiplak panduan · ${i + 1}/${daftar.length}` });
      if (a === 'lewati') { lengkap = false; continue; }
      const b = await putaran(item, { panduan: false, label: `Tulis sendiri tanpa panduan · ${i + 1}/${daftar.length}` });
      if (b === 'lewati') lengkap = false;
    }
    bar.style.width = '100%';
    badan.innerHTML = `<div class="hasil"><h1>${lengkap ? 'Tulisanmu rapi!' : 'Latihan selesai'}</h1><p class="redup">${lengkap ? 'Semua huruf lulus tanpa dilewati.' : 'Beberapa huruf dilewati. Ulangi lagi kapan saja.'}</p></div>
      <div class="aksi2"><button class="tombol" id="selesai-tulis" type="button">Selesai</button></div>`;
    suara.bunyi('langkah');
    await klik('#selesai-tulis');
  } catch (e) { if (e !== TUTUP) throw e; lengkap = false; return { lengkap: false, tutup: true }; } finally { el.remove(); }
  return { lengkap };
}
