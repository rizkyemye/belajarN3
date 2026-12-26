// Karier di game kerja: pangkat dari jumlah bintang, gaji, dan barang yang dibeli. Murni.
// Simpanan = { bintang, dapat, shift, beli: [id], pakai: { baju, topi, ollie, hias: [id] }, rumah, waktu }; rumah: lihat perabot.mjs.
import { PERABOT, cariTempat, rapikanRumah, taruh } from './perabot.mjs';
export const PANGKAT = [
  { jp: '新人[しんじん]', id: 'Anak baru', bintang: 0, baru: 'Atasan menunggu lama dan semua furigana tampil.' },
  { jp: '先輩[せんぱい]', id: 'Senior', bintang: 6, baru: 'Kedai ramen terbuka. Pesanan bisa dua barang.' },
  { jp: 'リーダー', id: 'Ketua regu', bintang: 15, baru: 'Stasiun terbuka. Teks disembunyikan, jadi pakai telinga.' },
  { jp: '副店長[ふくてんちょう]', id: 'Wakil kepala', bintang: 30, baru: 'Furigana hilang dan tugasnya lebih banyak.' },
  { jp: '店長[てんちょう]', id: 'Kepala toko', bintang: 50, baru: 'Pangkat tertinggi. Semua serba cepat.' },
];
export const pangkatDari = (bintang) => PANGKAT.reduce((n, p, i) => (bintang >= p.bintang ? i : n), 0);
/** Aturan main per pangkat: detik kesabaran, teks tersembunyi (mendengar), furigana. */
export const aturan = (pangkat) => ({ sabar: [42, 36, 34, 30, 25][pangkat], dengar: pangkat >= 2, furigana: pangkat < 3 });

export const TOKO = [
  { id: 'baju-merah', jenis: 'baju', nama: 'Celemek merah', harga: 200, warna: '#d9483b' }, { id: 'baju-biru', jenis: 'baju', nama: 'Celemek biru', harga: 200, warna: '#1c7fc4' }, { id: 'baju-ungu', jenis: 'baju', nama: 'Celemek ungu', harga: 350, warna: '#8f6fd8' }, { id: 'baju-emas', jenis: 'baju', nama: 'Celemek emas', harga: 1200, warna: '#e5b400' },
  { id: 'topi-merah', jenis: 'topi', nama: 'Topi merah', harga: 300, bentuk: 'topi', warna: '#ff4b4b' }, { id: 'topi-koki', jenis: 'topi', nama: 'Topi koki', harga: 500, bentuk: 'koki' }, { id: 'topi-kucing', jenis: 'topi', nama: 'Bando kucing', harga: 800, bentuk: 'kucing' },
  { id: 'ollie-biru', jenis: 'ollie', nama: 'Topi Ollie biru', harga: 250, warna: ['#8fd0ff', '#5fb4ee'] }, { id: 'ollie-merah', jenis: 'ollie', nama: 'Topi Ollie merah', harga: 250, warna: ['#ff8f86', '#ea6a60'] }, { id: 'ollie-emas', jenis: 'ollie', nama: 'Topi Ollie emas', harga: 1000, warna: ['#ffd84d', '#e5b400'] },
  { id: 'hias-kucing', jenis: 'hias', nama: 'Maneki-neko', harga: 400 }, { id: 'hias-tv', jenis: 'hias', nama: 'Televisi', harga: 600 }, { id: 'hias-akuarium', jenis: 'hias', nama: 'Akuarium', harga: 900 }, { id: 'hias-sakura', jenis: 'hias', nama: 'Pohon sakura mini', harga: 700 }, { id: 'hias-daruma', jenis: 'hias', nama: 'Daruma', harga: 300 },
];
const SEMUA = [...TOKO, ...PERABOT], cari = (id) => SEMUA.find((t) => t.id === id);
const angka = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
export function rapikan(g) {
  const s = g && typeof g === 'object' ? g : {}, beli = [...new Set(Array.isArray(s.beli) ? s.beli : [])].filter(cari).sort(), p = s.pakai || {}, punya = (x) => (beli.includes(x) ? x : null);
  return { bintang: angka(s.bintang), dapat: angka(s.dapat), shift: angka(s.shift), beli, pakai: { baju: punya(p.baju), topi: punya(p.topi), ollie: punya(p.ollie), hias: (Array.isArray(p.hias) ? p.hias : []).filter(punya) }, rumah: rapikanRumah(s.rumah, beli, pangkatDari(angka(s.bintang))), waktu: angka(s.waktu) };
}
export const saldo = (g) => Math.max(0, g.dapat - g.beli.reduce((n, id) => n + cari(id).harga, 0));
export const catatShift = (g, { bintang, gaji }, kini) => ({ ...g, bintang: g.bintang + bintang, dapat: g.dapat + gaji, shift: g.shift + 1, waktu: kini });
const pasangkan = (g, t) => (t.jenis === 'hias' ? { ...g.pakai, hias: [...new Set([...g.pakai.hias, t.id])] } : { ...g.pakai, [t.jenis]: t.id });
/** Beli lalu langsung dipakai. Koin kurang atau sudah punya: keadaan tidak berubah. */
export function beli(g, id, kini) {
  const t = cari(id); if (!t || !t.harga || g.beli.includes(id) || saldo(g) < t.harga) return g; const milik = [...g.beli, id].sort();
  if (PERABOT.includes(t)) { const r = g.rumah, o = t.jenis === 'perabot' && cariTempat(r.isi, id, pangkatDari(g.bintang)); return { ...g, beli: milik, waktu: kini, rumah: t.jenis === 'perabot' ? (o ? taruh(r, o, pangkatDari(g.bintang)) : r) : { ...r, [t.jenis]: id } }; }
  return { ...g, beli: milik, pakai: pasangkan(g, t), waktu: kini };
}
/** Pakai atau lepas barang yang sudah dibeli. */
export function pakai(g, id, kini) { const t = TOKO.find((x) => x.id === id); if (!t || !g.beli.includes(id)) return g; const lepas = t.jenis === 'hias' ? g.pakai.hias.includes(id) : g.pakai[t.jenis] === id; return { ...g, waktu: kini, pakai: lepas ? (t.jenis === 'hias' ? { ...g.pakai, hias: g.pakai.hias.filter((x) => x !== id) } : { ...g.pakai, [t.jenis]: null }) : pasangkan(g, t) }; }
/** Gabungan dua perangkat: angka terbesar menang, barang tidak pernah hilang, yang dipakai mengikuti perangkat terakhir. */
export function gabungGame(a, b) {
  if (!a && !b) return {}; const x = rapikan(a), y = rapikan(b); const ada = (z) => z.shift || z.dapat || z.beli.length; if (!ada(x) && !ada(y)) return {}; const baru = x.waktu >= y.waktu ? x : y;
  return rapikan({ bintang: Math.max(x.bintang, y.bintang), dapat: Math.max(x.dapat, y.dapat), shift: Math.max(x.shift, y.shift), beli: [...x.beli, ...y.beli], pakai: baru.pakai, rumah: baru.rumah, waktu: baru.waktu });
}
/** Karier satu untuk semua tingkat. */
export const kunciGame = (pengguna) => `app_game_v1:${pengguna || '-'}:semua`;
/**
 * Satukan simpanan lama (dulu kepisah per tingkat) dan hasil main tanpa akun ke satu karier. Yang lama dihapus hanya bila yang baru terbukti tersimpan.
 * Mengembalikan true bila ada yang dipindahkan.
 */
