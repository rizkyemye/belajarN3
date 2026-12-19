import test from 'node:test';
import assert from 'node:assert/strict';
import { buatIcs, parseJam } from './pengingat.mjs';

const opsi = { jam: 19, menit: 30, mulai: new Date(2026, 11, 20), sampai: new Date(2027, 6, 4), judul: 'Belajar N3', url: 'https://x.test/app/?lv=N3', uid: 'abc', kini: new Date(Date.UTC(2026, 11, 19, 1, 2, 3)) };

test('buatIcs: kalender valid dengan pengulangan harian sampai tanggal ujian', () => {
  const t = buatIcs(opsi);
  assert.ok(t.startsWith('BEGIN:VCALENDAR\r\n') && t.endsWith('END:VCALENDAR\r\n'));
  assert.match(t, /DTSTART:20261220T193000\r\n/);
  assert.match(t, /RRULE:FREQ=DAILY;UNTIL=20270704T235959\r\n/);
  assert.match(t, /UID:abc@belajarn3\r\n/);
  assert.match(t, /DTSTAMP:20261219T010203Z\r\n/);
});
test('buatIcs: ada alarm tepat waktu, dan zona waktu mengambang (tanpa Z/TZID pada DTSTART)', () => {
  const t = buatIcs(opsi);
  assert.match(t, /BEGIN:VALARM\r\nACTION:DISPLAY\r\n[\s\S]*TRIGGER:PT0S\r\n[\s\S]*END:VALARM/);
  assert.doesNotMatch(t, /DTSTART[^\r\n]*(Z|TZID)/);
});
test('buatIcs: teks di-escape dan semua baris dilipat <= 75 byte', () => {
  const t = buatIcs({ ...opsi, judul: 'Belajar; N3, ya\\', url: 'https://x.test/' + 'a'.repeat(200) });
  assert.match(t, /SUMMARY:Belajar\\; N3\\, ya\\\\\r\n/);
  for (const l of t.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l.length + ': ' + l.slice(0, 30));
});
test('buatIcs: tanggal ujian sudah lewat / sebelum mulai -> tanpa UNTIL negatif, tetap valid', () => {
  const t = buatIcs({ ...opsi, sampai: new Date(2026, 0, 1) });
  assert.doesNotMatch(t, /UNTIL=2026010/);
  assert.match(t, /RRULE:FREQ=DAILY;COUNT=1\r\n/);
});
test('parseJam: "07:05" -> {jam:7, menit:5}; rusak -> null', () => {
  assert.deepEqual(parseJam('07:05'), { jam: 7, menit: 5 });
  assert.equal(parseJam('25:00'), null); assert.equal(parseJam(''), null); assert.equal(parseJam('abc'), null);
});
