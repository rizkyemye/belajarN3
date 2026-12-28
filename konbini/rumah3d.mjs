// Rumah pemain: kamar, perabot, dan Ollie. Tata letak: app/js/perabot.mjs.
import { T, M, G, buat, bola, balok, tabung, kapsul, kelompok, papan, gabung } from './toko3d.mjs';
import { gedung, sakura, tiang, mesinMinum, kotakPos, torii, sepeda, mobil, kucing, pejalan, fuji } from './kota3d.mjs';
import { bahanPbr, beriBahan, pakai } from './pbr.mjs';
import { kain, gumpal } from './bentuk.mjs';
import { perabot3d } from './perabot3d.mjs';
import { KAMAR, cariPerabot, ukuran, muatDi } from '../app/js/perabot.mjs';

export { perabot3d };
export const PETAK = 0.8; const TINGGI = 4.1, KAYU = '#a9713f', KAYU2 = '#8a5a30', miring = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; }, kerucut = (r, h, w, x, y, z, s = 20) => buat(G('Cone', r, h, s), M(w), x, y, z);
/** Ollie versi 3D; `topi` = [warna, tepi]. */
export function ollie3d([w1, w2] = ['#a8dccb', '#8cc9b6']) {
  const g = kelompok(bola(0.42, '#ffffff', 0, 0.42, 0, 1, 0.98, 0.95), bola(0.3, '#f6ead2', 0, 0.28, 0.1, 1.05, 0.7, 1), ...[-1, 1].flatMap((s) => [miring(bola(0.24, '#8a5a3c', s * 0.38, 0.4, -0.04, 0.42, 0.95, 1), 0, 0, s * 0.25), bola(0.045, '#3a241c', s * 0.15, 0.53, 0.36), bola(0.055, '#ffc0d0', s * 0.24, 0.44, 0.34, 1, 0.6, 0.4), bola(0.07, '#8a5a3c', s * 0.13, 0.04, 0.12, 1, 0.5, 1.4)]), bola(0.055, '#7a5238', 0, 0.47, 0.41, 1.2, 0.8, 0.9), miring(bola(0.18, '#8a5a3c', 0, 0.35, -0.42, 0.5, 0.35, 1.5), 0.3), tabung(0.29, 0.31, 0.1, w2, 0, 0.75, -0.02, 20), miring(kerucut(0.28, 0.46, w1, 0.02, 1, -0.02), 0, 0, -0.12), bola(0.09, '#ffffff', 0.05, 1.24, -0.02));
  return gabung(g);
}
function lantaiPeta(jenis, W, D) {
  const c = document.createElement('canvas'), s = 64; c.width = W * s; c.height = D * s; const g = c.getContext('2d'), isi = (w, ...a) => { g.fillStyle = w; g.fillRect(...a); }; isi(cariPerabot(jenis).warna, 0, 0, c.width, c.height);
  if (jenis === 'lt-tatami') for (let z = 0; z < D; z += 2) for (let x = -(z / 2 % 2) * 2; x < W; x += 4) { isi((x + z) % 8 ? '#d3d08c' : '#e0dea4', x * s, z * s, 4 * s, 2 * s); for (let i = 0; i < 32; i++) isi('rgba(150,146,80,.13)', x * s, z * s + i * 4, 4 * s, 1); isi('#6f7f4a', x * s, z * s, 4 * s, 5); isi('#6f7f4a', x * s, (z + 2) * s - 5, 4 * s, 5); isi('rgba(80,80,40,.5)', x * s, z * s, 2, 2 * s); }
  if (jenis === 'lt-kayu') for (let z = 0; z < D * 2; z++) for (let x = -(z % 3); x < W; x += 3) { isi(['#d9a06a', '#d1965e', '#dfaa76'][(x + z * 2 + 9) % 3], x * s, z * s / 2, 3 * s, s / 2); isi('rgba(90,50,20,.35)', x * s, z * s / 2, 3 * s, 2); isi('rgba(90,50,20,.35)', x * s, z * s / 2, 2, s / 2); }
  if (jenis === 'lt-ubin') for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if ((x + z) % 2) isi('#cfdbe4', x * s, z * s, s, s);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Kota di sekeliling kamar: tetangga di belakang dan kiri, taman dan jalan di depan, Gunung Fuji di kejauhan. */
function lingkungan(adegan) {
  const g = new T.Group(), di = (o, x, z, ry = 0, y = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; }, datar = (w, d, warna, x, z, y) => { const o = balok(w, 0.1, d, warna, x, y, z); o.castShadow = false; g.add(o); return o; };
  datar(150, 150, '#c4e396', 0, 0, -0.62); datar(150, 3.4, '#eadfd0', 0, 8.6, -0.56); datar(150, 5, '#8a92a3', 0, 12.6, -0.58); datar(3.4, 150, '#eadfd0', 9.4, 0, -0.55); datar(5, 150, '#8a92a3', 13.4, 0, -0.57); for (let i = -14; i < 14; i++) { datar(1.3, 0.14, '#ffffff', i * 2.6, 12.6, -0.52); datar(0.14, 1.3, '#ffffff', 13.4, i * 2.6, -0.51); }
  const D = [['#fff1dc', '#d9483b', 'genteng', 'すし'], ['#dff0ff', '#1c7fc4', 'genteng', 'ほんや'], ['#ffe3ec', '#ff5fa8', 'rata', 'カフェ'], ['#eaffdc', '#58a700', 'genteng', 'はなや'], ['#f6e6d2', '#e58700', 'rata', 'ラーメン'], ['#e8e4f6', '#8f6fd8', 'rata', 'ホテル']], rumah = (i, w, h) => gedung(w, h, 3.6, D[i % 6][0], D[i % 6][1], D[i % 6][3], D[i % 6][1], D[i % 6][2]);
  for (let i = 0; i < 9; i++) di(rumah(i, 4.4, [5.4, 7.4, 6.2, 8.6][i % 4]), -19 + i * 5, -10.6 - (i % 2) * 0.8, 0, -0.6); for (let i = 0; i < 6; i++) di(rumah(i + 2, 4.4, [6.4, 5.2, 7.8][i % 3]), -11.4 - (i % 2) * 0.8, -5.6 + i * 5, Math.PI / 2, -0.6); for (let i = 0; i < 10; i++) di(gedung(4.6, 10 + i * 7 % 5 * 1.7, 4, ['#cfe0ea', '#e6dcef', '#f4dfcf', '#d6ead9'][i % 4], '#9fb2bf', '', '#9fb2bf', 'rata', { jauh: true }), -25 + i * 5.4, -19, 0, -0.6);
  const f = fuji(); f.position.set(-20, 1.2, -52); f.scale.setScalar(1.15); g.add(f);
  for (const [x, z, u] of [[-7.4, 7, 1.05], [7.2, -7, 1.2], [-7.6, -7.2, 1.1], [7.3, 6.6, 0.95], [1.5, -7.4, 1], [-7.8, 0.6, 0.9]]) di(sakura(u, u > 1 ? '#ffb3d0' : '#ffc6dc'), x, z, 0, -0.6); for (const [x, z] of [[-10, 8], [0, -8.4], [10.4, -8]]) di(tiang(), x, z, 0, -0.6); di(torii(), -13, 6.6, 0.6, -0.6);
  di(mesinMinum('#e23b3b'), 4.4, 7.6, 0, -0.55); di(mesinMinum('#1c7fc4'), 5.65, 7.6, 0, -0.55); di(kotakPos(), 2.8, 7.8, 0, -0.55); di(sepeda('#ff7fb0'), -2.6, 7.6, 0.2, -0.5); for (let i = 0; i < 12; i++) di(kelompok(gumpal(0.46, 'semakP' + i % 3, i % 2 ? '#6cb83a' : '#7fcb45', 0, 0.3, 0, { goyang: 0.12, ruas: 14 }), ...[0, 1, 2].map((k) => bola(0.09, ['#ff7fb0', '#ffd84d', '#ffffff'][(i + k) % 3], Math.cos(k * 2.1) * 0.3, 0.58, Math.sin(k * 2.1) * 0.3))), -6.4 + i * 0.95, 6.2, 0, -0.6);
  gabung(g); adegan.add(g); const orang2 = [0, 1, 2, 3, 4].map((i) => { const o = pejalan(), v = (i % 2 ? 1 : -1) * (1 + i * 0.2); o.akar.scale.multiplyScalar(0.92); o.arah = v > 0 ? Math.PI / 2 : -Math.PI / 2; adegan.add(o.akar); return { o, v, x: -10 + i * 4.6, z: 8.4 + i % 3 * 0.6 }; }), kend = [['#ffd24a', 'taksi', 1, 13.7], ['#49b8a0', 'truk', -1, 11.5]].map(([w, j, s, z], i) => { const o = mobil(w, j); o.rotation.y = s > 0 ? 0 : Math.PI; adegan.add(o); return { o, s, z, x: i * 14 - 12 }; }), k = kucing(); k.position.set(-4.6, -0.6, 7.3); k.rotation.y = -0.5; adegan.add(k);
  return (dt) => { for (const a of orang2) { a.x += a.v * dt; if (Math.abs(a.x) > 17) a.x = -Math.sign(a.v) * 17; a.o.akar.position.set(a.x, -0.55, a.z); a.o.gerak(dt, true, null); } for (const m of kend) { m.x += m.s * dt * 4.5; if (Math.abs(m.x) > 26) m.x = -m.s * 26; m.o.position.set(m.x, -0.55, m.z); } };
}
/** Dunia rumah. segarkan() dipanggil tiap isi rumah berubah. */
export function bangunRumah() {
  const adegan = new T.Scene(); adegan.background = new T.Color('#bfe8fb'); adegan.fog = new T.Fog('#bfe8fb', 45, 85); const hidupKota = lingkungan(adegan); adegan.add(new T.HemisphereLight('#fff6e6', '#e8b98a', 2.1)); const siang = adegan.children.find((o) => o.isHemisphereLight), m = new T.DirectionalLight('#fff0d8', 2.1); m.position.set(7, 13, 9); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); Object.assign(m.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 }); m.shadow.bias = -0.0012; m.shadow.normalBias = 0.03; adegan.add(m);
  const kamar = new T.Group(), isi = new T.Group(), sorot = buat(G('Box', 1, 0.04, 1), new T.MeshBasicMaterial({ color: '#ffc800', transparent: true, opacity: 0.55 }), 0, 0.07, 0); sorot.castShadow = sorot.receiveShadow = false; adegan.add(kamar, isi, sorot);
  let W = 8, D = 8, kunciKamar = '', pangkat = 0, rumah = null, ollie = null, warnaOllie = '', penghuni = null, waktu = 0; const benda = new Map(), sasar = new T.Raycaster(), bidang = new T.Plane(), titik = new T.Vector3(), lompat = { x: 0, z: 0, x2: 0, z2: 0, t: 2, arah: 0 };
  const px = (x, w) => (x + w / 2 - W / 2) * PETAK, pz = (z, d) => (z + d / 2 - D / 2) * PETAK, letak = (g, o) => { const b = cariPerabot(o.id), [w, d] = ukuran(o.id, o.p); if (b.lapis === 'dinding') g.position.set(px(o.x, w), 2.55, -D * PETAK / 2 + 0.02); else { g.position.set(px(o.x, w), b.lapis === 'alas' ? 0.005 : 0.03, pz(o.z, d)); g.rotation.y = -o.p * Math.PI / 2; } };
  function gambarKamar() {
    kamar.clear(); const lw = W * PETAK, ld = D * PETAK, warna = cariPerabot(rumah.dinding).warna, l = new T.Mesh(beriBahan(new T.PlaneGeometry(lw, ld), /kayu/.test(rumah.lantai) ? 'lantaiKayu' : /ubin|keramik/.test(rumah.lantai) ? 'ubin' : 'tatami'), bahanPbr({ map: lantaiPeta(rumah.lantai, W, D) })); l.rotation.x = -Math.PI / 2; l.receiveShadow = true;
    kamar.add(balok(lw + 0.5, 0.4, ld + 0.5, '#8a5a30', 0, -0.21, 0), pakai(balok(lw + 0.5, TINGGI, 0.24, warna, 0, TINGGI / 2, -ld / 2 - 0.12), 'plester'), balok(lw + 0.5, 0.26, 0.3, '#a9713f', 0, 0.13, -ld / 2 - 0.1), balok(lw + 0.5, 0.2, 0.34, '#a9713f', 0, TINGGI, -ld / 2 - 0.12), pakai(balok(0.24, TINGGI, ld + 0.24, warna, -lw / 2 - 0.12, TINGGI / 2, 0), 'plester'), balok(0.3, 0.26, ld + 0.2, '#a9713f', -lw / 2 - 0.1, 0.13, 0), balok(0.34, 0.2, ld + 0.3, '#a9713f', -lw / 2 - 0.12, TINGGI, 0));
    const j = kelompok(balok(2.7, 1.9, 0.12, '#ffffff', 0, 0, 0), balok(2.45, 1.65, 0.05, '#9fdcf7', 0, 0, 0.06), kerucut(0.85, 0.9, '#8fb0d8', 0.2, -0.3, 0.07).translateY(0), kerucut(0.3, 0.32, '#ffffff', 0.2, -0.005, 0.08), balok(2.45, 0.3, 0.09, '#8fcf6a', 0, -0.7, 0.07), balok(0.08, 1.7, 0.14, '#ffffff', 0, 0, 0.05), ...[-1, 1].map((s) => kain(0.55, 2.15, '#ff9f8f', s * 1.42, 1.04, 0.13, 4, 0.045)), miring(tabung(0.05, 0.05, 3.7, KAYU2, 0, 1.08, 0.14), 0, 0, Math.PI / 2)); for (const o of j.children) if (o.geometry.type === 'ConeGeometry') o.scale.z = 0.05; j.position.set(-lw / 2 + 0.02, 2.4, 0); j.rotation.y = Math.PI / 2; kamar.add(j); gabung(kamar); kamar.add(l);
  }
  const kosong = (w, d, hindar) => { for (let z = D - d; z >= 0; z--) for (let x = W - w; x >= 0; x--) if (!rumah.isi.some((o) => { const b = cariPerabot(o.id); if (b.lapis !== 'lantai') return false; const [a, c] = ukuran(o.id, o.p); return x < o.x + a && o.x < x + w && z < o.z + c && o.z < z + d; }) && !(hindar && Math.abs(px(x, w) - hindar.x) < 1.3 && Math.abs(pz(z, d) - hindar.z) < 1.3)) return { x: px(x, w), z: pz(z, d) }; return null; };
  function segarkan(r, p, { pilih = null, topi } = {}) {
    rumah = r; pangkat = p; [W, D] = KAMAR[p]; const k = [p, r.dinding, r.lantai].join(); if (k !== kunciKamar) { kunciKamar = k; gambarKamar(); }
    for (const [id, g] of benda) if (!r.isi.some((o) => o.id === id)) { isi.remove(g); benda.delete(id); } for (const o of r.isi) { if (!benda.has(o.id)) { const g = perabot3d(o.id); isi.add(g); benda.set(o.id, g); } letak(benda.get(o.id), o); }
    const o = r.isi.find((x) => x.id === pilih); sorot.visible = !!o; if (o) { const [w, d] = ukuran(o.id, o.p), dd = cariPerabot(o.id).lapis === 'dinding'; sorot.scale.set(w * PETAK, 1, dd ? 0.5 : d * PETAK); sorot.position.set(px(o.x, w), 0.06, dd ? -D * PETAK / 2 + 0.25 : pz(o.z, d)); }
    const w = (topi || []).join(); if (!ollie || w !== warnaOllie) { if (ollie) adegan.remove(ollie); ollie = ollie3d(topi); warnaOllie = w; adegan.add(ollie); } tempatkan();
  }
  function tempatkan() { const a = kosong(2, 2) || { x: W * PETAK / 2 - 0.6, z: D * PETAK / 2 + 0.9 }; if (penghuni) { penghuni.akar.position.set(a.x, 0, a.z); penghuni.arah = 0.45; penghuni.akar.rotation.y = 0.45; } const b = kosong(1, 1, a) || { x: -W * PETAK / 2 + 0.6, z: D * PETAK / 2 + 0.6 }; Object.assign(lompat, { x: b.x, z: b.z, x2: b.x, z2: b.z }); }
  return {
    adegan, segarkan, sorak(d = 1) { if (penghuni) { penghuni.setMuka('senang'); penghuni.sorak = d; } lompat.t = 0; },
    /** Lampu berdiri menyala = malam. */
    malam(ya) { siang.intensity = ya ? 1.1 : 2.1; m.intensity = ya ? 0.7 : 2.1; m.color.set(ya ? '#ffb95e' : '#fff0d8'); for (const w of [adegan.background, adegan.fog.color]) w.set(ya ? '#2f3560' : '#bfe8fb'); },
    huni(tubuh) { if (penghuni) adegan.remove(penghuni.akar); penghuni = tubuh; adegan.add(tubuh.akar); if (rumah) tempatkan(); },
    /** Perabot di bawah jari (koordinat -1..1), yang di dinding dan lantai didahulukan dari karpet karena lebih dekat ke kamera. */
    kena(x, y, kamera) { sasar.setFromCamera({ x, y }, kamera); const h = sasar.intersectObject(isi, true)[0]; let o = h && h.object; while (o && !o.userData.perabot) o = o.parent; return o ? o.userData.perabot : null; },
    /** Petak yang ditunjuk jari untuk perabot `o`; pusat perabot mengikuti jari. */
    petak(x, y, kamera, o) { const dd = cariPerabot(o.id).lapis === 'dinding', [w, d] = ukuran(o.id, o.p); sasar.setFromCamera({ x, y }, kamera); if (dd) bidang.set(new T.Vector3(0, 0, 1), D * PETAK / 2); else bidang.set(new T.Vector3(0, 1, 0), 0); if (!sasar.ray.intersectPlane(bidang, titik)) return null; const b = (v, maks) => Math.max(0, Math.min(maks, Math.round(v))); return { ...o, x: b(titik.x / PETAK + W / 2 - w / 2, W - w), z: dd ? 0 : b(titik.z / PETAK + D / 2 - d / 2, D - d) }; },
    gerak(dt) {
      waktu += dt; hidupKota(dt); penghuni?.gerak(dt, false, null); if (!ollie) return; const L = lompat; L.t -= dt; const dx = L.x2 - L.x, dz = L.z2 - L.z, j = Math.hypot(dx, dz);
      if (j > 0.04) { const v = Math.min(j, dt * 0.9); L.x += dx / j * v; L.z += dz / j * v; L.arah = Math.atan2(dx, dz); } else if (L.t <= 0) { L.t = 1.5 + Math.random() * 3; const x = Math.floor(L.x / PETAK + W / 2) + Math.round(Math.random() * 2 - 1), z = Math.floor(L.z / PETAK + D / 2) + Math.round(Math.random() * 2 - 1); if (x >= 0 && z >= 0 && x < W && z < D && !rumah.isi.some((o) => { const b = cariPerabot(o.id), [w, d] = ukuran(o.id, o.p); return b.lapis === 'lantai' && x >= o.x && x < o.x + w && z >= o.z && z < o.z + d; })) { L.x2 = px(x, 1); L.z2 = pz(z, 1); } }
      ollie.position.set(L.x, j > 0.04 ? Math.abs(Math.sin(waktu * 9)) * 0.22 : 0, L.z); ollie.rotation.y += Math.atan2(Math.sin(L.arah - ollie.rotation.y), Math.cos(L.arah - ollie.rotation.y)) * Math.min(1, dt * 8); ollie.scale.y = 1 + Math.sin(waktu * 3) * 0.02;
    },
    /** Kamera dari kanan depan; seluruh kamar masuk di antara `atas` dan `bawah` (piksel). */
    aturKamera(kamera, lebar, tinggi, atas, bawah) {
      const arah = new T.Vector3(0.62, 0.8, 1).normalize(), t = new T.Vector3(0, 0.9, 0), sudut = []; for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, TINGGI]) if (!(y && x > 0 && z > 0)) sudut.push(new T.Vector3(x * (W * PETAK / 2 + 0.25), y - (y ? 0 : 0.3), z * (D * PETAK / 2 + 0.25)));
      kamera.clearViewOffset(); let a = 5, b = 130, u; const cek = (d) => { kamera.position.copy(t).addScaledVector(arah, d); kamera.lookAt(t); kamera.updateMatrixWorld(); let x1 = 1, x2 = -1, y1 = 1, y2 = -1; for (const s of sudut) { const p = s.clone().project(kamera); x1 = Math.min(x1, p.x); x2 = Math.max(x2, p.x); y1 = Math.min(y1, p.y); y2 = Math.max(y2, p.y); } return { x1, x2, y1, y2 }; };
      for (let i = 0; i < 18; i++) { const d = (a + b) / 2; u = cek(d); if ((u.x2 - u.x1) / 2 * lebar < lebar - 20 && (u.y2 - u.y1) / 2 * tinggi < bawah - atas) b = d; else a = d; } u = cek(b); adegan.fog.near = b + 14; adegan.fog.far = b + 58; const cx = (u.x1 + u.x2) / 2 * lebar / 2, cy = -(u.y1 + u.y2) / 2 * tinggi / 2; kamera.setViewOffset(lebar, tinggi, cx, cy + tinggi / 2 - (atas + bawah) / 2, lebar, tinggi);
    },
  };
}
