# Kosakata v2 (30 kata per hari) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menghasilkan daftar kosakata baru N5/N4/N3 yang diacak ulang, tepat 30 kata per hari, dengan tambahan onomatope dan kata sehari-hari, tanpa menyentuh situs lama.

**Architecture:** Skrip Node murni (`tools/`) membaca `aset/data*.json`, menggabungkan kata tambahan dari `tools/sumber/*.json`, mengacak dengan seed tetap, membagi per hari, lalu menulis `aset/v2/data-n{5,4,3}.json` berformat sama dengan data lama. Bunpou disalin tanpa perubahan. Aplikasi Peta (rencana terpisah) nanti membaca `aset/v2/`.

**Tech Stack:** Node (ES modules, `node --test`), tanpa dependensi.

**Spec:** `docs/superpowers/specs/2026-12-19-peta-design.md` (Tahap 0 dan bagian 6b).

Ini rencana pertama dari beberapa. Rencana berikutnya (ditulis setelah ini selesai): kerangka `app/` + Peta + Ollie + suara/animasi, Alur + Tes kemarin, fase ulang + checklist H-7, dokkai cerita, Pustaka/Latihan/Profil, peralihan.

## Global Constraints

- `aset/data.json`, `aset/data-n4.json`, `aset/data-n5.json` dan semua berkas situs lama TIDAK diubah (cek `git diff --stat main -- aset/*.json` kosong, kecuali `aset/v2/`).
- Tepat 30 kata per hari di setiap hari, termasuk hari terakhir. Hasil: N3 80 hari, N4 33 hari, N5 34 hari.
- Format kartu sama dengan data lama: `front, back, day, furi, jenis, kata_kana, kata_kanji` (+ `kategori`, `sumber` bila ada). `back` = `"<kana> - <arti>\n\n【Contoh Kalimat】\n<JP>\n(<ID>)"` untuk kata yang ada kanji; untuk kata kana saja ikuti entri lama di berkas yang sama.
- Teks isi (arti, contoh) bahasa Indonesia, disusun sendiri; `sumber` entri baru: `"Disusun sendiri"`.
- Acak deterministik: seed `20261219`; dua kali jalan menghasilkan berkas identik byte demi byte.
- Onomatope ditandai `kategori: "onomatope"`; jumlah onomatope per hari hanya boleh `floor(N/hari)` atau `ceil(N/hari)`.
- Bunpou (`jenis: "bunpou"`) disalin apa adanya (hari lama), tidak diacak.

## Review Focus

- Kata kembar: dua entri dengan pasangan (`kata_kanji || front`, `kata_kana`) sama dalam satu level harus gagal; tapi homofon beda kanji (mis. 回る vs 周る) tidak boleh dianggap kembar.
- Kata tambahan yang sebenarnya sudah ada di data lama dengan tulisan lain (kana vs kanji) tidak boleh masuk dua kali.
- `furi` tidak sinkron dengan kalimat contoh (ruby rusak, kalimat berbeda dari `back`).
- N5 tidak punya onomatope lama (0), N3 sudah punya 30 di hari 80: pembagian harus tetap merata, bukan menumpuk di hari 80/31 seperti data lama.
- Onomatope yang sama muncul di dua level (N3 lawan N4 lawan N5) membingungkan; tidak boleh.

---

### Task 1: Pustaka acak dan pembagi hari

**Files:**
- Create: `tools/cetak-ulang-lib.mjs`
- Test: `tools/cetak-ulang-lib.test.mjs`

**Interfaces:**
- Produces:
  - `buatAcak(seed: number): () => number` (mulberry32, hasil di [0,1))
  - `kocok<T>(arr: T[], acak: () => number): T[]` (Fisher-Yates, array baru)
  - `bagiHari(kotoba: Card[], opsi: { perHari: number, seed: number }): Card[]` mengembalikan salinan kartu dengan `day` 1..n; melempar `Error` bila `kotoba.length % perHari !== 0`

