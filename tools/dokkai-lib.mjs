// Pemeriksa dan pembangun data dokkai v2 (cerita pendek per hari yang memakai kosakata hari itu).

const ADA_KANJI = /[\u3400-\u9fff]/;
const KANA = /^[\u3041-\u309f\u30a0-\u30ff]+$/;

/** Bagian kata yang tetap pada bentuk berubah (食べる -> 食, おいしい -> おいし). */
export function batangKata(front) {
  if (ADA_KANJI.test(front)) {
    const m = /^(.*?[\u3400-\u9fff])[\u3041-\u309f]*$/.exec(front);
    if (m && front === m[0]) {
      // kata kanji + okurigana: ambil sampai kanji terakhir yang berurutan di awal
      const awal = /^[\u3400-\u9fff]+/.exec(front);
      return awal ? awal[0] : front;
    }
    return front;
  }
  if (KANA.test(front) && front.length >= 4) return front.slice(0, -1);
  return front;
}

export const kataMuncul = (front, teks) => teks.includes(batangKata(front));

const sama = (a) => new Set(a).size !== a.length;

/** Daftar masalah satu entri (kosong = lulus). `syarat` = { minKata, panjang:[min,maks], minSoal }. */
export function periksaEntri(e, kataHari, syarat) {
  const m = [];
  const hariFront = new Set(kataHari.map((k) => k.front));
  if (!e.judul) m.push('judul kosong');
  if (!e.arti) m.push('arti kosong');
  const len = (e.teks || '').length;
  if (len < syarat.panjang[0]) m.push(`teks terlalu pendek (${len})`);
  if (len > syarat.panjang[1]) m.push(`teks terlalu panjang (${len})`);
  const kata = e.kata || [];
  for (const f of kata) {
    if (!hariFront.has(f)) m.push(`${f}: bukan kata hari ini`);
    else if (!kataMuncul(f, e.teks || '')) m.push(`${f}: tidak muncul di teks`);
  }
  if (new Set(kata).size < syarat.minKata) m.push(`minimal ${syarat.minKata} kata hari ini`);
  const soal = e.soal || [];
  if (soal.length < syarat.minSoal) m.push(`minimal ${syarat.minSoal} soal`);
  soal.forEach((s, i) => {
    const n = i + 1;
    if (!s.tanya) m.push(`soal ${n}: pertanyaan kosong`);
    if (!Array.isArray(s.pilihan) || s.pilihan.length !== 4 || s.pilihan.some((x) => !x)) m.push(`soal ${n}: harus 4 pilihan berisi`);
    else if (sama(s.pilihan)) m.push(`soal ${n}: pilihan kembar`);
    if (!Number.isInteger(s.benar) || s.benar < 0 || s.benar > 3) m.push(`soal ${n}: nomor benar tidak valid`);
    if (!s.jelas) m.push(`soal ${n}: penjelasan kosong`);
  });
  return m;
}

/** Kunci singkat penulisan (t,p,b,j) -> nama lengkap. */
export function kembangkan(e) {
  return { ...e, soal: (e.soal || []).map((s) => ('t' in s ? { tanya: s.t, pilihan: s.p, benar: s.b, jelas: s.j } : s)) };
}
