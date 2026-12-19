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

export function renderProfil(el, { level, pengguna, suaraAktif, kurangiGerak, ubahSuara, ubahGerak }) {
  const chip = (lv) => `<a class="pil ${lv === level ? 'biru' : ''}" style="${lv === level ? '' : 'border:2px solid var(--abu)'}" href="?lv=${lv}#profil">${lv}</a>`;
  el.innerHTML = `<div class="kepala"><h1>Profil</h1></div><div class="daftar">
    <div class="kartu"><div class="redup">Akun</div><b>${pengguna ? pengguna : 'Belum masuk'}</b>
      ${pengguna ? '' : '<a class="tautan" href="../fitur/login.html">Masuk atau daftar</a>'}</div>
    <div class="kartu"><div class="redup">Tingkat</div><div class="baris" style="justify-content:flex-start;gap:8px">${['N5', 'N4', 'N3'].map(chip).join('')}</div></div>
    <label class="saklar"><input type="checkbox" id="saklar-suara" ${suaraAktif ? 'checked' : ''}> Suara nyala</label>
    <label class="saklar"><input type="checkbox" id="saklar-gerak" ${kurangiGerak ? 'checked' : ''}> Kurangi gerakan</label></div>`;
  el.querySelector('#saklar-suara').addEventListener('change', (e) => ubahSuara(e.target.checked));
  el.querySelector('#saklar-gerak').addEventListener('change', (e) => ubahGerak(e.target.checked));
}
