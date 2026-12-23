// Latihan bunpou gaya JLPT: lengkapi kalimat (＿) dan soal bintang (★ = slot ketiga dari empat potongan). Murni.
// `bank` = { lengkapi: [{d, k, p:[benar, salah, salah, salah], t}], bintang: [{d, pre, c:[4 potongan berurutan benar], post, t}] }.
// `d` = hari soal itu terbuka (pola tata bahasanya sudah dipelajari).

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const terbuka = (daftar, hari) => (daftar || []).filter((x) => x.d <= hari);
/** Acak, tetapi yang kuncinya ada di `sering` (jatuh tempo) di depan. */
const utamakan = (daftar, kunciDari, sering, acak) => {
  const ada = new Set(sering || []), a = kocok(daftar, acak);
  return [...a.filter((x) => ada.has(kunciDari(x))), ...a.filter((x) => !ada.has(kunciDari(x)))];
};
const kunciLengkapi = (x) => `bp:${x.k}`;
const kunciBintang = (x) => `bp:${x.pre}${x.c.join('')}${x.post}`;

export const jumlahTersedia = (bank, hari) => (bank ? { lengkapi: terbuka(bank.lengkapi, hari).length, bintang: terbuka(bank.bintang, hari).length } : { lengkapi: 0, bintang: 0 });

function soalLengkapi(x, acak) {
  const pilihan = kocok(x.p, acak);
  return { tipe: 'lengkapi', label: 'Lengkapi kalimat', tanya: x.k, pilihan, benar: pilihan.indexOf(x.p[0]), kunci: kunciLengkapi(x), d: x.d, contoh: x.k.replace('＿', x.p[0]), contohArti: x.t };
}

function soalBintang(x, acak) {
  const pilihan = kocok(x.c, acak);
  return { tipe: 'bintang', label: 'Soal bintang ★: pilih yang masuk ke ★', tanya: `${x.pre}＿ ＿ ★ ＿${x.post}`, pilihan, benar: pilihan.indexOf(x.c[2]), urutan: x.c, kunci: kunciBintang(x), d: x.d, contoh: x.pre + x.c.join('') + x.post, contohArti: x.t };
}

/** Paket latihan: `lengkapi` soal lengkapi kalimat, lalu `bintang` soal bintang, dari soal yang sudah terbuka sampai `hari`. */
export function paketBunpou(bank, hari, { lengkapi = 5, bintang = 5 } = {}, acak = Math.random, sering = []) {
  if (!bank || !(hari >= 1)) return [];
  return [
    ...utamakan(terbuka(bank.lengkapi, hari), kunciLengkapi, sering, acak).slice(0, lengkapi).map((x) => soalLengkapi(x, acak)),
    ...utamakan(terbuka(bank.bintang, hari), kunciBintang, sering, acak).slice(0, bintang).map((x) => soalBintang(x, acak)),
  ];
}

/** Penjelasan jawaban: pola hari `s.d` yang muncul di kalimat benar (atau semua pola hari itu), dengan arti dan rumusnya. `polaHari` = [{front, back}]. */
export function jelaskanBunpou(s, polaHari, rumus) {
  if (!polaHari || !polaHari.length) return '';
  const batang = (f) => String(f).replace(/[〜～]/g, '').split(/[／/・]/).map((x) => x.trim()).filter(Boolean);
  const cocok = polaHari.filter((p) => batang(p.front).some((b) => String(s.contoh || '').includes(b)));
  return (cocok.length ? cocok : polaHari).map((p) => {
    const r = rumus ? rumus(p.front) : '';
    return `Pola: ${p.front} — ${String(p.back).split('\n\n')[0]}${r ? `\nRumus: ${r}` : ''}`;
  }).join('\n');
}

/** Kenapa pilihan ke-`pilih` salah. Lengkapi: fungsi, rumus, dan contoh pengecohnya (`kamus['salah>benar']` menang atas `kamus.salah`). Bintang: urutan benar dan slot potongan itu. '' bila benar, kosong, atau tak ada datanya. */
export function jelaskanSalah(s, pilih, kamus) {
  if (pilih === null || pilih === undefined || pilih === s.benar) return '';
  const p = s.pilihan[pilih], benar = s.pilihan[s.benar];
  if (s.tipe === 'bintang' && s.urutan) {
    const i = s.urutan.indexOf(p);
    const tetangga = i > 0 ? `sesudah 「${s.urutan[i - 1]}」` : `sebelum 「${s.urutan[1]}」`;
    return `Urutan benar: ${s.urutan.map((x, n) => (n === 2 ? '★' : '') + x).join(' → ')}\n「${p}」 masuk ke slot ${i + 1}, ${tetangga}, jadi bukan di ★.`;
  }
  const e = s.tipe === 'lengkapi' && kamus && (kamus[`${p}>${benar}`] || kamus[p]);
  return e ? `Kenapa bukan 「${p}」? 「${p}」 ${e.f}.\nRumus 「${p}」: ${e.r}\nContoh: ${e.c} (${e.a})` : '';
}
