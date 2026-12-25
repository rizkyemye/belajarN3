// Layar game "Jaga konbini": toko 3D (toko3d.mjs), percakapan dan tombol di HTML, Ollie sebagai tutor. Aturannya ada di app/js/konbini.mjs.
import { susunShift, hitungHasil, mendarat, ruby, polos, bacaan, BARANG, RAK, ATASAN, NYAWA } from '../app/js/konbini.mjs';
import { T, TEMPAT, bangunToko, barang3d, orang, peti, LEBAR_PETI, TINGGI_PETI } from './toko3d.mjs';
import { bangunKota } from './kota3d.mjs';
import { maskot } from '../app/js/maskot.mjs';
import { idKata } from '../app/js/dengar.mjs';

const SUARA = '../aset/suara/', $ = (id) => document.getElementById(id), kanvas = $('toko'), tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
await Promise.race([document.fonts.load('900 60px "Zen Maru Gothic"', 'いりぐち').catch(() => {}), tunggu(2500)]);

/* ---------- suara ---------- */
let ac = null;
const nada = (f, t = 0, d = 0.14, jenis = 'triangle', v = 0.16) => { if (!ac) return; const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t; o.type = jenis; o.frequency.setValueAtTime(f, s); a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(0.001, s + d); o.connect(a).connect(ac.destination); o.start(s); o.stop(s + d); };
const bunyi = { benar: () => { nada(660); nada(880, 0.1, 0.22); }, salah: () => { nada(220, 0, 0.18, 'square', 0.07); nada(165, 0.14, 0.26, 'square', 0.07); }, ambil: () => nada(520, 0, 0.09), pintu: () => { nada(784, 0, 0.3); nada(622, 0.22, 0.45); }, jatuh: () => nada(120, 0, 0.16, 'sine', 0.3), koin: () => { nada(988, 0, 0.1); nada(1319, 0.09, 0.3); } };
const ucap = (teks) => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(teks); u.lang = 'ja-JP'; u.rate = 0.9; speechSynthesis.speak(u); } catch { /* tanpa suara */ } };
let pemutar = null;
const ucapKata = (jp) => { const kana = bacaan(jp); try { pemutar?.pause(); pemutar = new Audio(`${SUARA}${idKata(kana)}-1.mp3`); pemutar.onerror = () => ucap(polos(jp)); pemutar.play().catch(() => {}); } catch { ucap(polos(jp)); } };

/* ---------- dunia ---------- */
const mesin = new T.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' }); mesin.shadowMap.enabled = true; mesin.shadowMap.type = T.PCFSoftShadowMap; mesin.toneMapping = T.NoToneMapping;
const { adegan, diMeja } = bangunToko(), kamera = new T.PerspectiveCamera(26, 1, 1, 220); let miring = 0.3, miringTuju = 0.3;
const kota = bangunKota(adegan);
const FOTO = {};                                                                                 // gambar barang untuk tombol, difoto dari model yang sama
{ const f = new T.Scene(), k = new T.PerspectiveCamera(16.5, 1, 0.1, 20), l = new T.DirectionalLight('#fff', 2.3); l.position.set(2, 5, 4); f.add(l, new T.HemisphereLight('#fff', '#f3dcc0', 2.2)); k.position.set(0.75, 1.5, 2.5); k.lookAt(0, 0.29, 0); mesin.setPixelRatio(1); mesin.setSize(200, 200, false); mesin.setClearColor('#e4f5ff', 1); for (const id of Object.keys(BARANG)) { const o = barang3d(id); f.add(o); mesin.render(f, k); FOTO[id] = kanvas.toDataURL('image/jpeg', 0.92); f.remove(o); } }
const kaki = (r) => { const [x, z] = TEMPAT[r]; return r === 'kasir' ? { x: -2.1, z: 2.3 } : { x, z: z + 1.35 }; }, TITIK_TAMU = { x: -1.35, z: 4.9 }, PINTU = { x: 2.5, z: 9.6 };

