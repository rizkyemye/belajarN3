// Bentuk 3D prosedural: semua geometri game kerja dihitung di sini, tanpa berkas model.
// Dasar (balok, bola, tabung) ditambah putaran, cetakan, kantong, gumpalan, pipa, kain, dan genteng. Hasil yang sama dipakai ulang.
import * as T from './three.min.mjs';
import { angkaBahan, bahanPbr, pakai } from './pbr.mjs';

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

/** Gabungkan semua bentuk polos di dalam `akar` jadi satu-dua model berwarna per titik, supaya ringan di HP. `kecuali` = bagian yang tetap terpisah. `petak` = pecah hasilnya per petak sebesar itu, supaya yang di luar layar tidak ikut digambar. */
export function gabung(akar, kecuali = [], petak = 0) {
  const tumpuk = new Map(), buang = [], balik = new T.Matrix4(), m = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(); akar.updateMatrixWorld(true); balik.copy(akar.matrixWorld).invert();
  const telusur = (o) => { if (kecuali.includes(o)) return; if (o.isMesh && o.material.isMeshLambertMaterial && !o.material.map && !o.material.vertexColors) { const mt = m.multiplyMatrices(balik, o.matrixWorld).clone(), k = `${o.material.side}|${o.receiveShadow}|${o.castShadow}${petak ? `|${Math.floor(mt.elements[12] / petak)},${Math.floor(mt.elements[14] / petak)}` : ''}`; if (!tumpuk.has(k)) tumpuk.set(k, []); tumpuk.get(k).push([o.geometry, mt, o.material.color, angkaBahan(o)]); buang.push(o); } o.children.forEach(telusur); }; akar.children.forEach(telusur);
  for (const [k, isi] of tumpuk) {
    let nv = 0, ni = 0; for (const [g] of isi) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), wrn = new Float32Array(nv * 3), bhn = new Float32Array(nv * 4), idx = new Uint32Array(ni); let a = 0, b = 0;
    for (const [g, mt, w, q] of isi) { const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color; n3.getNormalMatrix(mt); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mt).toArray(pos, (a + i) * 3); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize().toArray(nor, (a + i) * 3); const j = (a + i) * 3; bhn.set(q, (a + i) * 4); w.toArray(wrn, j); if (C) { wrn[j] *= C.getX(i); wrn[j + 1] *= C.getY(i); wrn[j + 2] *= C.getZ(i); } } const c = g.index ? g.index.count : P.count; for (let i = 0; i < c; i++) idx[b + i] = a + (g.index ? g.index.getX(i) : i); a += P.count; b += c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(wrn, 3)); g.setAttribute('bahan', new T.BufferAttribute(bhn, 4)); g.setIndex(new T.BufferAttribute(idx, 1)); const [sisi, terima, jatuh] = k.split('|'), x = new T.Mesh(g, warnaTitik(+sisi)); x.receiveShadow = terima === 'true'; x.castShadow = jatuh === 'true'; akar.add(x);
  }
  buang.forEach((o) => o.removeFromParent()); return akar;
}
const titik = new Map(), warnaTitik = (sisi) => { if (!titik.has(sisi)) titik.set(sisi, bahanPbr({ vertexColors: true, side: sisi })); return titik.get(sisi); };
export { T, M, G, buat, bola, balok, tabung, kapsul, kelompok };

/* ---------- bentuk prosedural ---------- */
/** Bilangan acak yang selalu sama untuk benih yang sama, supaya gedung tidak berubah tiap kali dibuka. */
export const acak = (benih) => { let a = 0; for (const h of String(benih)) a = Math.imul(a ^ h.charCodeAt(0), 2654435761) + 0x9e37 | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const simpan = (k, f) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k); };
/** Geometri dari kisi nu x nv: titik(u, v) -> [x, y, z, terang?]. `balik` membalik arah permukaan. */
export function kisi(nu, nv, titik, balik = false) {
  const p = [], w = [], x = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [a, b, c, t = 1] = titik(i / nu, j / nv); p.push(a, b, c); w.push(t, t, t); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (balik) x.push(a, c, b, b, c, d); else x.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(w, 3)); g.setIndex(x); g.computeVertexNormals(); return g;
}
/** Terang-gelap dari bawah ke atas pada salinan sebuah geometri: bayangan lembut di kaki dinding dan bagian bawah barang. */
export function gradasi(g, bawah, atas = 1) { const h = g.clone(); h.computeBoundingBox(); const { min, max } = h.boundingBox, P = h.attributes.position, w = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) w.fill(bawah + (atas - bawah) * (P.getY(i) - min.y) / (max.y - min.y || 1), i * 3, i * 3 + 3); h.setAttribute('color', new T.BufferAttribute(w, 3)); return h; }
/** Kubus tajam yang murah (12 segitiga), untuk kusen, jeruji, dan rel. */
export const kubus = (w, h, d, warna, x, y, z) => buat(simpan('kubus', () => new T.BoxGeometry(1, 1, 1)), M(warna), x, y, z, w, h, d);
/** Balok bergradasi. */
export const dinding = (w, h, d, warna, x, y, z, gelap = 0.8) => pakai(buat(simpan('dd' + gelap, () => gradasi(new T.BoxGeometry(1, 1, 1), gelap)), M(warna), x, y, z, w, h, d), 'plester');
/** Benda putar dari profil [[jari, tinggi, tajam?], ...]. `lekuk` = [banyak, dalam] memberi gelombang di sekelilingnya. */
export const putar = (profil, warna, x = 0, y = 0, z = 0, ruas = 16, lekuk = null) => buat(simpan(`pt${profil.join('|')},${ruas},${lekuk}`, () => {
  const g = new T.LatheGeometry(profil.flatMap(([a, b, t]) => (t ? [new T.Vector2(a, b), new T.Vector2(a, b)] : [new T.Vector2(a, b)])), ruas); if (lekuk) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const s = 1 + Math.cos(Math.atan2(P.getZ(i), P.getX(i)) * lekuk[0]) * lekuk[1]; P.setX(i, P.getX(i) * s); P.setZ(i, P.getZ(i) * s); } g.computeVertexNormals(); } return g; }), M(warna), x, y, z);
