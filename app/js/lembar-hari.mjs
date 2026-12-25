// Lembar tugas satu hari: daftar langkah dan statusnya (alur terpandu menyusul di Tahap 2).
import { maskot } from './maskot.mjs';
import { wajibHari, semuaLangkah } from './layar-peta.mjs';
import { langkahTerkunci } from './progres.mjs';
import { DAFTAR_H7, dalamH7 } from './ulang.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ISI = (hari, d) => ({
  tes: ['Tes kemarin', '20 soal: kosakata, kanji, dan bunpou 2 hari terakhir'],
  sesi1: ['Sesi pagi', '10 kata'],
  sesi2: ['Sesi siang', '10 kata'],
  sesi3: ['Sesi malam', '10 kata'],
  bunpou: [`Bunpou · ${d.bunpou.length} pola`, d.bunpou.map((b) => esc(b.front)).join(' · ')],
  'bunpou-soal': ['Soal bunpou ★', d.bunpou.length ? '5 lengkapi kalimat + 5 soal bintang dari pola hari ini' : 'Ulangan pola yang sudah dipelajari'],
  dokkai: ['Dokkai', 'Bacaan pendek dari kata hari ini + soal'],
  choukai: ['Choukai', '3 soal dengar: percakapan, tanggapan cepat, kalimat'],
  kuis: ['Kuis harian', hari === 1 ? 'Soal dari kata yang sudah kamu buka' : 'Soal dari kata hari ini'],
  ulang: ['Ulang cerdas', '20 soal: kata yang sering salah + materi lama'],
});

/** HTML isi satu hari (dipakai lembar bawah di ponsel dan panel kanan di desktop). */
function isiHari({ hari, data, progres, jumlahHari, hariUjian, cek = [] }, denganTutup) {
  const sudah = progres.selesaiLangkah(hari);
  const d = data.hari(hari);
  let isi;
  {
    const wajib = wajibHari(data, hari), semua = semuaLangkah(data, hari);
    const info = ISI(hari, d);
    const berikut = semua.find((l) => !sudah.includes(l));
    isi = semua.map((l, i) => {
      const kunciL = langkahTerkunci(l, semua, sudah);
      const kelas = sudah.includes(l) ? 'done' : kunciL ? 'locked' : l === berikut ? 'next' : '';
      const nomor = kelas === 'done' ? '✓' : kelas === 'locked' ? '🔒' : i + 1;
      const pemisah = i === wajib.length ? '<div class="redup tambahan">Tambahan, boleh dikerjakan kapan saja</div>' : '';
      return `${pemisah}<div class="langkah ${kelas}" data-langkah="${l}"><span class="no">${nomor}</span><div><b>${info[l][0]}</b><small>${info[l][1]}</small></div></div>`;
    }).join('');
  }
  const adaSisa = semuaLangkah(data, hari).some((l) => !sudah.includes(l));
  const beres = wajibHari(data, hari).every((l) => sudah.includes(l));
  const h7 = hariUjian && dalamH7(hari, hariUjian)
    ? `<div class="cek" id="cek-h7"><b>Checklist H-7</b><small>Siapkan hari ujianmu · <a href="#strategi">Baca strategi ujian</a></small>${DAFTAR_H7.map((x) => `<label class="saklar"><input type="checkbox" data-cek="${x.id}" ${cek.includes(x.id) ? 'checked' : ''}> ${x.teks}</label>`).join('')}</div>` : '';
  return `${denganTutup ? '<div class="pegang"></div>' : ''}
      <div class="judul"><div>${maskot(beres ? 'party' : 'happy', 52)}</div>
        <div><h1>Hari ${hari}</h1><div class="redup">${beres ? (adaSisa ? 'Hari ini beres! Sisanya tambahan.' : 'Semua langkah beres!') : `${sudah.filter((l) => semuaLangkah(data, hari).includes(l)).length} langkah beres`}</div></div>
        ${denganTutup ? '<button class="tutup" type="button" aria-label="Tutup" data-tutup>×</button>' : ''}</div>
      <div style="display:flex;flex-direction:column;gap:8px">${isi}</div>
      <button class="tombol" id="mulai-hari" type="button">${beres ? (adaSisa ? 'Lanjut materi tambahan' : 'Ulangi') : sudah.length ? 'Lanjut' : 'Mulai'}</button>${h7}`;
}

/** Desktop: isi panel kanan dengan tugas `hari` (tanpa tirai). */
export function isiPanel(el, opsi) {
  el.innerHTML = isiHari(opsi, false);
  pasang(el, opsi);
}

/** Pasang klik: baris langkah membuka langkah itu, tombol besar melanjutkan hari. */
function pasang(el, { hari, mulai, ubahCek }) {
  if (ubahCek) el.querySelectorAll('[data-cek]').forEach((c) => c.addEventListener('change', () => ubahCek(c.dataset.cek, c.checked)));
  if (!mulai) return;
  el.querySelectorAll('.langkah:not(.locked)').forEach((b) => { b.tabIndex = 0; b.setAttribute('role', 'button'); b.addEventListener('click', () => mulai(hari, b.dataset.langkah)); });
  const m = el.querySelector('#mulai-hari');
  if (m) m.addEventListener('click', () => mulai(hari));
}

/** Ponsel: buka lembar bawah untuk `hari`. `tutup` dipanggil saat ditutup. Mengembalikan fungsi penutup. */
export function bukaLembar(root, { hari, data, progres, jumlahHari, suara, tutup, mulai, hariUjian, cek, ubahCek }) {
  const kotak = document.createElement('div');
  kotak.innerHTML = `<div class="tirai" data-tutup></div>
    <section class="lembar" role="dialog" aria-label="Tugas Hari ${hari}">${isiHari({ hari, data, progres, jumlahHari, hariUjian, cek }, true)}</section>`;
  root.appendChild(kotak);
  pasang(kotak, { hari, mulai, ubahCek });
  const lepas = () => { kotak.remove(); if (tutup) tutup(); };
  kotak.querySelectorAll('[data-tutup]').forEach((x) => x.addEventListener('click', () => { suara.bunyi('klik'); lepas(); }));
  return lepas;
}
