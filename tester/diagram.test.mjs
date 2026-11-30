import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Beloppsskalan i översiktens diagram. Belopp i ören.
const json = (x) => JSON.parse(JSON.stringify(x));

test('bara mitt och topp, med en jämn topp på eller över det största beloppet', () => {
  assert.deepEqual(json(K.diagramSkala(1700000)), { topp: 2000000, linjer: [0, 1000000, 2000000], tusental: true });
  assert.deepEqual(json(K.diagramSkala(2700000)).linjer, [0, 2000000, 4000000]);
  assert.deepEqual(json(K.diagramSkala(450000)).linjer, [0, 300000, 600000]);
  assert.deepEqual(json(K.diagramSkala(80000)), { topp: 80000, linjer: [0, 40000, 80000], tusental: false });
});

test('toppen täcker alltid det största beloppet', () => {
  [1, 99, 100, 12345, 99999, 199999, 200000, 731250, 5000000, 123456789].forEach((max) => {
    const s = K.diagramSkala(max);
    assert.ok(s.topp >= max, String(max));
    assert.equal(s.linjer.length, 3);
    assert.equal(s.linjer[1] * 2, s.topp);
    assert.equal(s.linjer[1] % 100, 0, 'mitten i hela kronor');
    if (s.tusental) assert.equal(s.linjer[1] % 100000, 0, 'mitten i hela tusental');
  });
});

test('etiketter i tusental från 2 000 kr, annars kronor, utan enhet', () => {
  const s = K.diagramSkala(1700000);
  assert.deepEqual(json(s.linjer.map((l) => K.diagramEtikett(l, s))), ['0', '10', '20']);
  const stor = K.diagramSkala(150000000);
  assert.equal(K.diagramEtikett(stor.topp, stor), '2\u00a0000');
  const liten = K.diagramSkala(80000);
  assert.deepEqual(json(liten.linjer.map((l) => K.diagramEtikett(l, liten))), ['0', '400', '800']);
});

test('inget eller negativt belopp ger en minsta skala', () => {
  assert.deepEqual(json(K.diagramSkala(0)), { topp: 10000, linjer: [0, 5000, 10000], tusental: false });
  assert.deepEqual(json(K.diagramSkala(-500)).topp, 10000);
});
