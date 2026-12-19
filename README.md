<div align="center">

# 🇯🇵 belajarN3 — Belajar Bahasa Jepang N3

**Web belajar bahasa Jepang N3 yang aku bikin sendiri, dipakai tiap hari buat latihan menuju JLPT N3.**

[![Buka webnya](https://img.shields.io/badge/▶_buka_webnya-rizkyemye.github.io-38bdf8?style=for-the-badge)](https://rizkyemye.github.io/belajarN3/)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-0f172a?style=flat-square&logo=javascript&logoColor=f7df1e)
![Supabase](https://img.shields.io/badge/Supabase-auth_&_database-0f172a?style=flat-square&logo=supabase&logoColor=3ecf8e)
![GitHub Pages](https://img.shields.io/badge/hosting-GitHub_Pages-0f172a?style=flat-square&logo=github&logoColor=ffffff)

</div>

---

## ✨ Fitur

| Bagian | Isi |
| --- | --- |
| 🌸 **Banner & sapaan** | sapaan otomatis sesuai waktu (おはよう / こんにちは / こんばんは) + pesan harian; nama diambil dari halaman *Mulai dari sini* |
| 📅 **Kalender** | hari konsisten (streak), jumlah hari belajar bulan ini, total jam, target 20 jam, hitung mundur ke JLPT berikutnya (Minggu pertama Juli / Desember, dihitung otomatis) |
| 🗓️ **Strip hari & kartu tugas** | strip 7 hari yang bisa digeser (di HP) + **5 kartu tugas** hari ini: Sesi · Bunpou · Dokkai · **Kuis** · Motivasi; yang belum selesai berlatar merah, yang selesai hijau + centang ✓, dan kalau semua beres muncul **“✓ Hari ini sudah selesai!”**. Tiap kartu juga bilang *“masih ada N hari yang … belum dikerjakan”* |
| 🎯 **Level terpisah** | waktu daftar wajib pilih **N5 / N4 / N3** — masing-masing punya halamannya sendiri (`n5/` · `n4/` · `n3/`), tersimpan di akun, dan tidak ada fitur ganti-ganti level |
| ✍️ **Tulis (kana & kanji)** | `tulis.html` — **(a) 🃏 Kartu hafalan kana** (khusus N5): 71 kana hiragana & katakana, ketuk untuk membalik, 🔁 Belum ingat / ✅ Sudah ingat + penghitung hafal; **(b) ✍️ Latihan tulis**: tulis pakai jari dengan panduan **urutan goresan** (KanjiVG), tombol *Cara tulis* (animasi), 🔊 dengar |
| 🈳 **Tulis Kanji per tingkat** | kanji yang muncul **sesuai tingkat akun** (N5 168 · N4 220 · N3 437 kanji), ada **pemilih “Hari belajar”** supaya sama dengan tab 漢字 Kanji hari itu, lengkap **音読み / 訓読み / arti + kosakata terkait** |
| 📖 **Belajar** | **2.350 kartu** dari 58 hari materi (31 hari tema harian + **Hari 32–38: set kosakata ujian N3, 50 kata per hari**) — kosakata + contoh kalimat **berfurigana**, 3 sesi per hari, tombol nilai *Belum ingat / Sudah ingat*, timer belajar otomatis |
| 🔁 **Jadwal ulang (spaced repetition)** | tiap kata punya tingkat ulangan sendiri: **besok → 3 → 7 → 14 → 30 → 60 → 120 hari**. Benar & cepat = naik tingkat, benar tapi lambat = tingkatnya tetap, salah = mulai dari besok lagi |
| ⚡ **Aturan jawaban lambat** | kata yang dijawab terlalu lama di kuis (**lebih dari 20 detik**, walau benar) otomatis masuk Review Kosakata — di halaman Review ambangnya bisa diganti dari 3 sampai 60 detik |
| 📐 **Bunpou** | **129 pola tata bahasa** N3 — tiap pola ada **rumus sambung**, arti, contoh kalimat + terjemahan, bisa dicari & difilter per hari |
| 🎓 **Kuiz Bunpou** | **330 soal** tata bahasa (10 soal per hari, 33 hari — semua 129 pola punya soal) — isian kalimat, arti pola, dan arah balik |
| 🈶 **漢字 Kanji** | **1.197 kanji** (N5 168 · N4 220 · N3 419 · N2 154 · N1 218 · 18 di luar daftar JLPT) — bacaan **音読み (onyomi)**, **訓読み (kunyomi)**, arti Bahasa Indonesia, jumlah goresan, level JLPT, dan **kosakata terkait** (mis. 中 → 集中, 中古) |
| 📝 **Kuis** | 13 soal pilihan ganda per hari (kanji→hiragana, hiragana→kanji, bunpou), timer per soal |
| 🔁 **Review Kosakata** | kata yang **pernah salah** atau **jawabnya lambat** otomatis masuk daftar ulang, dan keluar lagi setelah dijawab benar sampai jadwal ulangnya tiba — cuma dari hari yang kuisnya sudah selesai; kartunya menampilkan *⚡ rata-rata waktu jawab* |
| 🔊 **Dengar pengucapan** | tombol 🔊 di kartu & soal — membaca dengan suara Jepang (Web Speech API, kecepatan 0.85×) |
| 📈 **EXP & level** | EXP dihitung dari jam belajar + hari selesai + jawaban benar, dengan animasi **+1 XP** dan **LEVEL UP**; 7 tingkat (初心者 → 見習い → 学習者 → 中級者 → 上級者 → 達人) |
| 📊 **Dashboard** | login aman, total jam, akurasi kuis, level, papan peringkat antar pengguna |
| 📱 **Tampilan HP & desktop dipisah** | HP: strip hari, tab bawah dengan 漢字/読/動, tombol alat melayang (⋯), kartu tugas gaya iOS · Desktop: rail alat di kiri, satu baris tab dengan pil meluncur |
| 🌱 **Mulai dari sini** | halaman perkenalan: isi nama → pilih target harian → tes kecil 10 soal → mulai Hari 1 |
| 📖 **Cara pakai & kredit** | panduan 5 langkah, sumber data & lisensi, keterangan data pribadi |
| 🔑 **Lupa sandi mandiri** | tiap akun dapat **kode pemulihan** — kalau lupa sandi tinggal pakai kode itu, tanpa email |

**Aturan buka materi:** hari ke-1 dimulai di **tanggal kamu mulai** (catatan belajar pertama akunmu, bisa diganti lewat tombol *Atur tanggal*) — 1 hari = 1 materi baru, ganti hari jam 05.00. Materi lama tetap bisa dibuka kapan saja, dan ada tombol *Tampilkan semua* kalau mau mengintip ke depan.

Semua jalan di HP **dan desktop**: tampilan responsif (satu kolom di HP, banyak kolom di layar lebar), data belajar tersimpan di server (bisa dibuka dari HP mana pun), dan ada antrean offline kalau internet sempat putus.

---

## 🆕 Yang baru (16 Desember 2026)

- ✉️ **Dokkai Email & info** (情報検索 seperti di JLPT): di tab Dokkai ada pilihan baru berisi email, poster, jadwal sport center, dan jadwal kereta/bus — 4 bacaan per tingkat (N5 · N4 · N3), lengkap dengan furigana, tabel jadwal, dan soal mencari informasi. Selalu terbuka, tidak memengaruhi kartu tugas harian
- 🎨 Tampilan dirapikan: ikon tab desktop seragam (暦 学 文 漢 読 動), tombol mode gelap & gaya berdampingan di banner, kotak statistik tidak ada yang tertinggal sendirian, tombol *Buka Quiz* di rel kiri tidak lagi terlihat seperti tab aktif
- 🔑 Pop-up login dihapus: yang belum masuk langsung dibawa ke halaman **Masuk / Daftar**, lalu kembali ke halaman fitur asalnya setelah masuk
- 🎓 **Kuiz Bunpou Hari 32–33**: 20 soal baru, jadi ke-10 pola terakhir (〜ことはない, 〜ところ, 〜によると, 〜一方, dll.) sekarang punya soal dan rumus sambung
- ✏️ Contoh kalimat **〜そうにする** dan **〜よう** diganti (yang lama salah: artinya tertukar dan contohnya tidak memakai polanya)
- 🈶 27 kanji yang belum punya **kosakata terkait** (円, 川, 側, 良, 求, 腹, dll.) sudah diisi; 18 kanji yang memang tidak ada di daftar JLPT kini ditandai *di luar daftar JLPT*
- 🈁 **Furigana lengkap**: ±1.000 contoh kalimat (terutama N3 Hari 39–58) dan bacaan Dokkai N4/N5 yang tadinya tanpa furigana sekarang berfurigana; bacaan yang sering salah (曜日, 日本人, 一日, dll.) sudah dikoreksi
- 📐 52 kartu tata bahasa N4/N5 (〜たい, 〜てみる, 〜すぎる, dll.) pindah ke tab **Bunpou** dan tidak lagi muncul di sesi kosakata
- 🐛 Isi yang salah diperbaiki: kunci jawaban kuis N5 (mis. 「しずか（　）です」), contoh 〜かわりに / 〜ように見える / 〜ばかり yang tidak memakai polanya, kartu つき (kanjinya tertulis 付き), dan beberapa contoh kalimat yang tidak memuat katanya
- 🧹 Data dirapikan: kolom `tingkat` kanji seragam berupa angka, kartu kosakata N4/N5 diberi `jenis: "kotoba"`, jumlah di README disesuaikan dengan isi data

---

## 🆕 Yang baru (26 September 2026)

- 🗓️ **Strip hari** di HP: 7 tanggal bisa digeser, angka besar, plus **menit belajar per hari** (25m · 1j 5m) dan bilah kemajuan — animasi masuk berjenjang, hari ini berdenyut
- ✅ **Kartu tugas hari ini**: Sesi · Bunpou · Dokkai · **Kuis** · Motivasi — selesai = hijau + centang, belum = merah, dan kalau semua beres muncul **“✓ Hari ini sudah selesai!”**
- 🧮 **Hitungan tunggakan** per kartu: *“masih ada N hari yang sesinya / bunpou-nya / dokkainya / kuisnya belum …”* (dihitung dari seluruh hari yang sudah terbuka)
- 🈳 **Tulis Kanji per tingkat**: kanji mengikuti tingkat akun (N5 tampil hiragana + katakana + kanji · N4 · N3), ada **pemilih “Hari belajar”** supaya selaras dengan tab 漢字, dan setiap kanji menampilkan **kosakata terkait**
- 📱 **Tampilan dipisah tegas**: HP = strip hari + tab bawah (ikon 学 文 漢 読 動) + menu alat melayang (⋯) · Desktop = rail alat di kiri + bar tab dengan pil meluncur, header diringkas
- 🦶 **Kaki halaman baru**: `⚡ BelajarN3` · info sumber data · tautan *Cara pakai & kredit* (rata dengan konten)
- 🐛 Perbaikan: kartu tugas kadang tidak muncul kalau langsung buka tab Kalender; panel menu melayang sempat nyangkut; pil tab bawah tidak bisa meluncur; popup “mau keluar?” muncul dua kali
- 🈶 Jumlah kanji di halaman kredit & README diperbaiki (824 → **1.197**), dan sumber **kosakata terkait** (JMdict) ditulis jelas

---

## 🆕 Yang baru (19 September 2026)

- 🌸 Tampilan baru: banner sapaan gradasi, tombol aksi besar (sasaran sentuh 46px), tab yang selalu muat di layar HP
- 🖥️ Tata letak khusus desktop: konten 1080–1240px, tombol sejajar, kartu materi 2–3 kolom, efek hover
- 🔁 **Spaced repetition**: jadwal ulang per kata (1 → 3 → 7 → 14 → 30 → 60 → 120 hari)
- ⚡ **Aturan 3 detik**: jawaban lambat (walau benar) masuk daftar ulang; ambangnya bisa diatur
- 🎓 Kuiz Bunpou: 310 soal, 10 soal per hari
- 📈 EXP dari Dashboard masuk ke kuis & kartu, lengkap dengan animasi level
- 🌱 Halaman *Mulai dari sini* + halaman *Cara pakai & kredit*
- 📱 Meta/OG + favicon: link yang dibagikan tampil sebagai kartu (og-image 1200×630)
- 🐛 Perbaikan: kartu flashcard tidak lagi "jatuh ke bawah" saat dibalik; halaman jadi jauh lebih ringan (sebelumnya ada selektor CSS berat yang bikin tombol terasa lambat)

---

## 🈶 Soal furigana & data kanji

- **Furigana** di kalimat contoh dibuat otomatis pakai [SudachiPy](https://github.com/WorksApplications/SudachiPy) (analisis morfologi Jepang), lalu disimpan di field `furi` pada `data.json` dalam bentuk markup `<ruby>` — jadi `back` tetap bersih tanpa HTML.
- **Data kanji** (bacaan 音読み/訓読み, arti, jumlah goresan) diambil dari dataset terbuka [kanji-data](https://github.com/davidluzgouveia/kanji-data) (**lisensi MIT**, bersumber dari **KANJIDIC2** — EDRDG). Artinya sudah diterjemahkan ke Bahasa Indonesia.
- **Tingkat tiap kanji** (N5/N4/N3) mengikuti daftar [OpenJLPT](https://github.com/evanclan/OpenJLPT) (**CC BY-SA 4.0**); **pembagian “hari”** materi disusun sendiri.
- **Kosakata terkait** tiap kanji (mis. 中 → 集中, 中古) diambil dari **JMdict** (EDRDG, **CC BY-SA 4.0**) — kata yang memuat kanji itu — lalu artinya diterjemahkan sendiri.
- **Urutan goresan** kana & kanji dari **KanjiVG** oleh Ulrich Apel (**CC BY-SA 3.0**).
- **Kosakata, contoh kalimat, pola bunpou, dan bacaan dokkai** disusun sendiri untuk latihan pribadi (kalimat contoh sebagian memakai [Tatoeba](https://tatoeba.org) — CC BY 2.0 FR).
- Rinciannya juga ada di halaman **[Cara pakai & kredit](https://rizkyemye.github.io/belajarN3/fitur/kredit.html)**.

---

## 🛠️ Teknologi

- **Vanilla JavaScript** — tanpa framework, tanpa build step (simpel & cepat dibuka di HP)
- **Supabase** — login username+sandi, database Postgres, RLS, dan fungsi RPC (reset sandi, pencatat progres)
- **GitHub Pages** — hosting statis gratis
- **Web Speech API** — pengucapan kata bahasa Jepang (tanpa file audio, jadi tetap ringan)
- Data belajar disimpan sebagai file JSON (`data.json`, `kanji.json`, `bunpou_rumus.json`, `bunpou_quiz.json`, `dokkai.json`)
- Fitur baru selalu dibuat sebagai berkas terpisah yang bisa dicabut (hapus satu baris `<link>` / `<script>`)

---

## 📁 Struktur berkas

```
index.html            pintu masuk: langsung mengarah ke app/ (peta belajar)
beranda-lama.html     halaman utama lama (5 tab), masih bisa dibuka
mulai.html            halaman "Mulai dari sini" (nama · target harian · tes 10 soal)
kredit.html           cara pakai, sumber data & lisensi, keterangan data pribadi
app.js                logika flashcard, bunpou, tab & kalender
tema-baru.css         tema baru (banner, tombol, tab, tata letak HP & desktop)
sapaan.js             sapaan otomatis sesuai waktu + nama pengguna
dengar.js             tombol 🔊 pengucapan (Web Speech API)
n3-kunci.js           kunci materi: 1 hari = 1 materi, dihitung dari tanggal mulai akun
n3-srs.js             jadwal ulang kata (spaced repetition)
n3-auth.js            login/daftar, sinkron data ke server, kode pemulihan, antrean offline
n3-kanji.js           logika tab 漢字 (pencarian, filter hari, filter JLPT N3)
n3-dokkai.js          logika tab 読解 Dokkai (bacaan + soal)
quiz.html / quiz.js   kuis kosakata harian (13 soal, timer per soal, aturan 3 detik)
quiz-bunpou.html/js   kuiz tata bahasa (10 soal per hari)
review.html           Review Kosakata + jadwal ulang
dashboard.html        dashboard: statistik, level, papan peringkat, input nilai lama
style.css             seluruh tampilan lama (responsif)
data.json             2.350 kartu N3 (front/back + furigana + hari)
kanji.json            1.197 kanji (bacaan on/kun + arti + kosakata terkait + hari & tingkat)
kanji-svg.json        urutan goresan kanji (KanjiVG, CC BY-SA 3.0)
data-n4.json          kosakata & materi N4 (958 entri) · data-n5.json (1.059 entri)
dokkai-n3/n4/n5.json  bacaan + soal per tingkat · bunpou-note.json catatan bunpou
tulis.html            latihan tulis kana & kanji (kartu hafalan + urutan goresan)
bunpou_rumus.json     129 pola tata bahasa
bunpou_quiz.json      330 soal bunpou (10 soal × 33 hari)
dokkai.json           bacaan + soal pemahaman
bikin_kuis_bunpou.py  pembuat bunpou_quiz.json
og-image.png          gambar pratinjau link (1200×630)
supabase-config.js    isi URL + publishable key Supabase  ← wajib ada biar login jalan
schema.sql            tabel profiles / study_sessions / progress + view + RLS
schema-review.sql     tabel word_stats (Review Kosakata)
schema-reset.sql      fungsi kode pemulihan (fitur lupa sandi)
```

---

## 🚀 Pakai webnya

1. Buka **[rizkyemye.github.io/belajarN3](https://rizkyemye.github.io/belajarN3/)**
2. Klik **Daftar Baru** — bikin username + sandi (nggak perlu email)
3. **Simpan kode pemulihannya** (dikasih sekali waktu daftar) — buat jaga-jaga kalau lupa sandi
4. Buka halaman **[Mulai dari sini](https://rizkyemye.github.io/belajarN3/fitur/mulai.html)** — isi nama, pilih target harian, kerjakan tes kecil 10 soal
5. Mulai belajar: 1 hari = 1 materi baru. Kuis jam 17:00, dan keesokan harinya cek **Review Kosakata** — kata yang lambat atau salah akan muncul di sana

---

## ⚙️ Menjalankan sendiri

```bash
git clone https://github.com/rizkyemye/belajarN3.git
cd belajarN3
python3 -m http.server 8080     # buka http://localhost:8080
```

Supaya fitur login & penyimpanan progres jalan, siapkan Supabase:

1. Buat project di [supabase.com](https://supabase.com) → ambil **URL** + **publishable key**
2. Isi `supabase-config.js`:
   ```js
   window.N3_SUPABASE = {
       url: "https://<project-kamu>.supabase.co",
       anonKey: "sb_publishable_..."
   };
   ```
3. Jalankan `schema.sql`, `schema-review.sql`, `schema-reset.sql` di **SQL Editor**
4. Di **Authentication → Providers**: nyalakan *Email*, matikan *Confirm email*, nyalakan *Allow signups*

> Kunci yang dipakai cuma *publishable/anon key* — aman ditaruh di web. Proteksi data lewat **Row Level Security**, dan kunci `service_role` **tidak pernah** ditaruh di repo ini.

> Catatan: `bunpou_quiz.json` dan `data.json` dibaca lewat `fetch()`, jadi halaman harus dibuka dari server (`http.server` / GitHub Pages), **bukan** diklik langsung sebagai berkas (`file://`).

---

## 🗺️ Rencana berikutnya

- [x] 2.000 kosakata (sekarang 2.221 kosakata N3)
- [ ] latihan 聴解 (mendengar) penuh — sekarang baru pengucapan per kata
- [ ] mode gelap
- [x] latihan tulis hiragana & katakana + **kanji** (KanjiVG) — sekarang per tingkat, ada pemilih hari
- [ ] export/import progres belajar
- [x] level N5 & N4 (kosakata + kuis) — **bunpou/kanji/dokkai per level sudah jalan**
- [ ] simulasi ujian JLPT

---

<div align="center">
  <i>「継続は力なり」— 続けることが力になる</i><br>
  <sub>Terus-menerus, sedikit-sedikit, itu yang jadi kekuatan.</sub>
</div>

## Data kosakata v2 (untuk Peta)

Daftar kosakata baru ada di `aset/v2/data-n{3,4,5}.json` (tepat 30 kata per hari: N3 80 hari, N4 33 hari, N5 34 hari). Dibuat ulang oleh skrip, bukan disunting tangan:

```
node tools/cetak-ulang.mjs          # menulis aset/v2/*.json (acak dengan seed tetap)
node --test 'tools/*.test.mjs'      # tes
```

Kata tambahan ada di `tools/sumber/` (lihat `tools/sumber/README.md`). Situs lama tetap memakai `aset/data*.json`, tidak berubah.

## App baru: Peta (beta)

`app/` adalah aplikasi belajar baru (tema terang, maskot Ollie): peta dari hari ini sampai hari ujian untuk N5/N4/N3, memakai data `aset/v2/`. Buka `app/#peta`. Kode: `app/js/*.mjs` (logika murni, ada tes) dan `app/uji-peta.mjs` (uji layar Playwright).

```
node --test 'app/js/*.test.mjs' 'tools/*.test.mjs'   # tes logika
node app/uji-peta.mjs                                 # uji layar (butuh Playwright)
```

**Alur belajar terpandu (Tahap 2A):** tombol "Lanjut hari ini" menjalankan satu hari penuh: Tes kemarin (mulai Hari 3; 20 soal, lulus >=14, ulang tanpa batas, jadi gerbang sesi), 3 sesi kartu kosakata (Ingat/Lupa), bunpou, kuis harian (10 soal), lalu perayaan hari beres. Soal memakai 5 jenis, diacak: Jepang→Indonesia, Indonesia→Jepang, kanji→hiragana, arti→kanji, kanji→arti (`app/js/soal.mjs`; jenis yang butuh kanji/kana hanya untuk kata yang punya datanya). Sesi kosakata berurutan: pagi → siang → malam (baris yang masih terkunci tidak bisa diketuk). Progres disimpan di HP (localStorage) dan, kalau sudah masuk dengan akun, ikut disinkron ke tabel `progres_v2` di Supabase (**Tahap 2B**; jalankan `schema-progres-v2.sql` sekali di Supabase → SQL Editor). Lokal tetap jadi sumber utama: gagal jaringan tidak mengganggu, perubahan dikirim lagi nanti. Gabungan dua perangkat: langkah selesai tidak pernah hilang, tanggal mulai = yang paling awal. **Fase ulang (Tahap 2C):** setelah materi habis, tiap hari ada satu langkah *Ulang cerdas*: 20 soal dari kata yang terakhir salah (maks 10) ditambah kosakata 3 materi lama yang bergilir (`app/js/ulang.mjs`). Pada 7 hari terakhir sebelum ujian lembar hari memuat *Checklist H-7* (kartu peserta, lokasi, identitas, alat tulis, tidur, transportasi, ulang kata sering salah); centangnya ikut tersinkron (`cek`). **Rumus bunpou** (`aset/v2/rumus.json`, N5/N4/N3 lengkap) tampil di kartu bunpou. Login memakai halaman `fitur/login.html` yang sudah ada dan kembali ke app. Menyusul: fase ulang + checklist H-7 (2C), cerita dokkai.

## Widget iPhone (Scriptable)
- `widget/belajarn3.js`: hitung mundur JLPT, posisi di Peta ("Hari 12 · 3/7 langkah", hari beres), streak. Isi **Parameter** widget dengan `N5`/`N4`/`N3` untuk memilih level. Login lewat menu "Atur akun" (sandi di Keychain iPhone).
- `widget/kosakata.js`: kata acak dari daftar v2 (30 kata/hari). Parameter: `N4`, `N5 1-10`, dst.
- Widget membaca `aset/v2/ringkas.json`; buat ulang dengan `node tools/bangun-ringkas.mjs` setiap data v2 berubah (ada tes yang menjaga sinkron).
- Salin ulang isi file ke Scriptable setiap widget diperbarui.

## Kursus Kana (N5)
Tab Belajar → Kana (hanya N5): 10 pelajaran berurutan. Hiragana 3 hari, dakuten & handakuten, gabungan kecil (きゃ, っ), katakana 3 hari, dakuten & handakuten katakana, dan katakana lanjutan (ファ, ティ, ー, ッ). Tiap pelajaran = kartu huruf (Ingat/Lupa) + kuis 12 soal (lulus ≥70%); pelajaran berikutnya terbuka setelah yang sebelumnya lulus. Progres disimpan lokal dan disinkron ke akun (kunci `kana:N` di `progres_v2`). Data dibangun dengan `node tools/bangun-kana.mjs` → `aset/v2/kana-n5.json`.
Latihan tulis kana: tombol ✎ di tiap pelajaran Kana (hiragana/katakana dasar dan dakuten). Urutan goresan bernomor, jiplak panduan, lalu tulis sendiri tanpa panduan; dinilai dari kemiripan dengan garis panduan dan jumlah goresan (`app/js/tulis.mjs`). Pelajaran gabungan kecil dan katakana lanjutan belum punya data goresan.
