// Latihan menghasilkan bahasa: lihat artinya, ketik kalimat Jepangnya. Murni; kalimat diambil dari bank soal bunpou.

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Kalimat utuh dari bank (lengkapi diisi jawabannya, bintang disusun), sampai hari `hari`; yang jatuh tempo (`sering`) didahulukan. */
export function paketKalimat(bank, hari, jumlah, acak = Math.random, sering = []) {
  if (!bank || !(hari >= 1)) return [];
  const semua = [
    ...(bank.lengkapi || []).filter((x) => x.d <= hari).map((x) => ({ kalimat: x.k.replace('＿', x.p[0]), arti: x.t })),
    ...(bank.bintang || []).filter((x) => x.d <= hari).map((x) => ({ kalimat: x.pre + x.c.join('') + x.post, arti: x.t })),
  ].map((x) => ({ ...x, kunci: 'kl:' + x.kalimat }));
  const ada = new Set(sering), a = kocok(semua, acak);
  return [...a.filter((x) => ada.has(x.kunci)), ...a.filter((x) => !ada.has(x.kunci))].slice(0, jumlah);
}

/** Bandingkan tanpa spasi, tanda baca, dan perbedaan lebar huruf. */
export const normalisasi = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s。、．，.,!！?？「」『』・]/g, '');

const jarak = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};

/** 'benar' (sama), 'hampir' (mirip >= 80%), atau 'salah'. */
export function nilaiKalimat(jawab, kalimat) {
  const a = normalisasi(jawab), b = normalisasi(kalimat);
  if (!a) return 'salah';
  if (a === b) return 'benar';
  return 1 - jarak(a, b) / Math.max(a.length, b.length) >= 0.8 ? 'hampir' : 'salah';
}
