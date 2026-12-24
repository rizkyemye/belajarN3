// Server tiruan untuk menguji widget: progres dengan `beres` hari selesai dan `langkah` langkah di hari `hari`.
import fs from 'node:fs';
const baca = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const LANGKAH = ['tes', 'sesi1', 'sesi2', 'sesi3', 'bunpou', 'bunpou-soal', 'dokkai', 'choukai', 'kuis'];

export function jaringanTiruan({ hari = 6, beres = 5, langkah = 3, libur = 0 } = {}, kini = new Date()) {
  const m = new Date(kini.getTime() - 5 * 3600000 - (hari - 1 + libur) * 86400000), mulai = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
  const baris = [{ kunci: 'mulai', nilai: mulai }, { kunci: 'libur', nilai: libur }, { kunci: 'srs', nilai: {} }];
  for (let h = 1; h <= beres; h++) baris.push({ kunci: 'hari:' + h, nilai: LANGKAH });
  if (beres < hari && langkah) baris.push({ kunci: 'hari:' + hari, nilai: LANGKAH.slice(0, langkah) });
  return (url) => {
    if (url.includes('/auth/v1/token')) return { access_token: 't', user: { id: 'u' } };
    if (url.includes('/rest/v1/progres_v2')) return baris;
    const f = /belajarN3\/(.+)$/.exec(url);
    if (!f) throw new Error('alamat tidak dikenal: ' + url);
    return f[1].endsWith('.json') ? JSON.parse(baca(f[1])) : f[1].endsWith('.js') ? baca(f[1]) : true;
  };
}
