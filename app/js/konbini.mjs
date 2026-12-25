// Aturan main "Ollie jaga konbini": menyusun satu shift, memeriksa jawaban, menghitung hasil. Murni, tanpa layar.
// Teks Jepang memakai tanda 漢字[かんじ]; `ruby()` mengubahnya jadi furigana dan `polos()` jadi teks untuk suara.

export const RAK = {
  kulkas: { jp: '冷蔵庫[れいぞうこ]', id: 'kulkas' }, roti: { jp: 'パンの棚[たな]', id: 'rak roti' }, bekal: { jp: 'お弁当[べんとう]の棚[たな]', id: 'rak bekal' },
  camilan: { jp: 'お菓子[かし]の棚[たな]', id: 'rak camilan' }, gudang: { jp: '倉庫[そうこ]', id: 'gudang' }, kasir: { jp: 'レジ', id: 'kasir' },
};
export const BARANG = {
  susu: { jp: '牛乳[ぎゅうにゅう]', kana: 'ぎゅうにゅう', id: 'susu', rak: 'kulkas', harga: 200 }, teh: { jp: 'お茶[ちゃ]', kana: 'おちゃ', id: 'teh', rak: 'kulkas', harga: 150 },
  air: { jp: '水[みず]', kana: 'みず', id: 'air', rak: 'kulkas', harga: 100 }, jus: { jp: 'ジュース', kana: 'ジュース', id: 'jus', rak: 'kulkas', harga: 180 },
  roti: { jp: 'パン', kana: 'パン', id: 'roti', rak: 'roti', harga: 150 }, sandwich: { jp: 'サンドイッチ', kana: 'サンドイッチ', id: 'sandwich', rak: 'roti', harga: 300 },
  bekal: { jp: 'お弁当[べんとう]', kana: 'おべんとう', id: 'bekal', rak: 'bekal', harga: 500 }, onigiri: { jp: 'おにぎり', kana: 'おにぎり', id: 'nasi kepal', rak: 'bekal', harga: 130 },
  camilan: { jp: 'お菓子[かし]', kana: 'おかし', id: 'camilan', rak: 'camilan', harga: 120 }, kue: { jp: 'ケーキ', kana: 'ケーキ', id: 'kue', rak: 'camilan', harga: 400 },
};
const TANDA = /([\u3400-\u9fff々]+)\[([^\]]+)\]/g;
export const ruby = (t) => t.replace(TANDA, '<ruby>$1<rt>$2</rt></ruby>');
export const polos = (t) => t.replace(TANDA, '$1');
export const bacaan = (t) => t.replace(TANDA, '$2');