- [ ] **Step 1: Write the failing test** (`node:test` + `node:assert/strict`)
  - `buatAcak` dengan seed sama menghasilkan urutan sama; seed beda beda.
  - `kocok` tidak mengubah input, memuat elemen yang sama.
  - `bagiHari` pada 90 kartu (6 onomatope + 84 biasa) dan `perHari: 30` memberi 3 hari masing-masing tepat 30 kartu, setiap hari punya tepat 2 onomatope (6/3), dan tiap kartu muncul sekali.
  - `bagiHari` pada 25 kartu melempar error berpesan `kelipatan 30`.
  - `bagiHari` memberi hasil identik untuk input dan seed sama.
  - Kasus 0 onomatope: 60 kartu biasa → 2 hari × 30.
  - Kasus 30 onomatope pada 80 hari (kuota 0 atau 1 per hari), diuji dengan 2400 kartu sintetis.
- [ ] **Step 2: Run** `node --test tools/` → FAIL (modul belum ada).
- [ ] **Step 3: Implement** ketiga fungsi di `tools/cetak-ulang-lib.mjs`. Kuota onomatope hari ke-i (mulai 0) = `floor((i+1)*N/hari) - floor(i*N/hari)`; sisa slot hari itu diisi dari kumpulan biasa yang sudah dikocok; urutan di dalam hari dikocok lagi supaya onomatope tidak selalu di awal.
- [ ] **Step 4: Run** `node --test tools/` → semua PASS.
- [ ] **Step 5: Commit** `git add tools && git commit -m "Pustaka pembagi hari kosakata v2"`

### Task 2: Pemeriksa kartu

**Files:**
- Modify: `tools/cetak-ulang-lib.mjs`
- Test: `tools/cetak-ulang-lib.test.mjs`

**Interfaces:**
- Consumes: tipe `Card` dari Task 1.
- Produces: `periksa(kartu: Card[], opsi: { perHari: number }): string[]` — daftar pesan masalah, kosong bila valid. Memeriksa: tiap hari kotoba berjumlah tepat `perHari`; hari berurutan tanpa lompatan dari 1; kolom wajib ada dan tidak kosong (`front, back, day, furi, jenis`; `kata_kana` wajib bila `kata_kanji` kosong); kembar menurut Review Focus 1; `furi` setelah membuang `<rt>…</rt>` lalu tag sama dengan baris kalimat Jepang di `back` (baris setelah `【Contoh Kalimat】`).

