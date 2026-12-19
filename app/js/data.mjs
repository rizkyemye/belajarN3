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
  let rumus = {};                                  // rumus bunpou; opsional, gagal muat tidak menghentikan app
  try {
    const r = await ambil(awal + 'rumus.json');
    const j = r.ok ? await r.json() : null;
    if (j && typeof j === 'object' && !Array.isArray(j)) rumus = j;
  } catch (e) { /* tanpa rumus */ }
  let dokkai = new Map();                          // bacaan per hari; opsional
  try {
    const r = await ambil(awal + 'dokkai-' + level.toLowerCase() + '.json');
    const j = r.ok ? await r.json() : null;
    if (Array.isArray(j)) dokkai = new Map(j.filter((e) => e && Number.isInteger(e.hari)).map((e) => [e.hari, e]));
  } catch (e) { /* tanpa dokkai */ }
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
    dokkai: (n) => dokkai.get(n) || null,
    rumus: (front) => rumus[front] || '',
    semua,                       // seluruh kosakata level, bahan pengecoh soal
    hari: (n) => { const d = perHari.get(n) || { kotoba: [], bunpou: [], adaDokkai: false }; return { ...d, adaDokkai: dokkai.has(n) }; },
  };
}
