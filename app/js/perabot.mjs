// Rumah pemain di game kerja: daftar perabot dan tata letaknya. Murni; bentuk 3D ada di konbini/rumah3d.mjs.
// Rumah = { dinding, lantai, isi: [{ id, x, z, p }] }; satuan petak 0,5 m, x dari kiri, z dari dinding belakang, p = putaran 0-3.
const P = (id, jp, nama, harga, w, d, lapis = 'lantai') => ({ id: 'rm-' + id, jenis: 'perabot', jp, nama, harga, ukuran: [w, d], lapis });
export const PERABOT = [
  P('futon', '布団[ふとん]', 'Futon', 0, 3, 5), P('meja', 'ちゃぶ台[だい]', 'Meja lipat', 0, 3, 3), P('bantal', '座布団[ざぶとん]', 'Bantal duduk', 80, 2, 2), P('sampah', 'ゴミ箱[ばこ]', 'Tempat sampah', 60, 1, 1),
  P('kursi', '椅子[いす]', 'Kursi', 180, 2, 2), P('boneka', 'ぬいぐるみ', 'Boneka', 200, 2, 2), P('tanaman', '観葉植物[かんようしょくぶつ]', 'Tanaman hias', 220, 2, 2), P('lampu', 'スタンドライト', 'Lampu berdiri', 250, 1, 1), P('kipas', '扇風機[せんぷうき]', 'Kipas angin', 260, 2, 2),
  P('rak', '本棚[ほんだな]', 'Rak buku', 350, 3, 1), P('belajar', '机[つくえ]', 'Meja belajar', 400, 4, 2), P('laci', 'タンス', 'Lemari laci', 450, 3, 2), P('bonsai', '盆栽[ぼんさい]', 'Bonsai', 500, 2, 2), P('ollie', 'オリーの家[いえ]', 'Rumah Ollie', 550, 3, 2),
  P('ranjang', 'ベッド', 'Ranjang', 600, 4, 5), P('gitar', 'ギター', 'Gitar', 600, 2, 1), P('cuci', '洗濯機[せんたくき]', 'Mesin cuci', 650, 2, 2), P('kotatsu', 'こたつ', 'Kotatsu', 700, 4, 4), P('kulkas', '冷蔵庫[れいぞうこ]', 'Kulkas', 700, 2, 2), P('sofa', 'ソファ', 'Sofa', 750, 5, 2),
  P('tv', 'テレビ', 'Televisi', 800, 4, 1), P('game', 'ゲーム機[き]', 'Mesin game', 850, 2, 2), P('akuarium', '水槽[すいそう]', 'Akuarium', 900, 3, 2), P('helm', '兜[かぶと]', 'Helm samurai', 1300, 2, 2), P('piano', 'ピアノ', 'Piano', 1500, 4, 2),
  P('karpet', 'カーペット', 'Karpet', 200, 6, 5, 'alas'), P('bundar', '丸[まる]い マット', 'Karpet bundar', 300, 5, 5, 'alas'),
  P('kalender', 'カレンダー', 'Kalender', 70, 1, 0, 'dinding'), P('poster', 'ポスター', 'Poster', 90, 2, 0, 'dinding'), P('jam', '時計[とけい]', 'Jam dinding', 150, 1, 0, 'dinding'), P('lukisan', '絵[え]', 'Lukisan', 300, 3, 0, 'dinding'), P('gulung', '掛[か]け軸[じく]', 'Lukisan gulung', 450, 1, 0, 'dinding'),
  ...[['krem', '白[しろ]い 壁[かべ]', 'Dinding krem', 0, '#fff4dc'], ['biru', '青[あお]い 壁[かべ]', 'Dinding biru', 250, '#cfe9f7'], ['hijau', '緑[みどり]の 壁[かべ]', 'Dinding hijau', 250, '#dcefc6'], ['sakura', 'ピンクの 壁[かべ]', 'Dinding sakura', 400, '#ffdbe7']].map(([id, jp, nama, harga, warna]) => ({ id: 'dd-' + id, jenis: 'dinding', jp, nama, harga, warna })),
  ...[['tatami', '畳[たたみ]', 'Tatami', 0, '#dbd99a'], ['kayu', '木[き]の 床[ゆか]', 'Lantai kayu', 300, '#d9a06a'], ['ubin', 'タイル', 'Ubin', 300, '#e6ebf0']].map(([id, jp, nama, harga, warna]) => ({ id: 'lt-' + id, jenis: 'lantai', jp, nama, harga, warna })),
];
/* Oleh-oleh: tidak dijual, didapat saat tiba di kotanya (terbang.mjs). */
const OLEH = [['tokyo', '東京[とうきょう]タワー', 'Menara Tokyo mini', 1, 1], ['osaka', 'たこ焼[や]き', 'Takoyaki', 2, 2], ['nagoya', 'しゃちほこ', 'Shachihoko emas', 2, 2], ['fukuoka', 'だるま', 'Daruma', 1, 1], ['sapporo', '木彫[きぼ]りの 熊[くま]', 'Beruang kayu', 2, 2], ['naha', 'シーサー', 'Shisa', 1, 1], ['kyoto', '扇子[せんす]', 'Kipas lipat', 2, 1], ['hiroshima', '鳥居[とりい]', 'Torii Miyajima', 3, 1], ['sendai', 'こけし', 'Boneka kokeshi', 1, 1], ['kanazawa', '金[きん]の 箱[はこ]', 'Kotak emas', 1, 1], ['nagasaki', 'カステラ', 'Kue kastela', 2, 2], ['kagoshima', '桜島[さくらじま]', 'Gunung Sakurajima', 2, 2], ['yokohama', '観覧車[かんらんしゃ]', 'Bianglala', 3, 1], ['kobe', 'ポートタワー', 'Menara Pelabuhan', 1, 1], ['nara', '鹿[しか]', 'Rusa Nara', 2, 2], ['hakodate', 'イカ', 'Cumi Hakodate', 1, 1]];
for (const [kota, jp, nama, w, d] of OLEH) PERABOT.push({ ...P('oleh-' + kota, jp, nama, 0, w, d), hadiah: kota });
export const cariPerabot = (id) => PERABOT.find((p) => p.id === id);
export const GRATIS = PERABOT.filter((p) => !p.harga && !p.hadiah).map((p) => p.id);
/** Luas kamar per pangkat, dalam petak [lebar, dalam]. */
export const KAMAR = [[8, 8], [9, 8], [10, 9], [11, 10], [12, 11]];
export const ukuran = (id, p) => { const [w, d] = cariPerabot(id).ukuran; return p % 2 ? [d, w] : [w, d]; };
export const punyaPerabot = (beli, id) => GRATIS.includes(id) || beli.includes(id);

