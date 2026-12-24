// Rekap mingguan: { '<tanggal Senin>': { a: [tanggal belajar], b: [hari materi yang beres], p: [tanggal mode sibuk, bila ada], s: { kemampuan: {b, t} }, w: { kata: berapa kali salah } } }. Murni.
import { kelompokSoal, NAMA, gabungStat } from './statistik.mjs';

const MAKS_MINGGU = 8, MAKS_KATA = 40, TGL = /^\d{4}-\d{2}-\d{2}$/;
const teks = (d) => d.toISOString().slice(0, 10), geserTgl = (t, n) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return teks(d); };
/** Tanggal Senin dari minggu yang memuat `tgl` ('YYYY-MM-DD'). */
export const senin = (tgl) => geserTgl(tgl, -((new Date(tgl + 'T00:00:00Z').getUTCDay() + 6) % 7));

const kosong = () => ({ a: [], b: [], s: {}, w: {} });
const rapikan = (state) => Object.fromEntries(Object.keys(state).filter((k) => TGL.test(k)).sort().slice(-MAKS_MINGGU).map((k) => [k, state[k]]));
const ubah = (state, tgl, f) => { const k = senin(tgl), m = state[k] || kosong(); return rapikan({ ...state, [k]: { ...m, a: m.a.includes(tgl) ? m.a : [...m.a, tgl].sort(), ...f(m) } }); };

export const catatAktif = (state, tgl) => ubah(state, tgl, () => ({}));
export const catatSibuk = (state, tgl) => ubah(state, tgl, (m) => ({ p: [...new Set([...(m.p || []), tgl])].sort() }));
export function catatJawab(state, tgl, tipe, betul) {
  const k = kelompokSoal(tipe);
  return k ? ubah(state, tgl, (m) => { const e = m.s[k] || { b: 0, t: 0 }; return { s: { ...m.s, [k]: { b: e.b + (betul ? 1 : 0), t: e.t + 1 } } }; }) : state;
}
const potongKata = (w) => Object.fromEntries(Object.entries(w).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, MAKS_KATA));
export const catatKataSalah = (state, tgl, kata) => ubah(state, tgl, (m) => ({ w: { ...m.w, [kata]: (m.w[kata] || 0) + 1 } }));
export const catatBeres = (state, tgl, hari) => ubah(state, tgl, (m) => ({ b: [...new Set([...m.b, ...hari])].sort((x, y) => x - y) }));

/** Gabungan dua perangkat; isi yang tidak sah dibuang. Hitungan memakai angka terbesar. */
export function gabungRekap(a, b) {
  const hasil = {};
  for (const sumber of [a, b]) for (const [k, m] of Object.entries(sumber && typeof sumber === 'object' && !Array.isArray(sumber) ? sumber : {})) {
    if (!TGL.test(k) || !m || typeof m !== 'object') continue;
    const l = hasil[k] || kosong(), w = { ...l.w };
    for (const [x, n] of Object.entries(m.w || {})) if (Number.isInteger(n) && n > 0) w[x] = Math.max(w[x] || 0, n);
    const p = [...new Set([...(l.p || []), ...(Array.isArray(m.p) ? m.p : []).filter((x) => TGL.test(x))])].sort();
    hasil[k] = {
      a: [...new Set([...l.a, ...(Array.isArray(m.a) ? m.a : []).filter((x) => TGL.test(x))])].sort(),
      b: [...new Set([...l.b, ...(Array.isArray(m.b) ? m.b : []).filter(Number.isInteger)])].sort((x, y) => x - y),
      s: gabungStat(l.s, m.s), w: potongKata(w), ...(p.length ? { p } : {}),
    };
  }
  return rapikan(hasil);
}

const SARAN = {
  kosakata: ['Ulangi "Kata yang sering salah" di tab Latihan, 10 menit tiap hari.', '#latihan'],
  kanji: ['Buka Kanji di tab Belajar, lalu tulis ulang kanji minggu ini.', '#belajar'],
  bunpou: ['Baca lagi rumus pola yang salah di Pustaka, lalu ulangi soal bunpou.', '#pustaka'],
  bacaan: ['Baca ulang dokkai minggu ini sambil menekan Dengarkan, dan kerjakan "Ulang bacaan & choukai".', '#latihan'],
  mendengar: ['Kerjakan Latihan mendengar, lalu putar lagi yang salah sambil membaca naskahnya.', '#latihan'],
  menulis: ['Kerjakan "Tulis kalimat" di tab Latihan, 8 soal sekali jalan.', '#latihan'],
};
const jumlah = (s) => Object.values(s || {}).reduce((h, e) => ({ b: h.b + e.b, t: h.t + e.t }), { b: 0, t: 0 });
const persen = (e) => (e.t ? Math.round((e.b / e.t) * 100) : null);

