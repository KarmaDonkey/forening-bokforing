import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));

test('föreningens inställning: 30 minuter som standard, bara tillåtna tider', () => {
  assert.deepEqual(json(K.normaliseraInloggningskrav(undefined)), { minuter: 30, rensa: false });
  assert.deepEqual(json(K.normaliseraInloggningskrav({ minuter: 0, rensa: 1 })), { minuter: 0, rensa: true });
  assert.equal(K.normaliseraInloggningskrav({ minuter: 15 }).minuter, 15);
  assert.equal(K.normaliseraInloggningskrav({ minuter: 7 }).minuter, 30);
  assert.equal(K.normaliseraInloggningskrav({ minuter: '60' }).minuter, 60);
});

test('den egna tiden får bara vara kortare än föreningens', () => {
  assert.equal(K.lastidFor({}, 0), 30);
  assert.equal(K.lastidFor({ inloggning: { minuter: 30 } }, 15), 15);
  assert.equal(K.lastidFor({ inloggning: { minuter: 30 } }, 60), 30);
  assert.equal(K.lastidFor({ inloggning: { minuter: 0 } }, 0), 0);
  assert.equal(K.lastidFor({ inloggning: { minuter: 0 } }, 15), 15);
  assert.equal(K.lastidFor({ inloggning: { minuter: 15 } }, 7), 15);
});

test('aktiv, varning den sista minuten och sedan låst', () => {
  const start = 1_000_000;
  assert.deepEqual(json(K.inaktivitet(start, start + 28 * 60000, 30)), { lage: 'aktiv', kvar: 120 });
  assert.deepEqual(json(K.inaktivitet(start, start + 29 * 60000, 30)), { lage: 'varning', kvar: 60 });
  assert.deepEqual(json(K.inaktivitet(start, start + 29 * 60000 + 59500, 30)), { lage: 'varning', kvar: 1 });
  assert.deepEqual(json(K.inaktivitet(start, start + 30 * 60000, 30)), { lage: 'last', kvar: 0 });
  assert.deepEqual(json(K.inaktivitet(start, start + 99 * 60000, 0)), { lage: 'aktiv', kvar: null });
});

test('pågående arbete räknas som aktivitet i högst 10 minuter', () => {
  const t = 5_000_000;
  assert.equal(K.arbeteRaknas(t, t + 9 * 60000), true);
  assert.equal(K.arbeteRaknas(t, t + 10 * 60000), false);
  assert.equal(K.arbeteRaknas(null, t), false);
});

test('en omladdning börjar från den sparade tiden, inte från noll', () => {
  const nu = 9_000_000;
  assert.equal(K.startAktivitet(String(nu - 45 * 60000), nu), nu - 45 * 60000);
  assert.equal(K.startAktivitet(null, nu), nu);
  assert.equal(K.startAktivitet('skräp', nu), nu);
  assert.equal(K.startAktivitet(String(nu + 60000), nu), nu);
  assert.equal(K.inaktivitet(K.startAktivitet(String(nu - 45 * 60000), nu), nu, 15).lage, 'last');
});
