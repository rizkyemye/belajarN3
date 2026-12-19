# Desain: Peta + tulis ulang BelajarN3 (versi harian)

Tanggal: 2026-12-19. Status: menunggu persetujuan pemilik.

## 1. Maksud dan alasan
Pemilik ingin situs lebih **mudah dipakai belajar harian**. Sekarang satu halaman besar
(`n3/index.html` + `aset/app.js`, sekitar 2300 baris) berisi banyak tab; pengguna harus
memutuskan sendiri harus buka apa. Tujuannya dibalik: aplikasi yang bilang "hari ini kerjakan
ini", lalu memandu langkah demi langkah. Inspirasi: peta belajar ala Honix JLPT dan kenyamanan Duolingo.

## 2. Tujuan, bukan-tujuan, anti-tujuan
Tujuan
- Beranda berupa **Peta**: jalur dari Hari 1 sampai hari ujian, 1 node per hari (hijau beres, emas hari ini, oranye tertinggal, abu belum waktunya).
- Tombol besar **"Lanjut hari ini"** memulai alur terpandu: sesi kosakata 1-3, bunpou, dokkai (bila ada), kuis (6 langkah).
- **Fase ulang** setelah materi habis (Hari 81 sampai ujian untuk N3).
- Berlaku **sama persis untuk N5, N4, dan N3**. Tiap level punya peta sendiri, ikut level yang sedang dipilih (`levelN3`), dengan progres terpisah: N5 = 34 hari materi, N4 = 31 hari, N3 = 80 hari. Fase ulang mulai tepat setelah hari materi terakhir level itu (N5 Hari 35, N4 Hari 32, N3 Hari 81) sampai hari ujian. Tanggal ujian sama untuk semua level.
- Maskot **Ollie** dan tampilan terang ala Duolingo.
- Nyaman di iPhone (layar kecil, satu tangan, bisa dipasang sebagai PWA).

Bukan-tujuan (v1)
- Simulasi ujian bertimer (ditunda), placement test, gamifikasi lanjutan (XP, liga).
- Mengganti Supabase atau sistem akun; mengubah isi materi.

Anti-tujuan (dianggap gagal walau jalan)
- Akun dan progres lama hilang atau terlihat reset.
- Pengguna terkunci: urutan langkah hanya saran, langkah mana pun boleh dibuka.
- Situs lama rusak selama pembangunan.

## 3. Pendekatan (dipilih: A)
- A. **Vanilla JS modern (ES modules, tanpa build), dibangun paralel di folder baru.** DIPILIH.
  Tetap di GitHub Pages, bisa dites dengan Playwright, tidak ada migrasi.
- B. Framework (Vite + Preact/Svelte) dengan build otomatis: komponen lebih rapi tapi menambah pipeline dan kerumitan. Ditolak.
- C. Ganti langsung di tempat: situs bisa rusak di tengah jalan. Ditolak.

## 4. Arsitektur
- Folder baru `app/` (`app/index.html`, `app/js/*.mjs`, `app/css/`), router hash: `#/peta`, `#/hari/13`, `#/alur/13/4`, `#/pustaka`, `#/latihan`, `#/profil`.
- Dipakai ulang tanpa perubahan: akun Supabase, `n3-auth.js`, `N3.klien()`, `kunciN3`, `levelN3`, `N3Unlock` (1 hari = 1 materi, ganti hari 05:00), `N3Selesai` (bunpou dan dokkai), `n3-srs.js`, data `aset/data*.json`, `dokkai.json`, tanggal ujian `ujianBerikut` (Minggu pertama Juli/Desember).
- Modul baru, murni (bisa dites dengan node, tanpa DOM): `peta.mjs` menghitung status tiap node dari (hari ini, progres per hari) dan fase ulang; `progres.mjs` adaptor yang membaca progres dari tempat yang sama dengan kartu tugas harian sekarang (`renderTugasHari`).
- Layar: Peta, Lembar hari (checklist 6 langkah), Alur terpandu, Pustaka (tab referensi lama), Latihan, Profil.
- Tanpa perubahan skema database untuk Peta. Node hari dianggap beres bila 3 sesi + bunpou + dokkai (jika ada hari itu) + kuis selesai.
- Pustaka awalnya menautkan ke halaman lama (`n3/#bunpou` dst.), baru dipindah belakangan.
- `sw.js` ditambah cache untuk `app/`; versi cache dinaikkan.

## 5. Tampilan
- Terang, ala Duolingo: latar putih kehijauan; hijau cerah (beres/tombol utama), biru (info/ulang), kuning-emas (hari ini), oranye (tertinggal), abu (terkunci); sakura pink hanya aksen kecil.
- Tombol tebal dengan bayangan bawah, sudut sangat bulat, huruf besar mudah dibaca.
- Ollie (burung putih gemuk bertopi pesta mint, sayap dan kaki cokelat, mengikuti gambar referensi pemilik; SVG buatan sendiri): senang (sesi beres), semangat ("Lanjut hari ini"), kaget (jawaban salah), ngantuk (ada hari tertinggal), pesta (ujung peta). Mockup final disetujui pemilik.