/** Cetakan: garis luar [[x, y], ...] bersudut bulat `r`, tebal `d`, tepinya ditumpulkan `b`. */
export const cetak = (garis, d, warna, x = 0, y = 0, z = 0, r = 0.04, b = 0.02) => buat(simpan(`ct${garis.join('|')},${d},${r},${b}`, () => {
  const s = new T.Shape(), n = garis.length; garis.forEach((p, i) => { const a = garis[(i + n - 1) % n], c = garis[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lc = Math.hypot(c[0] - p[0], c[1] - p[1]), q = Math.min(r, la / 2, lc / 2), m = [p[0] + (a[0] - p[0]) / la * q, p[1] + (a[1] - p[1]) / la * q]; if (i) s.lineTo(...m); else s.moveTo(...m); s.quadraticCurveTo(p[0], p[1], p[0] + (c[0] - p[0]) / lc * q, p[1] + (c[1] - p[1]) / lc * q); }); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.004, d - b * 2), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -(d - b * 2) / 2); return g; }), M(warna), x, y, z);
/** Bungkus plastik berisi angin, dengan segel bergerigi di atas dan bawah. */
export const kantong = (w, h, d, warna, x = 0, y = 0, z = 0) => { const sisi = (s) => simpan(`kt${w},${h},${d},${s}`, () => kisi(14, 12, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, isi = Math.max(0, 1 - a * a * a * a) * Math.max(0, 1 - Math.abs(b / 0.84) ** 3), segel = Math.abs(b) > 0.84; return [a * w / 2 * (1 - 0.05 * isi), b * h / 2 + (Math.abs(b) === 1 ? (Math.round(u * 14) % 2 ? 0.016 : 0) * b : 0), s * (0.008 + isi * d / 2 + (segel ? 0 : Math.sin(a * 9 + b * 4) * 0.006 * (1 - isi))), segel ? 0.86 : 0.9 + isi * 0.1]; }, s < 0)); return pakai(kelompok(buat(sisi(1), M(warna), x, y, z), buat(sisi(-1), M(warna), x, y, z)), 'foil', true); };
/** Gumpalan alami (roti, daun, buah): bola yang permukaannya digoyang derau halus. */
export const gumpal = (r, benih, warna, x = 0, y = 0, z = 0, { goyang = 0.12, rapat = 3, ruas = 16, gelap = 0.72, s = [1, 1, 1] } = {}) => pakai(buat(simpan(`gp${r},${benih},${goyang},${rapat},${ruas},${gelap}`, () => {
  const a = acak(benih), f = Array.from({ length: 5 }, () => [a() * 2 - 1, a() * 2 - 1, a() * 2 - 1, a() * 6.3]), g = new T.SphereGeometry(r, ruas, Math.round(ruas * 0.7)), P = g.attributes.position, w = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const X = P.getX(i) / r, Y = P.getY(i) / r, Z = P.getZ(i) / r, n = f.reduce((t, k) => t + Math.sin((X * k[0] + Y * k[1] + Z * k[2]) * rapat * 1.8 + k[3]), 0) / 5, q = 1 + n * goyang * 2; P.setXYZ(i, X * r * q, Y * r * q, Z * r * q); w.fill(gelap + (1.02 - gelap) * (Y * 0.5 + 0.5) + n * 0.08, i * 3, i * 3 + 3); }
  g.setAttribute('color', new T.BufferAttribute(w, 3)); g.computeVertexNormals(); return g; }), M(warna), x, y, z, ...s), /^(sakura|semak|pot|selada|brokoli)/.test(benih) ? 'daun' : /^awan/.test(benih) ? 'awan' : 'organik', true);
