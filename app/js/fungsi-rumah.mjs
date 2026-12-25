// Kegunaan perabot: satu kegiatan pendek berbahasa Jepang, hasilnya dipakai di shift berikutnya. Tiap perabot sekali per shift. Murni.
const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }, satu = (a, acak) => a[Math.floor(acak() * a.length)];
/* Ramalan cuaca: [ucapan pembaca berita, arti, barang yang cocok, arti barang] */
export const CUACA = {
  hujan: ['今日[きょう]は 雨[あめ]が 降[ふ]るでしょう。', 'Hari ini akan turun hujan.', '傘[かさ]', 'payung'],
  cerah: ['今日[きょう]は 晴[は]れて、暑[あつ]く なるでしょう。', 'Hari ini akan cerah dan panas.', '帽子[ぼうし]', 'topi'],
  dingin: ['今日[きょう]は とても 寒[さむ]く なるでしょう。', 'Hari ini akan sangat dingin.', 'コート', 'mantel'],
};
export const JAM = [[7, 0, '七時[しちじ]です。'], [4, 0, '四時[よじ]です。'], [9, 0, '九時[くじ]です。'], [12, 0, '十二時[じゅうにじ]です。'], [7, 30, '七時半[しちじはん]です。'], [8, 10, '八時[はちじ] 十分[じゅっぷん]です。'], [6, 15, '六時[ろくじ] 十五分[じゅうごふん]です。'], [10, 20, '十時[じゅうじ] 二十分[にじゅっぷん]です。']];
export const HARI = [['日曜日[にちようび]', 'Minggu'], ['月曜日[げつようび]', 'Senin'], ['火曜日[かようび]', 'Selasa'], ['水曜日[すいようび]', 'Rabu'], ['木曜日[もくようび]', 'Kamis'], ['金曜日[きんようび]', 'Jumat'], ['土曜日[どようび]', 'Sabtu']];
export const SEMANGAT = 'がんばってね！';
/* jenis: pilih = satu soal; kata = tebak arti dari pelajaran; bunpou = soal bunpou; cuaca, jam, hari = soal khusus; elus, lagu, lampu = langsung */
export const FUNGSI = {
  'rm-tv': { jenis: 'cuaca', ajak: 'Lihat ramalan cuaca', efek: { koin: 20 }, hasil: 'Barang bawaanmu pas sama cuacanya. +20 koin.' },
  'rm-kulkas': { jenis: 'pilih', ajak: 'Sarapan', tanya: 'Mau makan. Bilang apa dulu?', jawab: ['いただきます。', 'Selamat makan (sebelum makan).'], salah: [['ごちそうさまでした。', 'Terima kasih atas makanannya (sesudah makan).'], ['おやすみなさい。', 'Selamat tidur.']], efek: { sabar: 8 }, hasil: 'Kenyang! Tamu dan atasan mau menunggu 8 detik lebih lama.' },
  'rm-ranjang': { jenis: 'pilih', ajak: 'Tidur sebentar', tanya: 'Mau tidur. Bilang apa?', jawab: ['おやすみなさい。', 'Selamat tidur.'], salah: [['おはようございます。', 'Selamat pagi.'], ['ただいま。', 'Aku pulang.']], efek: { nyawa: 1 }, hasil: 'Segar! Nyawamu di shift berikutnya jadi 4.' },
  'rm-kotatsu': { jenis: 'pilih', ajak: 'Hangatkan badan', tanya: 'Kakimu masuk kotatsu. Rasanya gimana?', jawab: ['暖[あたた]かいです。', 'Hangat.'], salah: [['寒[さむ]いです。', 'Dingin.'], ['重[おも]いです。', 'Berat.']], efek: { sabar: 4 }, hasil: 'Santai dulu. Tamu dan atasan mau menunggu 4 detik lebih lama.' },
  'rm-jam': { jenis: 'jam', ajak: 'Lihat jam', efek: { awal: 3 }, hasil: 'Berangkat 3 menit lebih awal.' },
  'rm-kalender': { jenis: 'hari', ajak: 'Cek hari', efek: { koin: 10 }, hasil: '+10 koin.' },
  'rm-rak': { jenis: 'kata', ajak: 'Baca buku', jumlah: 3, efek: { koin: 15 }, hasil: 'Tiga kata kelar. +15 koin.' },
  'rm-belajar': { jenis: 'bunpou', ajak: 'Belajar bunpou', efek: { koin: 20 }, hasil: '+20 koin.' },
  'rm-game': { jenis: 'kata', ajak: 'Main tebak kata', jumlah: 6, efek: { koin: 25 }, hasil: 'Rekor baru! +25 koin.' },
  'rm-ollie': { jenis: 'elus', ajak: 'Elus Ollie', efek: { bantu: 1 }, hasil: 'Ollie senang. Satu petunjuk gratis di shift berikutnya.' },
  'rm-tanaman': { jenis: 'pilih', ajak: 'Siram tanaman', tanya: 'Mau nyiram tanaman. Yang mana?', jawab: ['木[き]に 水[みず]を やります。', 'Menyiram pohon.'], salah: [['木[き]を 切[き]ります。', 'Menebang pohon.'], ['水[みず]を 飲[の]みます。', 'Minum air.']], efek: { koin: 5 }, hasil: 'Daunnya segar. +5 koin.' },
  'rm-bonsai': { jenis: 'pilih', ajak: 'Rawat bonsai', tanya: 'Ada daun yang kepanjangan. Mau diapain?', jawab: ['葉[は]を 切[き]ります。', 'Memotong daun.'], salah: [['葉[は]を 食[た]べます。', 'Memakan daun.'], ['葉[は]を 書[か]きます。', 'Menulis daun.']], efek: { koin: 10 }, hasil: 'Rapi. +10 koin.' },
  'rm-akuarium': { jenis: 'pilih', ajak: 'Kasih makan ikan', tanya: 'Ikannya lapar. Mau ngapain?', jawab: ['魚[さかな]に えさを やります。', 'Memberi makan ikan.'], salah: [['魚[さかな]を 食[た]べます。', 'Makan ikan.'], ['魚[さかな]を 買[か]います。', 'Membeli ikan.']], efek: { koin: 10 }, hasil: 'Ikannya kenyang. +10 koin.' },
  'rm-cuci': { jenis: 'pilih', ajak: 'Cuci seragam', tanya: 'Seragamnya kotor. Mau ngapain?', jawab: ['服[ふく]を 洗[あら]います。', 'Mencuci baju.'], salah: [['服[ふく]を 着[き]ます。', 'Memakai baju.'], ['服[ふく]を 買[か]います。', 'Membeli baju.']], efek: { koin: 10 }, hasil: 'Seragammu wangi. +10 koin.' },
  'rm-piano': { jenis: 'lagu', ajak: 'Main piano' }, 'rm-gitar': { jenis: 'lagu', ajak: 'Main gitar' }, 'rm-lampu': { jenis: 'lampu', ajak: 'Nyalakan atau matikan' },
};
export const SIAP_AWAL = { dipakai: [], sabar: 0, nyawa: 0, awal: 0, bantu: 0, cuaca: null };
/** Bekal untuk shift berikutnya; data rusak = kosong. Koin tidak disimpan di sini karena langsung masuk dompet. */
export function rapikanSiap(s) { const o = s && typeof s === 'object' ? s : {}, batas = { sabar: 12, nyawa: 1, awal: 3, bantu: 1 }, h = { ...SIAP_AWAL, dipakai: (Array.isArray(o.dipakai) ? o.dipakai : []).filter((x) => FUNGSI[x]), cuaca: CUACA[o.cuaca] ? o.cuaca : null }; for (const k in batas) h[k] = Math.min(batas[k], Math.max(0, Math.floor(Number(o[k]) || 0))); return h; }
/** Sekali per shift, termasuk bila salah jawab, supaya koinnya tidak bisa diulang-ulang. */
export function pakaiPerabot(siap, id, benar) { const f = FUNGSI[id]; if (!f || !f.efek || siap.dipakai.includes(id)) return { siap, koin: 0 }; const s = { ...siap, dipakai: [...siap.dipakai, id] }; if (!benar) return { siap: s, koin: 0 }; for (const k of ['sabar', 'nyawa', 'awal', 'bantu']) s[k] += f.efek[k] || 0; return { siap: rapikanSiap(s), koin: f.efek.koin || 0 }; }

