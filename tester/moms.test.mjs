import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat. Belopp i ören.
const json = x => JSON.parse(JSON.stringify(x));
const kr = n => Math.round(n * 100);
function ar(rader) {
  let a = K.skapaAr({ start: '2026-01-01', kontoplan: K.standardKontoplan().concat([{ nr: '3001', namn: 'Försäljning' }]) });
  rader.forEach(([text, konto, belopp]) => {
    a = K.bokfor(a, { datum: '2026-03-01', text, rader: [{ konto: '1930', belopp: kr(belopp) }, { konto, belopp: -kr(belopp) }] }).ar;
  });
  return a;
}

test('momskoll: inga momspliktiga intäkter', () => {
  const m = K.momskoll(ar([['Terminsavgifter HT', '3990', 12000], ['Bidrag från staden', '3980', 30000]]));
  assert.equal(m.niva, 'ingen'); assert.equal(m.deklaration, false);
});

test('momskoll: sponsring och kiosk under gränsen ger information', () => {
  const m = json(K.momskoll(ar([['Sponsring från påhittad firma, logga på tröjan', '3990', 5000], ['Kioskförsäljning cupen', '3990', 3000], ['Terminsavgifter', '3990', 9000]])));
  assert.equal(m.niva, 'info');
  assert.equal(m.summa, kr(8000));
  assert.deepEqual(m.kategorier.map(k => [k.id, k.summa, k.antal]), [['sponsring', kr(5000), 1], ['forsaljning', kr(3000), 1]]);
  assert.equal(m.deklaration, true);
});

test('momskoll: nära och över omsättningsgränsen', () => {
  assert.equal(K.momskoll(ar([['Uthyrning av lokalen', '3990', 100000]])).niva, 'nara');
  assert.equal(K.momskoll(ar([['Annonser i programbladet', '3990', 130000]])).niva, 'over');
  assert.equal(K.MOMSGRANS, kr(120000));
});

test('momskoll: försäljningskonton räknas även utan nyckelord, bidrag aldrig', () => {
  const m = K.momskoll(ar([['Diverse', '3001', 2000], ['Sponsring utan motprestation, bidrag', '3980', 9000]]));
  assert.equal(m.summa, kr(2000));
});

test('föreningens gemensamma AI-nyckel: egen nyckel går före', () => {
  let s = K.tomStyrelse();
  assert.equal(K.foreningsAi(s), null);
  assert.throws(() => K.sattForeningsAi(s, { tjanst: 'claude', nyckel: ' ' }), /nyckeln/);
  assert.throws(() => K.sattForeningsAi(s, { tjanst: 'openai', nyckel: 'x' }), /modellen/);
  s = K.sattForeningsAi(s, { tjanst: 'claude', nyckel: 'sk-ant-PAHITTAD', av: 'Anna@exempel.se', tid: '2026-11-28T10:00:00Z' });
  s = K.sattForeningsAi(s, { tjanst: 'claude', nyckel: 'sk-ant-NY' });
  assert.equal(s.installningar.length, 1, 'ersätts, inte dubbleras');
  const fa = K.foreningsAi(s);
  assert.equal(K.aiUppgifterFor('claude', { nyckel: '' }, fa).kalla, 'forening');
  assert.equal(K.aiUppgifterFor('claude', { nyckel: 'egen' }, fa).nyckel, 'egen');
  assert.equal(K.aiUppgifterFor('openai', {}, fa), null, 'gäller bara samma tjänst');
  assert.equal(K.foreningsAi(K.taBortForeningsAi(s)), null);
  assert.deepEqual(json(K.normaliseraStyrelse(s).installningar), json(s.installningar));
});
