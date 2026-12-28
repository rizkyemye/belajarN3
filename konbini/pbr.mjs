// Bahan PBR untuk game kerja: kasar-halus, logam, relief, dan pantulan langit. Semua teksturnya dihitung dari kode.
// Seluruh tekstur ada di satu tumpukan lapisan (RG = relief, B = kasar, A = terang), jadi tiap titik gambar cukup membaca sekali
// dan semua bahan tetap bisa digambar dalam satu panggilan.
import * as T from './three.min.mjs';

const U = 256, LAPIS = ['rata', 'kayu', 'plester', 'bata', 'logam', 'kain', 'kardus', 'organik', 'aspal', 'paving', 'rumput', 'daun', 'genteng', 'samak', 'ubin'];
/** Tiap bahan: [lapisan, kasar 0..1, logam 0..1, ulangan tekstur per satuan]. */
export const BAHAN = {
  plastik: ['rata', 0.42, 0, 1.5], botol: ['rata', 0.16, 0, 2], keramik: ['rata', 0.14, 0, 2], kaca: ['rata', 0.05, 0.25, 0.5], cat: ['rata', 0.3, 0.05, 0.7], mobil: ['rata', 0.16, 0.25, 0.5], kuah: ['rata', 0.1, 0, 3], karet: ['aspal', 0.85, 0, 3], kulit: ['rata', 0.62, 0, 1], awan: ['rata', 1, 0, 0.1],
  kayu: ['kayu', 0.55, 0, 0.7], lantaiKayu: ['kayu', 0.34, 0, 0.55], plester: ['plester', 0.88, 0, 0.5], bata: ['bata', 0.86, 0, 0.55], logam: ['logam', 0.3, 0.75, 1.2], emas: ['logam', 0.26, 0.7, 2], foil: ['rata', 0.24, 0.35, 1], kain: ['kain', 0.92, 0, 2.4], kardus: ['kardus', 0.9, 0, 1.6], kertas: ['kardus', 0.8, 0, 3],
  organik: ['organik', 0.6, 0, 2.6], nasi: ['rata', 0.45, 0, 3], aspal: ['aspal', 0.93, 0, 0.55], paving: ['paving', 0.82, 0, 0.4], ubin: ['ubin', 0.15, 0, 0.5 / 1.06], ubinRumah: ['ubin', 0.15, 0, 0.5 / 0.8], tatami: ['kain', 0.85, 0, 1.6], rumput: ['rumput', 0.95, 0, 0.5], daun: ['daun', 0.7, 0, 1.1], genteng: ['genteng', 0.46, 0.05, 0.9], samak: ['samak', 0.46, 0, 3], anyam: ['kain', 0.75, 0, 4],
};
/* Bahan bawaan dari warnanya: abu-abu kebiruan = logam, cokelat = kayu, biru pucat = kaca, dan seterusnya. */
const WARNA = Object.fromEntries(Object.entries({
  logam: '8b98a5 9aa6b2 cfd6da b9c4cc 9fb2bf a9b5c0 c3ccd4 d5dee4 aebac4 7d8a96 6b7a88 5b6b7a dfe6ea', kayu: 'a9713f 8a5a30 c98f5a 7a5238 6b4a3a 5b3f33 8a4a2c 9c5836 c98f4e 5b3b26 7a4c2c 6b4423 4a3026 6f4623 7d736d', plester: 'a89e97', kaca: '8cc9e6 a9dcf2 b7e3f2 bfe6f5 9fd8f0 8fcdea bfeaff c9efff d9f1ff 9fdcf7 6a8c9c e4f6fc', kardus: 'e0ab69 d9a05c e6b678 d9a45c e0b06a b9803a',
  aspal: '7f8799 8a92a3', paving: 'eadfd0 e9dfcc c9c1b6', rumput: 'd9e6b8 d3e6a8 e3ead8 8fcf6a', karet: '33333a 3a3a3a',
}).flatMap(([b, w]) => w.split(' ').map((x) => ['#' + x, b])));
const warnaHex = new WeakMap(), hex = (m) => { if (!warnaHex.has(m)) warnaHex.set(m, '#' + m.color.getHexString()); return warnaHex.get(m); };
export const LOGAM = new Set(['logam', 'emas']), bahanWarna = (m) => WARNA[hex(m)] || null;
/** Beri bahan pada sebuah bentuk dan semua isinya. Tanpa `paksa`, yang sudah punya bahan dan yang berwarna logam dibiarkan. */
export function pakai(o, bahan, paksa = false) { o.traverse((m) => { if (m.isMesh && (paksa || (!m.userData.bahan && !LOGAM.has(bahanWarna(m.material))))) m.userData.bahan = bahan; }); return o; }
/** Angka bahan sebuah bentuk untuk atribut titik: [lapisan, kasar, logam, ulangan]. */
export const angkaBahan = (m) => { const [l, k, g, u] = BAHAN[m.userData.bahan || bahanWarna(m.material) || 'plastik']; return [LAPIS.indexOf(l), k, g, u]; };
export const beriBahan = (geo, bahan) => { const [l, k, g, u] = BAHAN[bahan], n = geo.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([LAPIS.indexOf(l), k, g, u], i * 4); geo.setAttribute('bahan', new T.BufferAttribute(a, 4)); return geo; };