/** Muatkah `id` di petak (x, z)? Karpet boleh di bawah perabot lain; barang sejenis tidak boleh bertumpuk. */
export function muatDi(isi, { id, x, z, p }, pangkat) {
  const [W, D] = KAMAR[pangkat], b = cariPerabot(id), [w, d] = ukuran(id, p); if (x < 0 || z < 0 || x + w > W || z + d > D) return false;
  return !isi.some((o) => { if (o.id === id || cariPerabot(o.id).lapis !== b.lapis) return false; const [w2, d2] = ukuran(o.id, o.p); return x < o.x + w2 && o.x < x + w && (b.lapis === 'dinding' || (z < o.z + d2 && o.z < z + d)); });
}
/** Tempat kosong pertama, dari dinding belakang; null bila kamar penuh. */
export function cariTempat(isi, id, pangkat) {
  const [W, D] = KAMAR[pangkat], dinding = cariPerabot(id).lapis === 'dinding'; for (const p of dinding ? [0] : [0, 1]) for (let z = 0; z < (dinding ? 1 : D); z++) for (let x = 0; x < W; x++) { const o = { id, x, z, p }; if (muatDi(isi, o, pangkat)) return o; } return null;
}
export const RUMAH_AWAL = { dinding: 'dd-krem', lantai: 'lt-tatami', isi: [{ id: 'rm-futon', x: 0, z: 0, p: 0 }, { id: 'rm-meja', x: 4, z: 3, p: 0 }] };
/** Simpanan apa pun jadi rumah yang sah: hanya barang milik sendiri, di dalam kamar, tidak bertumpuk. */
export function rapikanRumah(r, beli, pangkat) {
  const s = r && typeof r === 'object' && Array.isArray(r.isi) ? r : RUMAH_AWAL, isi = [], pilih = (id, jenis, bawaan) => (cariPerabot(id)?.jenis === jenis && punyaPerabot(beli, id) ? id : bawaan);
  for (const o of s.isi) { const b = o && cariPerabot(o.id); if (!b || b.jenis !== 'perabot' || !punyaPerabot(beli, o.id) || isi.some((y) => y.id === o.id) || ![o.x, o.z, o.p].every(Number.isInteger) || o.p < 0 || o.p > 3) continue; const n = { id: o.id, x: o.x, z: o.z, p: o.p }; if (muatDi(isi, n, pangkat)) isi.push(n); }
  return { dinding: pilih(s.dinding, 'dinding', 'dd-krem'), lantai: pilih(s.lantai, 'lantai', 'lt-tatami'), isi };
}
/** Taruh atau pindahkan ke petak tertentu; tidak muat = tidak berubah. */
export const taruh = (rumah, o, pangkat) => (muatDi(rumah.isi, o, pangkat) ? { ...rumah, isi: [...rumah.isi.filter((x) => x.id !== o.id), o] } : rumah);
export const simpanPerabot = (rumah, id) => ({ ...rumah, isi: rumah.isi.filter((x) => x.id !== id) });
/** Putar 90 derajat; bila mentok, digeser ke petak terdekat yang muat. */
export function putarPerabot(rumah, id, pangkat) {
  const o = rumah.isi.find((x) => x.id === id); if (!o || cariPerabot(id).lapis === 'dinding') return rumah; const [W, D] = KAMAR[pangkat], p = (o.p + 1) % 4; let baik = null, jarak = Infinity;
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) { const j = Math.abs(x - o.x) + Math.abs(z - o.z), n = { id, x, z, p }; if (j < jarak && muatDi(rumah.isi, n, pangkat)) { baik = n; jarak = j; } } return baik ? taruh(rumah, baik, pangkat) : rumah;
}
/** Nama perabot untuk direkam. */
export const ucapanPerabot = () => PERABOT.map((p) => ({ v: 'w', jp: p.jp + '。' }));
