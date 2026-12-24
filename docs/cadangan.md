# Cadangan data pengguna

Progres semua pengguna disimpan di Supabase. Skrip ini menyalinnya ke satu berkas di komputermu.

**Kapan:** seminggu sekali, dan setiap kali mau menjalankan SQL di Supabase.

## Yang perlu dijaga

- **Secret key** (`sb_secret_...`) bisa membaca dan mengubah semua data. Jangan dikirim di chat, jangan ditulis di berkas, jangan di-commit. Kalau terlanjur terlihat orang atau ikut di screenshot, langsung buat yang baru di Supabase dan hapus yang lama; situsnya tidak memakai key ini.
- **Berkas cadangan** berisi data pengguna. Skrip menyimpannya di folder `CadanganBelajarN3` di folder pengguna Windows, di luar repo. Jangan dibagikan.

## Menyimpan cadangan (PowerShell)

1. Buka Supabase, proyek BelajarN3, **Project Settings → API Keys**, lalu salin **secret key**.
2. Jalankan:

```powershell
cd "E:\github saya\belajarN3"
git switch main
git pull
node tools/cadangan.mjs simpan
```

3. Skrip meminta secret key. Tempel (klik kanan), lalu Enter. **Layarnya memang tidak menampilkan apa pun**, supaya key tidak ikut terfoto.

Bila berhasil, muncul `Tersimpan: ...` dan jumlah baris tiap tabel. Pastikan `profiles` dan `progres_v2` tidak nol.

Melihat cadangan terakhir (tidak butuh kunci): `node tools/cadangan.mjs lihat`

## Mengembalikan data

Semua perintah di bawah hanya **simulasi** sampai ditambah `--tulis`. Baca dulu hasil simulasinya. Ganti `BERKAS` dengan lokasi berkas cadangan, dalam tanda kutip.

| Kejadian | Perintah |
|---|---|
| Sebagian data hilang | `node tools/cadangan.mjs pulihkan "BERKAS"` |
| Progres satu orang hilang | `node tools/cadangan.mjs pulihkan "BERKAS" --user nama` |
| Akunnya terhapus | Minta orangnya daftar lagi, lalu `node tools/cadangan.mjs pulihkan "BERKAS" --dari namaLama --ke namaBaru` |
| Datanya ada tapi rusak | Tambahkan `--timpa`. Progres sesudah cadangan dibuat akan hilang |

Tanpa `--timpa`, baris yang masih ada di server tidak pernah disentuh.

## Yang tidak tercakup

- **Akun dan sandi.** Supabase tidak memberikan sandi lewat jalur ini. Kalau akun terhapus, orangnya harus daftar lagi, lalu progresnya dipindahkan.
- Laporan soal dan tabel lama ikut dicadangkan, tetapi tidak dikembalikan otomatis.
- Orang yang menghapus akunnya sendiri memang minta datanya dihapus. Jangan dikembalikan tanpa diminta, dan hapus cadangan lama secara berkala.

## Laporan: orang berhenti di mana

`node tools/laporan.mjs` mencetak jumlah akun yang membuka aplikasi, mulai belajar, serta beres 1, 3, dan 7 hari, dan di langkah apa mereka berhenti. Hanya membaca, tanpa nama. Tambahkan `--dari 2026-12-24` untuk akun yang dibuat sejak tanggal itu.
