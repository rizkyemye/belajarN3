// Pustaka murni untuk mencetak ulang kosakata: acak deterministik dan pembagi hari.

/** Pembangkit acak mulberry32: seed tetap -> urutan tetap, hasil di [0,1). */
export function buatAcak(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates; mengembalikan array baru, input tidak berubah. */
export function kocok(arr, acak) {
  const h = [...arr];
  for (let i = h.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [h[i], h[j]] = [h[j], h[i]];
  }
  return h;
}

/**
 * Bagi kartu kotoba ke hari 1..n, tepat `perHari` per hari.
 * Onomatope (kategori === 'onomatope') dibagi merata: kuota hari i =
 * floor((i+1)*N/hari) - floor(i*N/hari). Sisa slot diisi kata biasa yang sudah dikocok.
 */
export function bagiHari(kotoba, { perHari, seed }) {
  if (kotoba.length % perHari !== 0) {
    throw new Error(`jumlah kata ${kotoba.length} bukan kelipatan ${perHari}`);
  }
  const acak = buatAcak(seed);
  const ono = kocok(kotoba.filter((k) => k.kategori === 'onomatope'), acak);
  const biasa = kocok(kotoba.filter((k) => k.kategori !== 'onomatope'), acak);
  const hari = kotoba.length / perHari;
  const hasil = [];
  let io = 0, ib = 0;
  for (let i = 0; i < hari; i++) {
    const kuota = Math.floor(((i + 1) * ono.length) / hari) - Math.floor((i * ono.length) / hari);
    const isi = [...ono.slice(io, io + kuota), ...biasa.slice(ib, ib + perHari - kuota)];
    io += kuota;
    ib += perHari - kuota;
    for (const k of kocok(isi, acak)) hasil.push({ ...k, day: i + 1 });
  }
  return hasil;
}

const barisContoh = (back) => {
  const judul = '【Contoh Kalimat】';
  const i = back.indexOf(judul);
  if (i < 0) return null;
  return back.slice(i + judul.length).split('\n').map((s) => s.trim()).find((s) => s) || '';
};
const polosFuri = (f) => f.replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '');

/** Periksa kartu; mengembalikan daftar pesan masalah (kosong = valid). */
export function periksa(kartu, { perHari }) {
  const masalah = [];
  const kotoba = kartu.filter((k) => k.jenis === 'kotoba');
  const kunci = new Map();
  const jmlHari = new Map();
  for (const k of kotoba) {
    for (const f of ['front', 'back', 'day', 'furi', 'jenis']) {
      if (k[f] === undefined || k[f] === null || k[f] === '') masalah.push(`kolom ${f} kosong: ${k.front ?? '(tanpa front)'}`);
    }
    const id = idKata(k);
    if (kunci.has(id)) masalah.push(`kembar: ${k.kata_kanji || k.front} (${k.kata_kana || '-'})`);
    kunci.set(id, true);
    jmlHari.set(k.day, (jmlHari.get(k.day) || 0) + 1);
    const kal = k.back ? barisContoh(k.back) : null;
    if (kal !== null && k.furi && polosFuri(k.furi) !== kal) masalah.push(`furi tidak cocok dengan kalimat contoh: ${k.front}`);
  }
  if (perHari == null) return masalah;
  const hari = [...jmlHari.keys()].sort((a, b) => a - b);
  for (let h = 1; h <= (hari.at(-1) || 0); h++) {
    if (!jmlHari.has(h)) masalah.push(`hari ${h} tidak ada (hari harus berurutan dari 1)`);
  }
  for (const h of hari) {
    if (jmlHari.get(h) !== perHari) masalah.push(`hari ${h} berisi ${jmlHari.get(h)} kata, seharusnya ${perHari}`);
  }
  return masalah;
}

const idKata = (k) => `${k.kata_kanji || k.front}|${k.kata_kana || ''}`;

/** Buang kata kembar (kanji/kana bentuk lain): simpan yang harinya terkecil; bunpou tetap. */
export function buangKembar(kartu) {
  const urut = kartu
    .map((k, i) => ({ k, i }))
    .sort((a, b) => (a.k.day - b.k.day) || (a.i - b.i));
  const lihat = new Set();
  const simpan = new Set();
  for (const { k, i } of urut) {
    if (k.jenis !== 'kotoba') { simpan.add(i); continue; }
    const id = idKata(k);
    if (lihat.has(id)) continue;
    lihat.add(id);
    simpan.add(i);
  }
  return kartu.filter((_, i) => simpan.has(i));
}