const aktor = (tubuh, data) => { const a = { x: 0, z: 0, rute: [], laju: 5.6, tiba: null, tubuh, bawa: null, ...data }; adegan.add(tubuh.akar); return a; };
const PEKERJA = {
  cowok: { rambut: 'ikal', warnaRambut: '#6b3f2a', baju: '#ffcf3f', lengan: '#ffffff', celana: '#3f6f8f', sepatu: '#ff6f61', celemek: '#2fa58c' },
  cewek: { rambut: 'kuncir', warnaRambut: '#3b2a4a', baju: '#ffcf3f', lengan: '#ffffff', celana: '#7a5bb0', rok: true, sepatu: '#ff6f61', celemek: '#2fa58c' },
};
const TAMU = [
  { rambut: 'kerudung', warnaRambut: '#b79be8', baju: '#f5e6ff', celana: '#7a5bb0', rok: true, kulit: '#e8b088' }, { rambut: 'botak', warnaRambut: '#d9d9e0', baju: '#8a6a4a', celana: '#5b5b66', kulit: '#f0c7a0', kacamata: true, tinggi: 0.94 },
  { rambut: 'bob', warnaRambut: '#c0592f', baju: '#ff7fb0', celana: '#ffffff', rok: true }, { rambut: 'pendek', warnaRambut: '#22222c', baju: '#4d5f8f', celana: '#39425e', sepatu: '#3a2a22', kacamata: true, tinggi: 1.05 },
  { rambut: 'cepol', warnaRambut: '#e8e4ec', baju: '#d98aa8', celana: '#8a5a72', rok: true, tinggi: 0.92 }, { rambut: 'pendek', warnaRambut: '#5b3a22', baju: '#58cc02', celana: '#3d6fb0', topi: '#ff4b4b', tinggi: 0.78 },
];
let Aku = null, Tamu = null, pilihanku = 'cowok';
const gantiAku = (k) => { const l = Aku; if (l) adegan.remove(l.tubuh.akar); pilihanku = k; Aku = aktor(orang(PEKERJA[k]), l ? { x: l.x, z: l.z } : kaki('kasir')); };
gantiAku('cowok');
const TEMPAT_BOS = { tencho: { x: 1.05, z: -0.5 }, ryouri: { x: 1.1, z: -4.2 }, shacho: { x: 0.75, z: 3.4 } }, BOS = {
  tencho: aktor(orang({ rambut: 'pendek', warnaRambut: '#8a8a94', baju: '#ffffff', celana: '#4a3f5a', celemek: '#d9483b', kumis: true, topi: '#d9483b', tinggi: 1.06 }), TEMPAT_BOS.tencho),
  ryouri: aktor(orang({ rambut: 'bob', warnaRambut: '#3a2a22', baju: '#ffffff', celana: '#39425e', celemek: '#f4f0e6', koki: true }), TEMPAT_BOS.ryouri),
  shacho: aktor(orang({ rambut: 'pendek', warnaRambut: '#2b2b35', baju: '#2f3a5c', celana: '#2f3a5c', sepatu: '#2a1f1a', dasi: '#e2452f', kumis: true, gemuk: 1.16, tinggi: 1.1 }), { x: 2.5, z: 30 }),
};
let shachoAda = false; const yangMinta = () => tugas && (tugas.siapa === 'tamu' ? Tamu : BOS[tugas.siapa]);
const Pengunjung = aktor(orang(TAMU[3]), { x: 3.4, z: 1.2, laju: 1.7 });
const jalan = (a, ...titik) => new Promise((r) => { a.rute = titik; a.tiba = r; });
const keRak = async (a, r) => { const k = kaki(r); await jalan(a, { x: -0.75, z: a.z }, { x: -0.75, z: k.z }, k); a.tubuh.arah = 0; };
const muka = (a, m, sorak = 0) => { if (!a) return; a.tubuh.setMuka(m); a.tubuh.sorak = sorak; };
function pegang(a, id) { a.bawa = id; a.tubuh.tangan.clear(); if (id) a.tubuh.tangan.add(barang3d(id, 1.35)); }
function taruhMeja(ids) { diMeja.clear(); (ids || []).forEach((id, i) => { const o = barang3d(id, 0.95); o.position.x = i * 0.62 - (ids.length - 1) * 0.31; diMeja.add(o); }); }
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
function aturPeti(t) { t.model?.forEach((m) => panggung.remove(m)); t.model = t.pilihan.map((id) => { const m = peti(id, WARNA_PETI[t.jadi.length % 4]); panggung.add(m); return m; }); }
function langkahTumpuk(dt) {
  const t = tumpukan, alas = 0.24 + t.jadi.length * TINGGI_PETI, tuju = Math.max(0, t.jadi.length - 1) * TINGGI_PETI * 0.8; kamTumpuk += (tuju - kamTumpuk) * Math.min(1, dt * 5); const atas = TINGGI_GANTUNG + kamTumpuk;
  if (!t.jatuh) { t.fase += dt * (1.45 + t.jadi.length * 0.12); const arah = Math.sign(Math.cos(t.fase)); if (arah !== t.arah) { t.arah = arah; t.ke = (t.ke + 1) % t.pilihan.length; } t.x = Math.sin(t.fase) * 2.5; t.model?.forEach((m, i) => { m.visible = i === t.ke; m.position.set(t.x, atas, 0); m.rotation.z = Math.cos(t.fase) * 0.07; }); }
  else { const j = t.jatuh, m = j.m; j.v += 26 * dt; j.y -= j.v * dt; if (j.gagal) { m.rotation.z -= dt * 4 * j.sisi; j.x += j.sisi * 3.4 * dt; if (j.y < -6) t.beres(); } else { m.rotation.z *= 0.8; if (j.y <= alas) { j.y = alas; m.rotation.z = 0; t.beres(); } } m.position.set(j.x, j.y, 0); }
  const ux = t.jatuh ? t.x : t.x, uy = atas + TINGGI_PETI + 0.1; kait.position.set(ux, uy, 0); const by = uy + 9; tali.position.set(ux / 2, (uy + by) / 2, 0); tali.scale.y = Math.hypot(ux, by - uy); tali.rotation.z = Math.atan2(ux, by - uy);
}

