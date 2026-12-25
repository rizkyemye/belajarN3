// Peringkat mingguan game kerja. Server: schema-papan-kerja.sql. Hanya pemain yang memilih ikut yang tercatat.
import { PANGKAT } from './karier.mjs';

const aman = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), PUTUS = 'Belum tersambung. Coba lagi sebentar lagi.';
/** `ambilKlien()` = janji klien Supabase. Semua fungsi tidak pernah melempar. */
export function bukaPapan(ambilKlien) {
  const rpc = async (nama, isi) => { try { const { data, error } = await (await ambilKlien()).rpc(nama, isi); return error ? { galat: error.code === 'PGRST202' ? 'segera' : 'gagal' } : { data }; } catch (e) { return { galat: 'gagal' }; } };
  return {
    async lihat() { const r = await rpc('lihat_papan'); return r.galat ? r : r.data || { daftar: [], aku: null }; },
    async ikut(nama) { const r = await rpc('ikut_papan', { p_nama: nama }); return r.galat ? { ok: false, pesan: PUTUS } : r.data; },
    async keluar() { return !(await rpc('keluar_papan')).galat; },
    async catat({ bintang, gaji }, pangkat) { return bintang > 0 && (await rpc('catat_kerja', { p_bintang: bintang, p_koin: gaji, p_pangkat: pangkat })).data === true; },
  };
}
const baris = (b, aku) => `<li class="${aku ? 'aku' : ''}"><b class="no n${b.no}">${b.no}</b><span><b>${aman(b.nama)}</b><small lang="ja">${(PANGKAT[b.pangkat] || PANGKAT[0]).jp.replace(/\[[^\]]*\]/g, '')}</small></span><em>${b.bintang}★</em></li>`;
/** Isi daftar peringkat. Murni. */
export function isiPapan({ daftar, aku }) {
  if (!daftar.length) return '<p>Belum ada yang tercatat minggu ini. Jadi yang pertama, yuk!</p>';
  return `<ol>${daftar.map((b) => baris(b, b.aku)).join('')}${aku && aku.no > 20 ? baris(aku, true) : ''}</ol>`;
}
