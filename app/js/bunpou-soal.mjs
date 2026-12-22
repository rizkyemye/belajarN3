// Latihan bunpou gaya JLPT: lengkapi kalimat (＿) dan soal bintang (★ = slot ketiga dari empat potongan). Murni.
// `bank` = { lengkapi: [{d, k, p:[benar, salah, salah, salah], t}], bintang: [{d, pre, c:[4 potongan berurutan benar], post, t}] }.
// `d` = hari soal itu terbuka (pola tata bahasanya sudah dipelajari).

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const terbuka = (daftar, hari) => (daftar || []).filter((x) => x.d <= hari);

export const jumlahTersedia = (bank, hari) => (bank ? { lengkapi: terbuka(bank.lengkapi, hari).length, bintang: terbuka(bank.bintang, hari).length } : { lengkapi: 0, bintang: 0 });

function soalLengkapi(x, acak) {
  const pilihan = kocok(x.p, acak);
  return { tipe: 'lengkapi', label: 'Lengkapi kalimat', tanya: `${x.k}（${x.t}）`, pilihan, benar: pilihan.indexOf(x.p[0]), kunci: '', contoh: x.k.replace('＿', x.p[0]), contohArti: x.t };
}

function soalBintang(x, acak) {
  const pilihan = kocok(x.c, acak);
  return { tipe: 'bintang', label: 'Soal bintang ★: pilih yang masuk ke ★', tanya: `${x.pre}＿ ＿ ★ ＿${x.post}（${x.t}）`, pilihan, benar: pilihan.indexOf(x.c[2]), kunci: '', contoh: x.pre + x.c.join('') + x.post, contohArti: x.t };
}

/** Paket latihan: `lengkapi` soal lengkapi kalimat, lalu `bintang` soal bintang, dari soal yang sudah terbuka sampai `hari`. */
export function paketBunpou(bank, hari, { lengkapi = 5, bintang = 5 } = {}, acak = Math.random) {
  if (!bank || !(hari >= 1)) return [];
  return [
    ...kocok(terbuka(bank.lengkapi, hari), acak).slice(0, lengkapi).map((x) => soalLengkapi(x, acak)),
    ...kocok(terbuka(bank.bintang, hari), acak).slice(0, bintang).map((x) => soalBintang(x, acak)),
  ];
}
