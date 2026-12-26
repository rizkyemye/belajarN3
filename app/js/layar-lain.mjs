// Pustaka, Latihan, dan Profil (versi awal: tautan ke halaman lama + pengaturan).

import { htmlRiwayat } from './riwayat.mjs';

const tautan = (href, judul, sub) => `<a class="tautan" href="${href}">${judul}<small>${sub}</small></a>`;

/** Pembelajaran: kana (N5 saja), kanji, latihan tulis, dan bicara. Masih memakai halaman fitur lama, dibuka dengan level yang sama. */
export function renderBelajar(el, { level, kanaSelesai = 0, kanaTotal = 10 }) {
  el.innerHTML = `<div class="kepala"><h1>Pembelajaran</h1></div><div class="daftar">
    ${level === 'N5' ? tautan('#kana', 'Kana', `Hiragana, katakana, dakuten, dan lanjutan · ${kanaSelesai}/${kanaTotal} pelajaran`) : ''}
    ${tautan('#kanji', 'Kanji', `Kanji ${level}: urutan goresan, bacaan, contoh kata, dan latihan tulis`)}
    ${tautan('#bicara', 'Bicara', 'Ucapkan kalimat contoh lewat mic')}</div>`;
}

/** Latihan: kuis dari kata yang sudah dibuka. `mulaiLatihan(opsi)` menjalankan kuis; `bahan(jenis, hari?)` memberi daftar kata. */
export function renderLatihan(el, { sampai, jumlahSalah, jumlahSalahSemua = jumlahSalah, bahan, mulaiLatihan, mulaiUjian, mulaiDengar, mulaiKalimat, mulaiPaham = null, jumlahPaham = 0, level = '', kamus = null, kerja = null }) {
  const opsiHari = Array.from({ length: Math.max(0, sampai) }, (_, i) => `<option value="${sampai - i}">Hari ${sampai - i}</option>`).join('');
  const kartu = (id, judul, sub, mati) => `<button class="tautan" id="${id}" type="button" ${mati ? 'disabled' : ''}>${judul}<small>${sub}</small></button>`;
  el.innerHTML = `<div class="kepala"><h1>Latihan</h1></div><div class="daftar">
    ${kerja ? `<a class="tautan kerja" id="lat-kerja" href="${kerja.alamat}">Kerja sambilan di Jepang<small>Pangkatmu: ${kerja.pangkat}. Turuti atasan, layani tamu, pakai kata yang baru dipelajari</small></a>` : ''}
    ${kartu('lat-acak', 'Kuis acak', sampai < 1 ? 'Selesaikan sesi Hari 1 dulu' : `20 soal dari semua kata Hari 1–${sampai}`, sampai < 1)}
    ${kartu('lat-salah', 'Kata yang sering salah', jumlahSalah ? `${jumlahSalah} kata menunggu diulang` : jumlahSalahSemua ? `${jumlahSalahSemua} kata terjadwal, belum jatuh tempo (boleh diulang lebih awal)` : 'Belum ada kata yang salah. Bagus!', !jumlahSalahSemua)}
    ${kartu('lat-paham', 'Ulang bacaan & choukai', jumlahPaham ? `${jumlahPaham} soal yang pernah salah menunggu diulang` : 'Belum ada yang perlu diulang hari ini', !jumlahPaham || !mulaiPaham)}
    ${kamus && kamus.jumlah ? kartu('lat-kamus', 'Kamusku', kamus.tempo ? `${kamus.tempo} dari ${kamus.jumlah} kata simpananmu perlu diulang` : `${kamus.jumlah} kata tersimpan, belum jatuh tempo (boleh diulang lebih awal)`) : ''}
    ${kartu('lat-lama', 'Ulang kata lama', sampai < 8 ? 'Terbuka setelah Hari 8' : `20 kata dari Hari 1–${sampai - 7} yang mulai terlupa`, sampai < 8)}
    ${kartu('lat-dengar', 'Latihan mendengar', sampai < 1 ? 'Selesaikan sesi Hari 1 dulu' : mulaiDengar ? 'Dengarkan kalimat, pilih artinya (10 soal)' : 'Suara tidak didukung di peramban ini', sampai < 1 || !mulaiDengar)}
    ${kartu('lat-kalimat', 'Tulis kalimat', !mulaiKalimat ? 'Bank kalimat belum dimuat' : sampai < 1 ? 'Selesaikan sesi Hari 1 dulu' : 'Lihat artinya, ketik kalimat Jepangnya (8 soal)', sampai < 1 || !mulaiKalimat)}
    <a class="tautan" id="lat-strategi" href="#strategi">Strategi ujian ${level}<small>Batas lulus, pembagian waktu, dan cara mengerjakan</small></a>
    ${kartu('lat-ujian', 'Simulasi ujian ' + level, sampai < 3 ? 'Terbuka setelah Hari 3' : 'Kosakata, tata bahasa, bacaan, dan mendengar dengan batas waktu', sampai < 3 || !mulaiUjian)}
    <div class="kartu"><div class="redup">Kuis per hari</div><div class="baris" style="justify-content:flex-start;gap:8px">
      <select id="lat-hari" aria-label="Pilih hari" ${sampai < 1 ? 'disabled' : ''}>${opsiHari}</select>
      <button class="tombol" id="lat-mulai-hari" type="button" style="height:44px" ${sampai < 1 ? 'disabled' : ''}>Mulai</button></div></div></div>`;
  const jalan = (judul, daftar, jumlah) => { if (daftar.length) mulaiLatihan({ judul, bahan: daftar, jumlah }); };
  const lk = el.querySelector('#lat-kamus'); if (lk) lk.addEventListener('click', kamus.latih);
  el.querySelector('#lat-dengar').addEventListener('click', () => { if (mulaiDengar) mulaiDengar(); });
  el.querySelector('#lat-paham').addEventListener('click', () => { if (mulaiPaham) mulaiPaham(); });
  el.querySelector('#lat-kalimat').addEventListener('click', () => { if (mulaiKalimat) mulaiKalimat(); });
  el.querySelector('#lat-ujian').addEventListener('click', () => { if (mulaiUjian) mulaiUjian(); });
  el.querySelector('#lat-lama').addEventListener('click', () => jalan('Ulang kata lama', bahan('lama'), 20));
  el.querySelector('#lat-acak').addEventListener('click', () => jalan('Kuis acak', bahan('acak'), 20));
  el.querySelector('#lat-salah').addEventListener('click', () => jalan('Kata yang sering salah', bahan('salah'), 20));
  el.querySelector('#lat-mulai-hari').addEventListener('click', () => jalan('Kuis per hari', bahan('hari', Number(el.querySelector('#lat-hari').value)), 10));
}