/* ---------- tekstur ---------- */
let benih = 7; const acak = () => { benih = benih * 16807 % 2147483647; return benih / 2147483647; };
/** Derau halus yang menyambung di tepinya; n = banyaknya sel ke samping, m = ke atas. */
function derau(n, m = n) { const a = Float32Array.from({ length: n * m }, acak), h = new Float32Array(U * U); for (let y = 0; y < U; y++) { const v = y * m / U, j = Math.floor(v), t = v - j, q = t * t * (3 - 2 * t), b0 = j % m * n, b1 = (j + 1) % m * n; for (let x = 0; x < U; x++) { const u = x * n / U, i = Math.floor(u), s = u - i, p = s * s * (3 - 2 * s), c = i % n, d = (i + 1) % n; h[y * U + x] = (a[b0 + c] * (1 - p) + a[b0 + d] * p) * (1 - q) + (a[b1 + c] * (1 - p) + a[b1 + d] * p) * q; } } return h; }
const lapis = (...d) => (i) => d.reduce((t, [h, k]) => t + (h[i] - 0.5) * k, 0);
/** Titik-titik acak: jarak ke yang terdekat dan kedua, untuk kerikil dan urat kulit. */
function sel(n) { const p = Array.from({ length: n * n }, () => [acak(), acak()]), h = [new Float32Array(U * U), new Float32Array(U * U)]; for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) { const u = x * n / U, v = y * n / U, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const [px, py] = p[(j + dy + n) % n * n + (i + dx + n) % n], d = Math.hypot(i + dx + px - u, j + dy + py - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[0][y * U + x] = a; h[1][y * U + x] = b - a; } return h; }
/* tiap lapisan: (x, y, i) -> [tinggi, kasar -1..1, terang -1..1], dan kuatnya relief */
const RESEP = {
  rata: () => { const a = lapis([derau(8), 0.5], [derau(40), 0.5]); return [(x, y, i) => { const n = a(i); return [n * 0.25, n * 0.35, n * 0.05]; }, 1]; },
  kayu: () => { const a = derau(3, 24), b = derau(6, 96), c = derau(3, 5), d = derau(10, 128); return [(x, y, i) => { const cincin = Math.sin((y / U * 9 + c[i] * 2.6) * Math.PI * 2) * 0.5, serat = (a[i] - 0.5) * 0.9 + (b[i] - 0.5) * 0.8 + cincin * 0.55, pori = d[i] > 0.78 ? -1 : 0; return [serat * 0.5 + pori * 0.5, -serat * 0.35 - pori * 0.3, serat * 0.26 + pori * 0.16]; }, 1.5]; },
  plester: () => { const a = lapis([derau(12), 0.6], [derau(32), 0.7], [derau(80), 0.6]), b = derau(4); return [(x, y, i) => { const n = a(i); return [n, n * 0.2, n * 0.09 + (b[i] - 0.5) * 0.08]; }, 0.95]; },
  bata: () => { const a = lapis([derau(40), 0.6], [derau(100), 0.5]), w = Float32Array.from({ length: 64 }, acak); return [(x, y, i) => { const b = Math.floor(y / 32), u = (x + (b % 2) * 32) % U, k = Math.floor(u / 64), dx = Math.min(u % 64, 64 - u % 64), dy = Math.min(y % 32, 32 - y % 32), t = Math.min(1, Math.max(0, (Math.min(dx, dy) - 1.5) / 3)); return [t * 1.6 + a(i) * 0.5 * t, (1 - t) * 0.2 + a(i) * 0.2, t ? (w[(b * 5 + k) % 64] - 0.5) * 0.24 + a(i) * 0.1 : 0.12]; }, 2.6]; },
  logam: () => { const a = derau(4, 128), b = derau(16), c = derau(2, 60); return [(x, y, i) => { const n = (a[i] - 0.5) + (c[i] - 0.5) * 0.6; return [n * 0.32, n * 0.6 + (b[i] - 0.5) * 0.35, n * 0.07]; }, 1]; },
  kain: () => { const a = lapis([derau(24), 1]); return [(x, y, i) => { const k = 8, i1 = Math.floor(x / k), j1 = Math.floor(y / k), u = (x % k + 0.5) / k * 2 - 1, v = (y % k + 0.5) / k * 2 - 1, lungsi = (i1 + j1) % 2, h = lungsi ? Math.sqrt(1 - u * u * 0.9) * (1 - v * v * 0.3) : Math.sqrt(1 - v * v * 0.9) * (1 - u * u * 0.3); return [h * 1.3 + a(i) * 0.3, (1 - h) * 0.2, (h - 0.7) * 0.22 + a(i) * 0.08]; }, 1.5]; },
  kardus: () => { const a = derau(6, 90), b = lapis([derau(50), 1]); return [(x, y, i) => { const g = Math.sin(y / U * Math.PI * 2 * 24) * 0.16; return [g + (a[i] - 0.5) * 0.4 + b(i) * 0.2, b(i) * 0.2, (a[i] - 0.5) * 0.1 + b(i) * 0.1]; }, 1.2]; },
  organik: () => { const a = lapis([derau(10), 0.8], [derau(28), 0.8]), [d] = sel(18); return [(x, y, i) => { const pori = Math.max(0, 1 - d[i] * 3.4); return [a(i) * 0.9 - pori * 0.7, a(i) * 0.5 + pori * 0.3, a(i) * 0.16 - pori * 0.12]; }, 1.8]; },
  aspal: () => { const [a, b] = sel(42), c = derau(6); return [(x, y, i) => { const k = Math.min(1, b[i] * 2.2); return [k * 0.9 - a[i] * 0.4, -k * 0.15, (k - 0.6) * 0.16 + (c[i] - 0.5) * 0.14]; }, 2]; },
  paving: () => { const a = lapis([derau(60), 0.7], [derau(16), 0.6]), w = Float32Array.from({ length: 16 }, acak); return [(x, y, i) => { const b = Math.floor(y / 64), u = (x + (b % 2) * 64) % U, k = Math.floor(u / 128), dx = Math.min(u % 128, 128 - u % 128), dy = Math.min(y % 64, 64 - y % 64), t = Math.min(1, Math.max(0, (Math.min(dx, dy) - 1) / 2.5)); return [t * 1.3 + a(i) * 0.45, (1 - t) * 0.2, (t - 1) * 0.16 + (w[(b * 3 + k) % 16] - 0.5) * 0.09 + a(i) * 0.08]; }, 2]; },
  rumput: () => { const a = derau(70, 26), b = derau(100, 40), c = derau(5); return [(x, y, i) => { const n = (a[i] - 0.5) + (b[i] - 0.5) * 0.8; return [n * 1.3, 0, n * 0.22 + (c[i] - 0.5) * 0.22]; }, 2.2]; },
  daun: () => { const [a, b] = sel(13), c = derau(6); return [(x, y, i) => { const k = Math.min(1, b[i] * 2.4); return [k * 1.4 - a[i] * 1.2, -k * 0.2, (k - 0.55) * 0.2 - a[i] * 0.12 + 0.05 + (c[i] - 0.5) * 0.12]; }, 1.5]; },
  genteng: () => { const a = lapis([derau(14), 0.7], [derau(64), 0.6]), b = derau(5); return [(x, y, i) => [a(i) * 0.5, a(i) * 0.5 + (b[i] - 0.5) * 0.5, a(i) * 0.12 + (b[i] - 0.5) * 0.2], 1.5]; },
  ubin: () => { const a = lapis([derau(3), 1]), b = lapis([derau(30), 1]); return [(x, y, i) => { const dx = Math.min(x % 128, 128 - x % 128), dy = Math.min(y % 128, 128 - y % 128), t = Math.min(1, Math.max(0, (Math.min(dx, dy) - 1) / 3)); return [t * 1.5 + a(i) * 0.5, (1 - t) * 0.9 + a(i) * 0.12, (t - 1) * 0.2 + b(i) * 0.03]; }, 1.8]; },
  samak: () => { const [, b] = sel(26), a = lapis([derau(8), 1]); return [(x, y, i) => { const k = Math.min(1, b[i] * 3.2); return [k * 1.1, -k * 0.35 + a(i) * 0.3, (k - 0.7) * 0.16 + a(i) * 0.14]; }, 1.8]; },
};
/** Data semua lapisan: U x U x banyak lapisan, 4 byte per titik. */
export function dataTekstur() {
  benih = 7; const d = new Uint8Array(U * U * 4 * LAPIS.length), h = new Float32Array(U * U), b8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  LAPIS.forEach((n, l) => { const [f, kuat] = RESEP[n](), o = l * U * U * 4; for (let y = 0, i = 0; y < U; y++) for (let x = 0; x < U; x++, i++) { const [t, k, w] = f(x, y, i); h[i] = t; d[o + i * 4 + 2] = b8(0.5 + k * 0.5); d[o + i * 4 + 3] = b8(0.5 + w); }
    let rata = 0; for (let i = 0; i < U * U; i++) rata += d[o + i * 4 + 3]; rata = Math.round(rata / (U * U) - 127.5);
    for (let y = 0, i = 0; y < U; y++) for (let x = 0; x < U; x++, i++) { d[o + i * 4] = b8(0.5 + (h[y * U + (x + U - 1) % U] - h[y * U + (x + 1) % U]) * 0.25 * kuat); d[o + i * 4 + 1] = b8(0.5 + (h[(y + U - 1) % U * U + x] - h[(y + 1) % U * U + x]) * 0.25 * kuat); d[o + i * 4 + 3] = Math.max(0, Math.min(255, d[o + i * 4 + 3] - rata)); } }); return d;
}

