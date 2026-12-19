// Pengingat harian lewat berkas kalender (.ics): satu acara berulang tiap hari dengan alarm. Tanpa server; HP yang mengingatkan.

const panjangByte = (s) => new TextEncoder().encode(s).length;
const dua = (n) => String(n).padStart(2, '0');
const tgl = (d) => `${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}`;
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Lipat baris > 75 byte (RFC 5545): lanjutan diawali satu spasi. */
function lipat(baris) {
  const hasil = [];
  let cur = '', byte = 0;
  for (const ch of baris) {
    const b = panjangByte(ch), batas = hasil.length ? 74 : 75;   // lanjutan membawa 1 spasi
    if (byte + b > batas) { hasil.push(cur); cur = ''; byte = 0; }
    cur += ch; byte += b;
  }
  hasil.push(cur);
  return hasil.map((l, i) => (i ? ' ' + l : l));
}

/** "HH:MM" -> {jam, menit}; tidak valid -> null. */
export function parseJam(teks) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(teks || '').trim());
  if (!m) return null;
  const jam = Number(m[1]), menit = Number(m[2]);
  return jam <= 23 && menit <= 59 ? { jam, menit } : null;
}

/**
 * Acara harian pukul jam:menit dari `mulai` sampai `sampai` (tanggal ujian). Waktu mengambang: ikut zona waktu HP.
 * `kini` hanya untuk DTSTAMP; `uid` membuat acara yang sama saling menimpa saat diimpor ulang.
 */
export function buatIcs({ jam, menit, mulai, sampai, judul, url, uid, kini = new Date() }) {
  const stamp = `${kini.getUTCFullYear()}${dua(kini.getUTCMonth() + 1)}${dua(kini.getUTCDate())}T${dua(kini.getUTCHours())}${dua(kini.getUTCMinutes())}${dua(kini.getUTCSeconds())}Z`;
  const awal = new Date(mulai.getFullYear(), mulai.getMonth(), mulai.getDate());
  const akhir = new Date(sampai.getFullYear(), sampai.getMonth(), sampai.getDate());
  const aturan = akhir >= awal ? `FREQ=DAILY;UNTIL=${tgl(akhir)}T235959` : 'FREQ=DAILY;COUNT=1';
  const mulaiJam = `${tgl(awal)}T${dua(jam)}${dua(menit)}00`;
  const e = new Date(awal.getFullYear(), awal.getMonth(), awal.getDate(), jam, menit + 15);
  const selesaiJam = `${tgl(e)}T${dua(e.getHours())}${dua(e.getMinutes())}00`;
  const baris = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BelajarN3//Pengingat//ID', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:${uid}@belajarn3`, `DTSTAMP:${stamp}`,
    `DTSTART:${mulaiJam}`, `DTEND:${selesaiJam}`, `RRULE:${aturan}`,
    `SUMMARY:${esc(judul)}`, `DESCRIPTION:${esc('Waktunya belajar hari ini. Buka: ' + url)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(judul)}`, 'TRIGGER:PT0S', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return baris.flatMap(lipat).join('\r\n') + '\r\n';
}
