// Latihan menghasilkan bahasa: lihat artinya, ketik kalimat Jepangnya. Murni; kalimat diambil dari bank soal bunpou.

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Kalimat utuh dari bank (lengkapi diisi jawabannya, bintang disusun), sampai hari `hari`; yang jatuh tempo (`sering`) didahulukan. */
export function paketKalimat(bank, hari, jumlah, acak = Math.random, sering = []) {
  if (!bank || !(hari >= 1)) return [];
  const isi = [
    ...(bank.lengkapi || []).map((x) => ({ d: x.d, kalimat: x.k.replace('＿', x.p[0]), arti: x.t })),
    ...(bank.bintang || []).map((x) => ({ d: x.d, kalimat: x.pre + x.c.join('') + x.post, arti: x.t })),
  ], seArti = new Map();
  for (const x of isi) seArti.set(x.arti, [...(seArti.get(x.arti) || []), x.kalimat]);          // satu arti bisa punya beberapa kalimat yang sama-sama benar
  const semua = isi.filter((x) => x.d <= hari).map((x) => ({ kalimat: x.kalimat, arti: x.arti, lain: seArti.get(x.arti).filter((k) => k !== x.kalimat), kunci: 'kl:' + x.kalimat }));
  const unik = [...new Map(semua.map((x) => [x.kunci, x])).values()];   // sebagian kalimat ada di kedua jenis soal
  const ada = new Set(sering), a = kocok(unik, acak);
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

/** 'benar' (sama), 'hampir' (mirip >= 80%), atau 'salah'. `lain` = kalimat lain yang artinya sama persis, juga diterima. */
export function nilaiKalimat(jawab, kalimat, lain = []) {
  const a = normalisasi(jawab), b = normalisasi(kalimat);
  if (!a) return 'salah';
  if (a === b || lain.some((x) => normalisasi(x) === a)) return 'benar';
  return 1 - jarak(a, b) / Math.max(a.length, b.length) >= 0.8 ? 'hampir' : 'salah';
}

/** Beda huruf per huruf (LCS) antara jawaban dan contoh: kembalian {jawab, contoh}, tiap bagian {t, x} dengan x = berbeda. Murni. */
export function bedaKalimat(jawab, kalimat) {
  const a = [...String(jawab || '').trim()], b = [...String(kalimat || '')];
  const d = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  const xa = a.map(() => true), xb = b.map(() => true);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { xa[i] = xb[j] = false; i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++;
  }
  const tanda = /[\s。、．，.,!！?？「」『』・]/;   // tanda baca tidak dihitung beda
  xa.forEach((v, i) => { if (tanda.test(a[i])) xa[i] = false; }); xb.forEach((v, i) => { if (tanda.test(b[i])) xb[i] = false; });
  const gabung = (h, x) => { const r = []; h.forEach((t, i) => { const l = r[r.length - 1]; if (l && l.x === x[i]) l.t += t; else r.push({ t, x: x[i] }); }); return r; };
  return { jawab: gabung(a, xa), contoh: gabung(b, xb) };
}
