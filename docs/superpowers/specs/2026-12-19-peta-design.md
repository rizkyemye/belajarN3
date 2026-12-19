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
- Maskot **Mochi** dan tampilan terang ala Duolingo.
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
- Mochi (kucing bulat putih, SVG buatan sendiri): senang (sesi beres), semangat (tombol "Lanjut hari ini"), ngantuk (ada hari tertinggal), pesta (ujung peta). Mockup revisi dibuat sebagai acuan sebelum implementasi.

## 6. Fase ulang (setelah materi habis, di semua level)
- Setiap hari: kata/pola yang paling sering salah (SRS) ditambah 2-3 hari materi lama yang dijadwalkan ulang.
- Checklist H-7 (kartu peserta, lokasi, alat tulis, jam tidur) muncul pada 7 hari terakhir.
- Ditunda: simulasi ujian bertimer.
- Node fase ulang berwarna biru di peta; bendera ujian di puncak.

## 7. Tahapan (tiap tahap dirilis sendiri, tombol "Coba Peta (beta)" di beranda)
1. Kerangka `app/`, router, tema terang, Mochi, Peta hanya baca (progres tampil).
2. Lembar hari + Alur terpandu (memakai ulang logika sesi, bunpou, dokkai, kuis yang ada).
3. Fase ulang + checklist H-7.
4. Pustaka, Latihan, Profil dipindah.
5. Peralihan: beranda mengarah ke app baru; halaman lama tetap tersedia lewat Pustaka sampai dipastikan aman.

## 8. Pengujian
- Node test untuk `peta.mjs` (status node, tertinggal, fase ulang, hari ujian), dijalankan untuk ketiga level dengan panjang materi masing-masing. Dokkai hanya ada di N3 hari 1-32, jadi untuk N4/N5 dan hari tanpa dokkai langkahnya otomatis dilewati (hari N4/N5 = 5 langkah).
- Playwright dengan Supabase palsu: peta dirender, ketuk node, alur 6 langkah, tandai selesai tersimpan dan terbaca ulang.
- Belum bisa diuji dengan iPhone asli dan Supabase asli; pemilik mencoba tiap tahap di iPhone.

## 9. Keputusan saya (bisa dikoreksi)
- Nama folder `app/`; satu hari = 6 langkah (5 bila hari itu tidak punya dokkai, termasuk semua hari N4/N5); node beres bila semua langkah beres; urutan langkah hanya saran.
- Simulasi ujian ditunda ke setelah v1.
- Cara persis memakai ulang logika sesi/kuis (modul langsung atau tampilan tertanam) ditentukan pembangun di tahap 2 setelah membaca `app.js`, dengan syarat tidak mengubah perilaku halaman lama.

## 10. Diserahkan ke pembangun
Detail visual piksel, nama berkas internal, urutan pemuatan skrip, dan teks UI mengikuti mockup revisi.
