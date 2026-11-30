import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Beloppsskalan i översiktens diagram. Belopp i ören.
const json = (x) => JSON.parse(JSON.stringify(x));
const etiketter = (s) => json(s.linjer.map((l) => K.diagramEtikett(l, s)));

test('bara mitt och topp, med en jämn topp på eller över det största beloppet', () => {
  assert.deepEqual(json(K.diagramSkala(1700000)), { topp: 2000000, linjer: [0, 1000000, 2000000], enhet: 100000 });
  assert.deepEqual(json(K.diagramSkala(2700000)).linjer, [0, 2000000, 4000000]);
  assert.deepEqual(json(K.diagramSkala(450000)).linjer, [0, 300000, 600000]);
  assert.deepEqual(json(K.diagramSkala(80000)), { topp: 80000, linjer: [0, 40000, 80000], enhet: 100 });
});

test('toppen täcker alltid det största beloppet', () => {
  [1, 99, 100, 12345, 99999, 199999, 200000, 731250, 5000000, 123456789].forEach((max) => {
    const s = K.diagramSkala(max);
    assert.ok(s.topp >= max, String(max));
    assert.equal(s.linjer.length, 3);
    assert.equal(s.linjer[1] * 2, s.topp);
  });
});

test('etiketterna har högst tre tecken: kronor, tusental, miljoner eller miljarder', () => {
  assert.deepEqual(etiketter(K.diagramSkala(1700000)), ['0', '10', '20']);
  assert.deepEqual(etiketter(K.diagramSkala(80000)), ['0', '400', '800']);
  assert.deepEqual(etiketter(K.diagramSkala(150000)), ['0', '1', '2']);
  assert.deepEqual(etiketter(K.diagramSkala(95000)), ['0', '0,5', '1']);
  assert.deepEqual(etiketter(K.diagramSkala(150000000)), ['0', '1', '2']);
  assert.deepEqual(etiketter(K.diagramSkala(75000000000)), ['0', '400', '800']);
  [1, 5000, 99999, 123456, 9876543, 1e11, 9e13].forEach((max) => {
    const s = K.diagramSkala(max);
    etiketter(s).forEach((e) => assert.ok(e.length <= 3, max + ': ' + e));
  });
});

test('inget eller negativt belopp ger en minsta skala', () => {
  assert.deepEqual(json(K.diagramSkala(0)), { topp: 10000, linjer: [0, 5000, 10000], enhet: 100 });
  assert.deepEqual(json(K.diagramSkala(-500)).topp, 10000);
});
