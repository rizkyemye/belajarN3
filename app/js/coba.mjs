// "Coba 5 soal" di halaman depan: tanpa akun, tanpa unduhan data, tidak menyimpan apa pun. Pilihan pertama = jawaban benar (diacak saat tampil).
import { maskot } from './maskot.mjs';
import { buatSuara } from './suara.mjs';

export const SOAL_COBA = [
  { jenis: 'Kosakata · N5', tanya: 'ねこ', perintah: 'Apa artinya?', p: ['kucing', 'anjing', 'burung', 'ikan'], suara: 'kt-9dee00b1-1', kenapa: 'ねこ (猫) = kucing. Anjing itu いぬ, burung とり, ikan さかな.' },
  { jenis: 'Tata bahasa · N5', tanya: '大阪＿東京まで新幹線で行きます。', perintah: 'Lengkapi kalimatnya', p: ['から', 'を', 'に', 'と'], kenapa: '〜から〜まで = dari … sampai …. Artinya: Saya pergi dari Osaka sampai Tokyo naik shinkansen.' },
  { jenis: 'Kanji · N4', tanya: '約束', perintah: 'Bagaimana cara bacanya?', p: ['やくそく', 'よやく', 'しゅうかん', 'けいけん'], kenapa: '約束 (やくそく) = janji. よやく itu 予約 (reservasi).' },
  { jenis: 'Mendengar · N4', perintah: 'Dengarkan, lalu pilih maksudnya', p: ['Kalau hujan, aku tidak pergi', 'Walau hujan, aku tetap pergi', 'Kemarin hujan, jadi aku tidak pergi', 'Besok pasti hujan'], suara: 'kl-3b02bbc3-1', dengar: 'もし雨なら、行きません。', kenapa: 'もし〜なら = kalau …. 行きません = tidak pergi.' },
  { jenis: 'Tata bahasa · N3', tanya: '合格の知らせを聞いて、泣きたい＿うれしかった。', perintah: 'Lengkapi kalimatnya', p: ['ほど', 'ばかり', 'だけ', 'さえ'], kenapa: '〜ほど = sampai-sampai …. Artinya: Mendengar kabar kelulusan, saya senang sampai ingin menangis.' },
];

export const ucapanHasil = (benar) => (benar >= 5 ? ['Sempurna!', 'Kamu sudah punya bekal. Lanjutkan sampai hari ujian, yuk.'] : benar >= 3 ? ['Mantap!', 'Dasarnya sudah ada. Tinggal dirutinkan tiap hari.'] : ['Awal yang bagus!', 'Semua mulai dari sini. Hari pertama cuma 10 kata, kok.']);
const kocok = (a, acak = Math.random) => a.map((x) => [acak(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

/** Pasang di `el`. `punyaAkun` mengubah tombol akhir; `dasar` = alamat folder rekaman. */
export function pasangCoba(el, { punyaAkun = false, dasar = 'aset/suara/' } = {}) {
  const efek = buatSuara({ aktif: () => true, buatKonteks: () => { const A = window.AudioContext || window.webkitAudioContext; return A ? new A() : null; } });
  let audio = null, no = 0, benar = 0;
  const putar = (s) => { if (audio) audio.pause(); audio = new Audio(`${dasar}${s.suara}.mp3`); return audio.play(); };
  const fokus = (sel) => { const x = el.querySelector(sel); if (x) x.focus({ preventScroll: true }); };
  const soal = () => {
    const s = SOAL_COBA[no], pilihan = kocok(s.p);
    el.innerHTML = `<div class="cb-atas"><div class="cb-bar"><i style="width:${no * 20}%"></i></div><small>${no + 1}/5</small></div>
      <div class="cb-jenis">${s.jenis}</div>${s.tanya ? `<div class="cb-tanya" lang="ja">${s.tanya}</div>` : ''}
      ${s.suara ? `<button class="cb-putar" type="button">🔊 ${s.dengar ? 'Putar suara' : 'Dengar'}</button>` : ''}<p class="cb-perintah" tabindex="-1">${s.perintah}</p>
      <div class="cb-opsi">${pilihan.map((p) => `<button type="button" data-b="${p === s.p[0] ? 1 : 0}">${p}</button>`).join('')}</div><div class="cb-umpan" role="status" hidden></div>`;
    const umpan = el.querySelector('.cb-umpan'), tp = el.querySelector('.cb-putar');
    if (tp) tp.addEventListener('click', () => { putar(s).catch((e) => { if (e.name !== 'AbortError') tp.textContent = `Suara gagal diputar${s.dengar ? ': ' + s.dengar : ''}`; }); });
    el.querySelectorAll('.cb-opsi button').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.b === '1';
      if (ok) benar++;
      if (audio) audio.pause();
      efek.bukaKunci(); efek.bunyi(ok ? 'benar' : 'salah');
      el.querySelectorAll('.cb-opsi button').forEach((x) => { x.disabled = true; if (x.dataset.b === '1') x.classList.add('ok'); });
      if (!ok) b.classList.add('no');
      umpan.hidden = false; umpan.className = 'cb-umpan ' + (ok ? 'ok' : 'no');
      umpan.innerHTML = `<b>${ok ? 'Benar!' : 'Jawaban: ' + s.p[0]}</b>${s.dengar ? `<span lang="ja">${s.dengar}</span>` : ''}<p>${s.kenapa}</p><button class="tb hijau" id="cb-lanjut" type="button">${no < 4 ? 'Lanjut' : 'Lihat hasil'}</button>`;
      const l = umpan.querySelector('#cb-lanjut'); l.addEventListener('click', () => { if (audio) audio.pause(); no++; if (no < 5) { soal(); fokus('.cb-perintah'); } else hasil(); }); l.focus({ preventScroll: true });
      umpan.scrollIntoView({ block: 'nearest' });
    }, { once: true }));
  };
  const hasil = () => {
    const [judul, teks] = ucapanHasil(benar);
    el.innerHTML = `<div class="cb-hasil"><div aria-hidden="true">${maskot(benar >= 3 ? 'party' : 'cheer', 130)}</div><h3 tabindex="-1">${judul} ${benar} dari 5 benar</h3><p>${teks}</p>
      <a class="tb hijau" id="cb-daftar" href="${punyaAkun ? 'app/' : 'fitur/login.html?daftar=1'}">${punyaAkun ? 'Lanjut belajar' : 'Daftar gratis'}</a><a class="cb-ulang" id="cb-tes" href="tes/">Cek levelku (maksimal 16 soal)</a><button class="cb-ulang" type="button">Ulangi 5 soal</button></div>`;
    efek.bunyi('langkah'); fokus('h3');
    el.querySelector('button.cb-ulang').addEventListener('click', () => { no = 0; benar = 0; soal(); });
  };
  soal();
}
