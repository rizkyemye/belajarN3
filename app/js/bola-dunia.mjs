// Menggambar bola dunia dan jalur perjalanan di kanvas 2D (proyeksi ortografik). Data garis pantai: aset/dunia.json.
const RAD = Math.PI / 180;
let data = null; export const muatDunia = (dasar = '../') => (data ||= fetch(dasar + 'aset/dunia.json').then((r) => r.json()).then((j) => ({ dunia: j.dunia.map((p) => urai(p, 10)), rinci: j.rinci.map((p) => urai(p, 50)) })).catch((e) => { data = null; throw e; }));
const urai = (p, k) => { const h = new Float32Array(p.length / 2 * 3); for (let i = 0, j = 0; i < p.length; i += 2) { const a = p[i] / k * RAD, b = p[i + 1] / k * RAD; h[j++] = Math.cos(b) * Math.cos(a); h[j++] = Math.cos(b) * Math.sin(a); h[j++] = Math.sin(b); } return h; };
/** Proyeksi titik ke layar untuk pusat {lat, lon}, jari-jari r, dan tengah (x, y). depan = di sisi yang terlihat. */
export function proyeksi({ lat, lon }, r, x, y) {
  const a = lon * RAD, b = lat * RAD, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), vek = (X, Y, Z) => [x + r * (-sa * X + ca * Y), y - r * (-sb * ca * X - sb * sa * Y + cb * Z), cb * ca * X + cb * sa * Y + sb * Z];
  return { vek, titik: (p) => { const c = Math.cos(p.lat * RAD), [u, v, d] = vek(c * Math.cos(p.lon * RAD), c * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)); return { x: u, y: v, depan: d > 0 }; } };
}
/** Titik poligon yang ada di sisi depan bola; bagian yang lewat ke belakang diganti busur tepi bola lewat arah terdekat. */
export function potongTepi(P, p, x, y, r) {
  const h = [], n = p.length / 3, q = (i) => P.vek(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), sudut = ([u, v]) => Math.atan2(v - y, u - x); let keluar = null, pertama = null, l = q(n - 1);
  const busur = (a, b) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.ceil(Math.abs(d) / 0.12); for (let i = 1; i < k; i++) h.push([x + r * Math.cos(a + d * i / k), y + r * Math.sin(a + d * i / k)]); }, tepi = (a, b) => { const t = a[2] / (a[2] - b[2]), u = a[0] + (b[0] - a[0]) * t - x, v = a[1] + (b[1] - a[1]) * t - y, k = r / (Math.hypot(u, v) || 1); return [x + u * k, y + v * k]; };
  for (let i = 0; i < n; i++) { const m = q(i); if (m[2] >= 0) { if (l[2] < 0) { const e = tepi(m, l); if (keluar !== null) busur(keluar, sudut(e)); else pertama = sudut(e); keluar = null; h.push(e); } h.push([m[0], m[1]]); } else if (l[2] >= 0) { const e = tepi(l, m); h.push(e); keluar = sudut(e); } l = m; }
  if (keluar !== null && pertama !== null) busur(keluar, pertama); return h;
}
export const LAUT = '#3cb4f0', DARAT = '#9be15d';
export function gambarBola(c, { lebar, tinggi, pusat, r, x = lebar / 2, y = tinggi / 2, peta }) {
  const P = proyeksi(pusat, r, x, y), g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#6fd0fb'); g.addColorStop(1, LAUT); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.save(); c.clip();
  c.fillStyle = DARAT; c.strokeStyle = '#5fb82a'; c.lineWidth = Math.max(0.8, Math.min(2, r / 500)); c.lineJoin = 'round';
  for (const kel of [peta.dunia, peta.rinci]) for (const p of kel) {
    const t = potongTepi(P, p, x, y, r); if (t.length < 3) continue; c.beginPath(); let jx = 1e9, jy = 0; t.forEach(([u, v], i) => { if (!i) c.moveTo(u, v); else if (Math.abs(u - jx) + Math.abs(v - jy) >= 0.7) c.lineTo(u, v); else return; jx = u; jy = v; }); c.closePath(); c.fill(); c.stroke();
  }
  c.restore(); return P;
}
/** Pesawat atau kereta kecil, menghadap sudut `arah`, dengan Ollie di atasnya. */
export function gambarKendaraan(c, { x, y, arah, moda, s = 1 }) {
  c.save(); c.translate(x, y); c.rotate(arah); c.scale(s, s); c.lineJoin = 'round'; c.fillStyle = 'rgba(20,50,80,.22)'; c.beginPath(); c.ellipse(0, 10, 24, 9, 0, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.strokeStyle = '#4b5a68'; c.lineWidth = 2;
  if (moda === 'kereta') { c.beginPath(); c.moveTo(-26, -9); c.lineTo(10, -9); c.quadraticCurveTo(28, -7, 30, 0); c.quadraticCurveTo(28, 7, 10, 9); c.lineTo(-26, 9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#1cb0f6'; c.fillRect(-25, -2, 40, 4); }
  else { for (const k of [-1, 1]) { c.beginPath(); c.moveTo(8, 0); c.lineTo(-8, 27 * k); c.lineTo(-16, 27 * k); c.lineTo(-7, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-18, 0); c.lineTo(-28, 11 * k); c.lineTo(-32, 11 * k); c.lineTo(-27, 0); c.closePath(); c.fillStyle = '#ff9600'; c.fill(); c.stroke(); c.fillStyle = '#ffffff'; } c.beginPath(); c.ellipse(0, 0, 30, 7.5, 0, 0, 7); c.fill(); c.stroke(); }
  c.rotate(-arah); c.beginPath(); c.arc(0, -6, 10, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.stroke(); c.fillStyle = '#3a241c'; for (const k of [-3.5, 3.5]) { c.beginPath(); c.arc(k, -6, 1.5, 0, 7); c.fill(); } c.fillStyle = '#8a5a3c'; c.beginPath(); c.arc(0, -3, 1.6, 0, 7); c.fill(); c.fillStyle = '#a8dccb'; c.beginPath(); c.moveTo(-8, -13); c.lineTo(2, -27); c.lineTo(8, -13); c.closePath(); c.fill(); c.stroke(); c.restore();
}
