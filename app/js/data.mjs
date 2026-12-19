// Pemuat data hari v2 (aset/v2/data-n{3,4,5}.json), dikelompokkan per hari.

const BERKAS = { N3: 'data-n3.json', N4: 'data-n4.json', N5: 'data-n5.json' };

export async function muatLevel(level, ambil, awal = '../aset/v2/') {
  let kartu;
  try {
    const res = await ambil(awal + BERKAS[level]);
    if (!res.ok) throw new Error('status buruk');
    kartu = await res.json();
  } catch (e) {
    throw new Error('Gagal memuat data ' + level);
  }
  const perHari = new Map();
  const semua = [];
  let jumlahHari = 0;
  for (const k of kartu) {
    if (!perHari.has(k.day)) perHari.set(k.day, { kotoba: [], bunpou: [], adaDokkai: false });
    perHari.get(k.day)[k.jenis === 'bunpou' ? 'bunpou' : 'kotoba'].push(k);
    if (k.jenis !== 'bunpou') semua.push(k);
    if (k.jenis === 'kotoba') jumlahHari = Math.max(jumlahHari, k.day);
  }
  return {
    jumlahHari,
    semua,                       // seluruh kosakata level, bahan pengecoh soal
    hari: (n) => perHari.get(n) || { kotoba: [], bunpou: [], adaDokkai: false },
  };
}
