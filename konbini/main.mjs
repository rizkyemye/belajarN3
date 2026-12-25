// Layar game kerja: toko 3D (toko3d.mjs), percakapan dan tombol di HTML, Ollie sebagai tutor.
// Aturan: app/js/konbini.mjs. Isi tempat kerja: app/js/tempat-kerja.mjs. Pangkat dan toko: app/js/karier.mjs. Kata dari pelajaran: app/js/bahan-kerja.mjs.
import { susunShift, hitungHasil, mendarat, ruby, polos, NYAWA } from '../app/js/konbini.mjs';
import { TEMPAT_KERJA, PUJI, BERIKUT } from '../app/js/tempat-kerja.mjs';
import { PANGKAT, pangkatDari, aturan, TOKO, rapikan, saldo, catatShift, beli, pakai, pindahTamu, teksPamer } from '../app/js/karier.mjs';
import { bahanKerja, bahanAwal } from '../app/js/bahan-kerja.mjs';
import { T, TEMPAT, bangunDunia, bangunTempat, hiasan, barang3d, orang, peti, gabung, LEBAR_PETI, TINGGI_PETI } from './toko3d.mjs';
import { bukaPapan, isiPapan } from '../app/js/papan.mjs';
import { bangunKota } from './kota3d.mjs';
import { maskot } from '../app/js/maskot.mjs';
import { idKata, idGame, idKalimat, bacaanKata } from '../app/js/dengar.mjs';
import { bukaSalah } from '../app/js/sesi.mjs';
import { simpananLokal } from '../app/js/progres.mjs';
import { buatPemutar } from '../app/js/suara-mp3.mjs';

const AKAR = '../aset/', SUARA = AKAR + 'suara/', $ = (id) => document.getElementById(id), kanvas = $('toko'), tunggu = (ms) => new Promise((r) => setTimeout(r, ms)), aman = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
await Promise.race([document.fonts.load('900 60px "Zen Maru Gothic"', 'いりぐち').catch(() => {}), tunggu(2500)]);

/* ---------- data pemain (kunci penyimpanan sama dengan app/js/main.mjs) ---------- */
const bacaLs = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, json = (k, awal) => { try { return JSON.parse(bacaLs(k)) ?? awal; } catch { return awal; } }, tulisLs = (k, v) => { try { localStorage.setItem(k, v); } catch { /* tidak tersimpan */ } };
const level = (/[?&]lv=(N[345])/i.exec(location.search)?.[1] || bacaLs('n3_level') || 'N3').toUpperCase(), kunci = (n) => `${n}:${bacaLs('n3_username') || '-'}:${level}`, hariSrs = () => Math.floor((Date.now() - 5 * 3600 * 1000) / 86400000);
const salah = bukaSalah(simpananLokal(kunci('app_salah_v2')), { ...simpananLokal(kunci('app_srs_v2')), hariIni: hariSrs }), langkahHari = json(kunci('app_progres_v2'), {}), tglEfektif = (() => { const d = new Date(Date.now() - 5 * 3600 * 1000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })(), tugasBeres = bacaLs(kunci('app_beres_tgl')) === tglEfektif;
const pengguna = bacaLs('n3_username'); pindahTamu({ baca: bacaLs, tulis: tulisLs, hapus: (k) => { try { localStorage.removeItem(k); } catch { /* abaikan */ } }, pengguna, level });
let game = rapikan(json(kunci('app_game_v1'), null)), kartu = [], bank = null, lupa = []; const simpan = (g) => { game = g; tulisLs(kunci('app_game_v1'), JSON.stringify(g)); }, HTML = new Map(), tampil = (jp) => HTML.get(jp) || ruby(jp);
const ambilData = (n) => fetch(`${AKAR}v2/${n}`).then((r) => (r.ok ? r.json() : null)).catch(() => null); let dasar = null; const muatDasar = async () => (dasar ||= (level === 'N5' ? kartu : await ambilData('data-n5.json')) || []);
const muatBahan = (async () => { const [a, b] = await Promise.all([ambilData(`data-${level.toLowerCase()}.json`), ambilData('bunpou-soal.json')]); kartu = a || []; bank = b && b[level]; })();
// Kunjungan game dihitung tanpa data pribadi (aset/analitik.js); tiap peristiwa sekali per kunjungan.
const tercatat = new Set(), catat = (nama) => { if (tercatat.has(nama)) return; try { if (window.goatcounter?.count) { window.goatcounter.count({ path: nama, title: nama, event: true }); tercatat.add(nama); } } catch { /* abaikan */ } };
/* ---------- peringkat: klien Supabase baru dimuat saat dipakai; sesi masuknya sama dengan aplikasi ---------- */
const muatSkrip = (src) => new Promise((r, x) => { const s = document.createElement('script'); s.src = src; s.onload = r; s.onerror = x; document.head.append(s); });
let klien = null; const papan = bukaPapan(() => (klien ||= (async () => { await Promise.all([muatSkrip('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js'), muatSkrip('../aset/supabase-config.js')]); return window.supabase.createClient(window.N3_SUPABASE.url, window.N3_SUPABASE.anonKey); })().catch((e) => { klien = null; throw e; })));
let kirim = Promise.resolve(false), hasilAkhir = null;                                           // hasil shift terakhir: ikut dihitung bila pemain baru bergabung sesudahnya
const CONTOH = document.documentElement.dataset.contoh ? { 1: ['sesi1', 'sesi2', 'sesi3', 'bunpou'] } : null;   // halaman contoh tanpa akun

/* ---------- suara: satu elemen audio supaya iPhone tidak memblokir baris berikutnya ---------- */
let ac = null, terblokir = false; const el = new Audio(), pemutar = buatPemutar(() => el);
const nada = (f, t = 0, d = 0.14, jenis = 'triangle', v = 0.16) => { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t; o.type = jenis; o.frequency.setValueAtTime(f, s); a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(0.001, s + d); o.connect(a).connect(ac.destination); o.start(s); o.stop(s + d); };
const bunyi = { benar: () => { nada(660); nada(880, 0.1, 0.22); }, salah: () => { nada(220, 0, 0.18, 'square', 0.07); nada(165, 0.14, 0.26, 'square', 0.07); }, ambil: () => nada(520, 0, 0.09), pintu: () => { nada(784, 0, 0.3); nada(622, 0.22, 0.45); }, jatuh: () => nada(120, 0, 0.16, 'sine', 0.3), koin: () => { nada(988, 0, 0.1); nada(1319, 0.09, 0.3); } };
const putarSuara = async (...berkas) => { const h = await pemutar.putar(berkas.map((b) => SUARA + b)); if (h === 'diblokir') terblokir = true; else if (h === 'selesai') terblokir = false; };
const berkasUcap = (v, jp) => `${idGame(v, polos(jp).replace(/ /g, ''))}-1.mp3`, berkasKata = (kana) => `${idKata(bacaanKata(kana))}-1.mp3`, ucap = (v, jp) => putarSuara(berkasUcap(v, jp)), pemain = () => (pilihanku === 'cewek' ? 'pw' : 'pl'), ucapKata = (kana) => putarSuara(berkasKata(kana));
const kanaDari = (jp) => jp.replace(/([\u3400-\u9fff々]+)\[([^\]]+)\]/g, '$2');

