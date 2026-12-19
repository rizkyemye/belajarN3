# Kerangka app/ + Peta (Tahap 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplikasi baru di `app/` yang menampilkan Peta belajar (N5/N4/N3) dengan tema terang, maskot Ollie, suara, dan animasi dasar; progres hanya dibaca/disimpan lokal. Alur terpandu, Tes kemarin, dan sinkron Supabase menyusul di rencana Tahap 2.

**Architecture:** ES modules tanpa build. Logika murni (peta, progres, suara, maskot, data) di `app/js/*.mjs` dan diuji dengan `node --test`; lapisan DOM tipis (`main.mjs`, `layar-*.mjs`) diuji dengan satu skrip Playwright berisi Supabase/jaringan palsu. Memakai ulang `n3-auth.js`, `level.js`, `n3-kunci.js` yang sudah ada lewat tag script biasa.

**Tech Stack:** Vanilla JS (ES modules), CSS, Node `--test`, Playwright (sudah terpasang) untuk uji layar.

**Spec:** `docs/superpowers/specs/2026-12-19-peta-design.md`; data dari `docs/superpowers/plans/2026-12-19-kosakata-v2-data.md` (sudah selesai: `aset/v2/data-n{3,4,5}.json`).

## Global Constraints

- Berkas situs lama TIDAK diubah, kecuali: `index.html` (tambah tautan "Coba Peta (beta)"), `sw.js` (cache `app/`, `VERSI` naik ke `belajarn3-v2`), `README.md`.
- Tema terang ala Duolingo: hijau `#58cc02` (beres, tombol utama, bayangan `#58a700`), kuning `#ffc800` (hari ini, bayangan `#e5b400`), oranye `#ff9600` (tertinggal, bayangan `#e58700`), biru `#1cb0f6` (fase ulang, bayangan `#1899d6`), abu `#e5e5e5` (terkunci, bayangan `#cfcfcf`), teks `#3c3c3c`, font `Zen Maru Gothic`.
- Maskot bernama **Ollie** (burung putih gemuk, topi pesta mint, sayap/kaki cokelat); ekspresi: `happy`, `cheer`, `oops`, `sleepy`, `party`. Referensi gambar: fungsi `mochi()` di artifact contoh suara (disalin ke `maskot.mjs`).
- Satu hari = langkah `tes` (hanya hari ≥ 3), `sesi1`, `sesi2`, `sesi3`, `bunpou` (jika hari itu punya bunpou), `dokkai` (jika punya), `kuis`. Hari "beres" bila semua langkah wajibnya beres. Urutan hanya saran.
- Peta per level: N5 34 hari, N4 33, N3 80 (dibaca dari data, bukan di-hardcode). Tanggal ujian = Minggu pertama Juli/Desember berikutnya.
- Hari ke-N hari ini = `window.N3Unlock.hariKe()` (ganti hari 05:00). Progres per akun dan level lewat `window.kunciN3(nama)`.
- Suara: Web Audio, tanpa berkas audio; dimatikan oleh saklar suara. Animasi: mati bila "kurangi gerakan" atau `prefers-reduced-motion`.
- Semua teks UI Bahasa Indonesia santai. Tes: `node --test 'app/js/*.test.mjs' 'tools/*.test.mjs' aset/bicara.test.mjs aset/bicara-mic.test.mjs` harus hijau.

## Review Focus

- Hari ini lebih besar dari jumlah hari materi (fase ulang) atau sudah lewat tanggal ujian: peta tidak boleh kosong atau error.
- Belum ada progres sama sekali dan data belum selesai dimuat / gagal dimuat (offline): layar menampilkan pesan, bukan layar kosong.
- localStorage rusak/tidak tersedia (mode privat iPhone): progres kosong, tidak melempar error.
- Pengguna belum login (`N3.pengguna` kosong): peta tetap tampil dengan progres lokal.
- Ganti level (N5/N4/N3): progres tiap level terpisah, peta mengikuti panjang data level itu.

---

### Task 1: Logika peta

**Files:**
- Create: `app/js/peta.mjs`
- Test: `app/js/peta.test.mjs`

