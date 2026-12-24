// Tiruan kecil Scriptable untuk menguji widget di komputer. Hanya memuat nama yang memang ada di Scriptable:
// memakai yang lain langsung galat. DrawContext mencatat perintah gambar; tools/uji-widget.mjs melukisnya di peramban.
import fs from 'node:fs';

const angka = (...a) => { for (const x of a) if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error('bukan angka: ' + x); };
/** Objek yang galat bila bagian yang tidak dikenal dibaca atau ditulis. */
const ketat = (o, nama) => new Proxy(o, {
  get(t, k) { if (typeof k === 'symbol' || k === 'then' || k === 'toJSON' || k in t) return t[k]; throw new Error(`${nama}.${String(k)} tidak ada di Scriptable`); },
  set(t, k, v) { if (!(k in t)) throw new Error(`${nama}.${String(k)} tidak ada di Scriptable`); t[k] = v; return true; },
});
class Color { constructor(hex, alfa = 1) { if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('warna salah: ' + hex); angka(alfa); this.hex = hex; this.alpha = alfa; } static white() { return new Color('#ffffff'); } static black() { return new Color('#000000'); } }
class Point { constructor(x, y) { angka(x, y); this.x = x; this.y = y; } }
class Size { constructor(w, h) { angka(w, h); this.width = w; this.height = h; } }
class Rect { constructor(x, y, w, h) { angka(x, y, w, h); if (w < 0 || h < 0) throw new Error('ukuran negatif'); Object.assign(this, { x, y, w, h }); } }
class Path { constructor() { this.d = []; for (const n of ['move', 'addLine', 'addQuadCurve', 'addCurve', 'addRoundedRect', 'addRect', 'addEllipse', 'closeSubpath']) this[n] = (...a) => { this.d.push([n, ...a]); }; return ketat(this, 'Path'); } }
const huruf = ['systemFont', 'boldSystemFont', 'mediumRoundedSystemFont', 'boldRoundedSystemFont', 'blackRoundedSystemFont'];
const Font = Object.fromEntries(huruf.map((n) => [n, (s) => { angka(s); return { n, s }; }]));
class DrawContext {
  constructor() {
    this.size = null; this.opaque = true; this.respectScreenScale = false; const op = [];
    for (const n of ['setFillColor', 'setStrokeColor', 'setLineWidth', 'setFont', 'setTextColor', 'setTextAlignedLeft', 'setTextAlignedCenter', 'setTextAlignedRight', 'fillRect', 'fillEllipse', 'strokeRect', 'strokeEllipse', 'addPath', 'fillPath', 'strokePath', 'drawTextInRect', 'drawImageInRect'])
      this[n] = (...a) => { if (a.some((x) => x === undefined || x === null)) throw new Error(n + ' dipanggil dengan isi kosong'); op.push([n, ...a]); };
    this.getImage = () => ({ op, size: this.size, opaque: this.opaque });
    return ketat(this, 'DrawContext');
  }
}
class ListWidget {
  constructor() { Object.assign(this, { url: null, refreshAfterDate: null, backgroundImage: null, backgroundColor: null, teks: [] }); this.setPadding = angka; this.addText = (t) => { const x = ketat({ text: t, font: null, textColor: null, lineLimit: 0, minimumScaleFactor: 1 }, 'WidgetText'); this.teks.push(x); return x; }; for (const n of ['presentSmall', 'presentMedium', 'presentLarge']) this[n] = async () => {}; return ketat(this, 'ListWidget'); }
}

/**
 * Jalankan skrip widget. `jaringan(url)` = isi JSON / teks, atau melempar galat bila offline. Hasil: { widget, simpanan, peringatan }.
 */
export async function jalankanWidget(berkas, { keluarga = 'medium', parameter = '', kini = new Date(), jaringan = () => { throw new Error('offline'); }, akun = null, simpanan = {}, menu = null, namaBerkas = '/local/BelajarN3.js' } = {}) {
  const src = fs.readFileSync(berkas, 'utf8'), kunci = { ...(akun ? { belajarn3_user: akun[0], belajarn3_sandi: akun[1] } : {}) }, peringatan = [], antre = menu ? [...menu] : [];
  let widget = null;
  const FM = { documentsDirectory: () => '/dok', joinPath: (a, b) => a + '/' + b, fileExists: (f) => f in simpanan, readString: (f) => simpanan[f], writeString: (f, s) => { simpanan[f] = s; }, readImage: (f) => simpanan[f], writeImage: (f, g) => { simpanan[f] = g; }, remove: (f) => { delete simpanan[f]; } };
  const FileManager = { local: () => ketat(FM, 'FileManager'), iCloud: () => ketat(FM, 'FileManager') };
  class Request { constructor(url) { this.url = url; this.method = 'GET'; this.headers = {}; this.body = null; } async loadJSON() { return structuredClone(await jaringan(this.url, this)); } async loadString() { return String(await jaringan(this.url, this)); } async loadImage() { await jaringan(this.url, this); return { gambar: this.url.split('/').pop() }; } }
  class Alert { constructor() { this.title = ''; this.message = ''; this.isian = []; this.addAction = () => {}; this.addCancelAction = () => {}; this.addTextField = (a, b) => this.isian.push(b); this.addSecureTextField = (a, b) => this.isian.push(b); this.textFieldValue = (i) => this.jawab[i]; this.present = async () => { peringatan.push(this.title); const j = antre.length ? antre.shift() : -1; if (Array.isArray(j)) { this.jawab = j; return 0; } return j; }; } }
  const Tgl = class extends Date { constructor(...a) { if (a.length) super(...a); else super(kini.getTime()); } };
  const alat = { Color, Point, Size, Rect, Path, Font: ketat(Font, 'Font'), DrawContext, ListWidget, Request, Alert, FileManager, Date: Tgl,
    Keychain: { contains: (k) => k in kunci, get: (k) => kunci[k], set: (k, v) => { kunci[k] = v; }, remove: (k) => { delete kunci[k]; } },
    Script: { setWidget: (w) => { widget = w; }, complete() {} }, args: { widgetParameter: parameter }, config: { runsInWidget: !menu, runsInAccessoryWidget: false, widgetFamily: keluarga }, module: { filename: namaBerkas } };
  if (menu) for (const n of ['presentSmall', 'presentMedium', 'presentLarge']) { /* pratinjau: cukup tidak galat */ }
  const Jalan = Object.getPrototypeOf(async () => {}).constructor;
  await new Jalan(...Object.keys(alat), src)(...Object.values(alat));
  return { widget, simpanan, peringatan, kunci };
}
