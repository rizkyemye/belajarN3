// Lembar tugas satu hari: daftar langkah dan statusnya (alur terpandu menyusul di Tahap 2).
import { maskot } from './maskot.mjs';
import { wajibHari } from './layar-peta.mjs';
import { langkahTerkunci } from './progres.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ISI = (hari, d) => ({
  tes: ['Tes kemarin', '20 soal dari kata 2 hari terakhir'],
  sesi1: ['Sesi pagi', '10 kata'],
  sesi2: ['Sesi siang', '10 kata'],
  sesi3: ['Sesi malam', '10 kata'],
  bunpou: [`Bunpou · ${d.bunpou.length} pola`, d.bunpou.map((b) => esc(b.front)).join(' · ')],
  dokkai: ['Dokkai', '1 bacaan + soal'],
  kuis: ['Kuis harian', 'Soal dari kata hari ini'],
});

/** HTML isi satu hari (dipakai lembar bawah di ponsel dan panel kanan di desktop). */
function isiHari({ hari, data, progres, jumlahHari }, denganTutup) {
  const sudah = progres.selesaiLangkah(hari);
  const d = data.hari(hari);
  let isi;
  if (hari > jumlahHari) {
    isi = '<div class="pesan"><p>Ini hari fase ulang. Tugas ulangnya segera hadir.</p></div>';
  } else {
    const wajib = wajibHari(data, hari);
    const info = ISI(hari, d);
    const berikut = wajib.find((l) => !sudah.includes(l));
    isi = wajib.map((l, i) => {
      const kunciL = langkahTerkunci(l, wajib, sudah);
      const kelas = sudah.includes(l) ? 'done' : kunciL ? 'locked' : l === berikut ? 'next' : '';
      const nomor = kelas === 'done' ? '✓' : kelas === 'locked' ? '🔒' : i + 1;
      return `<div class="langkah ${kelas}" data-langkah="${l}"><span class="no">${nomor}</span><div><b>${info[l][0]}</b><small>${info[l][1]}</small></div></div>`;
    }).join('');
  }
  const beres = hari <= jumlahHari && wajibHari(data, hari).every((l) => sudah.includes(l));
  return `${denganTutup ? '<div class="pegang"></div>' : ''}
      <div class="judul"><div>${maskot(beres ? 'party' : 'happy', 52)}</div>
        <div><h1>Hari ${hari}</h1><div class="redup">${beres ? 'Semua langkah beres!' : `${sudah.length} langkah beres`}</div></div>
        ${denganTutup ? '<button class="tutup" type="button" aria-label="Tutup" data-tutup>×</button>' : ''}</div>
      <div style="display:flex;flex-direction:column;gap:8px">${isi}</div>
      ${hari <= jumlahHari ? `<button class="tombol" id="mulai-hari" type="button">${beres ? 'Ulangi' : sudah.length ? 'Lanjut' : 'Mulai'}</button>` : ''}`;
}

/** Desktop: isi panel kanan dengan tugas `hari` (tanpa tirai). */
export function isiPanel(el, opsi) {
  el.innerHTML = isiHari(opsi, false);
  pasang(el, opsi);
}

/** Pasang klik: baris langkah membuka langkah itu, tombol besar melanjutkan hari. */
function pasang(el, { hari, mulai }) {
  if (!mulai) return;
  el.querySelectorAll('.langkah:not(.locked)').forEach((b) => { b.tabIndex = 0; b.setAttribute('role', 'button'); b.addEventListener('click', () => mulai(hari, b.dataset.langkah)); });
  const m = el.querySelector('#mulai-hari');
  if (m) m.addEventListener('click', () => mulai(hari));
}

/** Ponsel: buka lembar bawah untuk `hari`. `tutup` dipanggil saat ditutup. Mengembalikan fungsi penutup. */
export function bukaLembar(root, { hari, data, progres, jumlahHari, suara, tutup, mulai }) {
  const kotak = document.createElement('div');
  kotak.innerHTML = `<div class="tirai" data-tutup></div>
    <section class="lembar" role="dialog" aria-label="Tugas Hari ${hari}">${isiHari({ hari, data, progres, jumlahHari }, true)}</section>`;
  root.appendChild(kotak);
  pasang(kotak, { hari, mulai });
  const lepas = () => { kotak.remove(); if (tutup) tutup(); };
  kotak.querySelectorAll('[data-tutup]').forEach((x) => x.addEventListener('click', () => { suara.bunyi('klik'); lepas(); }));
  return lepas;
}
