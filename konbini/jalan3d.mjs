// Dunia perjalanan ke tempat kerja: jalan perumahan dengan persimpangan, penyeberangan, lalu (untuk stasiun) peron dan isi kereta.
// Langkahnya dibuat app/js/perjalanan.mjs; percakapan dan tombolnya di main.mjs.
import { T, M, G, buat, bola, balok, tabung, kelompok, papan, gabung, orang } from './toko3d.mjs';
import { kubahLangit, cakrawala } from './langit.mjs';
import { JALUR } from '../app/js/lari.mjs';
import { gedung, sakura, tiang, mesinMinum, kotakPos, sepeda, mobil, pejalan } from './kota3d.mjs';

const di = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; }, satu = (a) => a[Math.floor(Math.random() * a.length)], PUTAR = { kiri: Math.PI / 2, lurus: 0, kanan: -Math.PI / 2 };
const LEBAR = 5.4;
const TOKO = { pos: ['郵便局', '#e2452f', '#fff1dc'], bank: ['銀行', '#1c5fc4', '#e3ecf7'], bunga: ['花屋', '#ff5fa8', '#eaffdc'], buku: ['本屋', '#1c7fc4', '#dff0ff'], sakit: ['病院', '#2fa58c', '#ffffff'], taman: ['公園', '#4c9a2a', '#cfeeb0'] }, TUJUAN = { konbini: ['コンビニ', '#58a700', '#fff4dc'], ramen: ['ラーメン', '#d9483b', '#ffe9c9'], eki: ['駅', '#1c7fc4', '#eef4f8'] };
const RUMAH = [['#fff1dc', '#5b4a48'], ['#dff0ff', '#3f6f8f'], ['#ffe3ec', '#8a5a72'], ['#eaffdc', '#6a8f4a'], ['#f6e6d2', '#7a5238'], ['#e8e4f6', '#4a5a78']];
const rumah = (i) => { const [d, a] = RUMAH[i % RUMAH.length]; return gedung(3.4, [3.6, 4.4, 5.2][i % 3], 3, d, a, '', a, i % 2 ? 'genteng' : 'rata'); };
/** Bangunan patokan di sudut jalan dengan papan nama yang menghadap pejalan. `s` = -1 kiri, 1 kanan. */
function patokan(k, s) {
  const [nama, warna, dinding] = TOKO[k], g = kelompok(); if (k === 'taman') { g.add(balok(3.4, 0.14, 3.4, '#8fcf6a', 0, 0.07, 0), di(sakura(0.95), 0.4 * s, 0, -0.6), di(sakura(0.7, '#8fdc6a'), -0.7 * s, 0, 0.8), balok(1.4, 0.12, 0.4, '#a9713f', 0.3, 0.55, 1.2), balok(0.1, 0.5, 0.3, '#5b3f33', -0.2, 0.3, 1.2), balok(0.1, 0.5, 0.3, '#5b3f33', 0.8, 0.3, 1.2)); }
  else { g.add(di(gedung(3.4, 4.8, 3.2, dinding, warna, nama, warna), 0, 0, 0, -s * Math.PI / 2)); if (k === 'bunga') for (let i = 0; i < 5; i++) g.add(tabung(0.16, 0.12, 0.3, '#e07a4a', -s * 1.9, 0.15, -1.2 + i * 0.6), bola(0.2, satu(['#ff5fa8', '#ffd84d', '#ff7a3d']), -s * 1.9, 0.42, -1.2 + i * 0.6)); if (k === 'pos') g.add(di(kotakPos(), -s * 1.95, 0, 1)); }
  const p = papan(nama, 1.7, 0.86, warna, '#fff', 0.66); p.position.set(-s * 2.45, 3.5, 1.78); g.add(balok(1.86, 1.02, 0.14, '#ffffff', -s * 2.45, 3.5, 1.68), balok(0.7, 0.1, 0.1, '#7d736d', -s * 1.6, 4.05, 1.66), p); return g;
}
function lampuOrang() { const g = kelompok(tabung(0.07, 0.09, 3.4, '#8b98a5', 0, 1.7, 0, 10), balok(0.62, 1.2, 0.34, '#3d4650', 0, 3.3, 0)), l = {}; for (const [k, y, w] of [['merah', 3.58, '#ff3b3b'], ['hijau', 3.02, '#2ee6a0']]) { const o = new T.Mesh(G('Circle', 0.22, 20), new T.MeshBasicMaterial({ color: w })); o.position.set(0, y, 0.19); g.add(o); l[k] = [o, w]; } g.userData.setel = (n) => { for (const k in l) l[k][0].material.color.set(k === n ? l[k][1] : '#59636d'); }; g.userData.setel('merah'); return g; }

