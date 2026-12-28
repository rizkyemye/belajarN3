# 🇯🇵 BelajarN3 — Belajar JLPT N5, N4, N3 satu hari satu langkah

Peta belajar harian untuk JLPT, ditemani maskot Ollie (シマエナガ). Web statis (GitHub Pages), tanpa framework dan tanpa build step.

**Pakai:** [rizkyemye.github.io/belajarN3](https://rizkyemye.github.io/belajarN3/) · **Aplikasi:** [/app/](https://rizkyemye.github.io/belajarN3/app/)

---

## ✨ Fitur

| Area | Isi |
|---|---|
| 🗺️ **Peta** | Jalur harian sampai hari ujian (Juli/Desember), runtun hari beruntun, fase ulang dan checklist H-7 |
| 📚 **Alur harian** | Tes kemarin (gerbang), 3 sesi kosakata (30 kata/hari: pagi, siang, malam), bunpou + rumus, dokkai, kuis harian, ulang cerdas |
| ❓ **Soal** | 5 jenis kosakata (Jepang↔Indonesia, kanji→hiragana, arti→kanji, kanji→arti), soal bacaan berbahasa Jepang, soal isian tata bahasa |
| 🎓 **Belajar** | Kanji per hari (goresan beranimasi, bacaan, contoh kata), latihan tulis kanji dan kana, Kursus Kana N5 (10 pelajaran), Bicara lewat mic |
| 🎧 **Mendengar** | Percakapan, kalimat contoh, kosakata, dan bacaan dengan rekaman suara AI (ElevenLabs); suara bawaan peramban hanya cadangan |
| 📝 **Simulasi ujian** | Kosakata, tata bahasa, bacaan, mendengar; batas waktu per bagian; lulus bila total ≥ 60% dan tiap bagian ≥ 19/60; ada pembahasan |
| 🏅 **Pencapaian** | XP, level (250 XP/level), 12 lencana di tab Profil |
| ⏰ **Pengingat** | Unduh acara Kalender (.ics) berulang harian dengan alarm, sampai tanggal ujian |
| ☁️ **Akun** | Login username + sandi (Supabase); progres disinkron antar perangkat, lokal tetap jadi sumber utama |
| 📱 **Widget iPhone** | Scriptable: lima gaya (peta, kartu kosakata, tiket, pohon sakura, kartu cap) dan layar kunci |

Tiga tingkat (N5, N4, N3) dipilih saat daftar atau di Profil. Kursus Kana hanya untuk N5. Kata kerja (konjugasi) tidak termasuk.

---

## 🛠️ Teknologi

- **Vanilla JavaScript (ES modules)**, tes memakai `node --test`, E2E memakai Playwright
- **Supabase**: login, tabel `progres_v2`, RLS
- **GitHub Pages**: hosting; **GitHub Actions** menjalankan unit test dan validasi dokkai tiap PR
- **Web Speech API**: suara Jepang dan pengenalan suara (bergantung peramban)
- **GoatCounter** (tanpa cookie): penghitung kunjungan, diatur di `aset/analitik.js`
- Data belajar berupa JSON statis di `aset/v2/`

---

## 📁 Struktur

```
index.html             landing page (PWA terpasang langsung ke app/)
app/                   aplikasi: index.html, css/app.css, js/*.mjs (+ *.test.mjs), uji-peta.mjs (E2E)
tes/                   tes level publik tanpa akun (tautan untuk promosi)
fitur/login.html       halaman masuk/daftar · fitur/kredit.html cara pakai, sumber data, privasi
aset/v2/               data v2: data-n3/n4/n5, rumus, dokkai-n3/n4/n5, kana-n5, dengar-dialog, ringkas
aset/                  n3-auth.js (login + sinkron), supabase-config.js, bicara*.mjs, kanji*.json, kana-svg.json, analitik.js, ikon & logo
tools/                 pembangun data (dokkai, kana, ringkas) + tes data; tools/sumber/ sumber dokkai
widget/                belajarn3.js, kosakata.js (Scriptable)
docs/                  cadangan.md (mencadangkan data pengguna), desain, rencana, review-konten.md (lembar untuk dicek penutur Jepang)
schema-*.sql           skema Supabase
sw.js, manifest.webmanifest   service worker (jaringan dulu) dan PWA
```

---

## ⚙️ Menjalankan sendiri

```bash
git clone https://github.com/rizkyemye/belajarN3.git
cd belajarN3
python3 -m http.server 8080     # buka http://localhost:8080
```

Halaman harus dibuka dari server (bukan `file://`) karena data dibaca lewat `fetch()`.

Supaya login dan sinkron jalan, siapkan Supabase:

1. Buat project di [supabase.com](https://supabase.com), ambil **URL** dan **publishable key**
2. Isi `aset/supabase-config.js`:
   ```js
   window.N3_SUPABASE = { url: "https://<project-kamu>.supabase.co", anonKey: "sb_publishable_..." };
   ```
3. Jalankan `schema-reset.sql`, `schema-progres-v2.sql`, `schema-laporan-soal.sql`, dan `schema-hapus-akun.sql` di **SQL Editor**
4. Authentication → Providers: nyalakan *Email*, matikan *Confirm email*, nyalakan *Allow signups*

> Hanya *publishable key* yang ada di repo; proteksi data lewat Row Level Security. Kunci `service_role` tidak pernah ditaruh di sini.

### Tes

```bash
node --test 'app/js/*.test.mjs' 'tools/*.test.mjs' aset/bicara.test.mjs aset/bicara-mic.test.mjs   # unit
node app/uji-bagi.mjs 6                                                                                  # E2E layar (Playwright), 6 bagian sekaligus
```

Keduanya juga jalan otomatis di GitHub Actions untuk tiap PR dan tiap perubahan di `main` (tab **Actions**).

### Data

- `node tools/bangun-dokkai.mjs n3|n4|n5` memvalidasi dan membangun `aset/v2/dokkai-*.json` dari `tools/sumber/dokkai/`
- `python3 tools/bangun-furigana.py` membangun `aset/v2/furigana-*.json` (jalankan setiap teks dokkai/choukai berubah; koreksi bacaan di `tools/sumber/furigana-koreksi.txt`)
- "Terbang ke Jepang": waktu belajar jadi waktu tempuh. Aturan `app/js/terbang.mjs`, layar `app/js/layar-terbang.mjs`, bola dunia `app/js/bola-dunia.mjs` dengan `aset/dunia.json` (Natural Earth, domain publik, dibuat `tools/buat-peta-dunia.mjs`). Lokasi hanya dipakai di perangkat untuk mencari bandara terdekat.
- Game kerja sambilan ada di `konbini/` (three.js, tanpa berkas model: bentuk prosedural di `konbini/bentuk.mjs`, bahan dan tekstur PBR di `konbini/pbr.mjs`, pantulan lantai di `konbini/cermin.mjs`, kubah langit di `konbini/langit.mjs`, barang di `konbini/barang.mjs`, perabot rumah di `konbini/perabot3d.mjs`, gedung di `konbini/kota3d.mjs`), dibuka dari Latihan atau setelah tugas harian. Aturan: `app/js/konbini.mjs`; tempat kerja dan kalimat: `app/js/tempat-kerja.mjs`, obrolan dan tugas tambahan per tingkat: `app/js/obrolan.mjs`; pangkat dan toko: `app/js/karier.mjs`; kata dari pelajaran: `app/js/bahan-kerja.mjs`. Rumah: `app/js/perabot.mjs`, kegunaan perabot `app/js/fungsi-rumah.mjs`, perjalanan `app/js/perjalanan.mjs` dan lari `app/js/lari.mjs`. Kalimat baru perlu direkam: `node tools/buat-suara.mjs --hanya gm- ...`. Peringkat mingguan: `app/js/papan.mjs`, tabel dan fungsinya di `schema-papan-kerja.sql`
- Bunpou N3 Hari 36 sampai 80 (2 pola per hari) ditulis di `tools/sumber/bunpou-n3.txt`; cara memasangnya ada di baris pertama `tools/pasang-bunpou-n3.mjs`
- Soal bunpou harian hanya dari pola hari itu (minimal 5 lengkapi + 5 bintang per hari). Tambahannya di `tools/sumber/bunpou-tambahan.txt`, lalu `node tools/pasang-bunpou.mjs`
- Arti dan bacaan kosakata yang salah dibetulkan di `tools/sumber/arti-ulang.tsv`, dipasang dengan `node tools/pasang-contoh.mjs`
- Contoh kalimat yang salah kata ditulis ulang di `tools/sumber/contoh-ulang.tsv`, lalu `node tools/pasang-contoh.mjs`
- Kesalahan bacaan/arti kosakata dibetulkan di `tools/sumber/koreksi-kotoba.json`, lalu `node tools/cetak-ulang.mjs`
- `node tools/bangun-kana.mjs` membangun `aset/v2/kana-n5.json`
- `node tools/bangun-ringkas.mjs` membangun `aset/v2/ringkas.json` dan `widget-kata-*.json` untuk widget (ada tes yang menjaga sinkron)

---

## 📱 Widget iPhone (Scriptable)

- `widget/belajarn3.js`: bawaannya tiket kereta menuju hari ujian; gaya lain: peta, kartu kosakata, pohon sakura, kartu cap, atau campur (berganti tiap jam). **Parameter**: level dan/atau gaya, misalnya `N4 pohon`; kosong = N3, tiket. Ada juga untuk layar kunci. Login lewat menu "Atur akun" (sandi di Keychain), pembaruan lewat menu "Perbarui skrip".
- `widget/kosakata.js`: kata acak dari daftar v2. Parameter: `N4`, `N5 1-10`, dst.
- Uji di komputer: `node --test tools/widget.test.mjs` memakai Scriptable tiruan (`tools/scriptable-tiruan.mjs`), dan `node tools/uji-widget.mjs <folder>` membuat gambar pratinjau semua gaya.

---

## ⚠️ Catatan kualitas

Cerita dokkai, rumus, contoh katakana, soal isian, dan dialog mendengar ditulis dengan bantuan AI dan **belum dicek penutur asli**. Lembar review ada di `docs/review-konten.md`. Latihan tulis dinilai dari kemiripan bentuk dan jumlah goresan, bukan pengenalan urutan goresan sungguhan. Kana gabungan, っ, ー, dan katakana lanjutan belum punya data goresan.

---

## 📄 Sumber data & lisensi

Rincian sumber dan lisensi (termasuk KanjiVG, CC BY-SA 3.0) ada di halaman [Cara pakai & kredit](https://rizkyemye.github.io/belajarN3/fitur/kredit.html).

## ☕ Dukung

Kalau bermanfaat, traktir lewat [Sociabuzz](https://sociabuzz.com/ruang_kiki26).
