// Dua jenis soal mendengar JLPT: situasi dan ucapan (発話表現, j = 'h') dan inti pembicaraan (概要理解, j = 'g').
// Pilihannya hanya terdengar (`sembunyi`): layar menampilkan angka, teksnya baru muncul sesudah menjawab. Murni.
const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Satu entri aset/v2/choukai-jenis.json -> soal. Pilihan benar di data selalu yang pertama; urutan putar mengikuti hasil acak. */
export function soalJenis(e, acak = Math.random) {
  const inti = e.j === 'g', urut = kocok(e.p.map((_, i) => i), acak), pilihan = urut.map((i) => e.p[i].t), f = (x) => `${e.id}-${x}.mp3`;
  const tanya = inti ? e.tanya : `${e.t}何と言いますか。`, isi = inti ? [{ p: 'Q', t: e.awal }, ...e.baris.map((b) => ({ p: 'A', s: e.s, t: b.t }))] : [];
  return {
    tipe: 'dengar', sembunyi: true, label: inti ? 'Tangkap intinya' : 'Situasi dan ucapan',
    tanya: inti ? 'Dengarkan sampai akhir' : 'Pilih ucapan yang tepat',
    suaraId: e.id, suara: [...isi, { p: 'Q', t: tanya }, ...pilihan.map((t, n) => ({ p: 'A', s: e.s, t: `${n + 1}番。${t}` }))],
    berkas: [...(inti ? [f('awal'), ...e.baris.map((_, i) => f(i + 1))] : []), f('tanya'), ...urut.flatMap((i, n) => [`no-${n + 1}.mp3`, f(`p${i + 1}`)])],
    pilihan, benar: urut.indexOf(0), kunci: '',
    naskah: inti ? [...e.baris.map((b, i) => ({ p: i ? '' : 'Isi', ...b })), { p: 'Soal', t: e.tanya, a: '' }] : [{ p: 'Situasi', t: e.t, a: e.a }, ...urut.map((i, n) => ({ p: `Pilihan ${n + 1}`, ...e.p[i] }))],
    contoh: inti ? [...e.baris.map((b) => b.t), e.tanya].join('\n') : e.t, contohArti: '',
  };
}

/** Sampai `jumlah` soal dari hari yang sudah lewat, untuk simulasi ujian. `kunci(hari)` memberi kunci jadwal ulang. */
export function jenisUjian(jenis, hariBuka, jumlah, kunci, acak = Math.random) {
  const hari = Object.keys(jenis || {}).map(Number).filter((h) => h < hariBuka);
  return kocok(hari, acak).slice(0, Math.max(0, jumlah)).map((h) => ({ ...soalJenis(jenis[h], acak), kunci: kunci(h) }));
}
