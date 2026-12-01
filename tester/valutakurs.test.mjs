import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
test('adressen till kursen: valuta och datum, aldrig framtiden och aldrig SEK', () => {
  assert.equal(K.kursUrl('eur', '2026-11-27', '2026-12-01'), 'https://api.frankfurter.dev/v1/2026-11-27?from=EUR&to=SEK');
  assert.equal(K.kursUrl('USD', '2027-01-05', '2026-12-01'), 'https://api.frankfurter.dev/v1/2026-12-01?from=USD&to=SEK');
  assert.equal(K.kursUrl('USD', '', '2026-12-01'), 'https://api.frankfurter.dev/v1/2026-12-01?from=USD&to=SEK');
  assert.equal(K.kursUrl('SEK', '2026-11-27', '2026-12-01'), null);
  assert.equal(K.kursUrl('euro', '2026-11-27', '2026-12-01'), null);
});

test('svaret tolkas, och ett konstigt svar ger ingen kurs', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(K.tolkaKurs({ amount: 1, base: 'EUR', date: '2026-11-27', rates: { SEK: 11.208 } }))), { kurs: 11.208, datum: '2026-11-27' });
  assert.equal(K.tolkaKurs({ rates: {} }), null);
  assert.equal(K.tolkaKurs(null), null);
  assert.equal(K.tolkaKurs({ date: 'igår', rates: { SEK: 11 } }), null);
});

test('förslaget i kronor och texten i verifikationen', () => {
  const u = { valuta: 'EUR', originalbelopp: 35445 };
  const f = K.kursForslag(u, { kurs: 11.208, datum: '2026-11-27' });
  assert.equal(f.belopp, 397268);
  assert.equal(f.text, 'ECB 2026-11-27');
  assert.match(f.forklaring, /^354,45 EUR × 11,208, ECB:s referenskurs 2026-11-27$/);
  const med = Object.assign({}, u, { belopp: f.belopp, kursKalla: { text: f.text, kurs: f.kurs, belopp: f.belopp } });
  assert.match(K.valutaText(med, f.belopp), /^354,45 EUR, kurs 11,21 \(ECB 2026-11-27\)$/);
  // Ändras kronbeloppet för hand, till exempel till kontoutdragets belopp, försvinner källan.
  assert.match(K.valutaText(med, 400000), /^354,45 EUR, kurs 11,29$/);
  assert.equal(K.kursForslag({ valuta: 'EUR', originalbelopp: 0 }, { kurs: 11 }), null);
});