## 6. Fase ulang (setelah materi habis, di semua level)
- Setiap hari: kata/pola yang paling sering salah (SRS) ditambah 2-3 hari materi lama yang dijadwalkan ulang.
- Checklist H-7 (kartu peserta, lokasi, alat tulis, jam tidur) muncul pada 7 hari terakhir.
- Ditunda: simulasi ujian bertimer.
- Node fase ulang berwarna biru di peta; bendera ujian di puncak.

## 6b. Perubahan keputusan pemilik (19 Des 2026)
- **Kosakata dicetak ulang: tepat 30 kata per hari** di semua level. Panjang peta baru: N3 80 hari, N4 33 hari, N5 34 hari (tiap hari tepat 30 kata; kata kembar bentuk kanji/kana di data lama dibuang: N5 -108, N4 -14; jumlah kata dipas dengan tambahan: N3 +4, N4 +28, N5 +27). Pengacakan lintas topik, bukan urut seperti data lama.
- **Progres lama direset** (keputusan pemilik). Tabel `tanda_selesai` dan progres sesi per hari lama tidak lagi bermakna untuk hari baru; pembangun menentukan cara aman (mis. kunci data baru `v2`) tanpa menghapus akun.
- **Tambahan kata**: onomatope total 100 per level untuk N4 dan N5, termasuk 30 yang sudah ada di N4 (N4 +70, N5 +100; N3 tetap 30; di data lama N3 menumpuk di Hari 80 dan N4 di Hari 31) tersebar merata per hari; ditambah kata sehari-hari yang kurang (N3 4, N4 28, N5 27; akhiran/penghitung/pola tidak ikut). Sumber pembanding: daftar komunitas `elzup/jlpt-word-list`; hanya satu sumber, daftar N4 mungkin masih kurang jika dibanding daftar lain.
- **Dokkai cerita**: tiap hari punya bacaan pendek yang memakai kosakata hari itu, untuk N5/N4/N3. Dikerjakan SETELAH daftar kosakata baru final (sekitar 150 bacaan, perlu ditinjau pemilik).
- **Tes sebelum lanjut**: awal Hari N (N>=3) wajib "Tes kemarin": 20 soal dari kata 2 hari sebelumnya (Hari 3 tes Hari 1-2, Hari 4 tes Hari 2-3, dst), lulus >=70% (14/20), boleh ulang tanpa batas dengan soal berbeda; kata yang dulu salah lebih sering muncul. Hari berikutnya terkunci sampai lulus. Ini menambah satu langkah di awal hari.
- **Suara** (Web Audio, tanpa file): benar, salah, langkah beres, hari beres, ketuk, node muncul; ada saklar suara di Profil. Mode senyap iPhone mungkin menahan suara (belum diuji).
- **Animasi**: kuis benar (loncat hijau), salah (getar + merah), progres halus, node memantul + riak, hari beres (kelopak sakura jatuh), ekspresi Ollie. Mati otomatis jika "kurangi gerakan". Contoh interaktif sudah disetujui ("suara pas, animasi pas").

## 7. Tahapan (tiap tahap dirilis sendiri, tombol "Coba Peta (beta)" di beranda)
0. Data baru: cetak ulang 30 kata/hari, tambahan kata, pengujian dengan skrip (tanpa mengubah situs lama).
1. Kerangka `app/`, router, tema terang, Ollie, suara + animasi dasar, Peta hanya baca (progres tampil).
2. Lembar hari + Alur terpandu + Tes kemarin (memakai ulang logika sesi, bunpou, dokkai, kuis yang ada).
3. Fase ulang + checklist H-7.
3b. Dokkai cerita baru (setelah data kosakata final).
4. Pustaka, Latihan, Profil dipindah.
5. Peralihan: beranda mengarah ke app baru; halaman lama tetap tersedia lewat Pustaka sampai dipastikan aman.

## 8. Pengujian
- Node test untuk `peta.mjs` (status node, tertinggal, fase ulang, hari ujian), dijalankan untuk ketiga level dengan panjang materi masing-masing. Dokkai lama hanya ada sebagian (N3 hari 1-32, N4 hari 1-21, N5 ada `dokkai-n5.json`); hari tanpa dokkai melewati langkahnya (5 langkah).
- Playwright dengan Supabase palsu: peta dirender, ketuk node, alur 6 langkah, tandai selesai tersimpan dan terbaca ulang.
- Belum bisa diuji dengan iPhone asli dan Supabase asli; pemilik mencoba tiap tahap di iPhone.

## 9. Keputusan saya (bisa dikoreksi)
- Nama folder `app/`; satu hari = 6 langkah (5 bila hari itu tidak punya dokkai); node beres bila semua langkah beres; urutan langkah hanya saran.
- Simulasi ujian ditunda ke setelah v1.
- Cara persis memakai ulang logika sesi/kuis (modul langsung atau tampilan tertanam) ditentukan pembangun di tahap 2 setelah membaca `app.js`, dengan syarat tidak mengubah perilaku halaman lama.

## 10. Diserahkan ke pembangun
Detail visual piksel, nama berkas internal, urutan pemuatan skrip, dan teks UI mengikuti mockup revisi.