const CATATAN_SINKRON = {
  ok: '<b>Tersimpan di akun ✓</b><small>Progresmu ikut ke HP atau laptop lain yang masuk dengan akun ini.</small>',
  gagal: '<b>Belum tersinkron</b><small>Progres aman di perangkat ini dan akan dicoba kirim lagi nanti.</small>',
  lokal: '<b>Hanya di perangkat ini</b><small>Masuk dengan akun supaya progres ikut tersimpan di server.</small>',
};

export function renderProfil(el, { paspor = null, statistik = { hariBeres: 0, kata: 0, salah: 0 }, level, pengguna, sinkron = 'lokal', masukHref = '../fitur/login.html', keluar, hapusAkun, suaraAktif, kurangiGerak, ubahSuara, ubahGerak, pengingat, pencapaian, kemampuan = { baris: [], fokus: null }, riwayat = null, rekap = null, tesPenempatan = null }) {
  const chip = (lv) => `<a class="pil ${lv === level ? 'biru' : ''}" style="${lv === level ? '' : 'border:2px solid var(--abu)'}" href="?lv=${lv}#profil">${lv}</a>`;
  el.innerHTML = `<div class="kepala"><h1>Profil</h1></div><div class="daftar">
    <div class="kartu"><div class="redup">Akun</div><b>${pengguna ? pengguna : 'Belum masuk'}</b>
      ${pengguna ? '<button class="tombol abu" id="keluar" type="button" style="height:44px;margin-top:6px">Keluar</button>' : `<a class="tautan" href="${masukHref}">Masuk atau daftar</a>`}</div>
    ${paspor ? `<button class="tautan" id="ke-paspor" type="button">Paspor<small>${paspor.jumlah ? `${paspor.jumlah} cap kota di Jepang` : 'Belum ada cap. Mulai terbang dari Peta'}</small></button>` : ''}
    <div class="kartu" id="catatan-sinkron">${CATATAN_SINKRON[pengguna ? sinkron : 'lokal'] || CATATAN_SINKRON.lokal}</div>
    ${rekap ? '<div class="kartu" id="rekap"></div>' : ''}
    <div class="kartu" id="statistik"><div class="redup">Perjalananmu di ${level}</div>
      <div class="statistik"><div><b>${statistik.hariBeres}</b><small>hari beres</small></div><div><b>${statistik.kata}</b><small>kata dipelajari</small></div><div><b>${statistik.salah}</b><small>kata perlu diulang</small></div></div></div>
    <div class="kartu" id="kemampuan"><div class="redup">Akurasi per kemampuan</div>${kemampuan.baris.length ? kemampuan.baris.map((b) => `<div class="kmp"><span>${b.nama}</span><div class="kmp-bar"><i style="width:${b.persen}%"></i></div><b>${b.persen}%</b><small>${b.total} soal</small></div>`).join('') + (kemampuan.fokus ? `<p class="kmp-fokus">Fokus berikutnya: <b>${kemampuan.fokus.nama}</b> (${kemampuan.fokus.persen}%).</p>` : '<p class="redup">Fokus disarankan muncul setelah 10 soal per kemampuan.</p>') : '<p class="redup">Kerjakan beberapa soal dulu; hasilnya muncul di sini.</p>'}</div>
    ${riwayat ? htmlRiwayat(riwayat) : ''}
    ${pencapaian ? `<div class="kartu" id="pencapaian"><div class="baris"><b>Level ${pencapaian.level.no}</b><span class="redup">${pencapaian.xp} XP</span></div>
      <div class="bar"><i style="width:${Math.round((pencapaian.level.xpDiLevel / pencapaian.level.perlu) * 100)}%"></i></div>
      <div class="redup">${pencapaian.level.perlu - pencapaian.level.xpDiLevel} XP lagi ke level ${pencapaian.level.no + 1}</div>
      <div class="lencana-grid">${pencapaian.lencana.map((l) => `<div class="lencana-i ${l.didapat ? 'didapat' : ''}" title="${l.ket}"><span>${l.ikon}</span><small>${l.nama}</small></div>`).join('')}</div>
      <div class="redup">${pencapaian.lencana.filter((l) => l.didapat).length} dari ${pencapaian.lencana.length} lencana</div></div>` : ''}
    <div class="kartu"><div class="redup">Tingkat</div><div class="baris" style="justify-content:flex-start;gap:8px">${['N5', 'N4', 'N3'].map(chip).join('')}</div>${tesPenempatan ? '<button class="tombol abu" id="tes-penempatan" type="button" style="height:44px;margin-top:8px">Tes penempatan</button>' : ''}</div>
    ${pengingat ? `<div class="kartu" id="kartu-pengingat"><div class="redup">Pengingat harian</div>
      <div class="baris" style="justify-content:flex-start;gap:8px"><input type="time" id="jam-pengingat" value="${pengingat.jam}" aria-label="Jam pengingat"><button class="tombol" id="tambah-pengingat" type="button" style="height:44px">Tambah ke Kalender</button></div>
      <small class="redup">Acara berulang tiap hari sampai ${pengingat.sampai}, dengan alarm. Alarm berbunyi dari aplikasi Kalender di HP, jadi tidak perlu membuka situs ini.</small></div>` : ''}
    <a class="tautan dukung" id="dukung" href="https://sociabuzz.com/ruang_kiki26" target="_blank" rel="noopener noreferrer">☕ Dukung BelajarN3<small>Suka dengan aplikasinya? Traktir lewat Sociabuzz. Gratis tetap gratis.</small></a>
    <label class="saklar"><input type="checkbox" id="saklar-suara" ${suaraAktif ? 'checked' : ''}> Suara nyala</label>
    <label class="saklar"><input type="checkbox" id="saklar-gerak" ${kurangiGerak ? 'checked' : ''}> Kurangi gerakan</label>
    ${pengguna && hapusAkun ? `<details class="kartu hapus-akun" id="hapus-akun"><summary>Hapus akun</summary>
      <p>Akun <b>${pengguna}</b> dan semua progresnya di N5, N4, dan N3 akan dihapus dari server dan dari perangkat ini. <b>Tidak bisa dibatalkan.</b></p>
      <form id="form-hapus"><input type="text" autocomplete="username" value="${pengguna}" readonly hidden>
        <label for="sandi-hapus">Ketik sandimu untuk memastikan</label><input type="password" id="sandi-hapus" autocomplete="current-password" required>
        <p class="pesan-hapus" id="pesan-hapus" role="alert" hidden></p>
        <button class="tombol merah" id="hapus-ya" type="submit">Hapus akun selamanya</button></form></details>` : ''}</div>`;
  if (rekap) {
    const wadah = el.querySelector('#rekap');
    const gambar = (g) => {
      wadah.innerHTML = rekap.html(g);
      wadah.querySelector('#rk-lalu').disabled = g >= 7;
      wadah.querySelector('#rk-lalu').addEventListener('click', () => gambar(g + 1));
      wadah.querySelector('#rk-maju').addEventListener('click', () => gambar(g - 1));
      const latih = wadah.querySelector('#rk-latih');
      if (latih) latih.addEventListener('click', () => rekap.latih(g));
    };
    gambar(rekap.awal);
  }
  const tp = el.querySelector('#tes-penempatan');
  if (tp) tp.addEventListener('click', tesPenempatan);
  const k = el.querySelector('#keluar');
  if (k && keluar) k.addEventListener('click', keluar);
  const f = el.querySelector('#form-hapus');
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = f.querySelector('#hapus-ya'), pesan = f.querySelector('#pesan-hapus'), sandi = f.querySelector('#sandi-hapus');
    if (b.disabled) return;
    b.disabled = true; b.textContent = 'Menghapus…'; pesan.hidden = true;
    try { await hapusAkun(sandi.value); } catch (err) {
      pesan.textContent = err.message; pesan.hidden = false; sandi.value = '';
      b.disabled = false; b.textContent = 'Hapus akun selamanya';
    }
  });
  el.querySelector('#saklar-suara').addEventListener('change', (e) => ubahSuara(e.target.checked));
  el.querySelector('#saklar-gerak').addEventListener('change', (e) => ubahGerak(e.target.checked));
  if (pengingat) {
    const jam = el.querySelector('#jam-pengingat');
    jam.addEventListener('change', () => pengingat.simpanJam(jam.value));
    el.querySelector('#tambah-pengingat').addEventListener('click', () => pengingat.tambah(jam.value));
  }
  if (paspor) el.querySelector('#ke-paspor').addEventListener('click', () => paspor.buka());
}