/** Benda empuk (kasur, bantal, jok): kotak yang mengembung dengan sudut bulat dan kerutan halus, berpusat di (x, y, z). `kotak` kecil = makin bersudut. */
export const empuk = (w, h, d, warna, x = 0, y = 0, z = 0, { kotak = 0.34, kerut = 0.02, benih = 'e' } = {}) => pakai(buat(simpan(`ep${w},${h},${d},${kotak},${kerut},${benih}`, () => { const a = acak(benih), f = Array.from({ length: 4 }, () => [a() * 5 - 2.5, a() * 5 - 2.5, a() * 6.3]), p = (v, e) => Math.sign(v) * Math.abs(v) ** e; return kisi(32, 14, (u, v) => { const t = u * Math.PI * 2, q = (v - 0.5) * Math.PI, c = p(Math.cos(q), kotak), X = c * p(Math.cos(t), kotak), Y = p(Math.sin(q), kotak * 1.5), Z = c * p(Math.sin(t), kotak), n = f.reduce((s, k) => s + Math.sin(X * w * k[0] + Z * d * k[1] + k[2]), 0) / 4; return [X * w / 2, Y * h / 2 + (Y > 0 ? n * kerut : 0), Z * d / 2, 0.86 + Y * 0.12 + n * 0.04]; }, true); }), M(warna), x, y, z), 'kain', true);
/** Pipa lentur melewati titik-titik. */
export const pipa = (titik, r, warna, ruas = 12, sisi = 6) => buat(simpan(`pp${titik.join('|')},${r},${ruas},${sisi}`, () => new T.TubeGeometry(new T.CatmullRomCurve3(titik.map((p) => new T.Vector3(...p))), ruas, r, sisi)), M(warna));
/** Kain bergelombang, menggantung dari y = 0 ke bawah; dilihat dari dua sisi. */
export const kain = (w, h, warna, x = 0, y = 0, z = 0, gel = 2, dalam = 0.05, benih = 1) => pakai(buat(simpan(`kn${w},${h},${gel},${dalam},${benih}`, () => kisi(gel * 5, 4, (u, v) => { const k = Math.sin(u * Math.PI * 2 * gel + benih) * dalam * (0.35 + v); return [(u - 0.5) * w, -v * h - Math.cos(u * Math.PI * 2 * gel + benih) * 0.012 * v, k, 0.9 + k / dalam * 0.1]; }, true)), M(warna, { side: T.DoubleSide }), x, y, z), 'kain', true);
/** Satu sisi atap genteng: lebar w, panjang l ke arah +z, bergelombang ke samping dan berundak ke bawah. */
export const genteng = (w, l, warna, lajur = Math.round(w * 2.4), baris = Math.max(3, Math.round(l * 2.2))) => pakai(buat(simpan(`gt${w.toFixed(2)},${l.toFixed(2)},${lajur},${baris}`, () => kisi(lajur * 4, baris * 2, (u, v) => { const j = Math.round(v * baris * 2), n = Math.min(baris - 1, Math.floor(j / 2 - (j && j % 2 === 0 ? 0.5 : 0))), t = Math.abs(Math.sin(u * Math.PI * lajur)); return [(u - 0.5) * w, t * 0.07 + (j % 2 ? 0.05 : 0) - (n % 2) * 0.004, (j % 2 ? n + 0.98 : j / 2) / baris * l, (0.72 + t * 0.32) * (j % 2 ? 1 : 0.86)]; }, true)), M(warna, { side: T.DoubleSide })), 'genteng', true);
/** Awning belang melengkung dengan ujung bergerigi bulat; menempel di z = 0, menjulur ke depan sejauh d. */
export function awning(w, d, turun, warna, lain = '#ffffff', n = Math.max(4, Math.round(w / 0.5))) {
  const g = kelompok(), b = w / n; for (let i = 0; i < n; i++) g.add(buat(simpan(`aw${b.toFixed(3)},${d},${turun}`, () => kisi(6, 8, (u, v) => { const k = Math.min(1, v / 0.75), a = k * Math.PI / 2, x = u * 2 - 1, bibir = v > 0.75 ? (v - 0.75) / 0.25 : 0; return [x * b / 2, -turun * (1 - Math.cos(a)) * 0.75 - bibir * turun * 0.34 * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - x * x))), d * Math.sin(a) * (0.25 + 0.75 * k), 0.86 + 0.14 * Math.cos(x * 1.4) - bibir * 0.08]; }, true)), M(i % 2 ? lain : warna, { side: T.DoubleSide }), -w / 2 + (i + 0.5) * b, 0, 0)); return pakai(g, 'kain', true);
}