const cahaya = { hujan: [0, 1.5, 1.2], cerah: [0, 2.1, 2.3], dingin: [0, 1.9, 1.5] };
function duniaBaru(cuaca) { const [, a, b] = cahaya[cuaca] || cahaya.cerah, w = cakrawala(cuaca), s = new T.Scene(); s.add(s.userData.langit = kubahLangit(cuaca)); s.background = new T.Color(w); s.fog = new T.Fog(w, 20, 42); s.add(new T.HemisphereLight('#fff6e6', '#e8b98a', a)); const m = new T.DirectionalLight('#fff0d8', b); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); Object.assign(m.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 }); m.shadow.bias = -0.0012; m.shadow.normalBias = 0.03; s.add(m, m.target); return [s, m]; }
const buang = (s) => s.traverse((o) => { if (o.isMesh && o.geometry.type === 'BufferGeometry') o.geometry.dispose(); if (o.isMesh && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });

/* rintangan dan koin */
const kerucutJalan = (x, z) => kelompok(balok(0.5, 0.06, 0.5, '#3a3a3a', x, 0.03, z), buat(G('Cone', 0.2, 0.75, 14), M('#ff7a1a'), x, 0.42, z), tabung(0.13, 0.16, 0.14, '#ffffff', x, 0.45, z, 14));
const garisWaspada = (w, h, y) => { const g = kelompok(balok(w, h, 0.16, '#ffc800', 0, y, 0)); for (let x = -w / 2 + 0.35; x < w / 2 - 0.1; x += 0.7) { const o = balok(0.24, h * 1.02, 0.17, '#2f3440', x, y, 0.005); g.add(o); } return g; };
function rintangan3d(o) {
  const g = kelompok(); if (o.jenis === 'lompat') { g.add(garisWaspada(4.8, 0.36, 0.52)); for (const x of [-2.2, -0.75, 0.75, 2.2]) g.add(balok(0.12, 0.7, 0.5, '#8b98a5', x, 0.35, 0)); g.add(kerucutJalan(-2.6, 0.5), kerucutJalan(2.6, 0.5)); }
  if (o.jenis === 'tunduk') { g.add(garisWaspada(5.2, 0.5, 2.1), ...[-2.5, 2.5].map((x) => tabung(0.09, 0.11, 2.6, '#8b98a5', x, 1.3, 0, 10))); const p = papan('頭上注意', 2.2, 0.62, '#ffffff', '#d9483b', 0.74); p.position.set(0, 2.72, 0.1); g.add(balok(2.36, 0.76, 0.1, '#d9483b', 0, 2.72, 0.02), p); }
  if (o.jenis === 'hindar') for (const j of o.jalur) { const x = j * JALUR; if (j) g.add(balok(1.15, 0.95, 0.95, '#d9a45c', x, 0.48, 0), balok(0.16, 0.97, 0.97, '#b9803a', x, 0.48, 0), balok(0.8, 0.7, 0.75, '#e0b06a', x + 0.08, 1.3, 0), balok(0.13, 0.72, 0.77, '#b9803a', x + 0.08, 1.3, 0)); else g.add(kerucutJalan(-0.45, 0.2), kerucutJalan(0.45, 0.2), di(garisWaspada(1.3, 0.3, 0.8), 0, 0, 0), balok(0.1, 0.8, 0.4, '#8b98a5', -0.55, 0.4, 0), balok(0.1, 0.8, 0.4, '#8b98a5', 0.55, 0.4, 0)); }
  return g;
}
const koin3d = () => { const g = kelompok(tabung(0.3, 0.3, 0.08, '#ffc800', 0, 0, 0, 22), tabung(0.19, 0.19, 0.1, '#e5a100', 0, 0, 0, 18)); g.children.forEach((o) => { o.rotation.x = Math.PI / 2; }); const k = kelompok(...g.children.slice()); return gabung(k); };

/**
 * Dunia lari. `lari` = hasil buatLari (posisi dan keadaan pemain), digambar di ruas-ruas jalan yang menyambung.
 * Hasil: { adegan, kamera, bos, muka(), lampu(warna), gerak(dt, lebar, tinggi), buang() }. Bila lari null: hanya ruas tujuan, untuk turun dari kereta.
 */
export function bangunJalan({ lari, ruas, kendaraan, tempat, rupa, rupaBos, cuaca, cepat = 1 }) {
  const [adegan, matahari] = duniaBaru(cuaca), kamera = new T.PerspectiveCamera(60, 1, 0.3, 44), gerakan = [], mulai = [], koin = []; let pos = new T.Vector3(), arah = 0, nomor = Math.floor(Math.random() * 6), lampu = null, bos = null;
  const tanah = balok(160, 0.1, 160, cuaca === 'dingin' ? '#e3ead8' : '#d3e6a8', 0, -0.13, 0); tanah.castShadow = false; adegan.add(tanah); if (cuaca === 'hujan') adegan.userData.cermin = { kuat: 1, basah: 1, sembunyi: [tanah], latar: true }; const dunia = (p, a, x, z) => new T.Vector3(x, 0, z).applyAxisAngle(new T.Vector3(0, 1, 0), a).add(p), aspal = (w, d, x, z) => { const o = balok(w, 0.1, d, '#8a92a3', x, -0.07, z); o.castShadow = false; return o; };
  const deret = (g, dari, sampai, ry = 0, oz = 0) => { const h = new T.Group(); for (let z = dari; z - 3.6 > sampai; z -= 3.9) for (const s of [-1, 1]) h.add(di(rumah(nomor++ * 5 + (s > 0 ? 2 : 0)), s * 4.95, 0, z - 1.9, -s * Math.PI / 2)); g.add(di(h, 0, 0, oz, ry)); };
  for (const r of ruas) {
    const g = di(new T.Group(), pos.x, 0, pos.z, arah), L = r.L, hidup = []; mulai.push([pos.clone(), arah]); g.add(aspal(LEBAR, L + LEBAR / 2, 0, -L / 2)); for (const x of [-0.78, 0.78]) for (let z = -4; z > -L + 5; z -= 3) g.add(balok(0.09, 0.03, 1.3, '#c3cad6', x, -0.015, z));
    const awal = mulai.length === 1 ? 3 : -6.4, akhir = -L + 6.4; if (r.lampu) { const s = -r.lampu; deret(g, awal, s + 2.6); deret(g, s - 2.6, akhir); g.add(aspal(34, 4.2, 0, s)); for (let i = 0; i < 5; i++) g.add(balok(0.5, 0.03, 3.6, '#ffffff', -2 + i, -0.012, s)); lampu = di(lampuOrang(), 2.45, 0, s - 2.5); hidup.push(lampu); g.add(lampu); lampu.userData.jalan = true;
      const lp = lampu, m = [['#ffd24a', 1, 1], ['#49b8a0', -1, -1]].map(([w, a, k]) => { const o = mobil(w, k > 0 ? 'taksi' : 'kei'); g.add(o); hidup.push(o); return { o, s: a, x: -a * (9 + k * 3), z: s + a * 0.95 }; }); gerakan.push((dt) => { for (const c of m) { if (lp.userData.jalan || Math.abs(c.x) < 4 || c.x * c.s > 0) c.x += c.s * dt * 7; if (c.x * c.s > 15) c.x = -c.s * 15; c.o.position.set(c.x, 0, c.z); c.o.rotation.y = c.s > 0 ? 0 : Math.PI; } }); } else deret(g, awal, akhir);
    for (let z = -9; z > -L + 9; z -= 15) g.add(di(tiang(), -3.1, 0, z), di(satu([() => mesinMinum('#e23b3b'), () => mesinMinum('#1c7fc4'), kotakPos])(), 3.1, 0, z - 6, -Math.PI / 2)); for (const o of r.rintangan) g.add(di(rintangan3d(o), 0, 0, -o.d)); for (const k of r.koin) { const o = di(koin3d(), k.jalur * JALUR, 0.85, -k.d); g.add(o); hidup.push(o); koin.push([k, o]); }
    if (r.simpang) {
      const l = r.simpang; g.add(aspal(LEBAR, LEBAR, 0, -L)); for (const [k, s] of [[l.patokan[0], -1], [l.patokan[1], 1]]) g.add(di(patokan(k, s), s * 4.75, 0, -L + 4.5)); for (const s of [-1, 1]) g.add(di(s < 0 ? sakura(0.9) : mesinMinum('#58a700'), s * 3.6, 0, -L - 3.6)); for (let i = 0; i < 5; i++) g.add(balok(0.5, 0.03, 1.2, '#ffffff', -2 + i, -0.012, -L + 3.1));
      for (const k of ['kiri', 'lurus', 'kanan']) if (k !== l.benar) { const h = di(new T.Group(), 0, 0, -L, PUTAR[k]); h.add(aspal(LEBAR, 26, 0, -13)); g.add(h); deret(h, -6.4, -18.5); }   // jalan yang tidak dilewati, hilang di kabut
      gabung(g, hidup, 12); adegan.add(g); pos = dunia(pos, arah, 0, -L); arah += PUTAR[l.benar]; continue;
    }
    const [nama, warna, dinding] = TUJUAN[tempat], h = tempat === 'eki' ? 6.4 : 5; g.add(di(gedung(8.4, h, 4, dinding, warna, '', warna, 'rata', { toko: true }), 0, 0, -L - 3)); const p = papan(nama, tempat === 'eki' ? 2.6 : 5.4, 1.3, warna, '#fff', 0.72); p.position.set(0, h - 0.9, -L - 0.86); g.add(balok(tempat === 'eki' ? 2.9 : 5.7, 1.55, 0.14, '#ffffff', 0, h - 0.9, -L - 0.96), p, di(sakura(1), -5.4, 0, -L - 1), di(sakura(1, '#ffc6dc'), 5.4, 0, -L - 1));
    if (rupaBos) { bos = orang(rupaBos); bos.akar.position.set(0.95, 0, -L + 0.9); bos.arah = -0.2; g.add(bos.akar); hidup.push(bos.akar); gerakan.push((dt) => bos.gerak(dt, false, null)); } gabung(g, hidup, 12); adegan.add(g);
  }
  /* pemain */
  const aku = orang(rupa), badan = new T.Group(), P = new T.Vector3(); let yawKamera = 0, xKamera = 0, naik = 0, waktu = 0, terakhir = -1, dariYaw = 0; if (kendaraan === 'sepeda') { const s = sepeda('#2fa58c'); s.rotation.y = -Math.PI / 2; s.position.y = 0.02; badan.add(gabung(kelompok(s))); aku.akar.position.y = naik = 0.42; } badan.add(aku.akar); adegan.add(badan);
  const cuacaBergerak = cuaca === 'cerah' || !cuaca ? null : (() => { const n = cuaca === 'hujan' ? 260 : 110, a = new Float32Array(n * 6), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); const o = new T.LineSegments(g, new T.LineBasicMaterial({ color: cuaca === 'hujan' ? '#e4f3ff' : '#ffffff', transparent: true, opacity: 0.75 })), t = Array.from({ length: n }, () => [Math.random() * 14 - 7, Math.random() * 9, Math.random() * 14 - 7]); o.frustumCulled = false; adegan.add(o); return (dt) => { const v = cuaca === 'hujan' ? 13 : 1.6, p = cuaca === 'hujan' ? 0.4 : 0.07; t.forEach((k, i) => { k[1] -= v * dt; if (k[1] < 0) k[1] += 9; a.set([P.x + k[0], k[1], P.z + k[2], P.x + k[0] + p * 0.2, k[1] + p, P.z + k[2]], i * 6); }); g.attributes.position.needsUpdate = true; }; })();
  const belok = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k), u = new T.Vector3();
  return {
    adegan, kamera, badan, bos: () => bos, lampu(w) { lampu?.userData.setel(w); if (lampu) lampu.userData.jalan = w === 'merah'; }, muka(m, sorak = 0) { aku.setMuka(m); aku.sorak = sorak; },
    gerak(dt, lebar, tinggi) {
      waktu += dt; adegan.userData.langit.maju(dt); for (const f of gerakan) f(dt); const s = lari ? lari.s : { i: 0, d: ruas[0].L - 2.8, x: -0.75, y: 0, tunduk: 0, selesai: true }, [p, a] = mulai[s.i], diam = s.selesai || s.tahan > 0 || s.lampu === 'hijau';
      if (s.i !== terakhir) { if (terakhir >= 0) dariYaw = yawKamera; terakhir = s.i; } P.copy(dunia(p, a, s.x, -s.d)); const lebih = ruas[s.i].simpang && s.pilihan ? Math.max(0, 1 - (ruas[s.i].L - s.d) / 4) * 0.5 : 0, yaw = a + PUTAR[s.pilihan || 'lurus'] * lebih; badan.position.set(P.x, s.y, P.z); badan.rotation.y = belok(badan.rotation.y, yaw, dt * 12 * cepat); badan.rotation.z += ((lari ? (s.x - xKamera) * -0.16 : 0) - badan.rotation.z) * Math.min(1, dt * 10); const pendek = s.tunduk ? 0.52 : 1; aku.akar.scale.y += (pendek * (aku.akar.scale.x || 1) - aku.akar.scale.y) * Math.min(1, dt * 16 * cepat); aku.arah = Math.PI; if (!waktu) aku.akar.rotation.y = Math.PI; aku.gerak(dt * (diam ? 1 : 1.25), !diam && !s.y, null); if (s.y) aku.akar.position.y = naik; if (cuacaBergerak) cuacaBergerak(dt);
      for (const [k, o] of koin) { if (k.ambil) o.visible = false; else o.rotation.y = waktu * 3.2; } yawKamera = belok(yawKamera, yaw, dt * 5.5 * Math.max(1, cepat * 0.6)); xKamera += (s.x - xKamera) * Math.min(1, dt * 7);
      const mj = u.set(-Math.sin(yawKamera), 0, -Math.cos(yawKamera)).clone(), kn = new T.Vector3(-mj.z, 0, mj.x), T2 = P.clone().addScaledVector(kn, -(s.x - xKamera) - xKamera * 0.35); kamera.aspect = lebar / tinggi; kamera.fov = Math.min(76, Math.max(46, 2 * Math.atan(Math.tan(0.36) / kamera.aspect) * 180 / Math.PI)); const serong = Math.abs(Math.sin(2 * (yawKamera - a)));                              // saat belok kamera merapat dan naik, supaya tidak menembus gedung di sudut
      kamera.position.copy(T2).setY(5.4 + serong * 2).addScaledVector(mj, -6.2 + serong * 3.1); kamera.lookAt(T2.setY(1.2).addScaledVector(mj, 5.4)); kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
      matahari.position.set(P.x + 6, 15, P.z + 7); matahari.target.position.set(P.x, 0, P.z); tanah.position.x = P.x; tanah.position.z = P.z;
    },
    buang: () => buang(adegan),
  };
}

