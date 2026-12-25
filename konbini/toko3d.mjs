// Dunia 3D konbini: toko, rak, barang, orang, dan kotak kiriman. Semua dari bentuk dasar three.js, tanpa berkas model.
import * as T from './three.min.mjs';

const bahan = new Map(), M = (warna, opsi = {}) => { const k = warna + JSON.stringify(opsi); if (!bahan.has(k)) bahan.set(k, new T.MeshLambertMaterial({ color: warna, ...opsi })); return bahan.get(k); };
const geo = new Map(), G = (jenis, ...a) => { const k = jenis + a.join(); if (!geo.has(k)) geo.set(k, new T[jenis + 'Geometry'](...a)); return geo.get(k); };
const buat = (g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; return o; };
const bola = (r, w, x, y, z, sx, sy, sz) => buat(G('Sphere', r, r < 0.13 ? 9 : r < 0.36 ? 14 : 24, r < 0.13 ? 7 : r < 0.36 ? 10 : 16), M(w), x, y, z, sx, sy, sz);
const balok = (w, h, d, warna, x, y, z, opsi) => buat(kotakBulat(w, h, d), M(warna, opsi), x, y, z);
const tabung = (a, b, h, w, x, y, z, s = b < 0.12 ? 8 : 14) => buat(G('Cylinder', a, b, h, s), M(w), x, y, z);
const kapsul = (r, p, w, x, y, z) => buat(G('Capsule', r, p, 4, 10), M(w), x, y, z);
const kelompok = (...a) => { const g = new T.Group(); a.filter(Boolean).forEach((o) => g.add(o)); return g; };
function kotakBulat(w, h, d) {                                                                // balok dengan sudut sedikit membulat
  const k = `kb${w},${h},${d}`; if (geo.has(k)) return geo.get(k); const r = Math.min(0.07, w / 3, h / 3, d / 3), s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2); s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: 0.001, bevelSegments: 1, curveSegments: 2 }); g.translate(0, 0, -(d - r * 2) / 2); geo.set(k, g); return g;
}
export function papan(teks, w, h, latar, warna = '#fff', ukuran = 0.62) {                      // papan bertulisan
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = latar; g.fillRect(0, 0, 512, c.height); g.fillStyle = warna; g.textAlign = 'center'; g.textBaseline = 'middle';
  let u = c.height * ukuran; g.font = `900 ${u}px "Zen Maru Gothic",sans-serif`; const l = g.measureText(teks).width; if (l > 470) { u *= 470 / l; g.font = `900 ${u}px "Zen Maru Gothic",sans-serif`; } g.fillText(teks, 256, c.height / 2 + u * 0.04);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t })); return m;
}

/** Gabungkan semua bentuk polos di dalam `akar` jadi satu-dua model berwarna per titik, supaya ringan di HP. `kecuali` = bagian yang tetap terpisah. */
export function gabung(akar, kecuali = []) {
  const tumpuk = new Map(), buang = [], balik = new T.Matrix4(), m = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(); akar.updateMatrixWorld(true); balik.copy(akar.matrixWorld).invert();
  const telusur = (o) => { if (kecuali.includes(o)) return; if (o.isMesh && o.material.isMeshLambertMaterial && !o.material.map && !o.material.vertexColors) { const k = `${o.material.side}|${o.receiveShadow}|${o.castShadow}`; if (!tumpuk.has(k)) tumpuk.set(k, []); tumpuk.get(k).push([o.geometry, m.multiplyMatrices(balik, o.matrixWorld).clone(), o.material.color]); buang.push(o); } o.children.forEach(telusur); }; akar.children.forEach(telusur);
  for (const [k, isi] of tumpuk) {
    let nv = 0, ni = 0; for (const [g] of isi) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), wrn = new Float32Array(nv * 3), idx = new Uint32Array(ni); let a = 0, b = 0;
    for (const [g, mt, w] of isi) { const P = g.attributes.position, N = g.attributes.normal; n3.getNormalMatrix(mt); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mt).toArray(pos, (a + i) * 3); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize().toArray(nor, (a + i) * 3); w.toArray(wrn, (a + i) * 3); } const c = g.index ? g.index.count : P.count; for (let i = 0; i < c; i++) idx[b + i] = a + (g.index ? g.index.getX(i) : i); a += P.count; b += c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(wrn, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); const [sisi, terima, jatuh] = k.split('|'), x = new T.Mesh(g, warnaTitik(+sisi)); x.receiveShadow = terima === 'true'; x.castShadow = jatuh === 'true'; akar.add(x);
  }
  buang.forEach((o) => o.removeFromParent()); return akar;
}
const titik = new Map(), warnaTitik = (sisi) => { if (!titik.has(sisi)) titik.set(sisi, new T.MeshLambertMaterial({ vertexColors: true, side: sisi })); return titik.get(sisi); };
export { M, G, buat, bola, balok, tabung, kapsul, kelompok };

