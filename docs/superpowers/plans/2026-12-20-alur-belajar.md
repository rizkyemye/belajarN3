# Alur belajar terpandu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Jalankan satu hari belajar penuh (tes, sesi, bunpou, kuis, perayaan) dari tombol "Lanjut hari ini".
**Architecture:** Logika murni (soal, sesi) di modul terpisah dengan tes `node --test`; UI satu overlay layar penuh `layar-alur.mjs` yang memakai logika itu; progres lewat `progres.mjs`.
**Tech Stack:** vanilla ES module, tanpa build, Playwright untuk uji layar.
**Spec:** docs/superpowers/specs/2026-12-20-alur-belajar-design.md

## Global Constraints
- Tes: `node --test 'app/js/*.test.mjs' 'tools/*.test.mjs' aset/bicara.test.mjs aset/bicara-mic.test.mjs`; layar: `node app/uji-peta.mjs`.
- Jangan ubah halaman lama; kunci simpanan lewat `kunci()` di main.mjs (format `nama:user:LEVEL`).
- Satu bahasa antarmuka: Indonesia, gaya Duolingo yang ada.

## Review Focus
- Kata tanpa kana/kanji tidak boleh menghasilkan soal rusak (opsi kosong, jawaban ganda).
- Pengecoh tidak boleh sama dengan jawaban benar atau berarti sama.
- Hari 1-2 tanpa Tes kemarin; Hari 3 menguji Hari 1-2.

### Task 1: Pembuat soal (`app/js/soal.mjs`)
**Files:** Create `app/js/soal.mjs`, `app/js/soal.test.mjs`
**Interfaces:** Produces
- `uraiKata(k) -> {kanji:string|null, kana:string|null, arti:string, contoh:string, contohArti:string}`
- `TIPE = ['jp-id','id-jp','kanji-kana','arti-kanji','kanji-arti']`
- `tipeTersedia(kata) -> string[]`
- `buatSoal(kata, tipe, kolam, acak) -> {tipe, tanya, pilihan:string[4], benar:number, kunci:string}`
- `buatPaket(daftarKata, jumlah, kolam, acak, sering=[]) -> soal[]`
- [ ] Tes dulu: uraiKata (format "kana - arti", arti saja, kana-saja, kanji dengan kata_kana), tipeTersedia (kana-saja hanya jp-id & id-jp), buatSoal tiap tipe (4 pilihan unik, benar valid, pengecoh beda arti), buatPaket (jumlah, campuran tipe, kata `sering` lebih sering).
- [ ] Jalankan: gagal. Implementasi; jalankan: lulus.

### Task 2: Mesin sesi dan skor (`app/js/sesi.mjs`)
**Files:** Create `app/js/sesi.mjs`, `app/js/sesi.test.mjs`
**Interfaces:** Produces `bagiSesi(kata30) -> [10,10,10]`, `antrianKartu(kata) -> {sekarang(), jawab(ingat:boolean), selesai(), sisa()}` (Lupa diulang sekali di akhir), `lulus(benar,total,batas=0.7) -> boolean`, `kataTes(data,hari) -> kata[]` (hari-1,hari-2; [] jika hari<3), `bukaSalah(simpan) -> {tambah(kunci), daftar()}`.
- [ ] Tes dulu, lihat gagal, implementasi, lulus.

### Task 3: Layar alur (`app/js/layar-alur.mjs`) + css
**Files:** Create `app/js/layar-alur.mjs`; Modify `app/css/app.css`, `app/js/lembar-hari.mjs`, `app/js/main.mjs`
- Overlay layar penuh: kartu sesi, bunpou, kuis/tes (5 jenis soal, umpan balik benar/salah dengan suara + Ollie), layar hasil (skor, lulus/ulang), perayaan hari beres (sakura, fanfare, Ollie pesta).
- Lembar/panel: tombol "Mulai"/"Lanjut" membuka langkah berikutnya; setiap baris langkah bisa diketuk; sesi terkunci sampai Tes kemarin lulus (hari >=3).
- Selesai langkah: `progres.tandai`; peta digambar ulang saat overlay ditutup.

### Task 4: Uji layar + dokumen
**Files:** Modify `app/uji-peta.mjs`, `README.md`
- Playwright: Hari 3 tampil Tes kemarin, gagal (jawab salah semua) lalu ulang, lulus (jawab benar), sesi terbuka; selesaikan sesi 1; kuis 5 jenis muncul; hari beres menampilkan perayaan dan node jadi hijau.
- Jalankan semua tes; commit; PR; merge.
