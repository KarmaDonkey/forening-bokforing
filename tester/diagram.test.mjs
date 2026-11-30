import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Beloppsskalan i översiktens diagram. Belopp i ören.
const json = (x) => JSON.parse(JSON.stringify(x));

test('jämna steg på 1, 2 eller 5 gånger en tiopotens, högst fyra steg', () => {
  assert.deepEqual(json(K.diagramSkala(3240000)), { topp: 4000000, steg: 1000000, linjer: [0, 1000000, 2000000, 3000000, 4000000] });
  assert.deepEqual(json(K.diagramSkala(1800000)).linjer, [0, 500000, 1000000, 1500000, 2000000]);
  assert.deepEqual(json(K.diagramSkala(4500000)).linjer, [0, 2000000, 4000000, 6000000]);
  assert.deepEqual(json(K.diagramSkala(25000)).linjer, [0, 10000, 20000, 30000]);
});

test('toppen ligger på eller över det största beloppet', () => {
  [1, 99, 100, 12345, 99999, 100000, 731250, 5000000, 123456789].forEach((max) => {
    const s = K.diagramSkala(max);
    assert.ok(s.topp >= max, String(max));
    assert.ok(s.linjer.length >= 2 && s.linjer.length <= 5, String(max));
    assert.equal(s.linjer[s.linjer.length - 1], s.topp);
    assert.equal(s.steg % 100, 0, 'hela kronor');
  });
});

test('inget eller negativt belopp ger en minsta skala', () => {
  assert.deepEqual(json(K.diagramSkala(0)), { topp: 100, steg: 100, linjer: [0, 100] });
  assert.deepEqual(json(K.diagramSkala(-500)), { topp: 100, steg: 100, linjer: [0, 100] });
});