const opsi = (benar, salah, acak) => kocok([[...benar, true], ...salah.map((x) => [...x, false])], acak).map(([jp, arti, ya]) => ({ jp, arti, benar: ya }));
/** Soal untuk jenis pilih, cuaca, jam, hari: { ucap?: { v, jp, arti }, tanya, opsi: [{ jp, arti, benar }], jam?: [j, m], cuaca? } */
export function soalPerabot(id, { acak = Math.random, hari = new Date().getDay() } = {}) {
  const f = FUNGSI[id];
  if (f.jenis === 'pilih') return { tanya: f.tanya, opsi: opsi(f.jawab, f.salah, acak) };
  if (f.jenis === 'cuaca') { const k = satu(Object.keys(CUACA), acak), [jp, arti, b, bi] = CUACA[k]; return { cuaca: k, ucap: { v: 'w', jp, arti }, tanya: 'Dengar ramalannya. Bawa apa?', opsi: opsi([b, bi], Object.keys(CUACA).filter((x) => x !== k).map((x) => CUACA[x].slice(2)), acak) }; }
  if (f.jenis === 'jam') { const [j, m, jp] = satu(JAM, acak), t = (a, b) => `Jam ${a}.${String(b).padStart(2, '0')}`; return { jam: [j, m], tanya: 'Jam berapa itu?', opsi: opsi([jp, t(j, m)], kocok(JAM.filter((x) => x[2] !== jp), acak).slice(0, 2).map(([a, b, c]) => [c, t(a, b)]), acak) }; }
  if (f.jenis === 'hari') { const x = (i) => [`今日[きょう]は ${HARI[i][0]}です。`, `Hari ini ${HARI[i][1]}.`]; return { tanya: `Hari ini ${HARI[hari][1]}. Bahasa Jepangnya?`, opsi: opsi(x(hari), kocok([0, 1, 2, 3, 4, 5, 6].filter((i) => i !== hari), acak).slice(0, 2).map(x), acak) }; }
  return null;
}
/** Ucapan untuk direkam: kalimat benar diucapkan pemain, ramalan dan semangat oleh suara w. */
export function ucapanRumah() {
  const h = [{ v: 'w', jp: SEMANGAT }, ...Object.values(CUACA).flatMap((c) => [{ v: 'w', jp: c[0] }, ...['pw', 'pl'].map((v) => ({ v, jp: c[2] + 'を 持[も]って いきます。' }))])];
  for (const v of ['pw', 'pl']) { for (const f of Object.values(FUNGSI)) if (f.jawab) h.push({ v, jp: f.jawab[0] }); for (const j of JAM) h.push({ v, jp: j[2] }); for (const x of HARI) h.push({ v, jp: `今日[きょう]は ${x[0]}です。` }); } return h;
}