const kocok = (a, acak) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(acak() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ambil = (a, n, acak) => kocok(a, acak).slice(0, n);
const TIGA = { 1: 'ひゃく', 2: 'にひゃく', 3: 'さんびゃく', 4: 'よんひゃく', 5: 'ごひゃく', 6: 'ろっぴゃく', 7: 'ななひゃく', 8: 'はっぴゃく', 9: 'きゅうひゃく' };
const PULUH = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
/** Bacaan harga 100-990 yen, kelipatan sepuluh. */
export const bacaHarga = (n) => TIGA[Math.floor(n / 100)] + PULUH[Math.floor(n / 10) % 10] + 'えん';

const SALAM = [
  { p: 'いらっしゃいませ。', id: 'Selamat datang.', s: ['おやすみなさい。', 'いただきます。'] },
];
const TUTUP = { tanya: 'ありがとう。', id: 'Terima kasih.', p: 'ありがとうございました。', pid: 'Terima kasih banyak.', s: ['はじめまして。', 'いってきます。'] };

/** Satu shift: daftar tugas berurutan. `siapa` = 'bos' atau 'tamu'. Jenis: pilih, ambil, tata, tunjuk, tumpuk. */
export function susunShift(acak = Math.random) {
  const id = kocok(Object.keys(BARANG), acak), [a, b, c, d] = id, rakLain = Object.keys(RAK).filter((r) => r !== 'gudang' && r !== 'kasir');
  const isiRak = (x) => { const teman = Object.keys(BARANG).filter((y) => BARANG[y].rak === BARANG[x].rak); return kocok([...teman, ...ambil(Object.keys(BARANG).filter((y) => !teman.includes(y)), 4 - teman.length, acak)], acak); };
  const harga = BARANG[d].harga, salahHarga = ambil([harga + 100, harga + 50 > 990 ? harga - 50 : harga + 50, harga > 200 ? harga - 100 : harga + 200], 2, acak);
  const pilih = (siapa, jp, arti, benar, artiBenar, salah, kata) => ({ jenis: 'pilih', siapa, jp, arti, opsi: kocok([benar, ...salah], acak), benar, artiBenar, kata });
  const kata = (...k) => k;
  const s = SALAM[0];
  return [
    pilih('tamu', 'すみません。', 'Permisi.', s.p, s.id, s.s, kata([s.p.replace('。', ''), 'selamat datang'])),
    { jenis: 'ambil', siapa: 'bos', dari: BARANG[a].rak, barang: a, ke: 'kasir', isi: isiRak(a), jp: `${RAK[BARANG[a].rak].jp}から ${BARANG[a].jp}を 取[と]って ください。`, arti: `Tolong ambil ${BARANG[a].id} dari ${RAK[BARANG[a].rak].id}, lalu bawa ke kasir.`, kata: kata([RAK[BARANG[a].rak].jp, RAK[BARANG[a].rak].id], [BARANG[a].jp, BARANG[a].id], ['取[と]る', 'mengambil']) },
    { jenis: 'tunjuk', siapa: 'tamu', rak: BARANG[b].rak, jp: `すみません、${BARANG[b].jp}は どこですか。`, arti: `Permisi, ${BARANG[b].id} di mana?`, pilihan: rakLain, kata: kata([BARANG[b].jp, BARANG[b].id], ['どこ', 'di mana']) },
    { jenis: 'ambil', siapa: 'bos', dari: 'gudang', barang: c, ke: BARANG[c].rak, isi: kocok([c, ...ambil(Object.keys(BARANG).filter((x) => x !== c), 3, acak)], acak), jp: `倉庫[そうこ]から ${BARANG[c].jp}を 持[も]って きて、${RAK[BARANG[c].rak].jp}に 並[なら]べて ください。`, arti: `Tolong ambil ${BARANG[c].id} dari gudang, lalu susun di ${RAK[BARANG[c].rak].id}.`, kata: kata(['倉庫[そうこ]', 'gudang'], ['並[なら]べる', 'menyusun'], [BARANG[c].jp, BARANG[c].id]) },
    { jenis: 'tumpuk', siapa: 'bos', urutan: ambil(Object.keys(BARANG), 4, acak), jp: '荷物[にもつ]が 来[き]ました。箱[はこ]を 積[つ]んで ください。', arti: 'Barang kiriman sudah datang. Tolong tumpuk kotaknya.', kata: kata(['荷物[にもつ]', 'barang kiriman'], ['箱[はこ]', 'kotak'], ['積[つ]む', 'menumpuk']) },
    { jenis: 'ambil', siapa: 'tamu', dari: BARANG[d].rak, barang: d, ke: 'kasir', isi: isiRak(d), jp: `${BARANG[d].jp}を ください。`, arti: `Minta ${BARANG[d].id}, ya.`, kata: kata([BARANG[d].jp, BARANG[d].id], ['ください', 'minta; tolong beri']) },
    { ...pilih('tamu', 'いくらですか。', 'Berapa harganya?', bacaHarga(harga) + 'です。', `${harga} yen.`, salahHarga.map((h) => bacaHarga(h) + 'です。'), kata(['いくら', 'berapa (harga)'], [bacaHarga(harga), `${harga} yen`])), harga, barang: d },
    pilih('tamu', TUTUP.tanya, TUTUP.id, TUTUP.p, TUTUP.pid, TUTUP.s, kata([TUTUP.p.replace('。', ''), 'terima kasih banyak'])),
  ];
}

export const NYAWA = 3;
/** Bintang 0-3 dan gaji dari hasil satu shift. */
export function hitungHasil({ tugas, salah, bantuan, nyawa }) {
  const lulus = nyawa > 0, bintang = !lulus ? 0 : salah === 0 && bantuan <= 1 ? 3 : salah <= 2 ? 2 : 1;
  return { lulus, bintang, gaji: lulus ? tugas * 10 + bintang * 20 : tugas * 5 };
}
/** Tumpuk: kotak mendarat bila pusatnya tidak bergeser lebih dari 60% lebar kotak di bawahnya. */
export const mendarat = (x, dasar, lebar) => Math.abs(x - dasar) <= lebar * 0.6;