/* ---------- dunia ---------- */
const mesin = new T.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' }); mesin.shadowMap.enabled = true; mesin.shadowMap.type = T.PCFSoftShadowMap; mesin.toneMapping = T.NoToneMapping;
const adegan = bangunDunia(), kamera = new T.PerspectiveCamera(26, 1, 1, 220), kota = bangunKota(adegan), FOTO = {}; let miring = 0.3, miringTuju = 0.3;
{ const f = new T.Scene(), k = new T.PerspectiveCamera(17.5, 1, 0.1, 20), l = new T.DirectionalLight('#fff', 2.3); l.position.set(2, 5, 4); f.add(l, new T.HemisphereLight('#fff', '#f3dcc0', 2.2)); k.position.set(0.75, 1.5, 2.5); k.lookAt(0, 0.29, 0); mesin.setPixelRatio(1); mesin.setSize(200, 200, false); mesin.setClearColor('#e4f5ff', 1); for (const id of new Set(Object.values(TEMPAT_KERJA).flatMap((t) => Object.keys(t.barang)))) { const o = barang3d(id); f.add(o); mesin.render(f, k); FOTO[id] = kanvas.toDataURL('image/jpeg', 0.92); f.remove(o); } }
const kaki = (r) => { const [x, z] = TEMPAT[r]; return r === 'kasir' ? { x: -2.1, z: 2.3 } : { x, z: z + 1.35 }; }, TITIK_TAMU = { x: -1.35, z: 4.9 }, PINTU = { x: 2.5, z: 9.6 };
const aktor = (tubuh, data) => { const a = { x: 0, z: 0, rute: [], laju: 5.6, tiba: null, tubuh, bawa: null, ...data }; adegan.add(tubuh.akar); return a; };
const PEKERJA = {
  cowok: { rambut: 'ikal', warnaRambut: '#6b3f2a', baju: '#ffcf3f', lengan: '#ffffff', celana: '#3f6f8f', sepatu: '#ff6f61', celemek: '#2fa58c' },
  cewek: { rambut: 'kuncir', warnaRambut: '#3b2a4a', baju: '#ffcf3f', lengan: '#ffffff', celana: '#7a5bb0', rok: true, sepatu: '#ff6f61', celemek: '#2fa58c' },
};
const TAMU = {
  w: [{ rambut: 'kerudung', warnaRambut: '#b79be8', baju: '#f5e6ff', celana: '#7a5bb0', rok: true, kulit: '#e8b088' }, { rambut: 'bob', warnaRambut: '#c0592f', baju: '#ff7fb0', celana: '#ffffff', rok: true }, { rambut: 'cepol', warnaRambut: '#3a2a22', baju: '#d98aa8', celana: '#8a5a72', rok: true, tinggi: 0.96 }],
  l: [{ rambut: 'pendek', warnaRambut: '#5b3a22', baju: '#8a6a4a', celana: '#5b5b66', kacamata: true }, { rambut: 'pendek', warnaRambut: '#22222c', baju: '#4d5f8f', celana: '#39425e', sepatu: '#3a2a22', tinggi: 1.05 }, { rambut: 'ikal', warnaRambut: '#22222c', baju: '#58cc02', celana: '#3d6fb0', topi: '#ff4b4b' }],
};
const RUPA_BOS = {
  konbini: { a: { rambut: 'pendek', warnaRambut: '#8a8a94', baju: '#ffffff', celana: '#4a3f5a', celemek: '#d9483b', kumis: true, topi: '#d9483b', tinggi: 1.06 }, c: { rambut: 'bob', warnaRambut: '#3a2a22', baju: '#ffffff', celana: '#39425e', celemek: '#f4f0e6', koki: true } },
  ramen: { a: { rambut: 'pendek', warnaRambut: '#3a2a22', baju: '#2f3440', celana: '#2f3440', celemek: '#d9483b', kumis: true, ikat: '#ffffff', tinggi: 1.06 }, c: { rambut: 'cepol', warnaRambut: '#c0592f', baju: '#ffffff', celana: '#39425e', celemek: '#1c7fc4', ikat: '#e23b3b' } },
  eki: { a: { rambut: 'pendek', warnaRambut: '#8a8a94', baju: '#2b3a6b', celana: '#2b3a6b', sepatu: '#2a1f1a', dasi: '#ffc800', kumis: true, topi: '#2b3a6b', tinggi: 1.06 }, c: { rambut: 'bob', warnaRambut: '#3b2a4a', baju: '#3f5fb0', celana: '#2b3a6b', rok: true, sepatu: '#2a1f1a', dasi: '#ff7fb0', topi: '#3f5fb0' } },
};
const RUPA_B = { rambut: 'pendek', warnaRambut: '#2b2b35', baju: '#2f3a5c', celana: '#2f3a5c', sepatu: '#2a1f1a', dasi: '#e2452f', kumis: true, gemuk: 1.16, tinggi: 1.1 };
const LETAK_BOS = { a: { x: 1.05, z: -0.5 }, c: { x: 1.1, z: -4.2 }, b: { x: 0.75, z: 3.4 } }, BOS = { b: aktor(orang(RUPA_B), { x: 16, z: 30 }) };
let Aku = null, Tamu = null, pilihanku = bacaLs('konbini_pekerja') === 'cewek' ? 'cewek' : 'cowok', tempat = TEMPAT_KERJA[bacaLs(kunci('konbini_tempat'))] ? bacaLs(kunci('konbini_tempat')) : 'konbini', toko = null, bAda = false; const TK = () => TEMPAT_KERJA[tempat];
const yangMinta = () => tugas && (BOS[tugas.siapa] || Tamu);
function dandan() { const p = (j) => TOKO.find((t) => t.id === game.pakai[j]), b = p('baju'), t = p('topi'); return { ...PEKERJA[pilihanku], ...(b ? { celemek: b.warna } : {}), ...(t ? (t.bentuk === 'koki' ? { koki: true } : t.bentuk === 'kucing' ? { telinga: true } : { topi: t.warna }) : {}) }; }
function gantiAku() { const l = Aku; if (l) adegan.remove(l.tubuh.akar); Aku = aktor(orang(dandan()), l ? { x: l.x, z: l.z } : kaki('kasir')); Aku.tubuh.akar.position.set(Aku.x, 0, Aku.z); }
let hias = null; function gantiHias() { if (hias) adegan.remove(hias); hias = new T.Group(); for (const id of game.pakai.hias) hias.add(hiasan(id)); adegan.add(hias); }
function gantiTempat(t) {
  tempat = t; if (toko) adegan.remove(toko.akar); toko = bangunTempat(t, TK().barang); adegan.add(toko.akar);
  for (const k of ['a', 'c']) { if (BOS[k]) adegan.remove(BOS[k].tubuh.akar); BOS[k] = aktor(orang(RUPA_BOS[t][k]), LETAK_BOS[k]); }
  $('label').innerHTML = Object.keys(TK().rak).map((r) => `<button data-r="${r}" lang="ja" disabled>${ruby(TK().rak[r][0])}</button>`).join(''); $('label').hidden = true;
}
const Pengunjung = aktor(orang(TAMU.l[1]), { x: 3.4, z: 1.2, laju: 1.7 });
const jalan = (a, ...titik) => new Promise((r) => { a.rute = titik; a.tiba = r; });
const keRak = async (a, r) => { const k = kaki(r); await jalan(a, { x: -0.75, z: a.z }, { x: -0.75, z: k.z }, k); a.tubuh.arah = 0; };
const muka = (a, m, sorak = 0) => { if (!a) return; a.tubuh.setMuka(m); a.tubuh.sorak = sorak; };
function pegang(a, id) { a.bawa = id; a.tubuh.tangan.clear(); if (id) a.tubuh.tangan.add(barang3d(id, 1.3)); }
function taruhMeja(ids) { toko.diMeja.clear(); (ids || []).forEach((id, i) => { const o = barang3d(id, 0.95); o.position.x = i * 0.7 - (ids.length - 1) * 0.35; toko.diMeja.add(o); }); }
function langkah(a, dt) {
  let sisa = a.laju * dt; const bergerak = a.rute.length > 0;
  while (a.rute.length && sisa > 0) { const t = a.rute[0], dx = t.x - a.x, dz = t.z - a.z, j = Math.hypot(dx, dz); if (j > 0.05) a.tubuh.arah = Math.atan2(dx, dz); if (j <= sisa) { a.x = t.x; a.z = t.z; a.rute.shift(); sisa -= j; } else { a.x += dx / j * sisa; a.z += dz / j * sisa; sisa = 0; } }
  a.tubuh.akar.position.set(a.x, 0, a.z); a.tubuh.gerak(dt, bergerak, a.bawa); if (!a.rute.length && a.tiba) { const r = a.tiba; a.tiba = null; r(); }
}