**Interfaces:**
- Produces:
  - `ujianBerikut(kini: Date): Date` (Minggu pertama Juli atau Desember, ≥ hari ini; sama dengan `ujianBerikut` di `aset/app.js`)
  - `type Node = { hari: number, status: 'selesai'|'hari-ini'|'tertinggal'|'terkunci'|'ujian', fase: 'materi'|'ulang' }`
  - `hitungPeta(p: { jumlahHari: number, hariIni: number, hariUjianKe: number, selesai: number[] }): { node: Node[], persen: number, sisaHari: number, fase: 'materi'|'ulang'|'lewat' }`

- [ ] **Step 1: Write the failing test** (`node:test`): `ujianBerikut(new Date(2026,11,19))` = 4 Jul 2027; `ujianBerikut(new Date(2026,11,6))` = 6 Des 2026 (hari H dihitung). `hitungPeta({jumlahHari:80,hariIni:13,hariUjianKe:211,selesai:[1,2,3,4,5,6,7,8,9,11,12]})`: node 10 `tertinggal`, 11 dan 12 `selesai`, 13 `hari-ini`, 14 `terkunci`; node 81 `fase:'ulang'`; node terakhir `{hari:211,status:'ujian'}`; `persen` 16 (13/80); `sisaHari` 198; `fase` `'materi'`. Kasus `hariIni:85` → `fase:'ulang'` dan node 85 `hari-ini`; `hariIni:215,hariUjianKe:211` → `fase:'lewat'` dan tidak melempar; `hariUjianKe:50` (< jumlahHari) → node ujian di hari 81 (`max(hariUjianKe, jumlahHari+1)`).
- [ ] **Step 2: Run** `node --test app/js/peta.test.mjs` → FAIL (modul belum ada).
- [ ] **Step 3: Implement** kedua fungsi di `app/js/peta.mjs`; node mencakup hari `1..(hariUjian-1)` lalu node ujian, `selesai` mengalahkan status lain, `tertinggal` = hari < hariIni dan belum selesai.
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `git add app && git commit -m "Logika peta belajar"`

### Task 2: Progres harian (lokal)

**Files:**
- Create: `app/js/progres.mjs`
- Test: `app/js/progres.test.mjs`

**Interfaces:**
- Produces:
  - `langkahWajib(hari: number, info: { adaBunpou: boolean, adaDokkai: boolean }): string[]` (urutan: `tes` bila hari ≥ 3, `sesi1`,`sesi2`,`sesi3`, `bunpou`?, `dokkai`?, `kuis`)
  - `bukaProgres(simpan: { baca(): string|null, tulis(s: string): void }): { selesaiLangkah(hari: number): string[], tandai(hari: number, langkah: string): void, batal(hari: number, langkah: string): void, hariBeres(hari: number, wajib: string[]): boolean }`
  - `simpananLokal(kunci: string): { baca, tulis }` (localStorage dengan try/catch; gagal = baca `null`, tulis diam)

- [ ] **Step 1: Write the failing test**: `langkahWajib(1,{adaBunpou:true,adaDokkai:false})` = `['sesi1','sesi2','sesi3','bunpou','kuis']`; hari 3 diawali `tes`; `tandai` lalu `selesaiLangkah` berisi langkah itu sekali (idempoten); `batal` menghapus; `hariBeres` benar hanya bila semua langkah wajib tertandai; data tersimpan JSON yang sama bila dibuka ulang dengan `simpan` yang sama; JSON rusak → `selesaiLangkah` mengembalikan `[]` dan `tandai` tetap bisa menulis.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** (format simpanan `{"<hari>":["sesi1",...]}`). **Step 4: Run** → PASS. **Step 5: Commit** `git commit -am "Progres harian lokal"`

### Task 3: Data hari v2

**Files:**
- Create: `app/js/data.mjs`
- Test: `app/js/data.test.mjs`

**Interfaces:**
- Produces: `muatLevel(level: 'N5'|'N4'|'N3', ambil: (url: string) => Promise<{ ok: boolean, json(): Promise<any[]> }>, awal?: string): Promise<{ jumlahHari: number, hari(n: number): { kotoba: Card[], bunpou: Card[], adaDokkai: boolean } }>`; `awal` = awalan URL (default `'../aset/v2/'`); berkas `data-n3.json`, `data-n4.json`, `data-n5.json`. Gagal muat → melempar `Error('Gagal memuat data ' + level)`. `adaDokkai` selalu `false` di tahap ini.