/* ---------- barang ---------- */
const mangkuk = (luar, kuah, tambah) => { const g = kelompok(buat(G('Cylinder', 0.4, 0.22, 0.28, 24), M(luar), 0, 0.16, 0), tabung(0.18, 0.2, 0.05, luar, 0, 0.025, 0, 18), buat(G('Cylinder', 0.355, 0.355, 0.02, 24), M(kuah), 0, 0.302, 0)); tambah(g); return g; };
const garisMi = (w, z, r = 0.025) => { const o = buat(G('Capsule', r, 0.4, 3, 6), M(w), 0, 0.315, z); o.rotation.z = Math.PI / 2; return o; }, kapsulMiring = (w, x, y, z) => { const o = buat(G('Capsule', 0.05, 0.22, 4, 8), M(w), x, y, z); o.rotation.set(0, 0.5, Math.PI / 2); return o; };
const BUAT_BARANG = {
  susu: () => { const a = tabung(0.02, 0.27, 0.2, '#7cc9f5', 0, 0.62, 0, 4); a.rotation.y = Math.PI / 4; return kelompok(balok(0.36, 0.52, 0.36, '#ffffff', 0, 0.26, 0), a, balok(0.38, 0.16, 0.38, '#1cb0f6', 0, 0.2, 0), balok(0.3, 0.1, 0.05, '#ffffff', 0, 0.74, 0)); },
  teh: () => kelompok(tabung(0.17, 0.17, 0.5, '#7cc33f', 0, 0.25, 0), tabung(0.08, 0.17, 0.14, '#7cc33f', 0, 0.57, 0), tabung(0.08, 0.08, 0.09, '#ffffff', 0, 0.68, 0), tabung(0.178, 0.178, 0.22, '#fffdf0', 0, 0.27, 0), bola(0.07, '#58a700', 0, 0.27, 0.15, 0.7, 1, 0.5)),
  air: () => kelompok(tabung(0.17, 0.17, 0.5, '#bfeaff', 0, 0.25, 0), tabung(0.08, 0.17, 0.14, '#bfeaff', 0, 0.57, 0), tabung(0.08, 0.08, 0.09, '#1899d6', 0, 0.68, 0), tabung(0.178, 0.178, 0.18, '#1cb0f6', 0, 0.27, 0)),
  jus: () => { const s = tabung(0.025, 0.025, 0.34, '#ffffff', 0.08, 0.68, 0); s.rotation.z = -0.35; return kelompok(balok(0.36, 0.54, 0.26, '#ff9600', 0, 0.27, 0), balok(0.37, 0.12, 0.27, '#ffd27a', 0, 0.48, 0), bola(0.11, '#ffe08a', 0, 0.25, 0.13, 1, 1, 0.3), s); },
  roti: () => kelompok(bola(0.3, '#d98735', 0, 0.19, 0, 1.05, 0.68, 0.8), ...[-0.14, 0, 0.14].map((x) => { const g = kapsul(0.025, 0.22, '#ffd7a0', x, 0.38, 0.02); g.rotation.set(1.35, 0, 0.35); return g; })),
  sandwich: () => { const p = (w, z, t) => { const o = buat(G('Cylinder', 0.34, 0.34, t, 3), M(w), 0, 0.2, z); o.rotation.x = Math.PI / 2; o.rotation.y = Math.PI; return o; }; return kelompok(p('#fff3d9', 0.13, 0.09), p('#6cc24a', 0.06, 0.05), p('#ff8f7a', 0.01, 0.05), p('#ffd84d', -0.04, 0.05), p('#fff3d9', -0.11, 0.09)); },
  bekal: () => kelompok(balok(0.72, 0.16, 0.5, '#3d3346', 0, 0.08, 0), balok(0.3, 0.12, 0.4, '#ffffff', -0.17, 0.14, 0), bola(0.055, '#ff4b4b', -0.17, 0.2, 0), balok(0.26, 0.13, 0.18, '#e88f3a', 0.17, 0.14, -0.1), balok(0.12, 0.13, 0.17, '#ffd84d', 0.1, 0.14, 0.11), bola(0.08, '#58cc02', 0.25, 0.18, 0.11)),
  onigiri: () => { const n = buat(G('Cylinder', 0.32, 0.32, 0.22, 3), M('#fffdf8'), 0, 0.2, 0); n.rotation.x = Math.PI / 2; n.rotation.y = Math.PI; return kelompok(n, balok(0.24, 0.2, 0.25, '#2f3d31', 0, 0.12, 0)); },
  camilan: () => kelompok(balok(0.42, 0.52, 0.16, '#ff5fa8', 0, 0.27, 0), balok(0.44, 0.06, 0.1, '#ffd0e6', 0, 0.54, 0), balok(0.44, 0.06, 0.1, '#ffd0e6', 0, 0.03, 0), bola(0.13, '#ffe08a', 0, 0.28, 0.08, 1, 1, 0.35)),
  bir: () => kelompok(tabung(0.2, 0.18, 0.42, '#ffb92e', 0, 0.22, 0, 16), tabung(0.21, 0.2, 0.1, '#fffdf5', 0, 0.47, 0, 16), bola(0.09, '#fffdf5', 0.08, 0.55, 0.05), (() => { const h = buat(G('Torus', 0.12, 0.035, 8, 16), M('#ffd98a'), 0.26, 0.25, 0); return h; })()),
  ramen: () => mangkuk('#d9483b', '#e8a04a', (g) => { for (let i = 0; i < 5; i++) g.add(garisMi('#ffe08a', -0.16 + i * 0.075)); g.add(tabung(0.1, 0.1, 0.03, '#ffffff', 0.13, 0.33, 0.1, 12), tabung(0.05, 0.05, 0.035, '#ff8fb8', 0.13, 0.335, 0.1, 10), bola(0.09, '#fff3d9', -0.12, 0.33, 0.12, 1, 0.55, 1), bola(0.045, '#ff9600', -0.12, 0.37, 0.12), balok(0.2, 0.26, 0.02, '#2f4a35', 0.06, 0.42, -0.2)); }),
  udon: () => mangkuk('#1c7fc4', '#f3d9a0', (g) => { for (let i = 0; i < 4; i++) g.add(garisMi('#fffaf0', -0.15 + i * 0.1, 0.04)); g.add(balok(0.24, 0.05, 0.18, '#d99a4a', 0.05, 0.35, 0.05), bola(0.045, '#58cc02', -0.16, 0.33, 0.1), bola(0.045, '#58cc02', -0.1, 0.33, 0.16)); }),
  soba: () => mangkuk('#3d3346', '#8a5a30', (g) => { for (let i = 0; i < 5; i++) g.add(garisMi('#a98a6a', -0.16 + i * 0.075)); g.add(bola(0.06, '#58cc02', 0.1, 0.33, 0.12), kapsulMiring('#ff8a5c', -0.06, 0.36, 0.1)); }),
  gyoza: () => { const g = kelompok(tabung(0.42, 0.34, 0.06, '#ffffff', 0, 0.04, 0, 20)); for (let i = 0; i < 4; i++) { const o = bola(0.15, '#f3cf8e', -0.21 + i * 0.14, 0.14, 0, 0.55, 0.75, 1.35); g.add(o, bola(0.1, '#c98a3e', -0.21 + i * 0.14, 0.19, 0, 0.5, 0.6, 1.3)); } return g; },
  sate: () => { const g = kelompok(balok(0.72, 0.05, 0.42, '#7a5238', 0, 0.03, 0)); for (const z of [-0.1, 0.1]) { const t = tabung(0.018, 0.018, 0.78, '#e8cf9a', 0, 0.13, z, 6); t.rotation.z = Math.PI / 2; g.add(t); for (let i = 0; i < 3; i++) g.add(bola(0.1, i === 1 ? '#6cb83a' : '#a85a24', -0.18 + i * 0.18, 0.14, z, 0.95, 0.85, 0.9)); } return g; },
  nasi: () => mangkuk('#4d6fb0', '#ffffff', (g) => g.add(bola(0.27, '#ffffff', 0, 0.3, 0, 1, 0.75, 1), bola(0.045, '#ff4b4b', 0, 0.5, 0.05))),
  kari: () => kelompok(tabung(0.42, 0.32, 0.07, '#ffffff', 0, 0.04, 0, 20), bola(0.24, '#ffffff', -0.14, 0.12, 0, 0.9, 0.6, 1.2), bola(0.25, '#a8641e', 0.13, 0.09, 0, 1, 0.4, 1.25), balok(0.08, 0.07, 0.08, '#ff9600', 0.12, 0.19, 0.12), balok(0.08, 0.07, 0.08, '#ffd84d', 0.2, 0.19, -0.06), balok(0.08, 0.07, 0.08, '#ff9600', 0.05, 0.19, -0.12)),
  payung: () => { const h = buat(G('Torus', 0.07, 0.02, 6, 12, Math.PI), M('#5b3f33'), 0.07, 0.02, 0); h.rotation.z = Math.PI; return kelompok(buat(G('Sphere', 0.42, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#ff5a78', { side: T.DoubleSide }), 0, 0.4, 0, 1, 0.75, 1), tabung(0.02, 0.02, 0.74, '#5b3f33', 0, 0.37, 0, 6), bola(0.03, '#5b3f33', 0, 0.74, 0), h); },
  tas: () => { const h = buat(G('Torus', 0.13, 0.026, 8, 16, Math.PI), M('#5b3f33'), 0, 0.42, 0); return kelompok(balok(0.62, 0.42, 0.24, '#a9713f', 0, 0.22, 0), balok(0.64, 0.08, 0.25, '#8a5a30', 0, 0.36, 0), balok(0.1, 0.1, 0.03, '#ffc800', 0, 0.3, 0.13), h); },
  topi: () => kelompok(tabung(0.42, 0.42, 0.045, '#f3d28a', 0, 0.06, 0, 22), buat(G('Sphere', 0.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#f3d28a'), 0, 0.08, 0, 1, 1.05, 1), tabung(0.255, 0.258, 0.07, '#d9483b', 0, 0.12, 0, 20)),
  peta: () => { const g = kelompok(); for (let i = 0; i < 3; i++) { const p = balok(0.24, 0.52, 0.02, i % 2 ? '#e4f6d2' : '#d2ecfb', -0.22 + i * 0.22, 0.28, 0); p.rotation.y = i % 2 ? 0.45 : -0.45; g.add(p); } g.add(bola(0.05, '#ff4b4b', 0.02, 0.36, 0.05), balok(0.3, 0.03, 0.03, '#ffb000', -0.06, 0.2, 0.06)); return g; },
  jadwal: () => { const g = kelompok(balok(0.46, 0.58, 0.07, '#ffffff', 0, 0.3, 0), balok(0.46, 0.14, 0.08, '#1c7fc4', 0, 0.52, 0)); for (let i = 0; i < 4; i++) g.add(balok(0.36, 0.03, 0.02, i % 2 ? '#9aa6b2' : '#5b6b7a', 0, 0.38 - i * 0.085, 0.045)); return g; },
  koran: () => { const g = kelompok(balok(0.62, 0.46, 0.06, '#f2efe6', 0, 0.24, 0), balok(0.52, 0.07, 0.02, '#3a3a3a', 0, 0.39, 0.04), balok(0.22, 0.17, 0.02, '#9aa6b2', -0.15, 0.23, 0.04)); for (let i = 0; i < 4; i++) g.add(balok(0.24, 0.02, 0.02, '#8b8b8b', 0.14, 0.3 - i * 0.05, 0.04)); return g; },
  dompet: () => kelompok(balok(0.58, 0.36, 0.16, '#8f3f2a', 0, 0.2, 0), balok(0.6, 0.12, 0.17, '#a9543a', 0, 0.32, 0), bola(0.045, '#ffc800', 0, 0.26, 0.1), balok(0.42, 0.08, 0.04, '#8fd08a', 0, 0.41, -0.03)),
  kacamata: () => { const g = kelompok(balok(0.14, 0.03, 0.03, '#3a2a4a', 0, 0.27, 0)); for (const x of [-0.19, 0.19]) { g.add(buat(G('Torus', 0.13, 0.028, 8, 20), M('#3a2a4a'), x, 0.25, 0), buat(G('Cylinder', 0.12, 0.12, 0.015, 18), M('#cfeeff'), x, 0.25, 0).rotateX(Math.PI / 2)); const t = balok(0.03, 0.03, 0.3, '#3a2a4a', x * 1.72, 0.26, -0.15); g.add(t); } return g; },
  kue: () => kelompok(balok(0.46, 0.13, 0.36, '#ffe6b8', 0, 0.07, 0), balok(0.46, 0.07, 0.36, '#ff9fc5', 0, 0.17, 0), balok(0.46, 0.13, 0.36, '#ffe6b8', 0, 0.26, 0), balok(0.48, 0.09, 0.38, '#ffffff', 0, 0.36, 0), bola(0.1, '#ff3b3b', 0, 0.48, 0, 1, 1.15, 1), tabung(0.05, 0.02, 0.04, '#58a700', 0, 0.59, 0, 6)),
};
export const barang3d = (id, s = 1) => { const g = kelompok(BUAT_BARANG[id]()); gabung(g); g.scale.setScalar(s); return g; };
const barangMentah = (id, s) => { const g = BUAT_BARANG[id](); g.scale.setScalar(s); return g; };

/* ---------- orang ---------- */
/** Orang chibi. rambut: 'ikal' | 'kuncir' | 'bob' | 'cepol' | 'pendek' | 'botak' | 'kerudung'. */
export function orang({ kulit = '#f3c196', rambut = 'pendek', warnaRambut = '#4a2f25', baju = '#1cb0f6', lengan = baju, celana = '#3d4a66', rok = false, sepatu = '#ffffff', celemek = null, kacamata = false, kumis = false, topi = null, koki = false, dasi = null, telinga = false, ikat = null, gemuk = 1, tinggi = 1 } = {}) {
  const akar = new T.Group(), badan = new T.Group(), kepala = new T.Group(); akar.add(badan); badan.add(kepala); kepala.position.y = 1.62; kepala.rotation.x = -0.2;
  /* kepala */
  kepala.add(bola(0.66, kulit, 0, 0, 0, 1.04, 0.95, 0.95), ...(rambut === 'kerudung' ? [] : [-0.68, 0.68].map((x) => bola(0.13, kulit, x, -0.08, 0, 0.7, 1, 0.8))), bola(0.05, kulit, 0, -0.13, 0.63));
  const helai = (x, y, z, r, sx = 1, sy = 1, sz = 1) => bola(r, warnaRambut, x, y, z, sx, sy, sz), tudung = (r, t, w = warnaRambut) => { const o = buat(G('Sphere', r, 26, 18, 0, Math.PI * 2, 0, t), M(w, { side: T.DoubleSide }), 0, 0.03, -0.04, 1.06, 1, 1.02); o.rotation.x = -0.62; o.receiveShadow = false; return o; };
  if (rambut === 'botak') kepala.add(helai(-0.6, 0.02, -0.18, 0.2, 0.7, 1.1, 1.2), helai(0.6, 0.02, -0.18, 0.2, 0.7, 1.1, 1.2), helai(0, -0.05, -0.55, 0.3, 1.6, 0.9, 0.6));
  else if (rambut === 'kerudung') { const k = buat(G('Sphere', 0.76, 28, 20), M(warnaRambut), 0, 0.03, -0.2, 1.02, 1.03, 0.93); kepala.add(k, bola(0.5, warnaRambut, 0, -0.62, 0.02, 1.15, 0.62, 0.95)); }
  else {
    kepala.add(tudung(0.73, 1.72));
    if (rambut === 'ikal') for (const [x, y, z, r] of [[-0.42, 0.42, 0.42, 0.23], [-0.12, 0.5, 0.5, 0.24], [0.2, 0.48, 0.48, 0.24], [0.47, 0.36, 0.36, 0.2], [-0.3, 0.68, 0.1, 0.26], [0.1, 0.76, 0.12, 0.28], [0.42, 0.62, 0.02, 0.24], [0.02, 0.7, -0.3, 0.3], [-0.62, 0.2, 0.12, 0.17], [0.63, 0.18, 0.1, 0.17]]) kepala.add(helai(x, y, z, r));
    if (rambut === 'pendek' && !topi) { kepala.add(helai(-0.28, 0.42, 0.5, 0.24, 1.5, 0.7, 0.6), helai(0.3, 0.46, 0.46, 0.2, 1.4, 0.7, 0.6)); }
    if (rambut === 'bob' || rambut === 'kuncir') kepala.add(helai(-0.3, 0.4, 0.5, 0.25, 1.35, 0.75, 0.55), helai(0.22, 0.42, 0.51, 0.27, 1.3, 0.75, 0.55), helai(-0.64, -0.12, 0.08, 0.2, 0.7, 1.9, 1.1), helai(0.64, -0.12, 0.08, 0.2, 0.7, 1.9, 1.1));
    if (rambut === 'bob') kepala.add(helai(0, -0.18, -0.34, 0.58, 1.12, 0.85, 0.75));
    if (rambut === 'kuncir') kepala.add(bola(0.1, '#ffc800', -0.56, 0.42, -0.42), bola(0.1, '#ffc800', 0.56, 0.42, -0.42), helai(-0.82, 0.16, -0.46, 0.25, 0.85, 1.5, 0.85), helai(0.82, 0.16, -0.46, 0.25, 0.85, 1.5, 0.85));
    if (rambut === 'cepol') kepala.add(helai(0, 0.8, -0.18, 0.28), helai(-0.32, 0.4, 0.47, 0.24, 1.3, 0.7, 0.6), helai(0.32, 0.4, 0.47, 0.24, 1.3, 0.7, 0.6));
  }
  if (topi) kepala.add(tudung(0.82, 1.32, topi), (() => { const p = tabung(0.46, 0.46, 0.05, topi, 0, 0.34, 0.62); p.scale.z = 0.72; p.position.set(0, 0.3, 0.62); p.rotation.x = 0.2; return p; })());
  if (telinga) for (const x of [-0.4, 0.4]) kepala.add((() => { const o = buat(G('Cone', 0.2, 0.36, 14), M('#fff3e2'), x, 0.78, 0.02); o.rotation.z = -x * 0.6; return o; })(), (() => { const o = buat(G('Cone', 0.12, 0.24, 12), M('#ff9fc0'), x, 0.76, 0.11); o.rotation.z = -x * 0.6; return o; })()); if (ikat) { const o = buat(G('Torus', 0.68, 0.07, 8, 28), M(ikat), 0, 0.3, 0); o.rotation.x = Math.PI / 2 - 0.12; kepala.add(o, bola(0.12, ikat, 0.5, 0.36, 0.42)); }
  if (koki) kepala.add(tabung(0.5, 0.47, 0.42, '#ffffff', 0, 0.72, -0.12, 20), bola(0.42, '#ffffff', -0.26, 1.02, -0.12), bola(0.42, '#ffffff', 0.26, 1.02, -0.12), bola(0.44, '#ffffff', 0, 1.1, -0.2), bola(0.36, '#ffffff', 0, 1, 0.14));
  /* wajah: tiga raut, ditukar lewat `muka` */
  const G2 = '#3a241c', garis = (r, busur, x, y, putar, tebal = 0.024) => { const o = buat(G('Torus', r, tebal, 8, 14, busur), M(G2), x, y, 0.62); o.rotation.z = putar; o.castShadow = false; return o; }, kedip = [];
  const mata = (x, s = 1) => { const m = kelompok(bola(0.105, G2, 0, 0, 0, 0.82, 1.15 * s, 0.45), bola(0.036, '#ffffff', 0.028, 0.045, 0.042), bola(0.018, '#ffffff', -0.03, -0.045, 0.045)); m.position.set(x, -0.01, 0.585); m.rotation.y = x * 0.75; kedip.push(m); return m; };
  const alis = (x, m) => { const a = kapsul(0.02, 0.12, warnaRambut === '#ffffff' || rambut === 'kerudung' ? '#5b3f33' : warnaRambut, x, 0.2, 0.6); a.rotation.set(0, 0, Math.PI / 2 + (x < 0 ? -m : m)); return a; };
  const raut = { biasa: kelompok(mata(-0.25), mata(0.25), alis(-0.25, 0.1), alis(0.25, 0.1), garis(0.08, Math.PI, 0, -0.24, Math.PI)), senang: kelompok(garis(0.09, Math.PI, -0.25, -0.04, 0, 0.028), garis(0.09, Math.PI, 0.25, -0.04, 0, 0.028), alis(-0.25, 0.12), alis(0.25, 0.12), buat(G('Sphere', 0.13, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#a83246'), 0, -0.2, 0.56, 1, 1, 0.6)), kesal: kelompok(mata(-0.25, 0.8), mata(0.25, 0.8), alis(-0.25, -0.4), alis(0.25, -0.4), garis(0.07, Math.PI, 0, -0.32, 0)) };
  kepala.add(raut.biasa, raut.senang, raut.kesal, ...[-0.42, 0.42].map((x) => { const p = bola(0.11, '#ff9a8f', x, -0.18, 0.5, 1, 0.62, 0.3); p.rotation.y = x * 1.4; p.castShadow = false; return p; }));
  if (kacamata) for (const x of [-0.25, 0.25]) { const k = buat(G('Torus', 0.165, 0.02, 8, 24), M('#4a2f25'), x, -0.01, 0.645); k.rotation.y = x * 0.5; kepala.add(k); }
  if (kumis) kepala.add(bola(0.1, warnaRambut, -0.09, -0.2, 0.61, 1.3, 0.6, 0.5), bola(0.1, warnaRambut, 0.09, -0.2, 0.61, 1.3, 0.6, 0.5));
  /* badan */
  if (dasi) badan.add(balok(0.13, 0.4, 0.05, dasi, 0, 0.86, 0.36), balok(0.3, 0.36, 0.04, '#ffffff', 0, 1, 0.3)); if (koki) badan.add(bola(0.2, '#e2452f', 0, 1.12, 0.1, 1.35, 0.5, 1.2)); badan.scale.set(gemuk, 1, gemuk); kepala.scale.set(1 / gemuk, 1, 1 / gemuk);
  badan.add(tabung(0.27, 0.38, 0.62, baju, 0, 0.78, 0, 22), bola(0.275, baju, 0, 1.08, 0, 1, 0.45, 0.95)); if (rok) badan.add(tabung(0.34, 0.5, 0.36, celana, 0, 0.5, 0, 22));
  if (celemek) { const c = buat(G('Cylinder', 0.3, 0.41, 0.56, 22, 1, true, -1.05, 2.1), M(celemek, { side: T.DoubleSide }), 0, 0.74, 0.01); badan.add(c, balok(0.22, 0.11, 0.03, '#ffffff', 0, 0.66, 0.4)); for (const x of [-0.17, 0.17]) { const t = balok(0.06, 0.22, 0.03, celemek, x, 1.06, 0.23); t.rotation.x = -0.5; badan.add(t); } }
  const anggota = (x, y, r, p, w, ujung) => { const g = new T.Group(); g.position.set(x, y, 0); g.add(kapsul(r, p, w, 0, -p / 2 - r * 0.4, 0), ujung); badan.add(g); return g; };
  const lk = anggota(-0.36, 1.02, 0.1, 0.32, lengan, bola(0.115, kulit, 0, -0.5, 0)), lr = anggota(0.36, 1.02, 0.1, 0.32, lengan, bola(0.115, kulit, 0, -0.5, 0)); lk.rotation.z = -0.28; lr.rotation.z = 0.28;
  const kk = anggota(-0.17, 0.5, 0.13, 0.2, rok ? kulit : celana, bola(0.17, sepatu, 0, -0.4, 0.05, 0.9, 0.6, 1.25)), kr = anggota(0.17, 0.5, 0.13, 0.2, rok ? kulit : celana, bola(0.17, sepatu, 0, -0.4, 0.05, 0.9, 0.6, 1.25));
  gabung(raut.biasa, kedip.slice(0, 2)); gabung(raut.senang); gabung(raut.kesal, kedip.slice(2)); kedip.forEach((m) => gabung(m)); gabung(kepala, Object.values(raut)); for (const a of [lk, lr, kk, kr]) gabung(a); gabung(badan, [kepala, lk, lr, kk, kr]);
  const tangan = new T.Group(); tangan.position.set(0, 2.42, 0.1); badan.add(tangan); akar.scale.setScalar(tinggi);
  const o = { akar, tangan, fase: Math.random() * 6, muka: '', arah: 0, setMuka(m) { if (o.muka === m) return; o.muka = m; for (const k in raut) raut[k].visible = k === m; } }; o.setMuka('biasa');
  o.gerak = (dt, jalan, bawa) => {
    o.fase += dt * (jalan ? 12 : 2.2); const s = Math.sin(o.fase); badan.position.y = jalan ? Math.abs(s) * 0.09 : 0; badan.rotation.z = jalan ? s * 0.05 : 0; badan.scale.y = jalan ? 1 : 1 + s * 0.012; kk.rotation.x = jalan ? s * 0.8 : 0; kr.rotation.x = jalan ? -s * 0.8 : 0;
    const tuju = bawa ? -2.85 : 0, lompat = o.sorak > 0 ? -2.7 : null; if (o.sorak > 0) { o.sorak -= dt; badan.position.y = Math.abs(Math.sin(o.sorak * 9)) * 0.28; }
    lk.rotation.x = lompat ?? tuju + (jalan && !bawa ? -s * 0.7 : 0); lr.rotation.x = lompat ?? tuju + (jalan && !bawa ? s * 0.7 : 0); kepala.rotation.z = jalan ? 0 : Math.sin(o.fase * 0.5) * 0.025;
    const k = Math.sin(o.fase * 0.62) > 0.985 && !jalan ? 0.12 : 1; for (const m of kedip) m.scale.y = k; let b = o.arah - akar.rotation.y; b = Math.atan2(Math.sin(b), Math.cos(b)); akar.rotation.y += b * Math.min(1, dt * 11);
  };
  return o;
}

/* ---------- toko ---------- */
export const TEMPAT = { r1: [-3.35, -5.9], r2: [0, -5.9], gudang: [3.35, -5.9], r3: [-3.25, -1.3], r4: [3.25, -1.3], kasir: [-2.5, 3.5] };
/* Rupa tiap tempat kerja: lantai, dinding, garis, meja, rak [warna, dalam], dan jenis atap rak. */
const RUPA = {
  konbini: { lantai: ['#fff0d2', '#ffdfae'], dinding: '#fff4dc', garis: '#58cc02', meja: ['#58a700', '#f3c88e'], atap: 'awning', rak: { r1: ['#1cb0f6', '#e6f7ff'], r2: ['#ff9600', '#fff0d8'], r3: ['#58a700', '#f1ffe0'], r4: ['#ff5fa8', '#ffeef6'] } },
  ramen: { lantai: ['#d9a06a', '#c98f5a'], dinding: '#ffe9c9', garis: '#d9483b', meja: ['#8a4a2c', '#e0ab69'], atap: 'noren', rak: { r1: ['#1c7fc4', '#e6f7ff'], r2: ['#d9483b', '#fff0d8'], r3: ['#7a3b2a', '#ffe3c4'], r4: ['#e5a100', '#fff6dc'] } },
  eki: { lantai: ['#e6ebf0', '#d3dce5'], dinding: '#eef4f8', garis: '#1c7fc4', meja: ['#1c7fc4', '#f4f7fa'], atap: 'papan', rak: { r1: ['#ff9600', '#fff4e2'], r2: ['#2fa58c', '#e9fbf5'], r3: ['#1cb0f6', '#e6f7ff'], r4: ['#8f6fd8', '#f3eeff'] } },
};
function rak(r, isiRak, [warna, dalam], atap) {
  const g = new T.Group(); g.add(balok(2.9, 2.5, 0.16, dalam, 0, 1.25, -0.5), balok(0.14, 2.5, 1.1, '#ffffff', -1.42, 1.25, 0), balok(0.14, 2.5, 1.1, '#ffffff', 1.42, 1.25, 0), balok(2.95, 0.34, 1.15, warna, 0, 0.17, 0));
  for (let b = 0; b < 3; b++) { const y = 0.36 + b * 0.68; if (b) g.add(balok(2.75, 0.07, 0.9, '#ffffff', 0, y - 0.04, 0)); const lebar = isiRak.some((x) => !/^(susu|teh|air|jus|bir|roti|sandwich|camilan|kue|onigiri)$/.test(x)), n = lebar ? 4 : 6; for (let i = 0; i < n; i++) { const o = barangMentah(isiRak[(lebar ? b + (isiRak.length > 2 ? i : 0) : i + b) % isiRak.length], 0.76); o.position.set(-1.3 + (i + 0.5) * 2.6 / n, y, 0.2); g.add(o); } }
  if (atap === 'awning') { for (let i = 0; i < 6; i++) { const a = balok(0.51, 0.09, 0.95, i % 2 ? '#ffffff' : warna, -1.275 + i * 0.51, 2.62, 0.36); a.rotation.x = 0.42; g.add(a); } g.add(balok(3.02, 0.14, 0.5, warna, 0, 2.8, -0.3)); }
  else if (atap === 'noren') { g.add(tabungDatar(0.06, 3.2, '#5b3f33', 0, 2.95, 0.55), balok(3.05, 0.16, 1.2, '#5b3f33', 0, 2.6, 0)); for (let i = 0; i < 4; i++) g.add(balok(0.7, 0.62, 0.05, warna, -1.11 + i * 0.74, 2.62, 0.62)); }
  else g.add(balok(3.05, 0.66, 0.24, warna, 0, 2.78, 0.42), balok(3.05, 0.08, 0.26, '#ffffff', 0, 2.48, 0.42), balok(0.1, 0.5, 0.1, '#8b98a5', -1.2, 2.5, 0), balok(0.1, 0.5, 0.1, '#8b98a5', 1.2, 2.5, 0));
  return g;
}
const tabungDatar = (r, p, w, x, y, z) => { const o = tabung(r, r, p, w, x, y, z, 10); o.rotation.z = Math.PI / 2; return o; };
function gudang() {
  const g = kelompok(balok(2.9, 2.6, 0.16, '#8a5a30', 0, 1.3, -0.5), balok(0.16, 2.6, 1.1, '#a9713f', -1.42, 1.3, 0), balok(0.16, 2.6, 1.1, '#a9713f', 1.42, 1.3, 0), balok(2.75, 0.08, 0.95, '#c98f4e', 0, 1.2, 0), balok(3.05, 0.5, 1.15, '#6b4a3a', 0, 2.75, 0));
  for (const [x, y, s] of [[-0.95, 0, 0.82], [0, 0, 0.72], [0.9, 0, 0.86], [-0.7, 1.25, 0.74], [0.15, 1.25, 0.62], [0.95, 1.25, 0.7]]) g.add(balok(s, s * 0.85, 0.7, '#e0ab69', x, y + s * 0.43, 0.05), balok(0.14, s * 0.86, 0.72, '#c4884a', x, y + s * 0.43, 0.05)); return g;
}
const lampion = (t) => { const g = kelompok(bola(0.3, '#ff5a45', 0, 0, 0, 1, 1.15, 1), tabung(0.15, 0.15, 0.08, '#3a2a2a', 0, 0.34, 0, 12), tabung(0.15, 0.15, 0.08, '#3a2a2a', 0, -0.34, 0, 12)), p = papan(t, 0.3, 0.34, '#ff5a45', '#fff', 0.8); p.position.z = 0.31; g.add(p); return g; };
export function bangunDunia() {
  const adegan = new T.Scene(); adegan.background = new T.Color('#bfe8fb');
  adegan.add(new T.HemisphereLight('#fff6e6', '#e8b98a', 2.1)); const m = new T.DirectionalLight('#fff0d8', 2.2); m.position.set(6, 16, 9); m.castShadow = true; m.shadow.mapSize.set(2048, 2048); Object.assign(m.shadow.camera, { left: -13, right: 13, top: 14, bottom: -15, near: 1, far: 45 }); m.shadow.bias = -0.0012; m.shadow.normalBias = 0.03; m.shadow.radius = 4; adegan.add(m, m.target); return adegan;
}
/** Satu tempat kerja: { akar, diMeja, gerak(dt) }. `barang` = isi TEMPAT_KERJA[tempat].barang. */
export function bangunTempat(tempat, barang) {
  const R = RUPA[tempat], akar = new T.Group(), c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = R.lantai[0]; x.fillRect(0, 0, 128, 128); x.fillStyle = R.lantai[1]; if (tempat === 'ramen') for (let i = 0; i < 4; i++) x.fillRect(i * 32, 0, 2, 128); else { x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); }
  const u = new T.CanvasTexture(c); u.wrapS = u.wrapT = T.RepeatWrapping; u.repeat.set(5, 7); u.colorSpace = T.SRGBColorSpace; const lantai = new T.Mesh(new T.PlaneGeometry(10.6, 14.2), new T.MeshLambertMaterial({ map: u })); lantai.rotation.x = -Math.PI / 2; lantai.receiveShadow = true; akar.add(lantai);
  let kereta = null;
  if (tempat === 'eki') {                                                                        // peron terbuka dengan kereta lewat
    akar.add(balok(10.9, 1, 0.2, R.dinding, 0, 0.5, -7.15), balok(10.95, 0.14, 0.3, R.garis, 0, 1.05, -7.15), balok(10.9, 0.3, 2.2, '#c9d3dc', 0, 5.1, -7.4), balok(10.9, 0.12, 2.3, R.garis, 0, 4.92, -7.4)); for (const a of [-5, 5]) akar.add(tabung(0.14, 0.14, 5, '#8b98a5', a, 2.5, -7.2, 12));
    const nama = papan('1番線　とうきょう', 4.4, 0.78, '#1c7fc4', '#fff', 0.52); nama.position.set(0, 4.35, -6.9); akar.add(nama, balok(4.5, 0.9, 0.08, '#ffffff', 0, 4.35, -6.96));
    kereta = new T.Group(); for (let i = 0; i < 3; i++) { const g = kelompok(balok(9, 2.5, 1.5, '#ffffff', i * 9.25, 1.75, 0), balok(9.02, 0.36, 1.52, '#58cc02', i * 9.25, 1.02, 0), balok(9.02, 0.14, 1.52, '#58cc02', i * 9.25, 2.75, 0)); for (let k = 0; k < 6; k++) g.add(balok(1, 0.85, 1.54, k % 3 === 1 ? '#dfe6ea' : '#9fd8f0', i * 9.25 - 3.7 + k * 1.48, 1.95, 0)); kereta.add(g); } gabung(kereta); kereta.position.set(-60, 0, -8.6); akar.add(kereta);
  } else { akar.add(balok(10.9, 4.2, 0.24, R.dinding, 0, 2.1, -7.2), balok(10.95, 0.6, 0.3, R.garis, 0, 3.95, -7.15), balok(10.95, 0.16, 0.32, '#ffffff', 0, 3.55, -7.13)); const t = tempat === 'ramen' ? 'ラーメン' : 'いらっしゃい'; [...t].forEach((h, i) => { const l = lampion(h); l.position.set((i - (t.length - 1) / 2) * 1.1, 3.05, -6.95); akar.add(l); }); }
  for (const a of [-1, 1]) akar.add(balok(0.24, 1.1, 14.4, R.dinding, a * 5.42, 0.55, 0), balok(0.3, 0.14, 14.5, R.garis, a * 5.42, 1.12, 0));
  akar.add(balok(6.3, 0.75, 0.2, R.garis, -2.2, 0.37, 7.1), balok(6.3, 0.1, 0.28, '#ffffff', -2.2, 0.78, 7.1), balok(1.4, 0.75, 0.2, R.garis, 4.7, 0.37, 7.1)); const keset = papan('いりぐち', 2, 0.72, '#7a5238', '#ffe7c4', 0.5); keset.rotation.x = -Math.PI / 2; keset.position.set(2.5, 0.02, 6.5); akar.add(keset);
  for (const r of Object.keys(TEMPAT)) { if (r === 'kasir') continue; const o = r === 'gudang' ? gudang() : rak(r, Object.keys(barang).filter((k) => barang[k].rak === r), R.rak[r], R.atap); o.position.set(TEMPAT[r][0], 0, TEMPAT[r][1]); akar.add(o); }
  const meja = kelompok(balok(4, 1.05, 0.95, R.meja[0], 0, 0.52, 0), balok(4.2, 0.14, 1.15, R.meja[1], 0, 1.1, 0), balok(3.9, 0.12, 0.05, '#ffffff', 0, 0.86, 0.5)); meja.position.set(TEMPAT.kasir[0], 0, TEMPAT.kasir[1]);
  if (tempat === 'ramen') { meja.add(tabung(0.42, 0.36, 0.55, '#9aa6b2', -1.35, 1.45, 0), tabung(0.44, 0.44, 0.06, '#7a8794', -1.35, 1.75, 0), bola(0.06, '#3a2a2a', -1.35, 1.82, 0)); for (const a of [-1.3, 0.9]) akar.add(tabung(0.32, 0.32, 0.12, '#d9483b', TEMPAT.kasir[0] + a, 0.72, 5.1), tabung(0.06, 0.1, 0.68, '#8b98a5', TEMPAT.kasir[0] + a, 0.34, 5.1)); for (let i = 0; i < 3; i++) meja.add(tabung(0.2, 0.12, 0.1, '#ffffff', 1.45, 1.22 + i * 0.09, 0)); }
  else { meja.add(balok(0.8, 0.2, 0.6, '#4b5a68', -1.35, 1.27, 0), balok(0.62, 0.48, 0.12, '#4b5a68', -1.35, 1.6, -0.1), balok(0.5, 0.34, 0.03, '#c9f5a6', -1.35, 1.6, -0.18)); if (tempat === 'konbini') { meja.add(balok(0.9, 0.3, 0.6, '#ffc800', 1.45, 1.32, 0)); for (const a of [1.2, 1.45, 1.7]) { const o = barangMentah('onigiri', 0.55); o.position.set(a, 1.46, 0.05); meja.add(o); } } else meja.add(balok(0.5, 0.34, 0.06, '#ffffff', 1.4, 1.35, 0.1), balok(0.4, 0.05, 0.07, '#1c7fc4', 1.4, 1.4, 0.11)); }
  const diMeja = new T.Group(); akar.add(meja);
  for (const [i, w] of ['#1cb0f6', '#ff9600', '#ffffff'].entries()) akar.add(balok(0.72, 1.05, 0.62, w, -4.7 + i * 0.85, 0.52, 6.45), tabung(0.17, 0.17, 0.04, '#4a2f25', -4.7 + i * 0.85, 1.06, 6.45));
  const pot = kelompok(tabung(0.34, 0.26, 0.5, '#e07a4a', 0, 0.25, 0), bola(0.42, '#58cc02', 0, 0.8, 0), bola(0.3, '#7bdc1c', 0.24, 1.05, 0.1)); pot.position.set(4.7, 0, 4.4); akar.add(pot); gabung(akar, kereta ? [kereta] : []);
  diMeja.position.set(TEMPAT.kasir[0] + 0.15, 1.18, TEMPAT.kasir[1] + 0.15); akar.add(diMeja);
  return { akar, diMeja, gerak(dt) { if (!kereta) return; kereta.position.x += dt * 15; if (kereta.position.x > 70) kereta.position.x = -75; } };
}

/* ---------- hiasan yang dibeli ---------- */
const HIASAN = {
  'hias-kucing': () => { const g = kelompok(bola(0.3, '#ffffff', 0, 0.28, 0, 1, 1.05, 0.9), bola(0.26, '#ffffff', 0, 0.72, 0), buat(G('Cone', 0.09, 0.17, 10), M('#ffffff'), -0.15, 0.97, 0), buat(G('Cone', 0.09, 0.17, 10), M('#ffffff'), 0.15, 0.97, 0), bola(0.08, '#ffffff', 0.27, 0.86, 0.08, 1, 1.6, 1), bola(0.028, '#3a241c', -0.09, 0.76, 0.24), bola(0.028, '#3a241c', 0.09, 0.76, 0.24), bola(0.03, '#ff8fb8', 0, 0.69, 0.26), bola(0.11, '#ffc800', 0, 0.36, 0.27, 1, 1.2, 0.4)), k = buat(G('Torus', 0.2, 0.035, 8, 20), M('#e23b3b'), 0, 0.52, 0); k.rotation.x = Math.PI / 2; g.add(k); g.position.set(-1.05, 1.17, 3.55); return g; },
  'hias-daruma': () => { const g = kelompok(bola(0.3, '#e23b3b', 0, 0.27, 0, 1, 0.95, 0.95), bola(0.19, '#fff0dc', 0, 0.33, 0.16, 1, 0.75, 0.7), bola(0.05, '#ffffff', -0.08, 0.36, 0.29), bola(0.05, '#ffffff', 0.08, 0.36, 0.29), bola(0.024, '#2a1a1a', -0.08, 0.36, 0.33), bola(0.024, '#2a1a1a', 0.08, 0.36, 0.33)); g.position.set(-3.1, 1.17, 3.75); return g; },
  'hias-tv': () => { const g = kelompok(balok(1.9, 1.1, 0.14, '#2f3440', 0, 0, 0), balok(1.72, 0.94, 0.02, '#8fd8ff', 0, 0, 0.08), balok(1.72, 0.3, 0.03, '#7ac74f', 0, -0.32, 0.085), bola(0.16, '#ffd84d', 0.5, 0.2, 0.08, 1, 1, 0.2), buat(G('Cone', 0.34, 0.42, 3), M('#6f8fd0'), -0.3, -0.02, 0.07, 1, 1, 0.1)); g.position.set(5.2, 2.2, 1.6); g.rotation.y = -Math.PI / 2 + 0.55; g.add(balok(0.1, 1.6, 0.1, '#5b6b7a', 0, -1.2, -0.05)); return g; },
  'hias-akuarium': () => { const g = kelompok(balok(1.5, 0.7, 0.8, '#8a5a30', 0, 0.35, 0), balok(1.4, 0.85, 0.7, '#a8e4ff', 0, 1.13, 0), balok(1.5, 0.08, 0.8, '#5b3f33', 0, 1.58, 0), balok(1.36, 0.1, 0.72, '#ffe3a8', 0, 0.76, 0)); for (const [x, y, w] of [[-0.35, 1.2, '#ff7a3d'], [0.25, 1.35, '#ffd84d'], [0.1, 1, '#ff5fa8']]) g.add(bola(0.1, w, x, y, 0.36, 1.4, 0.9, 0.4), buat(G('Cone', 0.08, 0.13, 8), M(w), x - 0.17, y, 0.36, 1, 1, 0.4).rotateZ(-Math.PI / 2)); g.add(kapsul(0.03, 0.3, '#58cc02', 0.5, 0.98, 0.34), kapsul(0.03, 0.2, '#58cc02', -0.55, 0.94, 0.34)); g.position.set(4.35, 0, 2.7); return g; },
  'hias-sakura': () => { const g = kelompok(balok(0.7, 0.36, 0.7, '#4d6fb0', 0, 0.18, 0), tabung(0.07, 0.11, 0.8, '#7a5238', 0, 0.7, 0, 8), bola(0.42, '#ffbcd6', 0, 1.35, 0), bola(0.3, '#ffd3e4', 0.32, 1.2, 0.08), bola(0.28, '#ffc6dc', -0.32, 1.25, 0.05)); g.position.set(-4.75, 0, 1.2); return g; },
};
export const hiasan = (id) => gabung(kelompok(HIASAN[id]()));

/* ---------- kotak kiriman ---------- */
export const LEBAR_PETI = 2.1, TINGGI_PETI = 1.35;
/** Kotak kiriman: berisi barang, atau bertulisan arti kata bila `tulisan` diberikan. */
export function peti({ barang: id, tulisan }, warna) { const g = kelompok(balok(2.1, 1.3, 0.12, '#6b4a3a', 0, 0.65, -0.55), balok(0.12, 1.3, 1.15, warna, -0.99, 0.65, 0), balok(0.12, 1.3, 1.15, warna, 0.99, 0.65, 0), balok(2.1, 0.12, 1.2, warna, 0, 0.06, 0), balok(2.1, 0.42, 0.12, warna, 0, 0.27, 0.56), balok(2.1, 0.1, 0.12, warna, 0, 1.25, -0.5)); if (id) { for (const x of [-0.45, 0.45]) { const o = barangMentah(id, 1.2); o.position.set(x, 0.2, 0.05); g.add(o); } return gabung(g); }
  g.add(balok(2, 1.24, 0.1, warna, 0, 0.65, 0.56)); gabung(g); const c = document.createElement('canvas'); c.width = 512; c.height = 270; const k = c.getContext('2d'); k.fillStyle = '#fffaf0'; k.fillRect(0, 0, 512, 270); k.fillStyle = '#4a2f25'; k.textAlign = 'center'; k.textBaseline = 'middle';
  let u = 104, baris; const pecah = () => { k.font = `900 ${u}px "Zen Maru Gothic",sans-serif`; baris = ['']; for (const w of tulisan.split(' ')) { const c2 = (baris.at(-1) + ' ' + w).trim(); if (k.measureText(c2).width > 470 && baris.at(-1)) baris.push(w); else baris[baris.length - 1] = c2; } }; pecah(); while (u > 30 && (baris.length * u * 1.12 > 250 || baris.some((b) => k.measureText(b).width > 480))) { u -= 4; pecah(); }
  baris.forEach((b, i) => k.fillText(b, 256, 135 + (i - (baris.length - 1) / 2) * u * 1.12)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const p = new T.Mesh(new T.PlaneGeometry(1.78, 0.94), new T.MeshBasicMaterial({ map: t })); p.position.set(0, 0.68, 0.625); g.add(p); return g; }
export { T };
