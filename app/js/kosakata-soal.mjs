// Soal kosakata gaya JLPT: kata yang artinya mirip (言い換え, `m`) dan pemakaian kata (用法, `u`). Murni.
// `bank` = { hari: { m: {k, q, a, p:[{t, a}]}, u: {k, p:[{t, a} benar, {t, b} salah...]} } }; pilihan pertama selalu yang benar, `b` = kata yang seharusnya.
const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function soalMirip(x, acak) {
  const p = kocok(x.p, acak);
  return { tipe: 'mirip', label: 'Pilih yang artinya paling dekat', tanya: x.q, pilihan: p.map((o) => o.t), benar: p.indexOf(x.p[0]), kunci: x.k, contoh: x.q.replace(/[【】]/g, ''), contohArti: x.a, tanpaUcap: true, alasan: p.map((o) => `${o.t} = ${o.a}`).join('\n') };
}

function soalPakai(x, acak) {
  const p = kocok(x.p, acak);
  return { tipe: 'pakai', label: 'Pilih kalimat yang memakai kata ini dengan benar', tanya: x.k, pilihan: p.map((o) => o.t), benar: p.indexOf(x.p[0]), kunci: x.k, contoh: x.p[0].t, contohArti: x.p[0].a, tanpaUcap: true, alasan: 'Yang lain seharusnya:\n' + p.map((o, i) => (o.b ? `${i + 1}. ${o.b}` : '')).filter(Boolean).join('\n') };
}

/** Dua soal hari `hari` untuk kuis harian; [] bila tidak ada. */
export function soalKosakata(bank, hari, acak = Math.random) {
  const x = bank && bank[hari];
  return x ? [...(x.m ? [soalMirip(x.m, acak)] : []), ...(x.u ? [soalPakai(x.u, acak)] : [])] : [];
}

/** Untuk simulasi ujian: sampai `jumlah` soal tiap jenis dari hari yang sudah terbuka, mirip dulu lalu pakai. */
export function kosakataUjian(bank, hariBuka, jumlah, acak = Math.random) {
  const hari = Object.keys(bank || {}).map(Number).filter((h) => h <= hariBuka);
  const ambil = (j, buat) => kocok(hari.filter((h) => bank[h][j]), acak).slice(0, jumlah).map((h) => buat(bank[h][j], acak));
  return [...ambil('m', soalMirip), ...ambil('u', soalPakai)];
}