/* ---------- putaran ---------- */
let noda = null, sabar = null, akhir = 0, cam = 0, camTuju = 0, dekat = 1, dekatTuju = 1, geser = 0, geserTuju = 0, sedang = null, tugas = null, target = null;   // target = elemen yang benar, untuk petunjuk
const v3 = new T.Vector3(), keLayar = (x, y, z) => { v3.set(x, y, z).project(kamera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
const UJI = location.hash === '#uji'; if (UJI) mesin.shadowMap.enabled = false;            // tes otomatis tanpa kartu grafis
function ukur() { mesin.setPixelRatio(UJI ? 0.4 : Math.min(2, devicePixelRatio || 1)); mesin.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); }
let muat = 1, turun = 0;                                                                        // semua papan nama harus terlihat di antara percakapan dan Ollie
function pasKamera(dt) {
  if (tumpukan || camTuju || !sedang) { muat += (1 - muat) * Math.min(1, dt * 5); turun += (0 - turun) * Math.min(1, dt * 5); return; }
  const y = (r, t, z) => keLayar(TEMPAT[r][0], t, TEMPAT[r][1] + z)[1] - turun, atas = Math.max(120, $('ucapan').getBoundingClientRect().bottom) + 30, bawah = innerHeight - 122, a = y('roti', 2.75, 0.45), b = y('kasir', 0.5, 0.6);
  const f = Math.max(1, muat * (b - a) / (bawah - atas)), p = innerHeight / 2, a2 = p + (a - p) * muat / f; muat += (f - muat) * Math.min(1, dt * 6); turun += (Math.max(0, atas - a2) - turun) * Math.min(1, dt * 6);
}
function aturKamera() {
  const t2 = Math.tan(kamera.fov * Math.PI / 360) * 2;
  if (tumpukan) { const d = Math.max(11.5 / (t2 * Math.max(kamera.aspect, 0.4)) * 0.72, 13 / t2); kamera.position.set(JAUH, 4.6 + kamTumpuk + d * 0.16, d); kamera.lookAt(JAUH, 3.9 + kamTumpuk, 0); return; }
  const d = Math.max(11.9 / (t2 * kamera.aspect), 17 / t2) * dekat * muat, z = -2.9 + cam + (kamera.aspect > 0.8 ? 1.2 : 0); kamera.position.set(geser, Math.sin(miring) * d, z + Math.cos(miring) * d); kamera.lookAt(geser, 0, z);
}
function letakLabel() { if (noda) [...$('noda').children].forEach((b, i) => { const [a, c] = keLayar(noda[i].x, 0, noda[i].z); b.style.left = a + 'px'; b.style.top = c + 'px'; }); for (const b of $('label').children) { const r = b.dataset.r, [x, z] = TEMPAT[r], [a, c] = r === 'kasir' ? keLayar(x - 1.05, 0.5, z + 0.6) : keLayar(x, 2.75, z + 0.45); b.style.left = a + 'px'; b.style.top = c + 'px'; } const p = !tumpukan && sabar && yangMinta(), c = $('cincin'); c.hidden = !p; if (p) { const [a, e] = keLayar(p.x + 0.75, 2.75, p.z), s = Math.max(0, sabar.sisa / sabar.penuh); c.style.left = a + 'px'; c.style.top = e + 'px'; c.style.background = `conic-gradient(${s > 0.55 ? '#58cc02' : s > 0.28 ? '#ffb000' : '#ff4b4b'} ${s * 360}deg,#e2d3bd 0)`; c.dataset.m = s > 0.55 ? 'a' : s > 0.28 ? 'b' : 'c'; if (s < 0.28 && p.tubuh.muka === 'biasa') p.tubuh.setMuka('kesal'); } }
function putar(ms) {
  const dt = Math.min(0.05, (ms - akhir) / 1000 || 0); akhir = ms; cam += (camTuju - cam) * Math.min(1, dt * 5); dekat += (dekatTuju - dekat) * Math.min(1, dt * 5); geser += (geserTuju - geser) * Math.min(1, dt * 5); miring += (miringTuju - miring) * Math.min(1, dt * 4);
  if (sabar && !document.hidden) { sabar.sisa -= dt; if (sabar.sisa < sabar.penuh * 0.35 && !sabar.petunjuk) { sabar.petunjuk = true; sorot(true); } if (sabar.sisa <= 0) { sabar.sisa = sabar.penuh; kurang('Kelamaan, jadi kesal. Ikuti yang berkedip.'); sorot(true); } }
  for (const a of [Aku, ...Object.values(BOS), Pengunjung, Tamu]) if (a) langkah(a, dt); kota.gerak(dt); if (!Pengunjung.rute.length && Math.random() < dt * 0.25) Pengunjung.rute = [{ x: 2.6 + Math.random() * 1.7, z: 0.5 + Math.random() * 2.6 }];
  if (tumpukan) langkahTumpuk(dt); pasKamera(dt); if (Math.abs(turun) > 0.5) kamera.setViewOffset(innerWidth, innerHeight, 0, -turun, innerWidth, innerHeight); else kamera.clearViewOffset(); aturKamera(); kamera.updateMatrixWorld(); letakLabel(); mesin.render(adegan, kamera); requestAnimationFrame(putar);
}

/* ---------- alur shift ---------- */
const HATI = '<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1 10 3 6c2-4 7-3 9 0c2-3 7-4 9 0c2 4 0 8-9 15z" fill="#ff4b4b" stroke="#6b4a3a" stroke-width="1.800"/></svg>';
const kenal = new Set();                                                                          // jenis tugas yang sudah pernah dicoba; yang baru langsung diberi petunjuk
const SABAR = 34;
let rautTutor = '';
function tutor(raut) { if (rautTutor === raut) return; rautTutor = raut; $('ollie').innerHTML = maskot(raut, 84); }
function pesan(t, salah = false) { $('pesan').textContent = t || ''; $('tutor').hidden = !t; $('pesan').classList.toggle('salah', salah); tutor(salah ? 'oops' : 'happy'); }
function sorot(ya) { document.querySelectorAll('.sorot').forEach((e) => e.classList.remove('sorot')); if (ya && target) target()?.classList.add('sorot'); }
function gambarNyawa() { $('nyawa').innerHTML = HATI.repeat(NYAWA); [...$('nyawa').children].forEach((h, i) => h.classList.toggle('habis', i >= sedang.nyawa)); $('nyawa').setAttribute('aria-label', `Nyawa ${sedang.nyawa} dari ${NYAWA}`); }
function kurang(t) { sedang.nyawa--; sedang.salah++; tugas.kata.forEach(([k]) => sedang.lupa.add(k)); muka(yangMinta(), 'kesal'); setTimeout(() => { const y = yangMinta(); if (y?.tubuh.muka === 'kesal') muka(y, 'biasa'); }, 1500); bunyi.salah(); muka(Aku, 'kesal'); pesan(t, true); $('ucapan').classList.remove('goyang'); void $('ucapan').offsetWidth; $('ucapan').classList.add('goyang'); gambarNyawa(); if (sedang.nyawa <= 0) sedang.gagal(); else { const s = sedang; setTimeout(() => { if (sedang === s) muka(Aku, 'biasa'); }, 1300); } }
const namai = (s) => { const a = ATASAN[s]; $('siapa').innerHTML = a ? `${ruby(a.jp)} (${a.id})` : 'お客さん (tamu)'; };
function tampilUcapan(t) { namai(t.siapa); $('jp').innerHTML = ruby(t.jp); $('arti').textContent = t.arti; $('arti').hidden = true; $('lihat-arti').hidden = false; ucap(polos(t.jp)); }
const mulaiSabar = () => { sabar = { sisa: SABAR, penuh: SABAR }; };
const tungguRak = (benar, boleh, keliru) => new Promise((r) => {
  target = () => document.querySelector(`#label [data-r="${benar[0]}"]`); if (sedang.baru) sorot(true);
  for (const b of $('label').children) { b.disabled = !boleh.includes(b.dataset.r); b.onclick = () => { if (benar.includes(b.dataset.r)) { sorot(false); pesan(''); for (const x of $('label').children) { x.disabled = true; x.onclick = null; } r(b.dataset.r); } else { kurang(keliru(b.dataset.r)); ucapKata(RAK[b.dataset.r].jp); } }; }
});
const pilihan = (opsi, benar, keliru) => new Promise((r) => {
  $('panel').innerHTML = opsi.map((o) => `<button class="pilih kotak" lang="ja">${ruby(o)}</button>`).join(''); const t = [...$('panel').children]; target = () => t[opsi.indexOf(benar)]; if (sedang.baru) sorot(true);
  t.forEach((b, i) => { b.onclick = async () => { if (opsi[i] !== benar) { b.classList.add('keliru'); b.disabled = true; return kurang(keliru(opsi[i])); } sorot(false); b.classList.add('benar'); t.forEach((x) => { x.disabled = true; }); ucap(polos(benar)); bunyi.benar(); r(); }; });
});
const pilihBarang = (isi, benar) => new Promise((r) => {
  $('panel').innerHTML = `<div class="rak kotak">${isi.map((i) => `<button class="barang kotak" lang="ja"><img src="${FOTO[i]}" alt=""><span>${ruby(BARANG[i].jp)}</span></button>`).join('')}</div>`; const t = [...$('panel').querySelectorAll('.barang')]; target = () => t[isi.indexOf(benar)]; if (sedang.baru) sorot(true);
  t.forEach((b, i) => { b.onclick = async () => { ucapKata(BARANG[isi[i]].jp); if (isi[i] !== benar) { b.classList.add('keliru'); b.disabled = true; return kurang(`${polos(BARANG[isi[i]].jp)} itu ${BARANG[isi[i]].id}.`); } sorot(false); b.classList.add('benar'); bunyi.ambil(); await tunggu(450); $('panel').innerHTML = ''; r(); }; });
});
const SEMUA = Object.keys(RAK);
async function jalankan(t) {
  $('label').hidden = t.jenis === 'pilih';
  if (t.jenis === 'pilih') { camTuju = 6.4; dekatTuju = 0.72; geserTuju = -1.3; const lain = (o) => `${polos(o)} artinya "${t.opsi.find((x) => x.jp === o).arti}"`; pesan(t.petunjuk || (t.harga ? `Harganya ¥${t.harga}. Sebutkan ke tamu.` : t.siapa === 'tamu' ? 'Kamu yang jawab. Pilih kalimatnya.' : 'Dia bicara santai, tapi kamu jawab sopan, ya.')); await pilihan(t.opsi.map((o) => o.jp), t.benar, lain); muka(yangMinta(), 'senang'); sabar = null; pesan(`"${t.artiBenar}"`); await tunggu(1500); $('panel').innerHTML = ''; camTuju = 0; dekatTuju = 1; geserTuju = 0; }
  if (t.jenis === 'tunjuk') { pesan('Tunjukkan tempatnya. Ketuk papan nama raknya.'); await tungguRak([t.rak], SEMUA, (r) => `Itu ${polos(RAK[r].jp)} (${RAK[r].id}).`); bunyi.benar(); muka(Tamu, 'senang'); sabar = null; ucap(`${polos(RAK[t.rak].jp)}です。`); pesan(`${polos(RAK[t.rak].jp)}です。`); await tunggu(1500); }
  if (t.jenis === 'ambil') {
    const sisa = [...t.daftar], ke = (r) => `Itu ${polos(RAK[r].jp)} (${RAK[r].id}). Baca lagi permintaannya.`;
    while (sisa.length) { pesan(t.daftar.length > 1 ? `Ada dua barang. ${sisa.length > 1 ? 'Ambil satu-satu.' : 'Tinggal satu lagi.'}` : 'Ke mana dulu? Ketuk papan namanya.'); const r = await tungguRak(sisa.map((d) => d.dari), SEMUA, ke), d = sisa.splice(sisa.findIndex((x) => x.dari === r), 1)[0]; await keRak(Aku, r); pesan('Ambil barang yang diminta.'); await pilihBarang(d.isi, d.barang); pegang(Aku, d.barang); }
    pesan(t.ke === 'kasir' ? 'Bawa ke kasir (レジ).' : 'Sekarang taruh di mana?'); await tungguRak([t.ke], SEMUA, ke); await keRak(Aku, t.ke); pegang(Aku, null); if (t.ke === 'kasir') taruhMeja(t.daftar.map((d) => d.barang)); await senang(t); if (t.siapa !== 'tamu') taruhMeja(null);
  }
  if (t.jenis === 'bersih') await bersih(t);
  if (t.jenis === 'tumpuk') await tumpuk(t);
}
async function senang(t) {                                                                        // atasan memuji santai, tamu senang
  const puji = ATASAN[t.siapa]?.puji, u = puji ? puji[Math.floor(Math.random() * puji.length)] : 'どうも！'; sabar = null; bunyi.benar(); muka(yangMinta(), 'senang'); muka(Aku, 'senang', 1); $('jp').innerHTML = ruby(u); $('arti').hidden = true; ucap(polos(u)); pesan('Sip!'); tutor('cheer'); await tunggu(1500); muka(Aku, 'biasa'); if (puji) muka(yangMinta(), 'biasa');
}
const NODA = [[-0.8, 0.9], [2.6, 3.9], [3.6, 0.6], [-0.6, 5.9], [-0.7, -3.9], [2.2, 1.7], [2, 5.8]];
async function bersih(t) {
  const daftar = [...NODA].sort(() => Math.random() - 0.5).slice(0, t.noda).map(([x, z]) => { const m = new T.Group(); for (const [a, b, r] of [[0, 0, 0.42], [0.34, 0.12, 0.26], [-0.3, 0.16, 0.22], [0.1, -0.28, 0.2]]) { const c = new T.Mesh(new T.CircleGeometry(r, 20), new T.MeshLambertMaterial({ color: '#b98a5a', depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); c.rotation.x = -Math.PI / 2; c.position.set(a, 0.02, b); m.add(c); } m.position.set(x, 0, z); adegan.add(m); return { x, z, m }; });
  pesan(`Ketuk ${t.noda} noda di lantai buat dipel.`); const s = sedang; $('label').hidden = true; $('noda').innerHTML = daftar.map((_, i) => `<button aria-label="Noda ${i + 1}"></button>`).join(''); noda = daftar; target = () => $('noda').querySelector('button:not([hidden])'); if (sedang.baru) sorot(true);
  await new Promise((r) => { [...$('noda').children].forEach((b, i) => { b.onclick = async () => { b.hidden = true; const n = daftar[i]; Aku.antre = (Aku.antre || Promise.resolve()).then(async () => { if (sedang !== s) return; await jalan(Aku, { x: n.x - 0.7, z: n.z + 0.1 }); Aku.tubuh.arah = 0.6; bunyi.ambil(); for (let k = 0; k < 6; k++) { n.m.scale.multiplyScalar(0.68); await tunggu(70); } adegan.remove(n.m); n.beres = true; if (daftar.every((d) => d.beres)) r(); else if (sedang?.baru) sorot(true); }); }; }); });
  $('label').hidden = false; $('noda').innerHTML = ''; noda = null; await senang(t); await jalan(Aku, { x: -0.75, z: 2.3 }, kaki('kasir')); Aku.tubuh.arah = 0;
}
async function tumpuk(t) {
  sabar = null; await tunggu(2300); $('label').hidden = true; const lain = Object.keys(BARANG); kamTumpuk = 0; tumpukan = { jadi: [], fase: 0, arah: 1, ke: 0, x: 0, pilihan: [], model: null, jatuh: null, beres: null };
  for (const id of t.urutan) {
    const acak = lain.filter((x) => x !== id).sort(() => Math.random() - 0.5).slice(0, 2); tumpukan.pilihan = [acak[0], id, acak[1]]; tumpukan.ke = 0; aturPeti(tumpukan); namai(t.siapa); $('jp').innerHTML = `次[つぎ]は ${BARANG[id].jp}！`.replace(/.*/, (s) => ruby(s)); $('arti').textContent = `Berikutnya ${BARANG[id].id}!`; $('arti').hidden = true; ucapKata(BARANG[id].jp);
    for (let ok = false; !ok;) {
      pesan('Ketuk layar saat isinya cocok dan posisinya pas di tengah.');
      const pilih = await new Promise((r) => { kanvas.onpointerdown = () => { kanvas.onpointerdown = null; r({ id: tumpukan.pilihan[tumpukan.ke], x: tumpukan.x, m: tumpukan.model[tumpukan.ke] }); }; });
      const alas = tumpukan.jadi.at(-1)?.x ?? 0, cocok = pilih.id === id, pas = mendarat(pilih.x, alas, LEBAR_PETI); ok = cocok && pas;
      await new Promise((r) => { tumpukan.beres = r; tumpukan.jatuh = { ...pilih, y: pilih.m.position.y, v: 0, gagal: !ok, sisi: pilih.x < alas ? -1 : 1 }; }); tumpukan.jatuh = null;
      if (ok) { tumpukan.jadi.push(pilih); tumpukan.model = tumpukan.model.filter((m) => m !== pilih.m); bunyi.jatuh(); bunyi.benar(); tutor('cheer'); await tunggu(450); } else if (!cocok) { kurang(`Itu isinya ${BARANG[pilih.id].id}.`); await tunggu(1300); } else { bunyi.jatuh(); pesan('Isinya benar, tapi kurang ke tengah. Coba lagi.', true); await tunggu(1100); }
    }
  }
  pesan('Rapi semua!'); bunyi.koin(); await tunggu(1100); bersihTumpukan(); $('label').hidden = false;
}
function bersihTumpukan() { if (!tumpukan) return; tumpukan.jadi.forEach((j) => panggung.remove(j.m)); tumpukan.model?.forEach((m) => panggung.remove(m)); if (tumpukan.jatuh) panggung.remove(tumpukan.jatuh.m); tumpukan = null; }
async function panggilShacho(perlu) { const b = BOS.shacho; if (perlu && !shachoAda) { shachoAda = true; Object.assign(b, PINTU); bunyi.pintu(); await jalan(b, { x: 2.5, z: 5.6 }, TEMPAT_BOS.shacho); b.tubuh.arah = -0.35; } else if (!perlu && shachoAda) { shachoAda = false; jalan(b, { x: 2.5, z: 5.6 }, PINTU, { x: 16, z: 9.6 }, { x: 16, z: 30 }); } }
let urutTamu = 0; const hapusTamu = () => { if (Tamu) adegan.remove(Tamu.tubuh.akar); Tamu = null; };
async function tamuMasuk() { hapusTamu(); const n = [0, 1, 2, 4, 5][urutTamu++ % 5]; Tamu = aktor(orang(TAMU[n]), { ...PINTU, laju: 4.6 }); const saya = Tamu; bunyi.pintu(); await jalan(saya, { x: 2.5, z: TITIK_TAMU.z }, TITIK_TAMU); saya.tubuh.arah = -1.05; }
async function tamuPulang() { const saya = Tamu; muka(saya, 'senang'); taruhMeja(null); await jalan(saya, { x: 2.5, z: TITIK_TAMU.z }, PINTU); if (Tamu === saya) hapusTamu(); }
async function shift() {
  const daftar = susunShift(); Object.assign(Aku, kaki('kasir'), { rute: [] }); Aku.tubuh.arah = 0; pegang(Aku, null); muka(Aku, 'biasa'); hapusTamu(); taruhMeja(null); bersihTumpukan(); sabar = null; camTuju = 0; dekatTuju = 1; geserTuju = 0; miringTuju = 0.68;
  let gagal; const kalah = new Promise((r) => { gagal = r; }); const s = sedang = { nyawa: NYAWA, salah: 0, bantuan: 0, ke: 0, lupa: new Set(), gagal: () => gagal('kalah') };
  $('mulai').hidden = $('selesai').hidden = true; $('atas').hidden = false; $('label').hidden = false; $('panel').innerHTML = ''; pesan(''); gambarNyawa(); $('maju').firstChild.style.width = 0;
  const main = (async () => {
    for (let i = 0; i < daftar.length; i++) {
      s.ke = i; const t = daftar[i]; $('ucapan').hidden = true; if (t.masuk) await tamuMasuk(); await panggilShacho(t.siapa === 'shacho'); if (s !== sedang) return 'batal'; s.baru = !kenal.has(t.jenis); kenal.add(t.jenis); tugas = t; $('ucapan').hidden = false; tampilUcapan(t); mulaiSabar(); await jalankan(t); if (s !== sedang) return 'batal';
      sabar = null; sorot(false); target = null; pesan(''); $('maju').firstChild.style.width = (i + 1) / daftar.length * 100 + '%'; if (t.pulang) await tamuPulang(); s.beres = i + 1;
    }
    return 'menang';
  })();
  const hasil = await Promise.race([main, kalah]); if (hasil === 'batal' || s !== sedang) return; if (hasil === 'kalah') await tunggu(1400); tutup(s, daftar);
}
function berhenti() { sedang = null; tugas = null; sabar = null; target = null; bersihTumpukan(); noda?.forEach((n) => adegan.remove(n.m)); noda = null; $('noda').innerHTML = ''; Aku.antre = null; kanvas.onpointerdown = null; shachoAda = false; Object.assign(BOS.shacho, { x: 16, z: 30, rute: [], tiba: null }); $('atas').hidden = $('label').hidden = true; $('panel').innerHTML = ''; camTuju = 0; dekatTuju = 1; geserTuju = 0; pesan(''); try { speechSynthesis.cancel(); } catch { /* tidak ada */ } }
function tutup(s, daftar) {
  const h = hitungHasil({ tugas: s.beres || 0, salah: s.salah, bantuan: s.bantuan, nyawa: s.nyawa }); berhenti(); bunyi.koin();
  $('potret').innerHTML = maskot(h.lulus ? 'party' : 'oops', 104); muka(Aku, h.lulus ? 'senang' : 'kesal', h.lulus ? 2 : 0); $('judul').textContent = h.lulus ? 'Shift selesai!' : 'Istirahat dulu, ya'; $('gaji').textContent = h.lulus ? `Gaji hari ini ${h.gaji} koin. Salah ${s.salah} kali.` : `Dapat ${h.gaji} koin. Kata yang merah coba dibaca lagi.`;
  $('bintang').innerHTML = [1, 2, 3].map((n) => `<svg viewBox="0 0 24 24"><path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z" fill="${n <= h.bintang ? '#ffc800' : '#eadfce'}" stroke="#6b4a3a" stroke-width="1.400" stroke-linejoin="round"/></svg>`).join('');
  const kata = [...new Map(daftar.slice(0, Math.max(1, (s.beres || 0) + 1)).flatMap((t) => t.kata)).entries()].sort((a, b) => s.lupa.has(b[0]) - s.lupa.has(a[0])); $('kata').innerHTML = kata.map(([jp, id]) => `<button class="${s.lupa.has(jp) ? 'salah' : ''}"><b lang="ja">${ruby(jp)}</b><span>${id}</span></button>`).join(''); [...$('kata').children].forEach((b, i) => { b.onclick = () => ucapKata(kata[i][0]); }); $('selesai').hidden = false;
}

$('label').innerHTML = Object.keys(RAK).map((r) => `<button data-r="${r}" lang="ja" disabled>${ruby(RAK[r].jp)}</button>`).join(''); $('label').hidden = true;
const buka = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { /* tanpa suara */ } shift(); };
$('kerja').onclick = $('lagi').onclick = buka; $('keluar').onclick = () => { berhenti(); hapusTamu(); taruhMeja(null); pegang(Aku, null); Object.assign(Aku, kaki('kasir'), { rute: [] }); awal(); };
$('dengar').onclick = () => tugas && ucap($('jp').innerHTML.replace(/<rt>.*?<\/rt>/g, '').replace(/<[^>]+>/g, '')); $('lihat-arti').onclick = () => { $('arti').hidden = !$('arti').hidden; if (!$('arti').hidden && sedang) sedang.bantuan++; };
$('bantu').onclick = () => { if (!sedang || !target) return; sedang.bantuan++; $('arti').hidden = false; sorot(true); };
function awal() { $('mulai').hidden = false; camTuju = 5.2; dekatTuju = 1.22; geserTuju = 0; miringTuju = 0.3; muka(Aku, 'senang'); }
for (const b of document.querySelectorAll('[data-pekerja]')) b.onclick = () => { gantiAku(b.dataset.pekerja); muka(Aku, 'senang', 0.9); document.querySelectorAll('[data-pekerja]').forEach((x) => x.setAttribute('aria-pressed', x === b)); try { localStorage.setItem('konbini_pekerja', b.dataset.pekerja); } catch { /* tidak disimpan */ } };
try { document.querySelector(`[data-pekerja="${localStorage.getItem('konbini_pekerja')}"]`)?.click(); } catch { /* tidak tersimpan */ }
addEventListener('resize', ukur); ukur(); awal(); cam = camTuju; dekat = dekatTuju; geser = geserTuju; miring = miringTuju; $('kerja').disabled = false; requestAnimationFrame(putar);
window.__konbini = { get tugas() { return tugas; }, get target() { return target?.(); }, get tumpukan() { return tumpukan; }, get sedang() { return sedang; }, get beban() { return mesin.info.render; } };   // untuk tes otomatis
