// "Terbang ke Jepang": waktu belajar menjadi waktu tempuh. Penerbangan pertama dari bandara terdekat, sesudahnya keliling Jepang. Murni; layarnya di layar-terbang.mjs.
// Keadaan = { asal: kode bandara, di: id kota | null, rute: { dari, ke, moda, menit, detik } | null, cap: [{ id, tgl }], total: detik, hari: { tgl, detik }, manual: { mulai: ms, lama: detik } | null, waktu }.
const B = (kode, nama, lat, lon, jp = null) => ({ kode, nama, lat, lon, jp });
export const BANDARA = [
  B('CGK', 'Jakarta', -6.13, 106.66), B('BDO', 'Bandung', -6.9, 107.58), B('SRG', 'Semarang', -6.97, 110.37), B('YIA', 'Yogyakarta', -7.9, 110.06), B('SOC', 'Solo', -7.52, 110.75), B('SUB', 'Surabaya', -7.38, 112.79), B('MLG', 'Malang', -7.93, 112.71),
  B('BTJ', 'Banda Aceh', 5.52, 95.42), B('KNO', 'Medan', 3.64, 98.89), B('PDG', 'Padang', -0.79, 100.28), B('PKU', 'Pekanbaru', 0.46, 101.44), B('BTH', 'Batam', 1.12, 104.12), B('DJB', 'Jambi', -1.64, 103.64), B('PLM', 'Palembang', -2.9, 104.7), B('BKS', 'Bengkulu', -3.86, 102.34), B('TKG', 'Bandar Lampung', -5.24, 105.18), B('PGK', 'Pangkalpinang', -2.16, 106.14),
  B('DPS', 'Denpasar', -8.75, 115.17), B('LOP', 'Lombok', -8.76, 116.28), B('LBJ', 'Labuan Bajo', -8.49, 119.89), B('KOE', 'Kupang', -10.17, 123.67),
  B('PNK', 'Pontianak', -0.15, 109.4), B('PKY', 'Palangka Raya', -2.23, 113.94), B('BDJ', 'Banjarmasin', -3.44, 114.76), B('BPN', 'Balikpapan', -1.27, 116.89), B('TRK', 'Tarakan', 3.33, 117.57),
  B('UPG', 'Makassar', -5.06, 119.55), B('PLW', 'Palu', -0.92, 119.91), B('KDI', 'Kendari', -4.08, 122.42), B('GTO', 'Gorontalo', 0.64, 122.85), B('MDC', 'Manado', 1.55, 124.93),
  B('AMQ', 'Ambon', -3.71, 128.09), B('TTE', 'Ternate', 0.83, 127.38), B('SOQ', 'Sorong', -0.89, 131.29), B('TIM', 'Timika', -4.53, 136.89), B('DJJ', 'Jayapura', -2.58, 140.52), B('MKQ', 'Merauke', -8.52, 140.42),
  B('KUL', 'Kuala Lumpur', 2.75, 101.71), B('SIN', 'Singapura', 1.36, 103.99), B('BKK', 'Bangkok', 13.69, 100.75), B('HKG', 'Hong Kong', 22.31, 113.91), B('TPE', 'Taipei', 25.08, 121.23), B('ICN', 'Seoul', 37.46, 126.44),
  B('HND', 'Tokyo', 35.55, 139.78, 'tokyo'), B('KIX', 'Osaka', 34.43, 135.24, 'osaka'), B('NGO', 'Nagoya', 34.86, 136.81, 'nagoya'), B('FUK', 'Fukuoka', 33.59, 130.45, 'fukuoka'), B('CTS', 'Sapporo', 42.78, 141.69, 'sapporo'),
];
const K = (id, jp, nama, lat, lon, kode = null) => ({ id, jp, nama, lat, lon, kode });
export const KOTA = [
  K('tokyo', '東京[とうきょう]', 'Tokyo', 35.68, 139.76, 'HND'), K('osaka', '大阪[おおさか]', 'Osaka', 34.69, 135.5, 'KIX'), K('nagoya', '名古屋[なごや]', 'Nagoya', 35.18, 136.91, 'NGO'), K('fukuoka', '福岡[ふくおか]', 'Fukuoka', 33.59, 130.4, 'FUK'), K('sapporo', '札幌[さっぽろ]', 'Sapporo', 43.06, 141.35, 'CTS'), K('naha', '那覇[なは]', 'Naha', 26.21, 127.68, 'OKA'),
  K('kyoto', '京都[きょうと]', 'Kyoto', 35.01, 135.77), K('hiroshima', '広島[ひろしま]', 'Hiroshima', 34.39, 132.46), K('sendai', '仙台[せんだい]', 'Sendai', 38.27, 140.87), K('kanazawa', '金沢[かなざわ]', 'Kanazawa', 36.56, 136.65), K('nagasaki', '長崎[ながさき]', 'Nagasaki', 32.75, 129.88), K('kagoshima', '鹿児島[かごしま]', 'Kagoshima', 31.6, 130.56), K('yokohama', '横浜[よこはま]', 'Yokohama', 35.44, 139.64), K('kobe', '神戸[こうべ]', 'Kobe', 34.69, 135.2), K('nara', '奈良[なら]', 'Nara', 34.69, 135.8), K('hakodate', '函館[はこだて]', 'Hakodate', 41.77, 140.73),
];
export const cariKota = (id) => KOTA.find((k) => k.id === id), cariBandara = (kode) => BANDARA.find((b) => b.kode === kode);
/** Tempat berangkat atau tujuan dari id rute: 'CGK' atau 'kyoto'. */
export const tempatRute = (id) => cariBandara(id) || cariKota(id);