- [ ] **Step 1: Write the failing test** dengan `ambil` palsu berisi 2 hari kotoba (30 kartu) + 1 bunpou di hari 1: `jumlahHari` 2; `hari(1).kotoba.length` 30 dan `bunpou.length` 1; `hari(2).bunpou` kosong; `ambil` yang `ok:false` → error berpesan `Gagal memuat data N3`; URL yang dipanggil `../aset/v2/data-n3.json`.
- [ ] **Step 2-5:** run FAIL, implement, run PASS, commit `git commit -am "Pemuat data hari v2"`.

### Task 4: Maskot Ollie dan gerak

**Files:**
- Create: `app/js/maskot.mjs`, `app/js/gerak.mjs`
- Test: `app/js/maskot.test.mjs`

**Interfaces:**
- Produces: `maskot(ekspresi: 'happy'|'cheer'|'oops'|'sleepy'|'party', ukuran: number): string` (markup `<svg>`; ekspresi lain melempar `Error`); `bolehGerak(opsi: { kurangi: boolean, sistemKurangi: boolean }): boolean` = `!kurangi && !sistemKurangi`.

- [ ] **Step 1: Write the failing test**: tiap ekspresi menghasilkan string yang diawali `<svg`, berisi `width="64"` untuk ukuran 64, dan semua lima hasilnya berbeda; `maskot('marah',64)` melempar; `bolehGerak` untuk empat kombinasi.
- [ ] **Step 2-5:** FAIL, salin fungsi `mochi()` dari artifact contoh (`https://claude.ai/artifact/THHiqoh2TaSvJm2QCU5n78`, atau dari `/tmp` salinan sesi) menjadi `maskot()`, PASS, commit `git commit -am "Maskot Ollie"`.

### Task 5: Suara

**Files:**
- Create: `app/js/suara.mjs`
- Test: `app/js/suara.test.mjs`

**Interfaces:**
- Produces: `buatSuara(opsi: { aktif: () => boolean, buatKonteks: () => AudioContext|null }): { bunyi(nama: 'benar'|'salah'|'langkah'|'hari'|'klik'|'pop'): void, bukaKunci(): void }`. Konteks dibuat malas pada panggilan pertama (butuh sentuhan pengguna); `aktif()` salah atau konteks `null` = diam tanpa error. Nada sesuai contoh: benar = 659.25 Hz lalu 987.77 Hz (triangle); salah = 196→160 Hz lalu 147→120 Hz; langkah = 523.25, 659.25, 783.99; hari = 523.25, 659.25, 783.99, 1046.5; klik = 1500 Hz 40 ms; pop = 320→720 Hz.

- [ ] **Step 1: Write the failing test** dengan konteks palsu yang merekam `createOscillator().frequency.setValueAtTime(f, t)`: `bunyi('benar')` merekam 659.25 dan 987.77; `bunyi('salah')` merekam 196 dan 147; saat `aktif()` salah tidak ada osilator dibuat dan `buatKonteks` tidak dipanggil; `buatKonteks` mengembalikan `null` → tidak melempar; konteks dibuat sekali untuk dua panggilan.
- [ ] **Step 2-5:** FAIL, implement (pakai `lowpass` 3600 Hz dan envelope seperti contoh), PASS, commit `git commit -am "Suara Web Audio"`.

### Task 6: Cangkang aplikasi dan layar Peta

**Files:**
- Create: `app/index.html`, `app/css/app.css`, `app/js/main.mjs`, `app/js/layar-peta.mjs`, `app/js/lembar-hari.mjs`, `app/js/layar-lain.mjs`, `app/uji-peta.mjs`

