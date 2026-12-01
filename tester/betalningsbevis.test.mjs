import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const tom = { motpart: '', datum: '', forfallodatum: '', belopp: '', valuta: 'SEK', belopp_sek: '', moms: '', fakturanummer: '', ocr: '', beskrivning: '', riktning: 'utgift',
  foreslaget_konto: '', stalld_till_foreningen: 'oklart', osakerhet: '', transaktioner: [], insattningar: [] };

test('ett betalningsbevis blir ett underlag, aldrig bankrader', () => {
  const n = K.normaliseraTolkning({ ...tom, dokumenttyp: 'betalningsbevis', motpart: 'Exempel Person', datum: '2026-12-01', belopp: '64.00', beskrivning: 'Ersättning utlägg', ocr: '1234567890' }, { id: 'u1', filnamn: 'bild.png' });
  assert.equal(n.bankrader, undefined);
  assert.deepEqual(json(n.underlag), { id: 'u1', filnamn: 'bild.png', dokumenttyp: 'betalningsbevis', motpart: 'Exempel Person', datum: '2026-12-01', belopp: 6400, riktning: 'utgift', beskrivning: 'Ersättning utlägg', referens: '1234567890' });
  assert.match(n.varningar.at(-1), /utan saldo, så den läses inte in som kontoutdrag/);
});

test('ett "kontoutdrag" med en enda rad utan saldo blir också ett betalningsbevis', () => {
  const n = K.normaliseraTolkning({ ...tom, dokumenttyp: 'kontoutdrag', transaktioner: [{ datum: '2026-12-01', text: 'Exempel Person', belopp: '-64.00', saldo: '' }] }, { id: 'u2', filnamn: 'x.png' });
  assert.equal(n.underlag.dokumenttyp, 'betalningsbevis');
  assert.equal(n.underlag.belopp, 6400);
  assert.equal(n.underlag.riktning, 'utgift');
  assert.equal(n.underlag.motpart, 'Exempel Person');
  const ok = K.normaliseraTolkning({ ...tom, dokumenttyp: 'kontoutdrag', transaktioner: [{ datum: '2026-12-01', text: 'Exempel', belopp: '-64.00', saldo: '1000.00' }] }, { id: 'u3', filnamn: 'k.pdf' });
  assert.equal(ok.bankrader.length, 1);
});

test('beviset väntar inte på betalning och föreslår verifikationen med samma belopp', () => {
  let ar = K.skapaAr({ start: '2026-01-01' });
  ar = K.bokfor(ar, { datum: '2026-11-30', text: 'Utlägg Exempel', rader: [{ konto: '5400', belopp: 6400 }, { konto: '1930', belopp: -6400 }] }).ar;
  ar = K.bokfor(ar, { datum: '2026-12-01', text: 'Annat', rader: [{ konto: '5400', belopp: 9900 }, { konto: '1930', belopp: -9900 }] }).ar;
  ar = K.bokfor(ar, { datum: '2026-10-01', text: 'För gammal', rader: [{ konto: '5400', belopp: 6400 }, { konto: '1930', belopp: -6400 }] }).ar;
  const u = { id: 'b1', filnamn: 'bild.png', dokumenttyp: 'betalningsbevis', motpart: 'Exempel Person', datum: '2026-12-01', belopp: 6400, riktning: 'utgift', verifikation: null };
  ar = K.laggTillUnderlag(ar, u);
  assert.equal(K.oppnaUnderlag(ar).length, 0);
  assert.deepEqual(json(K.okoppladeBevis(ar).map((x) => x.id)), ['b1']);
  assert.deepEqual(json(K.verifikationerForBevis(ar, u).map((v) => v.nr)), [1]);
  ar = K.kopplaUnderlagTillVerifikation(ar, 1, 'b1', '2026-12-01T12:00:00.000Z');
  assert.equal(K.okoppladeBevis(ar).length, 0);
});
