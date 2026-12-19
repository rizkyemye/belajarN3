// Pustaka: semua kosakata, bunpou, dan dokkai yang sudah dibuka (hari 1 .. hari ini), bisa dicari.
import { uraiKata } from './soal.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TAB = [['kata', 'Kosakata'], ['bunpou', 'Bunpou'], ['dokkai', 'Dokkai']];

/** Baris pencarian satu kartu (huruf kecil, tanpa spasi berlebih) — murni, mudah diuji. */
export const bahanCari = (...bagian) => bagian.filter(Boolean).join(' ').toLowerCase();

function isiKata(data, sampai) {
  let h = '';
  for (let n = sampai; n >= 1; n--) {
    const baris = data.hari(n).kotoba.map((k) => {
      const u = uraiKata(k), tulis = u.kanji || u.front;
      return `<div class="baris-kata" data-cari="${esc(bahanCari(tulis, u.kana, u.arti))}"><b>${esc(tulis)}</b>${u.kana && u.kana !== tulis ? `<small>${esc(u.kana)}</small>` : ''}<span>${esc(u.arti)}</span></div>`;
    }).join('');
    if (baris) h += `<section class="grup" data-hari="${n}"><h2>Hari ${n}</h2>${baris}</section>`;
  }
  return h;
}

function isiBunpou(data, sampai) {
  let h = '';
  for (let n = sampai; n >= 1; n--) {
    const baris = data.hari(n).bunpou.map((b) => {
      const [arti, ...sisa] = String(b.back).split('\n\n');
      const rumus = data.rumus(b.front);
      const contoh = sisa.join('\n').replace('【Contoh Kalimat】', '').trim();
      return `<details class="baris-kata" data-cari="${esc(bahanCari(b.front, arti))}"><summary><b>${esc(b.front)}</b><span>${esc(arti)}</span></summary>
        ${rumus ? `<div class="rumus"><small>Rumus</small>${esc(rumus)}</div>` : ''}<div class="contoh">${esc(contoh).replace(/\n/g, '<br>')}</div></details>`;
    }).join('');
    if (baris) h += `<section class="grup" data-hari="${n}"><h2>Hari ${n}</h2>${baris}</section>`;
  }
  return h;
}

function isiDokkai(data, sampai) {
  let h = '';
  for (let n = sampai; n >= 1; n--) {
    const e = data.dokkai(n);
    if (!e) continue;
    h += `<section class="grup" data-hari="${n}"><h2>Hari ${n}</h2><details class="baris-kata" data-cari="${esc(bahanCari(e.judul, e.teks, e.arti))}"><summary><b>${esc(e.judul)}</b></summary>
      <div class="teks-bacaan">${esc(e.teks)}</div><details class="terjemah"><summary>Lihat terjemahan</summary><p>${esc(e.arti)}</p></details></details></section>`;
  }
  return h;
}

/** Pasang Pustaka ke `el`. `sampai` = hari terakhir yang sudah dibuka. */
export function renderPustaka(el, { data, sampai, tab = 'kata' }) {
  const batas = Math.max(0, Math.min(sampai, data.jumlahHari));
  const ISI = { kata: () => isiKata(data, batas), bunpou: () => isiBunpou(data, batas), dokkai: () => isiDokkai(data, batas) };
  el.innerHTML = `<div class="kepala"><h1>Pustaka</h1></div>
    <div class="tab-pustaka" role="tablist">${TAB.map(([k, n]) => `<button type="button" role="tab" class="pil ${k === tab ? 'biru' : ''}" data-tab="${k}" aria-selected="${k === tab}">${n}</button>`).join('')}</div>
    <div class="cari"><input id="cari" type="search" placeholder="Cari kata, arti, atau pola…" aria-label="Cari" autocomplete="off"></div>
    <div class="daftar pustaka" id="isi-pustaka"></div>`;
  const kotak = el.querySelector('#isi-pustaka'), cari = el.querySelector('#cari');
  const saring = () => {
    const q = cari.value.trim().toLowerCase();
    let ada = 0;
    kotak.querySelectorAll('.grup').forEach((g) => {
      let tampil = 0;
      g.querySelectorAll('[data-cari]').forEach((b) => { const cocok = !q || b.dataset.cari.includes(q); b.hidden = !cocok; if (cocok) tampil++; });
      g.hidden = tampil === 0; ada += tampil;
    });
    kotak.querySelector('.kosong')?.remove();
    if (!ada) kotak.insertAdjacentHTML('beforeend', `<p class="redup kosong">${batas < 1 ? 'Belum ada materi yang terbuka. Mulai Hari 1 dulu!' : 'Tidak ada yang cocok.'}</p>`);
  };
  const tampilTab = (k) => {
    tab = k;
    el.querySelectorAll('[data-tab]').forEach((b) => { const a = b.dataset.tab === k; b.classList.toggle('biru', a); b.setAttribute('aria-selected', String(a)); });
    kotak.innerHTML = ISI[k]();
    saring();
  };
  el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => tampilTab(b.dataset.tab)));
  cari.addEventListener('input', saring);
  tampilTab(tab);
}