/* ---------- tumpuk kotak ---------- */
const JAUH = 60, WARNA_PETI = ['#1cb0f6', '#ff9600', '#58cc02', '#ff5fa8']; let tumpukan = null; const panggung = new T.Group(); panggung.position.x = JAUH; adegan.add(panggung);
{ const p = new T.MeshLambertMaterial({ color: '#ffe3b8' }), l = new T.Mesh(new T.PlaneGeometry(40, 40), p); l.rotation.x = -Math.PI / 2; l.receiveShadow = true; const d = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshLambertMaterial({ color: '#fff4dc' })); d.position.z = -3; const g = new T.Mesh(new T.BoxGeometry(40, 0.4, 0.1), new T.MeshLambertMaterial({ color: '#58cc02' })); g.position.set(0, 1.1, -2.9); const a = new T.Mesh(new T.BoxGeometry(3.4, 0.24, 1.9), new T.MeshLambertMaterial({ color: '#c98f4e' })); a.position.y = 0.12; a.receiveShadow = a.castShadow = true; panggung.add(l, d, g, a); }
const tali = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1, 8), new T.MeshLambertMaterial({ color: '#6b4a3a' })), kait = new T.Mesh(new T.BoxGeometry(0.5, 0.3, 0.4), new T.MeshLambertMaterial({ color: '#ffc800' })); panggung.add(tali, kait);
const TINGGI_GANTUNG = 5.2; let kamTumpuk = 0;
function aturPeti(t) { t.model?.forEach((m) => panggung.remove(m)); t.model = t.pilihan.map((isi) => { const m = peti(isi, WARNA_PETI[t.jadi.length % 4]); panggung.add(m); return m; }); }
function langkahTumpuk(dt) {
  const t = tumpukan, alas = 0.24 + t.jadi.length * TINGGI_PETI, tuju = Math.max(0, t.jadi.length - 1) * TINGGI_PETI * 0.8; kamTumpuk += (tuju - kamTumpuk) * Math.min(1, dt * 5); const atas = TINGGI_GANTUNG + kamTumpuk;
  if (!t.jatuh) { t.fase += dt * (1.45 + t.jadi.length * 0.12); const arah = Math.sign(Math.cos(t.fase)); if (arah !== t.arah) { t.arah = arah; t.ke = (t.ke + 1) % t.pilihan.length; } t.x = Math.sin(t.fase) * 2.5; t.model?.forEach((m, i) => { m.visible = i === t.ke; m.position.set(t.x, atas, 0); m.rotation.z = Math.cos(t.fase) * 0.07; }); }
  else { const j = t.jatuh, m = j.m; j.v += 26 * dt; j.y -= j.v * dt; if (j.gagal) { m.rotation.z -= dt * 4 * j.sisi; j.x += j.sisi * 3.4 * dt; if (j.y < -6) t.beres(); } else { m.rotation.z *= 0.8; if (j.y <= alas) { j.y = alas; m.rotation.z = 0; t.beres(); } } m.position.set(j.x, j.y, 0); }
  const ux = t.jatuh ? t.x : t.x, uy = atas + TINGGI_PETI + 0.1; kait.position.set(ux, uy, 0); const by = uy + 9; tali.position.set(ux / 2, (uy + by) / 2, 0); tali.scale.y = Math.hypot(ux, by - uy); tali.rotation.z = Math.atan2(ux, by - uy);
}