/* ---------- bahan ---------- */
/** Pantulan bidang datar, diisi cermin.mjs tiap bingkai. basah = jalan sesudah hujan: genangan memantulkan, sisanya lebih gelap dan licin. */
export const pantulan = { peta: { value: null }, matriks: { value: new T.Matrix4() }, kuat: { value: 0 }, basah: { value: 0 } };
const tekstur = { value: null }, semua = new Set(); let langit = null;
const sihir = (s) => {
  s.uniforms.tumpukan = tekstur; s.uniforms.cerminPeta = pantulan.peta; s.uniforms.cerminMatriks = pantulan.matriks; s.uniforms.cerminKuat = pantulan.kuat; s.uniforms.basah = pantulan.basah;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 bahan; varying vec4 vBahan; varying vec3 vLetak; varying vec3 vArah; varying vec4 vDunia;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBahan = bahan; vLetak = position * bahan.w; vArah = normal; vDunia = vec4((modelMatrix * vec4(position, 1.)).xyz, (mat3(modelMatrix) * normal).y);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform highp sampler2DArray tumpukan; uniform mat3 normalMatrix; varying vec4 vBahan; varying vec3 vLetak; varying vec3 vArah; varying vec4 vDunia; uniform sampler2D cerminPeta; uniform mat4 cerminMatriks; uniform float cerminKuat, basah;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
vec3 arahAbs = abs(vArah), lx = dFdx(vLetak), ly = dFdy(vLetak), sbU, sbV; vec2 uvB, gx, gy;
if (arahAbs.y > arahAbs.x && arahAbs.y > arahAbs.z) { uvB = vLetak.xz; gx = lx.xz; gy = ly.xz; sbU = vec3(1., 0., 0.); sbV = vec3(0., 0., 1.); }
else if (arahAbs.x > arahAbs.z) { uvB = vLetak.zy; gx = lx.zy; gy = ly.zy; sbU = vec3(0., 0., 1.); sbV = vec3(0., 1., 0.); }
else { uvB = vLetak.xy; gx = lx.xy; gy = ly.xy; sbU = vec3(1., 0., 0.); sbV = vec3(0., 1., 0.); }
vec4 tb = textureGrad(tumpukan, vec3(uvB, vBahan.x), gx, gy); diffuseColor.rgb *= .5 + tb.a;
float lantai = step(.7, vDunia.w) * step(abs(vDunia.y), .13), genang = 0.;
if (basah > 0.) { vec2 q = vDunia.xz; float n = sin(q.x * .83 + sin(q.y * .57) * 1.4) * sin(q.y * .71 + sin(q.x * .49 + 1.3) * 1.2) + sin(q.x * 2.3 + q.y * 1.7) * .16; genang = smoothstep(.12, .3, n) * lantai * basah; diffuseColor.rgb *= mix(1., .74, basah * lantai) * mix(1., .5, genang); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vBahan.y + (tb.b - .5) * .6, .04, 1.); roughnessFactor = mix(roughnessFactor * mix(1., .6, basah * lantai), .05, genang);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vBahan.z;')
    .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + normalMatrix * (sbU * (tb.r - .5) + sbV * (tb.g - .5)) * 2. * (1. - genang * .92));')
    .replace('#include <opaque_fragment>', `if (cerminKuat > 0. && lantai > .5) { vec4 cp = cerminMatriks * vec4(vDunia.xyz, 1.); vec4 pt = texture2D(cerminPeta, cp.xy / cp.w + (tb.rg - .5) * .07 * (1. - genang), basah > 0. ? 0. : vBahan.y * 5.); float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.), licin = basah > 0. ? genang : 1. - smoothstep(.12, .5, roughnessFactor); outgoingLight = mix(outgoingLight, pt.rgb, clamp(pt.a, 0., 1.) * licin * min(1., cerminKuat * (.3 + fr))); }
#include <opaque_fragment>`)
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\niblIrradiance *= 0.;\n#endif\n#if defined( RE_IndirectSpecular )\nradiance *= mix(.5, 1.2, vBahan.z);\n#endif');   // cahaya dasarnya sudah dari lampu langit; pantulan saja yang dari peta
};
/** Bahan PBR bersama. opsi: { side, map, vertexColors }. */
export function bahanPbr(opsi) { const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1, envMap: langit, ...opsi }); m.onBeforeCompile = sihir; m.customProgramCacheKey = () => 'pbr'; semua.add(m); return m; }
/** Sekali di awal: unggah tekstur dan buat pantulan langit sore dengan awan, jendela terang, dan tanah hangat. */
export function siapkanPbr(mesin) {
  const t = new T.DataArrayTexture(dataTekstur(), U, U, LAPIS.length); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, mesin.capabilities.getMaxAnisotropy()); t.needsUpdate = true; tekstur.value = t;
  const s = new T.Scene(), g = new T.SphereGeometry(20, 32, 24), P = g.attributes.position, w = new Float32Array(P.count * 3), c = new T.Color(), atas = new T.Color('#8fcdf5'), tepi = new T.Color('#fff3dd'), bawah = new T.Color('#c9a988'); for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 20; if (y > 0) c.copy(tepi).lerp(atas, Math.min(1, y * 1.7)); else c.copy(tepi).lerp(bawah, Math.min(1, -y * 5)); c.toArray(w, i * 3); } g.setAttribute('color', new T.BufferAttribute(w, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z, l, h, k] of [[7, 12, 10, 4.5, 3.2, 26], [-10, 8, 6, 2.6, 5, 9], [0, 13, -7, 10, 2, 2.4], [-3, 14, 3, 1.2, 9, 3]]) { const o = new T.Mesh(new T.PlaneGeometry(l, h), new T.MeshBasicMaterial({ color: new T.Color(k, k * 0.97, k * 0.9), side: T.DoubleSide })); o.position.set(x, y, z); o.lookAt(0, 0, 0); s.add(o); }
  const pm = new T.PMREMGenerator(mesin); langit = pm.fromScene(s, 0.02).texture; pm.dispose(); for (const m of semua) { m.envMap = langit; m.needsUpdate = true; }
}
