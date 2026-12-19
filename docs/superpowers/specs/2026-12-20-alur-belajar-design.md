# Tahap 2A: Alur belajar terpandu (Peta)

## Tujuan
Tombol "Lanjut hari ini" menjalankan satu hari belajar penuh di dalam `app/`: Tes kemarin, 3 sesi kosakata, bunpou, kuis harian, lalu perayaan hari beres. Progres tetap di HP (localStorage); sinkron akun/login = Tahap 2B, fase ulang = 2C. Dokkai cerita menyusul (langkah dokkai tidak muncul sampai datanya ada).

## Keputusan pemilik
- Soal (kuis harian dan Tes kemarin) bukan hanya arti. Lima jenis, diacak: **Jepang→Indonesia, Indonesia→Jepang, kanji→hiragana, arti→kanji, kanji→arti**.
- Tes kemarin mulai Hari 3: 20 soal dari kata 2 hari terakhir, lulus >=70% (14/20), ulang tanpa batas dengan soal berbeda, kata yang pernah salah lebih sering muncul.

## Keputusan pembangun (bisa dikoreksi)
- Tes kemarin jadi **gerbang**: sesi hari itu baru terbuka setelah lulus. Bunpou, kuis, dan sesi tetap bebas urutan setelahnya.
- Data kata tidak seragam (`back` kadang "kana - arti", kadang hanya arti; sebagian tanpa kana). Jenis soal yang butuh kanji/kana hanya dipakai untuk kata yang punya datanya; kata kana-saja hanya kena Jepang→Indonesia dan Indonesia→Jepang.
- Pilihan pengecoh diambil dari kata level yang sama, dengan arti/bacaan berbeda dari jawaban benar.
- Sesi kosakata: kartu satu per satu, ketuk untuk membuka arti/kana/contoh, pilih Ingat atau Lupa; kata Lupa diulang sekali di akhir sesi.
- Bunpou: tampil pola + penjelasan, pilih Paham.
- Kata salah disimpan (`app_salah_v2`) dan lebih sering muncul di Tes kemarin.
- Suara/animasi memakai modul yang ada (`suara.mjs`, `gerak.mjs`, Ollie); sakura jatuh saat hari beres.

## Bukan tujuan
Login/sinkron akun (2B), fase ulang + checklist H-7 (2C), cerita dokkai, mengubah halaman lama.