- [ ] **Step 1: Write the failing test**: kartu valid → `[]`; hari berisi 29 kartu → pesan memuat `hari 2` dan `29`; dua kartu kembar → pesan memuat kata itu; 回る(まわる) dan 周る(まわる) → tidak dianggap kembar; `furi` dengan kalimat berbeda → pesan memuat `furi`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement `periksa`** di berkas yang sama.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -am "Pemeriksa kartu kosakata v2"`

### Task 3: Skema dan pemeriksa berkas sumber

**Files:**
- Create: `tools/sumber/README.md` (format dan aturan), `tools/sumber.test.mjs`
- Test: `tools/sumber.test.mjs`

**Interfaces:**
- Produces: aturan bahwa tiap berkas `tools/sumber/<nama>.json` adalah array `Card` tanpa `day` (`front, back, furi, jenis: "kotoba", kata_kana, kata_kanji, sumber: "Disusun sendiri"`, onomatope + `kategori: "onomatope"`). Test ini memuat semua berkas di `tools/sumber/`, gabung dengan data lama level yang sesuai, dan memanggil `periksa` untuk menjamin tanpa kembar dan `furi` benar; juga menjamin onomatope tidak kembar antar level (Review Focus 5) dan jumlah per berkas sesuai tabel di bawah.

Berkas yang harus ada dan jumlah isinya:

| Berkas | Isi | Jumlah |
|---|---|---|
| `onomatope-n5.json` | onomatope paling dasar sehari-hari | 100 |
| `onomatope-n4.json` | onomatope umum (di luar 30 yang sudah ada di data N4) | 70 |
| `tambahan-n5.json` | kata dasar sehari-hari yang tidak ada di data N5 (mis. 父, 母, 醤油, 平仮名, 片仮名, 誰か, もしもし, うち, どんな, lalu kata dasar lain); tes duplikat yang menentukan | 27 |
| `tambahan-n4.json` | 大抵, 正月, 値段, 計画, 専門, 熱心, 床屋, この間, 失礼, 高校, けれど, スーパー, コンピューター, ハンバーグ, ditambah kata sehari-hari lain yang tidak ada di data N4 | 28 |
| `tambahan-n3.json` | 皿, 城, 相変わらず, あいにく | 4 |

(Setelah kata kembar bentuk kanji/kana dibuang lewat `buangKembar`: N3 2396+4=2400, N4 892+70+28=990, N5 893+100+27=1020. Hari: 80/33/34.)

- [ ] **Step 1: Write the failing test** `tools/sumber.test.mjs`: untuk tiap berkas di tabel — berkas ada, `length` sesuai tabel, semua entri lolos `periksa` bila digabung ke data lama level itu (`aset/data*.json`), onomatope tidak ada yang sama dengan onomatope level lain (termasuk 30 di data lama N3 dan 30 di N4), `sumber === "Disusun sendiri"`.
- [ ] **Step 2: Run** `node --test tools/` → FAIL (berkas sumber belum ada).
- [ ] **Step 3: Tulis `tools/sumber/README.md`** berisi format kartu, contoh satu entri lengkap (onomatope `ふわふわ`: arti, satu kalimat contoh, `furi` ruby, `kategori`), dan aturan: kalimat contoh sederhana sesuai level, kanji hanya yang wajar untuk level itu.
- [ ] **Step 4: Commit** `git add tools && git commit -m "Skema dan pemeriksa berkas sumber kosakata"` (test masih merah sampai Task 4-6).

### Task 4: Konten N5 (onomatope 100 + tambahan 9)

**Files:**
- Create: `tools/sumber/onomatope-n5.json`, `tools/sumber/tambahan-n5.json`

- [ ] **Step 1:** Susun 100 onomatope paling dasar (suara, keadaan, perasaan sehari-hari) dan 9 kata tambahan; tiap entri mengikuti README (arti Indonesia, satu kalimat contoh + terjemahan, `furi` ruby benar). Tidak boleh sama dengan kata yang sudah ada di `aset/data-n5.json` (cek lewat test).
- [ ] **Step 2: Run** `node --test tools/sumber.test.mjs` → bagian N5 PASS (N4/N3 masih merah).
- [ ] **Step 3: Commit** `git add tools/sumber && git commit -m "Konten sumber N5: 100 onomatope + 9 kata"`

### Task 5: Konten N4 (onomatope 70 + tambahan 14)

**Files:**
- Create: `tools/sumber/onomatope-n4.json`, `tools/sumber/tambahan-n4.json`

- [ ] **Step 1:** Susun 70 onomatope (di luar 30 yang sudah ada di data N4 dan di luar yang dipakai N5/N3) dan 14 kata tambahan sesuai tabel Task 3.
- [ ] **Step 2: Run** `node --test tools/sumber.test.mjs` → bagian N4 PASS.
- [ ] **Step 3: Commit** `git commit -am "Konten sumber N4: 70 onomatope + 14 kata"`

### Task 6: Konten N3 (tambahan 4) dan CLI cetak ulang

**Files:**
- Create: `tools/sumber/tambahan-n3.json`, `tools/cetak-ulang.mjs`, `aset/v2/data-n3.json`, `aset/v2/data-n4.json`, `aset/v2/data-n5.json`
- Test: `tools/cetak-ulang.test.mjs`

**Interfaces:**
- Consumes: `bagiHari`, `periksa` (Task 1-2).
- Produces: `buatLevel(level: "N5"|"N4"|"N3"): Card[]` (diekspor dari `tools/cetak-ulang.mjs`; baca `aset/data*.json` + `tools/sumber/*`, kocok dengan seed `20261219`, bagi `perHari: 30`, gabung bunpou lama tanpa ubah, urut `day` lalu kotoba sebelum bunpou). Dijalankan sebagai skrip: `node tools/cetak-ulang.mjs` menulis tiga berkas `aset/v2/data-n{3,4,5}.json` (JSON satu kartu per baris) dan mencetak ringkasan: hari, jumlah kata, jumlah onomatope per hari (min-maks).

- [ ] **Step 1: Write the failing test** `tools/cetak-ulang.test.mjs`: untuk tiap level — hari = 80/33/34; `periksa` kosong; semua kotoba lama muncul tepat sekali (hitung per `front`+`kata_kana`) dan semua kotoba sumber muncul tepat sekali; bunpou identik dengan data lama (`deepEqual` setelah diurutkan); onomatope per hari antara `floor` dan `ceil` dari N/hari (N5: 100/34 → 2 atau 3; N4: 100/33 → 3 atau 4; N3: 30/80 → 0 atau 1); `buatLevel` dua kali menghasilkan JSON identik; berkas di `aset/v2/` sama persis dengan keluaran `buatLevel`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3:** Susun 4 kata tambahan N3 (README Task 3), implementasikan `tools/cetak-ulang.mjs`, jalankan `node tools/cetak-ulang.mjs` untuk menghasilkan `aset/v2/*.json`.
- [ ] **Step 4: Run** `node --test tools/ aset/bicara.test.mjs aset/bicara-mic.test.mjs` → semua PASS (53 tes lama tetap lulus). Lalu `git diff --stat main -- aset/data.json aset/data-n4.json aset/data-n5.json` → kosong.
- [ ] **Step 5: Commit** `git add tools aset/v2 && git commit -m "Cetak ulang kosakata v2: 30 kata per hari (N3 80, N4 33, N5 37 hari)"`

### Task 7: Dokumentasi dan ringkasan untuk ditinjau pemilik

**Files:**
- Modify: `README.md` (bagian singkat "Data kosakata v2"), `docs/superpowers/specs/2026-12-19-peta-design.md` (koreksi angka: N3 80, N4 33, N5 37 hari; onomatope: total 100 per level untuk N4/N5 termasuk 30 lama; tambahan kata N3 4, N4 14, N5 9)

- [ ] **Step 1:** Perbarui dokumen sesuai di atas.
- [ ] **Step 2:** Buat ringkasan untuk pemilik (dikirim di chat, bukan berkas repo): daftar semua kata tambahan beserta arti, contoh 3 hari hasil acak per level, dan angka per level.
- [ ] **Step 3: Commit** `git commit -am "Dokumentasi kosakata v2"`; buka PR; merge setelah pemilik meninjau isi kata.

---

## Self-Review

- Cakupan spec Tahap 0: acak ulang, 30/hari, onomatope per level (100 untuk N4/N5), tambahan kata, bunpou tidak berubah, situs lama utuh → Task 1-7.
- Keputusan saya (bisa dikoreksi): "100 onomatope per level" dibaca sebagai total termasuk 30 lama N4; N3 tetap 30; hari terakhir dibuat tepat 30 dengan tambahan kata (4/14/9) agar jumlah hari bulat; bunpou tidak diacak karena tata bahasa punya urutan belajar.
- Sinkron tipe: `Card`, `bagiHari`, `periksa`, `buatLevel` dipakai konsisten di Task 1-6.
- Task 3 memuat tabel berkas; tabel itulah yang diuji, bukan angka di teks lain.