/** Peron dan isi kereta. maju('peron') menunggu; naik(n) masuk jalur n; berhenti(), lanjut(), keluar(sisi) mengatur kereta. */
export function bangunKereta({ rupa, stasiun, cepat = 1 }) {
  const [adegan, matahari] = duniaBaru('cerah'), kamera = new T.PerspectiveCamera(60, 1, 0.3, 80), aku = orang(rupa), peron = new T.Group(), gerbong = new T.Group(); adegan.fog = null; let di2 = 'peron', P = { x: 0, z: 0 }, tuju = null, tiba = null, laju = 0, lajuTuju = 0, goyang = 0, pintuBuka = { kiri: 0, kanan: 0 }, buka = null;
  /* peron: tiga jalur dengan kereta menunggu */
  peron.add(balok(16, 0.2, 14, '#dfe6ec', 0, -0.1, -3)); for (let i = -9; i <= 9; i++) peron.add(balok(0.7, 0.03, 0.5, '#ffc800', i * 0.8, 0.02, -6)); peron.add(balok(16, 0.3, 5, '#c9d3dc', 0, 5.6, -4), balok(16, 7, 0.3, '#eef4f8', 0, 3.4, -13));
  [['#58cc02', -4.3], ['#ff9600', 0], ['#1cb0f6', 4.3]].forEach(([w, x], i) => { const p = papan(`${i + 1}番線`, 2.6, 0.95, w, '#fff', 0.62); p.position.set(x, 4.6, -5.4); peron.add(balok(2.9, 1.2, 0.14, '#ffffff', x, 4.6, -5.5), p, balok(3.7, 3.3, 3, '#f7fafc', x, 1.75, -8.3), balok(3.74, 0.5, 3.04, w, x, 0.55, -8.3), balok(3.74, 0.3, 3.04, w, x, 3.25, -8.3), balok(1.5, 2.5, 0.1, '#4b5a68', x, 1.45, -6.78), balok(0.9, 0.8, 0.1, '#9fd8f0', x - 1.25, 2.1, -6.78), balok(0.9, 0.8, 0.1, '#9fd8f0', x + 1.25, 2.1, -6.78)); });
  const orangPeron = [-2.4, 2.2, 5.6].map((x, i) => { const o = pejalan(); o.akar.position.set(x, 0, -4.4 + i * 0.5); o.arah = Math.PI; peron.add(o.akar); return o; }); gabung(peron, orangPeron.map((o) => o.akar));
  /* isi kereta, dilihat memanjang */
  const luar = new T.Group(), pintu = {}, papanNama = new T.Group(); gerbong.add(balok(6, 0.2, 16, '#cfd6da', 0, -0.1, -4), balok(6, 0.2, 16, '#8a9096', 0, 5.2, -4, { emissive: '#7d8b98' }), balok(6, 5.2, 0.2, '#eef4f8', 0, 2.6, -11.6), balok(1.5, 3.2, 0.24, '#9aa6b2', 0, 1.6, -11.5), balok(3.4, 0.86, 0.12, '#2f3440', 0, 4.15, -11.4), papanNama);
  for (const [n, s] of [['kiri', -1], ['kanan', 1]]) {
    gerbong.add(balok(0.2, 1.5, 16, '#eef4f8', s * 3, 4.45, -4), balok(0.2, 1.5, 6.2, '#eef4f8', s * 3, 0.75, -8.6), balok(0.24, 0.3, 16, '#58cc02', s * 2.98, 4.6, -4), balok(0.2, 3.8, 0.4, '#eef4f8', s * 3, 1.9, -5.4), balok(0.2, 3.8, 0.4, '#eef4f8', s * 3, 1.9, -2), balok(1.05, 0.5, 5.4, '#49b8a0', s * 2.35, 0.5, -8.6), balok(0.3, 1.1, 5.4, '#3da38d', s * 2.8, 1.1, -8.6)); for (const z of [-7.4, -9.6, -11.4]) gerbong.add(balok(0.22, 2.4, 0.2, '#eef4f8', s * 3, 2.7, z)); for (let i = 0; i < 5; i++) { const o = buat(G('Torus', 0.17, 0.035, 8, 16), M('#ffffff'), s * 1.75, 3.55, -3 - i * 1.7); gerbong.add(o, balok(0.05, 0.7, 0.05, '#ffc800', s * 1.75, 4.05, -3 - i * 1.7)); }
    pintu[n] = [-1, 1].map((k) => { const o = kelompok(balok(0.14, 3.7, 1.45, '#dfe6ea', s * 3, 1.85, 0), balok(0.17, 1.5, 0.9, '#9fd8f0', s * 3, 2.5, 0)); gabung(o); gerbong.add(o); return [o, k]; });
  }
  const duduk = [[-2.2, -7.2, 1], [-2.2, -9.4, 1], [2.2, -8.1, -1]].map(([x, z, s]) => { const o = pejalan(); o.akar.position.set(x, 0.15, z); o.arah = s * Math.PI / 2; o.akar.rotation.y = o.arah; gerbong.add(o.akar); return o; }); gerbong.add(luar); const blok = Array.from({ length: 14 }, (_, i) => { const s = i % 2 ? 1 : -1, o = i % 5 === 2 ? sakura(1.5) : gedung(4, 4 + i % 4 * 1.4, 3, RUMAH[i % 6][0], RUMAH[i % 6][1], '', RUMAH[i % 6][1], i % 3 ? 'genteng' : 'rata'); gabung(o); o.position.set(s * (8 + i % 3), -1, -Math.floor(i / 2) * 6); o.rotation.y = -s * Math.PI / 2; luar.add(o); return o; }), namaStasiun = new T.Group(); luar.add(namaStasiun);
  gabung(gerbong, [luar, papanNama, ...Object.values(pintu).flat().map((p) => p[0]), ...duduk.map((o) => o.akar)]); gerbong.visible = false; adegan.add(peron, gerbong, aku.akar); aku.arah = Math.PI; aku.akar.rotation.y = Math.PI; aku.akar.position.set(0, 0, 0);
  const pindah = (x, z) => new Promise((r) => { tuju = { x, z }; tiba = r; });
  return {
    adegan, kamera, muka(m, sorak = 0) { aku.setMuka(m); aku.sorak = sorak; },
    async naik(n) { await pindah((n - 2) * 4.3, -3.2); await pindah((n - 2) * 4.3, -6.3); di2 = 'dalam'; peron.visible = false; gerbong.visible = true; P = { x: 0, z: -2.6 }; aku.arah = Math.PI; lajuTuju = 1; },
    layar(teks) { papanNama.clear(); const p = papan(teks, 3.1, 0.62, '#2f3440', '#ffb000', 0.7); p.position.set(0, 4.15, -11.32); papanNama.add(p); },
    async berhenti(nama) { namaStasiun.clear(); for (const s of [-1, 1]) { const p = papan(nama, 3.4, 1, '#ffffff', '#2f3440', 0.7); p.position.set(s * 4.4, 2.7, -7.8); p.rotation.y = -s * Math.PI / 2; namaStasiun.add(p); } lajuTuju = 0; await new Promise((r) => setTimeout(r, 900 / cepat)); }, lanjut() { namaStasiun.clear(); lajuTuju = 1; },
    async keluar(sisi) { buka = sisi; await new Promise((r) => setTimeout(r, 700 / cepat)); await pindah(0, -3.7); await pindah(sisi === 'kiri' ? -4.4 : 4.4, -3.7); },
    gerak(dt, lebar, tinggi) {
      let jalan = false; if (tuju) { const dx = tuju.x - P.x, dz = tuju.z - P.z, j = Math.hypot(dx, dz), v = 4.6 * cepat * dt; jalan = true; if (j <= v) { P = { ...tuju }; tuju = null; const f = tiba; tiba = null; f(); } else { P.x += dx / j * v; P.z += dz / j * v; aku.arah = Math.atan2(dx, dz); } }
      aku.akar.position.set(P.x, 0, P.z); aku.gerak(dt, jalan, null); laju += (lajuTuju - laju) * Math.min(1, dt * 2.5 * cepat); if (di2 === 'dalam') { goyang += dt * laju * 9; for (const o of blok) { o.position.z += laju * dt * 15; if (o.position.z > 8) o.position.z -= 42; } for (const o of duduk) o.gerak(dt, false, null); for (const n in pintu) { pintuBuka[n] += ((buka === n ? 1 : 0) - pintuBuka[n]) * Math.min(1, dt * 5 * cepat); for (const [o, k] of pintu[n]) o.position.z = -3.7 + k * (0.75 + pintuBuka[n] * 1.35); } } else for (const o of orangPeron) o.gerak(dt, false, null);
      kamera.aspect = lebar / tinggi; const dalam = di2 === 'dalam'; kamera.fov = Math.min(80, Math.max(48, 2 * Math.atan(Math.tan(dalam ? 0.42 : 0.4) / kamera.aspect) * 180 / Math.PI)); if (dalam) { kamera.position.set(Math.sin(goyang * 0.31) * 0.03, 3.2 + Math.sin(goyang) * 0.02, 3.4); kamera.lookAt(0, 2, -5.4); } else { kamera.position.set(P.x * 0.7, 4.4, P.z + 9.6); kamera.lookAt(P.x * 0.7, 2.4, P.z - 5); } kamera.clearViewOffset(); kamera.updateProjectionMatrix(); kamera.updateMatrixWorld(); matahari.position.set(6, 15, 8); matahari.target.position.set(0, 0, -4);
    },
    buang: () => buang(adegan),
  };
}
