// Pantulan bidang datar: adegan digambar sekali lagi dari bawah lantai ke tekstur kecil, lalu dipakai bahan PBR (pbr.mjs) pada lantai
// licin dan genangan air. Adegan mendaftar lewat adegan.userData.cermin = { kuat, sembunyi: [benda], latar: ikutkan langit }.
import * as T from './three.min.mjs';
import { pantulan } from './pbr.mjs';

const kosong = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); kosong.needsUpdate = true;
/** Kamera bayangan `v` untuk bidang y = 0, dan matriks dari titik dunia ke koordinat teksturnya. Murni. */
export function cerminkan(kamera, v, matriks) {
  const n = new T.Vector3(0, 1, 0), p = new T.Vector3().setFromMatrixPosition(kamera.matrixWorld), putar = new T.Matrix4().extractRotation(kamera.matrixWorld), arah = new T.Vector3(0, 0, -1).applyMatrix4(putar).reflect(n), atas = new T.Vector3(0, 1, 0).applyMatrix4(putar).reflect(n);
  v.position.set(p.x, -p.y, p.z); v.up.copy(atas); v.lookAt(v.position.clone().add(arah)); v.far = kamera.far; v.updateMatrixWorld(); const P = v.projectionMatrix.copy(kamera.projectionMatrix); P.elements[8] *= -1;   // gambar cermin terbalik kiri-kanan, jadi geseran mendatarnya juga
  matriks.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(P).multiply(v.matrixWorldInverse);
  /* potong semua yang di bawah lantai (Lengyel, bidang dekat miring) */
  const b = new T.Plane(n.clone(), 0.02).applyMatrix4(v.matrixWorldInverse), c = new T.Vector4(b.normal.x, b.normal.y, b.normal.z, b.constant), e = P.elements, q = new T.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; v.projectionMatrixInverse.copy(P).invert(); return v;
}
export function buatCermin(mesin, { maks = 900 } = {}) {
  const sasaran = new T.WebGLRenderTarget(256, 256, { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), v = new T.PerspectiveCamera(), warna = new T.Color(), ukuran = new T.Vector2(); let mati = false;
  return {
    get mati() { return mati; }, set mati(m) { mati = m; },
    /** Gambar adegan beserta pantulannya. */
    gambar(adegan, kamera) {
      const c = mati ? null : adegan.userData.cermin; if (!c || !c.kuat) { pantulan.kuat.value = 0; mesin.render(adegan, kamera); return; }
      mesin.getDrawingBufferSize(ukuran); const k = Math.min(0.5, maks / Math.max(ukuran.x, ukuran.y)), l = Math.max(2, Math.round(ukuran.x * k)), t = Math.max(2, Math.round(ukuran.y * k)); if (sasaran.width !== l || sasaran.height !== t) sasaran.setSize(l, t);
      cerminkan(kamera, v, pantulan.matriks.value); const tampak = c.sembunyi.map((o) => o.visible), latar = adegan.background, bayang = mesin.shadowMap.autoUpdate, alfa = mesin.getClearAlpha(); mesin.getClearColor(warna); c.sembunyi.forEach((o) => { o.visible = false; }); const langit = adegan.userData.langit, l0 = langit?.visible; if (!c.latar) { adegan.background = null; if (langit) langit.visible = false; }
      pantulan.peta.value = kosong; pantulan.kuat.value = 0; mesin.shadowMap.autoUpdate = false; mesin.setClearColor(0, 0); mesin.setRenderTarget(sasaran); mesin.clear(); mesin.render(adegan, v); mesin.setRenderTarget(null); mesin.setClearColor(warna, alfa); mesin.shadowMap.autoUpdate = bayang; adegan.background = latar; if (langit) langit.visible = l0; c.sembunyi.forEach((o, i) => { o.visible = tampak[i]; });
      pantulan.peta.value = sasaran.texture; pantulan.kuat.value = c.kuat; pantulan.basah.value = c.basah || 0; mesin.render(adegan, kamera); pantulan.kuat.value = 0; pantulan.basah.value = 0;
    },
  };
}
