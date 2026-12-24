// Choukai harian: 3 soal dengar per hari, semuanya memakai kosakata hari itu. Murni; suara diputar oleh layar.
//   1) percakapan  2) tanggapan cepat  (aset/v2/choukai-harian.json, satu entri per hari)  3) situasi dan ucapan (発話表現) atau inti pembicaraan (概要理解, N3); hari tanpa itu: kalimat contoh
// Bila bahan harian gagal dimuat, 1 dan 2 memakai bank umum secara bergiliran.
import { paketDialog, paketDengar } from './dengar.mjs';
import { paketCepat } from './ujian.mjs';
import { uraiKata } from './soal.mjs';
import { kunciChoukai } from './paham-ulang.mjs';
import { soalJenis } from './choukai-jenis.mjs';

const giliran = (daftar, hari) => (Array.isArray(daftar) && daftar.length ? [daftar[(hari - 1) % daftar.length]] : []);

export function paketChoukai({ hari, harian = null, dialog, cepat, kotoba = [], kolam = [] }, acak = Math.random) {
  const arti = new Map(kotoba.map((k) => [k.front, uraiKata(k).arti]));
  const kataHari = (e) => (e.kata || []).filter((k) => arti.get(k)).map((k) => `${k} = ${arti.get(k).split(';')[0]}`).join(' · ');
  const pilih = (bank, umum, paket) => {
    const khusus = harian && harian[bank] && harian[bank][hari - 1];
    return khusus ? paket([khusus], 1, acak).map((s) => ({ ...s, kataHari: kataHari(khusus), kunci: kunciChoukai(hari, bank === 'dialog' ? 'd' : 'c') })) : paket(giliran(umum, hari), 1, acak);
  };
  const j = harian && harian.jenis && harian.jenis[hari];
  return [...pilih('dialog', dialog, paketDialog), ...pilih('cepat', cepat, paketCepat), ...(j ? [{ ...soalJenis(j, acak), kataHari: kataHari(j), kunci: kunciChoukai(hari, 'k') }] : paketDengar(kotoba, 1, kolam, acak))];
}
