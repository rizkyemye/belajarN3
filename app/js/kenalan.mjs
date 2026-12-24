// Perkenalan singkat untuk akun baru: pilih tingkat -> cara kerja peta -> mulai. Hanya muncul sekali dan hanya bila belum ada progres.
import { maskot } from './maskot.mjs';

const TINGKAT = [
  ['N5', 'Baru mulai dari nol', 'Belum bisa baca hiragana juga tidak apa-apa.'],
  ['N4', 'Sudah tahu dasarnya', 'Bisa baca kana dan kalimat sederhana (setara N5).'],
  ['N3', 'Sudah bisa percakapan sehari-hari', 'Mau naik ke materi menengah (setara N4).'],
];

/** `nilai` = catatan tersimpan ('1' selesai, '2' lanjut dari layar 2 setelah ganti tingkat). Hasil: layar awal (1/2) atau 0 = tidak perlu. Murni. */
export function perluKenalan({ nilai, adaProgres, gagalSinkron = false }) {
  if (nilai === '1' || adaProgres || gagalSinkron) return 0;
  return nilai === '2' ? 2 : 1;
}

/** Ada langkah yang sudah selesai di salah satu simpanan `{ hari: [langkah] }`? Murni. */
export const adaLangkah = (...simpanan) => simpanan.some((s) => Object.values(s || {}).some((a) => Array.isArray(a) && a.length > 0));

/**
 * Tampilkan perkenalan di atas `root`. `tes()` = tes penempatan: memberi tingkat yang diterima atau null. Hasil: { aksi: 'mulai' | 'kana' | 'tutup' } atau { aksi: 'ganti', level } bila memilih tingkat lain.
 */
export function mulaiKenalan(root, { level, awal = 1, suara, tes = null }) {
  return new Promise((selesai) => {
    const el = document.createElement('div');
    el.className = 'alur kenalan'; el.id = 'kenalan';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Perkenalan');
    root.appendChild(el);
    let pilih = level;
    const tutup = (h) => { suara.bunyi('klik'); el.remove(); selesai(h); };
    const layar = (n) => {
      const isi = n === 1 ? `<div class="kn-atas">${maskot('happy', 96)}<h1>Halo, aku Ollie!</h1><p>Aku temani kamu belajar sampai JLPT. Kamu mulai dari mana?</p></div>
          <div class="opsi-daftar" role="radiogroup" aria-label="Tingkat">${TINGKAT.map(([lv, j, s]) => `<button class="opsi kn-level" type="button" role="radio" data-lv="${lv}"><b>${lv}</b><span>${j}<small>${s}</small></span></button>`).join('')}</div>
          <div class="aksi2 kn-tumpuk"><button class="tombol" id="kn-lanjut" type="button">Lanjut</button>${tes ? '<button class="tombol abu" id="kn-tes" type="button">Belum yakin? Coba tes singkat</button>' : ''}</div>`
        : n === 2 ? `<div class="kn-atas">${maskot('cheer', 96)}<h1>Satu lingkaran, satu hari</h1></div>
          <ul class="kn-daftar"><li><i>🗺️</i><span><b>Ikuti petanya</b>Tiap hari satu lingkaran terbuka, sampai hari ujian.</span></li>
            <li><i>🔓</i><span><b>Selangkah demi selangkah</b>Kosakata, bunpou, bacaan, dan mendengar. Langkah berikutnya terbuka setelah yang sebelumnya selesai.</span></li>
            <li><i>🔁</i><span><b>Salah itu tidak apa-apa</b>Soal yang salah akan muncul lagi sampai kamu ingat.</span></li></ul>
          <div class="aksi2"><button class="tombol" id="kn-lanjut" type="button">Lanjut</button></div>`
        : `<div class="hasil">${maskot('party', 120)}<h1>Hari pertama ringan kok</h1><p>Cuma <b>10 kata</b> dan <b>kuis 5 soal</b>. Besok baru mulai lengkap.</p>
            ${level === 'N5' ? '<p class="kn-tanya"><b>Sudah bisa baca hiragana dan katakana?</b></p>' : ''}</div>
          <div class="aksi2 kn-tumpuk"><button class="tombol" id="kn-mulai" type="button">${level === 'N5' ? 'Sudah, mulai Hari 1' : 'Mulai Hari 1'}</button>
            ${level === 'N5' ? '<button class="tombol abu" id="kn-kana" type="button">Belum, belajar kana dulu</button>' : ''}</div>`;
      el.innerHTML = `<div class="alur-atas"><div class="kn-titik" role="img" aria-label="Layar ${n} dari 3">${[1, 2, 3].map((i) => `<i class="${i === n ? 'kini' : ''}"></i>`).join('')}</div><button class="kn-lewati" id="kn-lewati" type="button">Lewati</button></div><div class="alur-badan">${isi}</div>`;
      el.querySelector('#kn-lewati').addEventListener('click', () => tutup({ aksi: 'tutup' }));
      if (n === 1) {
        const tandai = () => el.querySelectorAll('.kn-level').forEach((b) => { const ya = b.dataset.lv === pilih; b.classList.toggle('dipilih', ya); b.setAttribute('aria-checked', String(ya)); });
        el.querySelectorAll('.kn-level').forEach((b) => b.addEventListener('click', () => { pilih = b.dataset.lv; suara.bunyi('pop'); tandai(); }));
        tandai();
      }
      const lanjut = el.querySelector('#kn-lanjut'), mulai = el.querySelector('#kn-mulai'), kana = el.querySelector('#kn-kana');
      const terus = () => { if (n === 1 && pilih !== level) return tutup({ aksi: 'ganti', level: pilih }); suara.bunyi('klik'); layar(n + 1); };
      if (lanjut) lanjut.addEventListener('click', terus);
      const tombolTes = el.querySelector('#kn-tes');
      if (tombolTes) tombolTes.addEventListener('click', async () => { suara.bunyi('klik'); const lv = await tes(); if (lv) { pilih = lv; terus(); } });
      if (mulai) mulai.addEventListener('click', () => tutup({ aksi: 'mulai' }));
      if (kana) kana.addEventListener('click', () => tutup({ aksi: 'kana' }));
    };
    layar(awal);
  });
}