/* ---------- putaran ---------- */
let noda = null, sabar = null, akhir = 0, cam = 0, camTuju = 0, dekat = 1, dekatTuju = 1, geser = 0, geserTuju = 0, sedang = null, tugas = null, target = null;   // target = elemen yang benar, untuk petunjuk
const v3 = new T.Vector3(), keLayar = (x, y, z) => { v3.set(x, y, z).project(kamera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
const UJI = location.hash === '#uji'; if (UJI) mesin.shadowMap.enabled = false;                // tes otomatis tanpa kartu grafis
function ukur() { mesin.setPixelRatio(UJI ? 0.4 : Math.min(2, devicePixelRatio || 1)); mesin.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); }
let muat = 1, turun = 0;                                                                        // semua papan nama harus terlihat di antara percakapan dan Ollie
function pasKamera(dt) {
  if (tumpukan || camTuju || !sedang) { muat += (1 - muat) * Math.min(1, dt * 5); turun += (0 - turun) * Math.min(1, dt * 5); return; }
  const y = (r, t, z) => keLayar(TEMPAT[r][0], t, TEMPAT[r][1] + z)[1] - turun, atas = Math.max(120, $('ucapan').getBoundingClientRect().bottom) + 30, bawah = innerHeight - 122, a = y('r2', 2.75, 0.45), b = y('kasir', 0.5, 0.6);
  const f = Math.max(1, muat * (b - a) / (bawah - atas)), p = innerHeight / 2, a2 = p + (a - p) * muat / f; muat += (f - muat) * Math.min(1, dt * 6); turun += (Math.max(0, atas - a2) - turun) * Math.min(1, dt * 6);
}
function aturKamera() {
  const t2 = Math.tan(kamera.fov * Math.PI / 360) * 2;
  if (tumpukan) { const d = Math.max(11.5 / (t2 * Math.max(kamera.aspect, 0.4)) * 0.72, 13 / t2); kamera.position.set(JAUH, 4.6 + kamTumpuk + d * 0.16, d); kamera.lookAt(JAUH, 3.9 + kamTumpuk, 0); return; }
  const d = Math.max(11.9 / (t2 * kamera.aspect), 17 / t2) * dekat * muat, z = -2.9 + cam + (kamera.aspect > 0.8 ? 1.2 : 0); kamera.position.set(geser, Math.sin(miring) * d, z + Math.cos(miring) * d); kamera.lookAt(geser, 0, z);
}
function letakLabel() {
  if (noda) [...$('noda').children].forEach((b, i) => { const [a, c] = keLayar(noda[i].x, 0, noda[i].z); b.style.left = a + 'px'; b.style.top = c + 'px'; });
  for (const b of $('label').children) { const r = b.dataset.r, [x, z] = TEMPAT[r], [a, c] = r === 'kasir' ? keLayar(x - 1.05, 0.5, z + 0.6) : keLayar(x, 2.75, z + 0.45); b.style.left = Math.min(innerWidth - b.offsetWidth / 2 - 3, Math.max(b.offsetWidth / 2 + 3, a)) + 'px'; b.style.top = c + 'px'; }
  const p = !tumpukan && sabar && yangMinta(), c = $('cincin'); c.hidden = !p; if (!p) return; const [a, e] = keLayar(p.x + 0.75, 2.75, p.z), s = Math.max(0, sabar.sisa / sabar.penuh); c.style.left = Math.min(innerWidth - 24, a) + 'px'; c.style.top = Math.max($('ucapan').getBoundingClientRect().bottom + 24, e) + 'px'; c.style.background = `conic-gradient(${s > 0.55 ? '#58cc02' : s > 0.28 ? '#ffb000' : '#ff4b4b'} ${s * 360}deg,#e2d3bd 0)`; c.dataset.m = s > 0.55 ? 'a' : s > 0.28 ? 'b' : 'c'; if (s < 0.28 && p.tubuh.muka === 'biasa') p.tubuh.setMuka('kesal');
}
function putar(ms) {
  const dt = Math.min(0.05, (ms - akhir) / 1000 || 0), k = Math.min(1, dt * 5); akhir = ms; cam += (camTuju - cam) * k; dekat += (dekatTuju - dekat) * k; geser += (geserTuju - geser) * k; miring += (miringTuju - miring) * k;
  if (sabar && !document.hidden) { sabar.sisa -= dt; if (sabar.sisa < sabar.penuh * 0.35 && !sabar.petunjuk) { sabar.petunjuk = true; sorot(true); } if (sabar.sisa <= 0) { sabar.sisa = sabar.penuh; kurang('Kelamaan, jadi kesal. Ikuti yang berkedip.'); sorot(true); } }
  for (const a of [Aku, ...Object.values(BOS), Pengunjung, Tamu]) if (a) langkah(a, dt); kota.gerak(dt); toko.gerak(dt); if (!Pengunjung.rute.length && Math.random() < dt * 0.25) Pengunjung.rute = [{ x: 2.5 + Math.random() * 1.2, z: 0.4 + Math.random() * 1.4 }];
  if (tumpukan) langkahTumpuk(dt); pasKamera(dt); if (Math.abs(turun) > 0.5) kamera.setViewOffset(innerWidth, innerHeight, 0, -turun, innerWidth, innerHeight); else kamera.clearViewOffset(); aturKamera(); kamera.updateMatrixWorld(); letakLabel(); mesin.render(adegan, kamera); requestAnimationFrame(putar);
}

/* ---------- alur shift ---------- */
const HATI = '<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1 10 3 6c2-4 7-3 9 0c2-3 7-4 9 0c2 4 0 8-9 15z" fill="#ff4b4b" stroke="#6b4a3a" stroke-width="1.800"/></svg>', kenal = new Set();   // jenis tugas yang sudah pernah dicoba; yang baru langsung diberi petunjuk
let rautTutor = ''; const warnaOllie = (svg) => { const o = TOKO.find((t) => t.id === game.pakai.ollie); return o ? svg.replaceAll('#a8dccb', o.warna[0]).replaceAll('#8cc9b6', o.warna[1]) : svg; };
function tutor(raut) { if (rautTutor === raut) return; rautTutor = raut; $('ollie').innerHTML = warnaOllie(maskot(raut, 84)); }
function pesan(t, keliru = false) { $('pesan').textContent = t || ''; $('tutor').hidden = !t; $('pesan').classList.toggle('salah', keliru); tutor(keliru ? 'oops' : 'happy'); }
function sorot(ya) { document.querySelectorAll('.sorot').forEach((e) => e.classList.remove('sorot')); if (ya && target) target()?.classList.add('sorot'); }
function gambarNyawa() { $('nyawa').innerHTML = HATI.repeat(NYAWA); [...$('nyawa').children].forEach((h, i) => h.classList.toggle('habis', i >= sedang.nyawa)); $('nyawa').setAttribute('aria-label', `Nyawa ${sedang.nyawa} dari ${NYAWA}`); }
/** Salah: nyawa berkurang; `kunciSalah` = kata atau soal pelajaran yang masuk jadwal ulang. */
function kurang(t, kunciSalah = null, kata = null) {
  sedang.nyawa--; sedang.salah++; (kata || tugas.kata).forEach(([k]) => sedang.lupa.add(k)); if (kunciSalah && !CONTOH && !sedang.awal) { salah.tambah(kunciSalah); sedang.keliru.add(kunciSalah); } if (kunciSalah) lupa = [...new Set([kunciSalah, ...lupa])].slice(0, 12);
  bunyi.salah(); muka(yangMinta(), 'kesal'); setTimeout(() => { const y = yangMinta(); if (y?.tubuh.muka === 'kesal') muka(y, 'biasa'); }, 1500); muka(Aku, 'kesal'); pesan(t, true); $('ucapan').classList.remove('goyang'); void $('ucapan').offsetWidth; $('ucapan').classList.add('goyang'); gambarNyawa();
  if (sedang.nyawa <= 0) sedang.gagal(); else { const s = sedang; setTimeout(() => { if (sedang === s) muka(Aku, 'biasa'); }, 1300); }
}
const kuasai = (k) => { if (k && !CONTOH && !sedang.awal && !sedang.keliru.has(k)) salah.benar(k); };
let ulangi = () => {}, terbuka = true;
/** Tulis ucapan. Mulai pangkat ketiga teksnya tersembunyi dulu: didengar dulu, baru boleh dibuka. */
function tulisUcapan(siapa, html, arti, putarUlang, sembunyi) {
  const a = TK().atasan[siapa]; $('siapa').innerHTML = a ? `${ruby(a[0])} (${a[1]})` : 'お客さん (tamu)'; $('arti').textContent = arti; $('arti').hidden = true; terbuka = !sembunyi; $('jp').innerHTML = sembunyi ? '<i>Dengarkan baik-baik</i>' : html; $('jp').dataset.isi = html; $('lihat-arti').textContent = sembunyi ? 'Teks' : 'Arti'; ulangi = putarUlang; putarUlang();
}
function tampilUcapan(t) { const d = aturan(sedang.pangkat).dengar && t.siapa !== 'x', tambahan = t.jenis === 'arti' ? [berkasKata(t.soal.kana)] : []; tulisUcapan(t.siapa, ruby(t.jp), t.arti, () => putarSuara(berkasUcap(t.siapa, t.jp), ...tambahan), d); }
const mulaiSabar = () => { const p = aturan(sedang.pangkat).sabar; sabar = { sisa: p, penuh: p }; }, SEMUA = () => Object.keys(TK().rak), namaRak = (r) => `Itu ${polos(TK().rak[r][0])} (${TK().rak[r][1]}).`;
const tungguRak = (benar, lebih = '') => new Promise((r) => {
  target = () => document.querySelector(`#label [data-r="${benar[0]}"]`); if (sedang.baru) sorot(true);
  for (const b of $('label').children) { b.disabled = false; b.onclick = () => { if (!benar.includes(b.dataset.r)) return kurang(namaRak(b.dataset.r) + lebih); sorot(false); pesan(''); for (const x of $('label').children) { x.disabled = true; x.onclick = null; } r(b.dataset.r); }; }
});
/** Tombol jawaban. opsi = [{ html, benar, salah: pesan, suara: berkas }]. */
const pilihan = (opsi, { atas = '', kelas = '', kunciSoal = null, kata = null, usai = null } = {}) => new Promise((r) => {
  $('panel').innerHTML = atas + `<div class="${kelas}">` + opsi.map((o) => `<button class="pilih kotak">${o.html}</button>`).join('') + '</div>'; const t = [...$('panel').querySelectorAll('.pilih')], b = opsi.findIndex((o) => o.benar); target = () => t[b]; if (sedang.baru) sorot(true);
  t.forEach((x, i) => { x.onclick = async () => { if (i !== b) { x.classList.add('keliru'); x.disabled = true; return kurang(opsi[i].salah, kunciSoal, kata); } sorot(false); x.classList.add('benar'); t.forEach((y) => { y.disabled = true; }); bunyi.benar(); if (usai) usai(); r(); }; });
});
const pilihBarang = (isi, benar) => new Promise((r) => {
  const B = TK().barang; $('panel').innerHTML = `<div class="rak kotak">${isi.map((i) => `<button class="barang kotak" lang="ja"><img src="${FOTO[i]}" alt=""><span>${ruby(B[i].jp)}</span></button>`).join('')}</div>`; const t = [...$('panel').querySelectorAll('.barang')]; target = () => t[isi.indexOf(benar)]; if (sedang.baru) sorot(true);
  t.forEach((b, i) => { b.onclick = async () => { ucapKata(kanaDari(B[isi[i]].jp)); if (isi[i] !== benar) { b.classList.add('keliru'); b.disabled = true; return kurang(`${polos(B[isi[i]].jp)} itu ${B[isi[i]].id}.`); } sorot(false); b.classList.add('benar'); bunyi.ambil(); await tunggu(450); $('panel').innerHTML = ''; r(); }; });
});
const bicara = () => { camTuju = 6.4; dekatTuju = 0.72; geserTuju = -1.3; }, mundur = () => { camTuju = 0; dekatTuju = 1; geserTuju = 0; };
async function jalankan(t) {
  $('label').hidden = ['pilih', 'arti', 'memo'].includes(t.jenis);
  if (t.jenis === 'pilih') {
    bicara(); pesan(t.petunjuk || (t.harga ? `Harganya ¥${t.harga}. Sebutkan ke tamu.` : TK().atasan[t.siapa] ? 'Dia bicara santai, tapi kamu jawab sopan, ya.' : 'Kamu yang jawab. Pilih kalimatnya.'));
    await pilihan(t.opsi.map((o) => ({ html: `<span lang="ja">${ruby(o.jp)}</span>`, benar: o.jp === t.benar, salah: `${polos(o.jp)} artinya "${o.arti}"` })), { usai: () => ucap(pemain(), t.benar) }); muka(yangMinta(), 'senang'); sabar = null; pesan(`"${t.artiBenar}"`); await tunggu(1700); $('panel').innerHTML = ''; mundur();
  }
  if (t.jenis === 'arti') {                                                                      // kata pelajaran: pilih artinya
    const x = t.soal; bicara(); pesan('Jelasin artinya ke dia.'); await pilihan(t.opsi.map((o) => ({ html: aman(o.arti), benar: o === t.benar, salah: `Itu arti dari ${o.jp} (${o.kana}).` })), { atas: `<button class="kata kotak" lang="ja" id="kata-soal">${x.html || ruby(x.jp)}</button>`, kunciSoal: x.kunci, kata: [[x.jp, x.arti]], usai: () => ucapKata(x.kana) });
    kuasai(x.kunci); sabar = null; pesan(`${x.jp} (${x.kana}) = ${x.arti}`); muka(yangMinta(), 'senang'); await tunggu(1900); $('panel').innerHTML = ''; mundur();
  }
  if (t.jenis === 'memo') {                                                                      // soal bunpou hari itu
    const x = t.soal, utuh = x.k.replace('＿', x.p[0]); bicara(); pesan('Isi bagian yang hilang.'); await pilihan(t.opsi.map((o) => ({ html: `<span lang="ja">${aman(o)}</span>`, benar: o === t.benar, salah: `Bukan ${o}. Artinya: ${x.t}` })), { atas: `<div class="memo kotak" lang="ja">${aman(x.k).replace('＿', '<u></u>')}</div>`, kelas: 'dua', kunciSoal: x.kunci, kata: [], usai: () => { $('panel').querySelector('u').textContent = x.p[0]; putarSuara(`${idKalimat(utuh)}-1.mp3`); } });
    kuasai(x.kunci); sabar = null; pesan(x.t); muka(yangMinta(), 'senang'); await tunggu(2800); $('panel').innerHTML = ''; mundur();
  }
  if (t.jenis === 'tunjuk') { pesan('Tunjukkan tempatnya. Ketuk papan namanya.'); await tungguRak([t.rak]); bunyi.benar(); muka(Tamu, 'senang'); sabar = null; const j = TK().rak[t.rak][0] + 'です。'; ucap(pemain(), j); pesan(polos(j)); await tunggu(1800); }
  if (t.jenis === 'ambil') {
    const sisa = [...t.daftar], lagi = ' Baca lagi permintaannya.', dengar = aturan(sedang.pangkat).dengar;
    while (sisa.length) { pesan(t.daftar.length > 1 ? `Ada dua barang. ${sisa.length > 1 ? 'Ambil satu-satu.' : 'Tinggal satu lagi.'}` : dengar ? 'Dengar, terus ketuk papan namanya.' : 'Ke mana dulu? Ketuk papan namanya.'); const r = await tungguRak(sisa.map((d) => d.dari), lagi), d = sisa.splice(sisa.findIndex((x) => x.dari === r), 1)[0]; await keRak(Aku, r); pesan('Ambil barang yang diminta.'); await pilihBarang(d.isi, d.barang); pegang(Aku, d.barang); }
    pesan(t.ke === 'kasir' ? `Bawa ke ${polos(TK().rak.kasir[0])} (${TK().rak.kasir[1]}).` : 'Sekarang taruh di mana?'); await tungguRak([t.ke], lagi); await keRak(Aku, t.ke); pegang(Aku, null); if (t.ke === 'kasir') taruhMeja(t.daftar.map((d) => d.barang)); await senang(t); if (!'wl'.includes(t.siapa)) taruhMeja(null);
  }
  if (t.jenis === 'bersih') await bersih(t);
  if (t.jenis === 'tumpuk') await tumpuk(t);
}
async function senang(t) {                                                                        // atasan memuji santai, tamu senang
  const puji = PUJI[t.siapa], u = puji[Math.floor(Math.random() * puji.length)]; sabar = null; bunyi.benar(); muka(yangMinta(), 'senang'); muka(Aku, 'senang', 1); $('jp').innerHTML = ruby(u); $('arti').hidden = true; ucap(t.siapa, u); pesan('Sip!'); tutor('cheer'); await tunggu(1600); muka(Aku, 'biasa'); muka(yangMinta(), 'biasa');
}
const NODA = [[-0.8, 0.9], [2.6, 3.9], [3.6, 0.6], [-0.6, 5.9], [-0.7, -3.9], [2.2, 1.7], [2, 5.8]];
async function bersih(t) {
  const daftar = [...NODA].sort(() => Math.random() - 0.5).slice(0, t.noda).map(([x, z]) => { const m = new T.Group(); for (const [a, b, r] of [[0, 0, 0.42], [0.34, 0.12, 0.26], [-0.3, 0.16, 0.22], [0.1, -0.28, 0.2]]) { const c = new T.Mesh(new T.CircleGeometry(r, 20), new T.MeshLambertMaterial({ color: '#a9794a', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); c.rotation.x = -Math.PI / 2; c.position.set(a, 0.02, b); m.add(c); } m.position.set(x, 0, z); adegan.add(m); return { x, z, m }; });
  pesan(`Ketuk ${t.noda} noda di lantai buat dipel.`); const s = sedang; $('label').hidden = true; $('noda').innerHTML = daftar.map((_, i) => `<button aria-label="Noda ${i + 1}"></button>`).join(''); noda = daftar; target = () => $('noda').querySelector('button:not([hidden])'); if (sedang.baru) sorot(true);
  await new Promise((r) => { [...$('noda').children].forEach((b, i) => { b.onclick = async () => { b.hidden = true; const n = daftar[i]; Aku.antre = (Aku.antre || Promise.resolve()).then(async () => { if (sedang !== s) return; await jalan(Aku, { x: n.x - 0.7, z: n.z + 0.1 }); Aku.tubuh.arah = 0.6; bunyi.ambil(); for (let k = 0; k < 6; k++) { n.m.scale.multiplyScalar(0.68); await tunggu(70); } adegan.remove(n.m); n.beres = true; if (daftar.every((d) => d.beres)) r(); else if (sedang?.baru) sorot(true); }); }; }); });
  $('label').hidden = false; $('noda').innerHTML = ''; noda = null; await senang(t); await jalan(Aku, { x: -0.75, z: 2.3 }, kaki('kasir')); Aku.tubuh.arah = 0;
}
async function tumpuk(t) {                                                                        // kotak bertulisan arti; dengar katanya, jatuhkan kotak yang cocok
  sabar = null; await tunggu(2600); $('label').hidden = true; kamTumpuk = 0; tumpukan = { jadi: [], fase: 0, arah: 1, ke: 0, x: 0, pilihan: [], model: null, jatuh: null, beres: null };
  const isi = (x) => (x.barang ? { barang: x.barang, arti: x.arti, jp: x.jp } : { tulisan: x.arti, arti: x.arti, jp: x.jp });
  for (const x of t.urutan) {
    const benar = isi(x), kana = x.kana || kanaDari(x.jp); tumpukan.pilihan = [isi(x.salah[0]), benar, isi(x.salah[1])]; tumpukan.ke = 0; aturPeti(tumpukan); tulisUcapan(t.siapa, x.html || ruby(x.jp), x.arti, () => putarSuara(berkasUcap(t.siapa, BERIKUT[t.siapa]), berkasKata(kana)), aturan(sedang.pangkat).dengar);
    for (let ok = false, meleset = false; !ok;) {
      pesan(x.barang ? 'Ketuk layar saat isinya cocok dan pas di tengah.' : 'Ketuk layar saat artinya cocok dan pas di tengah.');
      const pilih = await new Promise((r) => { kanvas.onpointerdown = () => { kanvas.onpointerdown = null; r({ isi: tumpukan.pilihan[tumpukan.ke], x: tumpukan.x, m: tumpukan.model[tumpukan.ke] }); }; });
      const alas = tumpukan.jadi.at(-1)?.x ?? 0, cocok = pilih.isi === benar, pas = mendarat(pilih.x, alas, LEBAR_PETI); ok = cocok && pas;
      await new Promise((r) => { tumpukan.beres = r; tumpukan.jatuh = { ...pilih, y: pilih.m.position.y, v: 0, gagal: !ok, sisi: pilih.x < alas ? -1 : 1 }; }); tumpukan.jatuh = null;
      if (ok) { tumpukan.jadi.push(pilih); tumpukan.model = tumpukan.model.filter((m) => m !== pilih.m); bunyi.jatuh(); bunyi.benar(); tutor('cheer'); if (!meleset) kuasai(x.kunci); await tunggu(500); }
      else if (!cocok) { meleset = true; kurang(`Itu "${pilih.isi.arti}", bukan ${polos(x.jp)}.`, x.kunci, [[x.jp, x.arti]]); await tunggu(1400); } else { bunyi.jatuh(); pesan('Isinya benar, tapi kurang ke tengah. Coba lagi.', true); await tunggu(1100); }
    }
  }
  pesan('Rapi semua!'); bunyi.koin(); await tunggu(1100); bersihTumpukan(); $('label').hidden = false;
}
function bersihTumpukan() { if (!tumpukan) return; tumpukan.jadi.forEach((j) => panggung.remove(j.m)); tumpukan.model?.forEach((m) => panggung.remove(m)); if (tumpukan.jatuh) panggung.remove(tumpukan.jatuh.m); tumpukan = null; }
async function panggilB(perlu) { const b = BOS.b; if (perlu && !bAda) { bAda = true; Object.assign(b, PINTU); bunyi.pintu(); await jalan(b, { x: 2.5, z: 5.6 }, LETAK_BOS.b); b.tubuh.arah = -0.35; } else if (!perlu && bAda) { bAda = false; jalan(b, { x: 2.5, z: 5.6 }, PINTU, { x: 16, z: 9.6 }, { x: 16, z: 30 }); } }
let urutTamu = 0; const hapusTamu = () => { if (Tamu) adegan.remove(Tamu.tubuh.akar); Tamu = null; };
async function tamuMasuk(v) { hapusTamu(); Tamu = aktor(orang(TAMU[v][urutTamu++ % 3]), { ...PINTU, laju: 4.6 }); const saya = Tamu; bunyi.pintu(); await jalan(saya, { x: 2.5, z: TITIK_TAMU.z }, TITIK_TAMU); saya.tubuh.arah = -1.05; }
async function tamuPulang() { const saya = Tamu; muka(saya, 'senang'); taruhMeja(null); await jalan(saya, { x: 2.5, z: TITIK_TAMU.z }, PINTU); if (Tamu === saya) hapusTamu(); }
async function shift() {
  catat('game-mulai'); await muatBahan; const pangkat = pangkatDari(game.bintang); let bahan = bahanKerja({ kartu, bank, langkah: CONTOH || langkahHari, tempo: CONTOH ? [] : salah.daftarTempo(), lupa }); if (!bahan.kata.length) bahan = bahanAwal({ kartu: await muatDasar(), lupa }); for (const x of bahan.kata) if (x.html) HTML.set(x.jp, x.html); const daftar = susunShift({ tempat, pangkat, bahan });
  Object.assign(Aku, kaki('kasir'), { rute: [] }); Aku.tubuh.arah = 0; pegang(Aku, null); muka(Aku, 'biasa'); hapusTamu(); taruhMeja(null); bersihTumpukan(); sabar = null; mundur(); miringTuju = 0.68;
  let gagal; const kalah = new Promise((r) => { gagal = r; }), s = sedang = { nyawa: NYAWA, salah: 0, bantuan: 0, ke: 0, pangkat, awal: !!bahan.awal, lupa: new Set(), keliru: new Set(), gagal: () => gagal('kalah') };
  document.body.classList.toggle('tanpa-furi', !aturan(pangkat).furigana); $('mulai').hidden = $('selesai').hidden = $('belanja').hidden = true; $('atas').hidden = false; $('label').hidden = false; $('panel').innerHTML = ''; pesan(''); gambarNyawa(); $('maju').firstChild.style.width = 0;
  const main = (async () => {
    for (let i = 0; i < daftar.length; i++) {
      s.ke = i; const t = daftar[i]; $('ucapan').hidden = true; if (t.masuk) await tamuMasuk(t.siapa); await panggilB(t.siapa === 'b'); if (s !== sedang) return 'batal'; s.baru = !kenal.has(t.jenis) && pangkat < 2; kenal.add(t.jenis); tugas = t; $('ucapan').hidden = false; mulaiSabar(); tampilUcapan(t); await jalankan(t); if (s !== sedang) return 'batal';
      sabar = null; sorot(false); target = null; pesan(''); $('maju').firstChild.style.width = (i + 1) / daftar.length * 100 + '%'; if (t.pulang) await tamuPulang(); s.beres = i + 1;
    }
    return 'menang';
  })();
  const hasil = await Promise.race([main, kalah]); if (hasil === 'batal' || s !== sedang) return; if (hasil === 'kalah') await tunggu(1500); tutup(s, daftar);
}
function berhenti() { sedang = null; tugas = null; sabar = null; target = null; pemutar.henti(); bersihTumpukan(); noda?.forEach((n) => adegan.remove(n.m)); noda = null; $('noda').innerHTML = ''; Aku.antre = null; kanvas.onpointerdown = null; bAda = false; Object.assign(BOS.b, { x: 16, z: 30, rute: [], tiba: null }); $('atas').hidden = $('label').hidden = true; $('panel').innerHTML = ''; pesan(''); mundur(); }
let pamer = '';
function tutup(s, daftar) {
  const h = hitungHasil({ tugas: s.beres || 0, salah: s.salah, bantuan: s.bantuan, nyawa: s.nyawa, pangkat: s.pangkat, beres: tugasBeres }); berhenti(); bunyi.koin(); simpan(catatShift(game, h, Date.now())); const p = pangkatDari(game.bintang), naik = p > s.pangkat, lanjut = PANGKAT[p + 1];
  $('potret').innerHTML = warnaOllie(maskot(h.lulus ? 'party' : 'oops', 96)); muka(Aku, h.lulus ? 'senang' : 'kesal', h.lulus ? 2 : 0); $('judul').textContent = naik ? 'Naik pangkat!' : h.lulus ? 'Shift selesai!' : 'Istirahat dulu, ya';
  $('gaji').innerHTML = `Gaji <b>${h.gaji} koin</b>${tugasBeres ? ' (dobel, tugas harianmu beres)' : ''}. ${naik ? `Sekarang kamu <b lang="ja">${ruby(PANGKAT[p].jp)}</b>. ${PANGKAT[p].baru}` : h.lulus ? (lanjut ? `${lanjut.bintang - game.bintang} bintang lagi jadi ${lanjut.id.toLowerCase()}.` : 'Kamu sudah di pangkat tertinggi.') : 'Kata yang merah coba dibaca lagi.'}`;
  $('bintang').innerHTML = [1, 2, 3].map((n) => `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z" fill="${n <= h.bintang ? '#ffc800' : '#eadfce'}" stroke="#6b4a3a" stroke-width="1.400" stroke-linejoin="round"/></svg>`).join('');
  const kata = [...new Map(daftar.slice(0, Math.max(1, (s.beres || 0) + 1)).flatMap((t) => t.kata)).entries()].sort((a, b) => s.lupa.has(b[0]) - s.lupa.has(a[0])); $('kata').innerHTML = kata.map(([jp, id]) => `<div class="${s.lupa.has(jp) ? 'salah' : ''}"><b lang="ja">${tampil(jp)}</b><span>${aman(id)}</span></div>`).join(''); catat('game-selesai'); hasilAkhir = { h, p }; if (pengguna && !CONTOH) kirim = papan.catat(h, p).then((ya) => { if (ya) hasilAkhir = null; return ya; }); pamer = teksPamer({ bintang: h.bintang, pangkat: p, naik }); $('pamer').textContent = 'Pamerkan'; $('ajak').hidden = !!pengguna || !!CONTOH; $('selesai').hidden = false;
}

/* ---------- layar depan dan toko ---------- */
const GEMBOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.500"/><rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor"/></svg>', KOIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffc800" stroke="#b98a00" stroke-width="2"/><circle cx="12" cy="12" r="5.500" fill="none" stroke="#b98a00" stroke-width="2"/></svg>';
function awal() {
  const p = pangkatDari(game.bintang), n = PANGKAT[p + 1]; $('mulai').hidden = false; $('belanja').hidden = $('selesai').hidden = true; camTuju = 5.2; dekatTuju = 1.22; geserTuju = 0; miringTuju = 0.3; muka(Aku, 'senang');
  $('nama-kerja').textContent = 'Jaga ' + TK().nama.toLowerCase(); $('pangkat').innerHTML = `<b lang="ja">${ruby(PANGKAT[p].jp)}</b><span>${PANGKAT[p].id}</span>`; $('naik').innerHTML = n ? `<i style="width:${(game.bintang - PANGKAT[p].bintang) / (n.bintang - PANGKAT[p].bintang) * 100}%"></i>` : '<i style="width:100%"></i>'; $('naik').title = n ? `${n.bintang - game.bintang} bintang lagi` : ''; for (const e of document.querySelectorAll('.koin')) e.innerHTML = KOIN + saldo(game);
  $('tempat').innerHTML = Object.entries(TEMPAT_KERJA).map(([k, t]) => `<button data-t="${k}" aria-pressed="${k === tempat}" ${p < t.pangkat ? 'disabled' : ''}>${p < t.pangkat ? GEMBOK : ''}${t.nama}${p < t.pangkat ? `<small>${PANGKAT[t.pangkat].id}</small>` : ''}</button>`).join('');
  for (const b of $('tempat').children) b.onclick = () => { if (b.dataset.t !== tempat) { gantiTempat(b.dataset.t); tulisLs(kunci('konbini_tempat'), tempat); } awal(); };
  for (const b of document.querySelectorAll('[data-pekerja]')) b.setAttribute('aria-pressed', b.dataset.pekerja === pilihanku);
}
function belanja() {
  $('mulai').hidden = $('selesai').hidden = true; $('belanja').hidden = false; camTuju = 6.4; dekatTuju = 0.62; geserTuju = -1.2; miringTuju = 0.45; for (const e of document.querySelectorAll('.koin')) e.innerHTML = KOIN + saldo(game);
  const JUDUL = { baju: 'Seragam', topi: 'Topi', ollie: 'Topi Ollie', hias: 'Hiasan toko' }; $('barang-toko').innerHTML = Object.entries(JUDUL).map(([j, judul]) => `<h2>${judul}</h2><div class="kisi">${TOKO.filter((t) => t.jenis === j).map((t) => { const punya = game.beli.includes(t.id), pakaiKah = j === 'hias' ? game.pakai.hias.includes(t.id) : game.pakai[j] === t.id; return `<button data-b="${t.id}" aria-pressed="${pakaiKah}" ${!punya && saldo(game) < t.harga ? 'disabled' : ''}><i style="background:${Array.isArray(t.warna) ? t.warna[0] : t.warna || '#ffe3b8'}"></i><span>${t.nama}</span><b>${pakaiKah ? 'Dipakai' : punya ? 'Pakai' : KOIN + t.harga}</b></button>`; }).join('')}</div>`).join('');
  for (const b of $('barang-toko').querySelectorAll('[data-b]')) b.onclick = () => { const id = b.dataset.b, lama = game; simpan(game.beli.includes(id) ? pakai(game, id, Date.now()) : beli(game, id, Date.now())); if (lama !== game) bunyi.koin(); gantiAku(); gantiHias(); rautTutor = ''; const y = $('barang-toko').scrollTop; belanja(); $('barang-toko').scrollTop = y; muka(Aku, 'senang', 0.9); };
}
// iPhone: suara hanya terbuka oleh ketukan penuh (click), jadi jangan dibuka di pointerdown. Bila tetap ditolak, ketukan berikutnya mengulang ucapannya.
const bukaSuara = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { /* tanpa nada */ } pemutar.bukaKunci(); };
document.addEventListener('click', () => { ac?.resume(); if (terblokir && tugas) { terblokir = false; ulangi(); } }, true); $('kerja').onclick = $('lagi').onclick = () => { bukaSuara(); shift(); }; $('ke-toko').onclick = belanja; $('tutup-toko').onclick = $('ke-awal').onclick = awal;
$('keluar').onclick = () => { berhenti(); hapusTamu(); taruhMeja(null); pegang(Aku, null); Object.assign(Aku, kaki('kasir'), { rute: [] }); awal(); };
$('ajak').addEventListener('click', () => catat('game-daftar'));
$('pamer').onclick = async () => { const alamat = new URL('./', location.href.split(/[?#]/)[0]).href; catat('game-dibagikan'); try { if (navigator.share) return await navigator.share({ text: pamer, url: alamat }); await navigator.clipboard.writeText(`${pamer} ${alamat}`); $('pamer').textContent = 'Tersalin!'; } catch (e) { if (e.name !== 'AbortError') $('pamer').textContent = 'Belum bisa'; } };
let asalPapan = 'mulai'; async function bukaLayarPapan(asal) {
  if (asal) asalPapan = asal; $('mulai').hidden = $('selesai').hidden = true; $('papan-kerja').hidden = false; $('papan-ikut').hidden = $('papan-daftar').hidden = $('papan-keluar').hidden = true; $('papan-isi').innerHTML = '<p>Memuat...</p>'; await kirim; const r = await papan.lihat(); if ($('papan-kerja').hidden) return;
  if (r.galat) { $('papan-isi').innerHTML = `<p>${r.galat === 'segera' ? 'Peringkat segera dibuka.' : 'Peringkat belum bisa dimuat. Coba lagi sebentar lagi.'}</p>`; return; }
  $('papan-isi').innerHTML = isiPapan(r); $('papan-daftar').hidden = !!pengguna; $('papan-ikut').hidden = !pengguna || !!r.aku; $('papan-keluar').hidden = !r.aku; $('papan-keluar').textContent = 'Berhenti ikut peringkat'; if (!$('papan-nama').value) $('papan-nama').value = (pengguna || '').slice(0, 16); $('papan-isi').querySelector('.aku')?.scrollIntoView({ block: 'nearest' });
}
$('ke-papan').onclick = () => bukaLayarPapan('mulai'); $('ke-papan2').onclick = () => bukaLayarPapan('selesai'); $('tutup-papan').onclick = () => { $('papan-kerja').hidden = true; if (asalPapan === 'selesai') $('selesai').hidden = false; else awal(); };
$('papan-ikut').onsubmit = async (e) => { e.preventDefault(); $('papan-pesan').textContent = ''; $('papan-nama').blur(); const r = await papan.ikut($('papan-nama').value); if (!r?.ok) { $('papan-pesan').textContent = r?.pesan || 'Belum bisa. Coba lagi.'; return; } if (hasilAkhir) { const x = hasilAkhir; hasilAkhir = null; kirim = papan.catat(x.h, x.p); } bukaLayarPapan(); };
$('papan-keluar').onclick = async () => { const t = $('papan-keluar'); if (t.dataset.yakin) { delete t.dataset.yakin; await papan.keluar(); bukaLayarPapan(); } else { t.dataset.yakin = 1; t.textContent = 'Yakin? Bintang minggu ini hilang. Ketuk lagi'; } };
$('dengar').onclick = () => tugas && ulangi();
$('lihat-arti').onclick = () => { if (!terbuka) { terbuka = true; $('jp').innerHTML = $('jp').dataset.isi; $('lihat-arti').textContent = 'Arti'; if (sedang) sedang.bantuan++; return; } $('arti').hidden = !$('arti').hidden; document.body.classList.toggle('buka-furi', !$('arti').hidden); if (!$('arti').hidden && sedang) sedang.bantuan++; };
$('bantu').onclick = () => { if (!sedang || !target) return; sedang.bantuan++; if (!terbuka) { terbuka = true; $('jp').innerHTML = $('jp').dataset.isi; $('lihat-arti').textContent = 'Arti'; } $('arti').hidden = false; sorot(true); };
for (const b of document.querySelectorAll('[data-pekerja]')) b.onclick = () => { pilihanku = b.dataset.pekerja; gantiAku(); muka(Aku, 'senang', 0.9); tulisLs('konbini_pekerja', pilihanku); awal(); };
if (TK().pangkat > pangkatDari(game.bintang)) tempat = 'konbini'; gantiTempat(tempat); gantiAku(); gantiHias(); if (CONTOH) $('pulang').hidden = true; if (!pengguna) $('pulang').href = '../';
addEventListener('resize', ukur); ukur(); awal(); cam = camTuju; dekat = dekatTuju; geser = geserTuju; miring = miringTuju; $('kerja').disabled = false; requestAnimationFrame(putar);
window.__konbini = { get tugas() { return tugas; }, get target() { return target?.(); }, get tumpukan() { return tumpukan; }, get sedang() { return sedang; }, get beban() { return mesin.info.render; }, get audio() { return el.src; }, atur(g) { simpan(rapikan(g)); gantiAku(); gantiHias(); awal(); } };   // untuk tes otomatis
