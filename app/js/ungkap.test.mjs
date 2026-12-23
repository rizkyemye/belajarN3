import test from 'node:test';
import assert from 'node:assert/strict';
import { lingkaran } from './ungkap.mjs';

test('lingkaran: jari-jari mencapai sudut terjauh, titik dihitung relatif terhadap kotak', () => {
  assert.deepEqual(lingkaran({ left: 0, top: 0, width: 300, height: 400 }, 0, 0), { cx: 0, cy: 0, r: 500 });
  assert.deepEqual(lingkaran({ left: 10, top: 20, width: 300, height: 400 }, 160, 220), { cx: 150, cy: 200, r: 250 });
});
test('lingkaran: titik di luar kotak ditarik ke tepi terdekat', () => {
  assert.deepEqual(lingkaran({ left: 0, top: 60, width: 300, height: 400 }, 400, 10), { cx: 300, cy: 0, r: 500 });
});