export function satukanGame({ baca, tulis, hapus, pengguna }) {
  const ambil = (k) => { try { return JSON.parse(baca(k)); } catch (e) { return null; } }, tujuan = kunciGame(pengguna), milik = (u) => ['N5', 'N4', 'N3'].map((lv) => `app_game_v1:${u}:${lv}`);
  const sumber = [...milik(pengguna || '-'), ...(pengguna ? [...milik('-'), kunciGame(null)] : [])].filter((k) => { const g = rapikan(ambil(k)); return g.shift || g.dapat || g.beli.length; }); if (!sumber.length) return false;
  const isi = JSON.stringify(sumber.reduce((g, k) => gabungGame(g, ambil(k)), ambil(tujuan))); tulis(tujuan, isi); if (baca(tujuan) !== isi) return false; sumber.forEach(hapus); return true;
}
/** Tulisan untuk dibagikan setelah shift; alamat game ditambahkan pemanggil. */
export function teksPamer({ bintang, pangkat, naik }) {
  const p = PANGKAT[pangkat], nama = `${p.jp.replace(/\[[^\]]*\]/g, '')} (${p.id.toLowerCase()})`, b = bintang ? ' ' + '⭐'.repeat(bintang) : '';
  return `${naik ? `Naik pangkat jadi ${nama} di game kerja di Jepang!${b}` : `Baru selesai satu shift kerja di Jepang${b || '.'} Pangkatku sekarang ${nama}.`} Cobain juga, gratis dan tanpa daftar:`;
}
/** Tiba di kota baru: koin dan oleh-olehnya masuk, langsung dipajang bila muat. */
export function hadiahKota(g, kota, koin, kini) { const id = 'rm-oleh-' + kota, baru = !g.beli.includes(id) && cari(id), o = baru && cariTempat(g.rumah.isi, id, pangkatDari(g.bintang)); return { ...g, dapat: g.dapat + koin, shift: g.shift, beli: baru ? [...g.beli, id].sort() : g.beli, rumah: o ? taruh(g.rumah, o, pangkatDari(g.bintang)) : g.rumah, waktu: kini }; }