/** Isi satu minggu. `geser` = 0 minggu ini, 1 minggu lalu, ... `minimal` = soal minimum supaya satu kemampuan dinilai. */
export function ringkasRekap(state, tgl, geser = 0, minimal = 10) {
  const awal = geserTgl(senin(tgl), -7 * geser), m = (state || {})[awal] || kosong(), lalu = (state || {})[geserTgl(awal, -7)], j = jumlah(m.s), jl = lalu ? jumlah(lalu.s) : { b: 0, t: 0 };
  const nilai = Object.keys(NAMA).filter((k) => m.s[k] && m.s[k].t >= minimal).map((k) => ({ kunci: k, nama: NAMA[k], persen: persen(m.s[k]) })).sort((a, b) => a.persen - b.persen);
  const lemah = nilai[0] && nilai[0].persen < 90 ? nilai[0] : null, akurasi = persen(j), sebelum = jl.t >= minimal && j.t >= minimal ? persen(jl) : null;
  const pertama = Object.values(state || {}).flatMap((x) => x.a || []).sort()[0] || awal, dari = pertama > awal ? pertama : awal;   // sebelum pencatatan dimulai tidak dihitung bolos
  const terlewat = Math.max(0, Math.round((Date.parse(geser > 0 ? geserTgl(awal, 6) : tgl) - Date.parse(dari)) / 864e5) + 1);   // hari yang sudah lewat di minggu itu, termasuk hari ini
  return {
    awal, akhir: geserTgl(awal, 6), ada: m.a.length > 0,
    hari: Array.from({ length: 7 }, (_, i) => m.a.includes(geserTgl(awal, i))), terlewat, beres: m.b.length,
    soal: j.t, akurasi, selisih: sebelum === null ? null : akurasi - sebelum,
    kata: Object.entries(m.w).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, 5).map(([kata, n]) => ({ kata, n })),
    lemah, saran: lemah ? { teks: SARAN[lemah.kunci][0], ke: SARAN[lemah.kunci][1] } : null,
    rajin: m.a.length >= 5 || terlewat - m.a.length <= 1,
  };
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const rentang = (a, b) => { const [, ma, da] = a.split('-').map(Number), [, mb, db] = b.split('-').map(Number); return ma === mb ? `${da}–${db} ${BULAN[ma - 1]}` : `${da} ${BULAN[ma - 1]} – ${db} ${BULAN[mb - 1]}`; };

/** HTML isi kartu. `arti(kata)` = arti singkat. */
export function htmlRekap(r, geser, arti = () => '') {
  const judul = geser === 0 ? 'Rekap minggu ini' : geser === 1 ? 'Rekap minggu lalu' : `Rekap ${geser} minggu lalu`;
  const kepala = `<div class="baris"><div><b>${judul}</b><div class="redup">${rentang(r.awal, r.akhir)}</div></div>
    <div class="rk-geser"><button type="button" id="rk-lalu" aria-label="Minggu sebelumnya">‹</button><button type="button" id="rk-maju" aria-label="Minggu sesudahnya" ${geser === 0 ? 'disabled' : ''}>›</button></div></div>`;
  const titik = `<div class="rk-hari" role="img" aria-label="Belajar ${r.hari.filter(Boolean).length} dari 7 hari">${r.hari.map((x, i) => `<div class="${x ? 'ya' : ''}"><i>${x ? '✓' : ''}</i><small>${'SSRKJSM'[i]}</small></div>`).join('')}</div>`;
  if (!r.ada) return `${kepala}${titik}<p class="redup">${geser === 0 ? 'Belum ada catatan minggu ini. Kerjakan satu langkah, rekapnya mulai terisi.' : 'Tidak ada catatan di minggu ini.'}</p>`;
  const naik = r.selisih === null ? '' : `<small>${r.selisih === 0 ? '= sama' : `${r.selisih > 0 ? '▲ naik' : '▼ turun'} ${Math.abs(r.selisih)}`}</small>`;
  return `${kepala}${titik}
    <div class="statistik"><div><b>${r.beres}</b><small>hari beres</small></div><div><b>${r.soal}</b><small>soal dijawab</small></div><div><b>${r.akurasi === null ? '–' : r.akurasi + '%'}</b><small>benar</small>${naik}</div></div>
    ${r.kata.length ? `<div class="redup">Paling sering salah</div><ul class="rk-kata">${r.kata.map((x) => `<li><b lang="ja">${esc(x.kata)}</b><span>${esc(arti(x.kata))}</span><small>${x.n}×</small></li>`).join('')}</ul><button class="tombol abu" id="rk-latih" type="button">Latih kata ini</button>` : ''}
    <p class="rk-saran">${r.lemah ? `<b>Paling lemah: ${r.lemah.nama} (${r.lemah.persen}%).</b> ${r.saran.teks}` : r.soal ? '<b>Tidak ada bagian yang menonjol lemahnya.</b> Pertahankan ritmenya.' : 'Belum ada soal yang dijawab.'}${r.rajin ? '' : ' Coba belajar minimal 5 hari seminggu, walau cuma satu langkah.'}${r.saran ? ` <a href="${r.saran.ke}">Buka</a>` : ''}</p>`;
}