const RAD = Math.PI / 180;
export function jarakKm(a, b) { const s = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); }
export const bandaraTerdekat = (lat, lon) => BANDARA.reduce((m, b) => (jarakKm(b, { lat, lon }) < jarakKm(m, { lat, lon }) ? b : m));
/** Titik di jalur lengkung besar, t = 0..1. */
export function titikJalur(a, b, t) {
  const v = ({ lat, lon }) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)], p = v(a), q = v(b), d = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])); if (d < 1e-6) return { lat: a.lat, lon: a.lon };
  const m = Math.sin((1 - t) * d) / Math.sin(d), n = Math.sin(t * d) / Math.sin(d), r = p.map((x, i) => x * m + q[i] * n); return { lat: Math.asin(r[2]) / RAD, lon: Math.atan2(r[1], r[0]) / RAD };
}
/** Moda dan lama tempuh kira-kira. Naha dan Sapporo terpisah laut atau terlalu jauh untuk kereta, kecuali Sapporo - Hakodate. */
export function hitungRute(dari, ke) {
  const a = tempatRute(dari), b = tempatRute(ke), km = jarakKm(a, b), jauh = (x) => ['naha', 'sapporo'].includes(x), kereta = !!cariKota(dari) && !!cariKota(ke) && km < 950 && !((jauh(dari) || jauh(ke)) && ![dari, ke].includes('hakodate'));
  const menit = Math.max(25, Math.round((kereta ? 12 + km * 1.2 / 230 * 60 : 35 + km / 860 * 60) / 5) * 5); return { dari, ke, moda: kereta ? 'kereta' : 'pesawat', menit, asli: menit, detik: 0 };
}
/** Tujuan yang mungkin: penerbangan pertama ke kota berbandara, sesudahnya kota yang belum punya cap (semua, bila sudah lengkap). */
export function pilihanTujuan(s) {
  const di = s.di || (s.asal && cariBandara(s.asal).jp), belum = KOTA.filter((k) => k.id !== di && !s.cap.some((c) => c.id === k.id)); if (!di) return KOTA.filter((k) => k.kode); return belum.length ? belum : KOTA.filter((k) => k.id !== di);
}
export const TERBANG_AWAL = { asal: null, di: null, rute: null, cap: [], total: 0, hari: { tgl: '', detik: 0 }, manual: null, waktu: 0 };
const angka = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
export function rapikanTerbang(o) {
  const s = o && typeof o === 'object' && !Array.isArray(o) ? o : {}, r = s.rute, cap = []; for (const c of Array.isArray(s.cap) ? s.cap : []) if (c && cariKota(c.id) && !cap.some((x) => x.id === c.id)) cap.push({ id: c.id, tgl: String(c.tgl || '').slice(0, 10) });
  return { asal: cariBandara(s.asal) ? s.asal : null, di: cariKota(s.di) ? s.di : null, rute: r && tempatRute(r.dari) && cariKota(r.ke) && angka(r.menit) ? { dari: r.dari, ke: r.ke, moda: r.moda === 'kereta' ? 'kereta' : 'pesawat', menit: angka(r.menit), asli: Math.max(angka(r.asli), angka(r.menit)), detik: Math.min(angka(r.detik), angka(r.menit) * 60) } : null, cap, total: angka(s.total), hari: { tgl: String((s.hari || {}).tgl || '').slice(0, 10), detik: angka((s.hari || {}).detik) }, manual: s.manual && angka(s.manual.mulai) && angka(s.manual.lama) ? { mulai: angka(s.manual.mulai), lama: angka(s.manual.lama) } : null, waktu: angka(s.waktu) };
}
export const berangkat = (s, ke, kini) => ({ ...s, rute: hitungRute(s.di || cariBandara(s.asal).jp || s.asal, ke), waktu: kini });
/** Tambah waktu belajar; tanpa rute tidak dihitung. */
export function tambahWaktu(s, detik, { tgl, kini }) { if (!s.rute || !(detik > 0)) return s; const pakai = Math.min(Math.floor(detik), s.rute.menit * 60 - s.rute.detik); if (pakai <= 0) return s; return { ...s, rute: { ...s.rute, detik: s.rute.detik + pakai }, total: s.total + pakai, hari: { tgl, detik: (s.hari.tgl === tgl ? s.hari.detik : 0) + pakai }, waktu: kini }; }
/** Pemain boleh memendekkan perjalanan: paling sedikit 15 menit dan tidak kurang dari yang sudah ditempuh, paling banyak lama aslinya. */
export const MENIT_MIN = 15;
export function aturMenit(s, menit, kini) { if (!s.rute || s.manual) return s; const m = Math.min(s.rute.asli, Math.max(MENIT_MIN, Math.ceil(s.rute.detik / 60), Math.round(menit))); return m === s.rute.menit ? s : { ...s, rute: { ...s.rute, menit: m }, waktu: kini }; }
export const sisaDetik = (s) => (s.rute ? s.rute.menit * 60 - s.rute.detik : 0);
export const sudahTiba = (s) => !!s.rute && sisaDetik(s) <= 0;
export function mendarat(s, { tgl, kini }) { if (!sudahTiba(s)) return s; const id = s.rute.ke; return { ...s, di: id, rute: null, manual: null, cap: s.cap.some((c) => c.id === id) ? s.cap : [...s.cap, { id, tgl }], waktu: kini }; }
/** Timer manual dihitung dari jam, jadi tetap jalan walau layar mati. */
export const mulaiManual = (s, menit, kini) => ({ ...s, manual: { mulai: kini, lama: Math.min(menit * 60, Math.max(1, sisaDetik(s))) }, waktu: kini });
export const sisaManual = (s, kini) => (s.manual ? Math.max(0, s.manual.lama - (kini - s.manual.mulai) / 1000) : 0);
/** Satu sesi jam paling lama 2 jam, supaya layar yang terlupakan tidak menerbangkan sendiri. */
export const SESI_MAKS = 120;
/** Sisa perjalanan saat ini, termasuk sesi jam yang sedang jalan. */
export const sisaJalan = (s, kini) => Math.max(0, sisaDetik(s) - (s.manual ? s.manual.lama - sisaManual(s, kini) : 0));
export const teksJam = (d) => { const s = Math.ceil(d), j = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${j ? j + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
export function selesaiManual(s, { tgl, kini }) { if (!s.manual) return s; const d = Math.max(0, Math.min(s.manual.lama, (kini - s.manual.mulai) / 1000)); return tambahWaktu({ ...s, manual: null, waktu: kini }, d, { tgl, kini }); }
/** Dua perangkat: yang waktu terbangnya paling banyak menang; cap tidak pernah hilang. */
export function gabungTerbang(a, b) { const x = rapikanTerbang(a), y = rapikanTerbang(b); if (!x.asal && !y.asal) return {}; const m = x.total > y.total || (x.total === y.total && x.waktu >= y.waktu) ? x : y, l = m === x ? y : x; const cap = [...m.cap]; for (const c of l.cap) if (!cap.some((z) => z.id === c.id)) cap.push(c); return { ...m, cap: cap.sort((p, q) => (p.tgl + p.id < q.tgl + q.id ? -1 : 1)) }; }

/** Detik belajar aktif: hanya saat pelajaran terbuka, layar menyala, dan ada sentuhan dalam 2 menit terakhir. */
export const DIAM_MAKS = 120;
export function buatPelacak() { let akhir = -Infinity, lalu = null; return { sentuh(kini) { akhir = kini; }, detak(kini, aktif) { const d = lalu === null ? 0 : (kini - lalu) / 1000; lalu = kini; return aktif && kini - akhir <= DIAM_MAKS * 1000 && d > 0 && d < 5 ? d : 0; } }; }

const W = (nama, lat, lon) => ({ nama, lat, lon });
const WILAYAH = [W('Sumatra', 0, 101.5), W('Laut Jawa', -5, 110), W('Kalimantan', 0, 114), W('Sulawesi', -1.8, 121), W('Maluku', -1.5, 128), W('Papua', -4, 138), W('Nusa Tenggara', -9, 119), W('Laut Natuna', 4, 109), W('Semenanjung Malaysia', 4.5, 102), W('Laut Cina Selatan', 12, 113.5), W('Laut Sulawesi', 3.7, 122), W('Mindanao, Filipina', 7.6, 125), W('Luzon, Filipina', 16, 121), W('Laut Filipina', 18, 129), W('Kepulauan Palau', 7.5, 134.5), W('Samudra Pasifik', 26, 137), W('Taiwan', 23.7, 121), W('Kepulauan Okinawa', 26.6, 128), W('Laut Cina Timur', 29.5, 126), W('Kyushu', 32.5, 131), W('Shikoku', 33.6, 133.5), W('Honshu', 36, 138.5), W('Hokkaido', 43, 142.5), W('Laut Jepang', 39.5, 135)];
export const posisi = (s) => { const a = tempatRute(s.rute.dari), b = tempatRute(s.rute.ke), t = s.rute.detik / (s.rute.menit * 60); return { ...titikJalur(a, b, t), t }; };
/** Keterangan tempat kira-kira: "di sekitar Kalimantan". */
export function dekatMana(s) { if (!s.rute) return ''; const a = tempatRute(s.rute.dari), b = tempatRute(s.rute.ke); if (s.rute.moda === 'kereta') return `di antara ${a.nama} dan ${b.nama}`; const p = posisi(s); if (p.t < 0.03) return `baru lepas landas dari ${a.nama}`; if (p.t > 0.97) return `sebentar lagi mendarat di ${b.nama}`; return 'di sekitar ' + WILAYAH.reduce((m, w) => (jarakKm(w, p) < jarakKm(m, p) ? w : m)).nama; }
export const teksLama = (detik) => { const m = Math.ceil(detik / 60), j = Math.floor(m / 60); return j ? `${j} jam${m % 60 ? ` ${m % 60} menit` : ''}` : `${m} menit`; };
const KOIN_TIBA = { pesawat: 100, kereta: 60 };
/** Koin sebanding dengan lama belajarnya; perjalanan yang dipendekkan dapat lebih sedikit. */
export const koinTiba = (r) => Math.max(10, Math.round(KOIN_TIBA[r.moda] * r.menit / r.asli / 5) * 5);

/* ---------- ucapan ---------- */
export const UMUM = { naik: ['ご搭乗[とうじょう] ありがとうございます。', 'Terima kasih sudah naik.'], sabuk: ['シートベルトを お締[し]め ください。', 'Tolong pasang sabuk pengaman.'], lepas: ['まもなく 離陸[りりく]します。', 'Sebentar lagi lepas landas.'], kereta: ['ドアが 閉[し]まります。', 'Pintu akan ditutup.'], belajar: ['スマホを 置[お]いて、勉強[べんきょう]しましょう。', 'Taruh HP-nya, ayo belajar.'], selesai: ['お疲[つか]れさまでした。', 'Kerja bagus.'] };
export const ucapTiba = (k) => [`まもなく、${k.jp}に 到着[とうちゃく]します。`, `Sebentar lagi tiba di ${k.nama}.`], ucapSambut = (k) => [`${k.jp}へ ようこそ！`, `Selamat datang di ${k.nama}!`];
export const ucapanTerbang = () => [...Object.values(UMUM), ...KOTA.flatMap((k) => [ucapTiba(k), ucapSambut(k)])].map(([jp]) => ({ v: 'w', jp }));