**Interfaces:**
- Consumes: Task 1-5; global `window.N3Unlock.hariKe()`, `window.kunciN3(nama)`, `window.N3Level.level()`, `window.N3.pengguna`.
- Produces: router hash `#peta` (default), `#pustaka`, `#latihan`, `#profil`; layar Peta persis mockup (kartu hitung mundur + bar progres, jalur zigzag dengan node berstatus, gelembung dan Ollie `cheer`/`sleepy` bila ada hari tertinggal, tombol "Lanjut hari ini" yang di tahap ini menampilkan lembar hari, navigasi bawah 4 tab); lembar hari (daftar langkah dengan status, tombol Mulai belum aktif dan berlabel "Segera hadir"); Profil dengan saklar Suara dan Kurangi gerakan (disimpan lewat `kunciN3('app_suara')`, `kunciN3('app_kurangi_gerak')`); Pustaka dan Latihan berisi tautan ke halaman lama; pesan ramah bila data gagal dimuat.
- `app/uji-peta.mjs`: skrip Playwright (server statis kecil bawaan Node, Supabase/jaringan eksternal dipalsukan) yang memeriksa: peta tampil untuk N3 dengan hari 13 (node hari ini berlabel 13), N5 berjumlah 34 hari materi, ketuk node membuka lembar hari, tab Profil mengubah saklar dan tersimpan, tanpa progres tidak ada error konsol, data gagal dimuat menampilkan pesan.

- [ ] **Step 1:** Tulis `app/uji-peta.mjs` dengan semua pemeriksaan di atas lebih dulu; jalankan `node app/uji-peta.mjs` → FAIL (halaman belum ada).
- [ ] **Step 2:** Implement `index.html` (memuat Supabase CDN, `supabase-config.js`, `n3-auth.js`, `level.js`, `n3-kunci.js` seperti `n3/index.html`, lalu `main.mjs` sebagai module), CSS sesuai Global Constraints, dan modul layar. Hari ini = `N3Unlock.hariKe()`; `hariUjianKe` = `hariIni` + selisih hari ke `ujianBerikut()`.
- [ ] **Step 3: Run** `node app/uji-peta.mjs` → semua pemeriksaan PASS; ambil screenshot 390×844 N3 dan N5 untuk dicek mata (sesuai mockup).
- [ ] **Step 4: Commit** `git add app && git commit -m "Cangkang app/ dan layar Peta"`

### Task 7: Tautan beta, cache, dokumentasi

**Files:**
- Modify: `index.html`, `sw.js`, `README.md`

- [ ] **Step 1:** Tambah tautan "Coba Peta (beta)" ke `app/#peta` di `index.html` (satu elemen, gaya mengikuti tombol yang ada); tambah `'./app/index.html'` ke `INTI` dan ubah `VERSI` jadi `'belajarn3-v2'` di `sw.js`; tambah bagian singkat "App baru (Peta)" di `README.md`.
- [ ] **Step 2: Run** `node --test 'app/js/*.test.mjs' 'tools/*.test.mjs' aset/bicara.test.mjs aset/bicara-mic.test.mjs` dan `node app/uji-peta.mjs` → semua PASS; `git diff --name-only main...HEAD` hanya memuat `app/`, `docs/`, `index.html`, `sw.js`, `README.md`.
- [ ] **Step 3: Commit** `git commit -am "Tautan beta Peta dan cache app/"`; buka PR; merge setelah pemilik mencoba di iPhone.

---

## Self-Review

- Cakupan spec Tahap 1: kerangka, router, tema terang, Ollie, suara + animasi dasar, Peta hanya baca per level, Pustaka/Latihan/Profil dasar, tautan beta, cache → Task 1-7. Belum dicakup (rencana berikutnya): Alur terpandu, Tes kemarin, sinkron Supabase untuk progres v2 (butuh tabel baru; spec "tanpa skema baru" tidak lagi berlaku karena progres direset dan hari berubah), fase ulang penuh, dokkai cerita, Pustaka asli.
- Tipe konsisten: `Node`, `hitungPeta`, `langkahWajib`, `bukaProgres`, `muatLevel`, `maskot`, `buatSuara` dipakai sama di Task 6.
- Animasi dasar (pantul node, riak, ekspresi Ollie, confetti) dipasang di Task 6 memakai `bolehGerak`; confetti dan suara hari beres dipicu saat hari ditandai beres (tahap 2); di tahap ini hanya pantul node dan riak.
