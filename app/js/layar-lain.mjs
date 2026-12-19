// Pustaka, Latihan, dan Profil (versi awal: tautan ke halaman lama + pengaturan).

const tautan = (href, judul, sub) => `<a class="tautan" href="${href}">${judul}<small>${sub}</small></a>`;

export function renderPustaka(el, { level }) {
  const lv = level.toLowerCase();
  el.innerHTML = `<div class="kepala"><h1>Pustaka</h1></div><div class="daftar">
    ${tautan(`../${lv}/`, 'Semua materi', 'Kosakata, bunpou, dokkai, dan kanji di versi lengkap')}
    ${tautan(`../${lv}/#bunpou`, 'Bunpou', 'Kumpulan tata bahasa')}
    ${tautan(`../${lv}/#dokkai`, 'Dokkai', 'Latihan bacaan')}
    ${tautan('../fitur/kanji.html', 'Kanji', 'Urutan goresan dan contoh')}</div>`;
}

export function renderLatihan(el) {
  el.innerHTML = `<div class="kepala"><h1>Latihan</h1></div><div class="daftar">
    ${tautan('../fitur/quiz.html', 'Kuis kosakata', 'Uji kata yang sudah dipelajari')}
    ${tautan('../fitur/quiz-bunpou.html', 'Kuis bunpou', 'Uji tata bahasa')}
    ${tautan('../fitur/review.html', 'Ulang kata', 'Jadwal ulang otomatis')}
    ${tautan('../fitur/tulis.html', 'Latihan tulis', 'Tulis kana dan kanji')}
    ${tautan('../fitur/bicara.html', 'Bicara', 'Ngobrol dengan suara')}</div>`;
}

const CATATAN_SINKRON = {
  ok: '<b>Tersimpan di akun ✓</b><small>Progresmu ikut ke HP atau laptop lain yang masuk dengan akun ini.</small>',
  gagal: '<b>Belum tersinkron</b><small>Progres aman di perangkat ini dan akan dicoba kirim lagi nanti.</small>',
  lokal: '<b>Hanya di perangkat ini</b><small>Masuk dengan akun supaya progres ikut tersimpan di server.</small>',
};

export function renderProfil(el, { level, pengguna, sinkron = 'lokal', masukHref = '../fitur/login.html', keluar, suaraAktif, kurangiGerak, ubahSuara, ubahGerak }) {
  const chip = (lv) => `<a class="pil ${lv === level ? 'biru' : ''}" style="${lv === level ? '' : 'border:2px solid var(--abu)'}" href="?lv=${lv}#profil">${lv}</a>`;
  el.innerHTML = `<div class="kepala"><h1>Profil</h1></div><div class="daftar">
    <div class="kartu"><div class="redup">Akun</div><b>${pengguna ? pengguna : 'Belum masuk'}</b>
      ${pengguna ? '<button class="tombol abu" id="keluar" type="button" style="height:44px;margin-top:6px">Keluar</button>' : `<a class="tautan" href="${masukHref}">Masuk atau daftar</a>`}</div>
    <div class="kartu" id="catatan-sinkron">${CATATAN_SINKRON[pengguna ? sinkron : 'lokal'] || CATATAN_SINKRON.lokal}</div>
    <div class="kartu"><div class="redup">Tingkat</div><div class="baris" style="justify-content:flex-start;gap:8px">${['N5', 'N4', 'N3'].map(chip).join('')}</div></div>
    <label class="saklar"><input type="checkbox" id="saklar-suara" ${suaraAktif ? 'checked' : ''}> Suara nyala</label>
    <label class="saklar"><input type="checkbox" id="saklar-gerak" ${kurangiGerak ? 'checked' : ''}> Kurangi gerakan</label></div>`;
  const k = el.querySelector('#keluar');
  if (k && keluar) k.addEventListener('click', keluar);
  el.querySelector('#saklar-suara').addEventListener('change', (e) => ubahSuara(e.target.checked));
  el.querySelector('#saklar-gerak').addEventListener('change', (e) => ubahGerak(e.target.checked));
}
