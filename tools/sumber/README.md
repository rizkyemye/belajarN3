# Berkas sumber kata tambahan

Tiap berkas `tools/sumber/<nama>.json` adalah array kartu tanpa `day`. Dibaca oleh `tools/cetak-ulang.mjs`.

Kolom: `front`, `back`, `furi`, `jenis` (selalu `"kotoba"`), `kata_kana`, `kata_kanji` (kosong bila kata kana saja), `sumber` (selalu `"Disusun sendiri"`), dan untuk onomatope `kategori: "onomatope"`.

`back` = `"<kana> - <arti Indonesia>\n\n【Contoh Kalimat】\n<kalimat Jepang>\n(<terjemahan Indonesia>)"`.
`furi` = kalimat Jepang yang sama dengan `<ruby>kanji<rt>kana</rt></ruby>`; tes memeriksa bahwa teks `furi` tanpa `<rt>` sama persis dengan kalimat di `back`.

Contoh satu entri:

```json
{"front":"ふわふわ","back":"ふわふわ - empuk dan ringan\n\n【Contoh Kalimat】\nこのパンはふわふわです。\n(Roti ini empuk dan ringan.)","furi":"このパンはふわふわです。","jenis":"kotoba","kata_kana":"ふわふわ","kata_kanji":"","sumber":"Disusun sendiri","kategori":"onomatope"}
```

Aturan: kalimat sederhana sesuai level; kanji hanya yang wajar untuk level itu; onomatope tidak boleh sama dengan onomatope level lain; kata tidak boleh sudah ada di data level itu (kanji maupun kana).

| Berkas | Isi | Jumlah |
|---|---|---|
| `onomatope-n5.json` | onomatope dasar sehari-hari | 100 |
| `onomatope-n4.json` | onomatope umum, di luar 30 yang sudah ada di data N4 | 70 |
| `tambahan-n5.json` | kata dasar yang belum ada | 27 |
| `tambahan-n4.json` | kata sehari-hari yang belum ada | 28 |
| `tambahan-n3.json` | kata yang belum ada | 4 |
