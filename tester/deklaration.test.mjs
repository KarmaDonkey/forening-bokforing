import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const kr = (x) => Math.round(x * 100);
function ar() {
  let a = K.skapaAr({ start: '2026-01-01', kontoplan: K.standardKontoplan().concat([{ nr: '3010', namn: 'Medlemsavgifter' }]) });
  const in_ = (datum, text, konto, belopp) => { a = K.bokfor(a, { datum, text, rader: [{ konto: '1930', belopp: kr(belopp) }, { konto, belopp: -kr(belopp) }] }).ar; };
  in_('2026-01-10', 'Medlemsavgift 2026', '3010', 2000);
  in_('2026-02-01', 'Terminsavgift VT2026', '3100', 30000);
  in_('2026-03-01', 'LOK-stöd RF', '3980', 5000);
  in_('2026-04-01', 'Försäljning av t-shirts', '3100', 3000);
  in_('2026-05-01', 'Lotter på sommarfesten', '3100', 1500);
  in_('2026-06-01', 'Inventering åt företag', '3990', 4000);
  in_('2026-07-01', 'Övrigt okänt', '3990', 500);
  in_('2026-12-31', 'Ränta', '8310', 12);
  a = K.bokfor(a, { datum: '2026-08-01', text: 'Lokalhyra', rader: [{ konto: '5010', belopp: kr(20000) }, { konto: '1930', belopp: -kr(20000) }] }).ar;
  a = K.bokfor(a, { datum: '2026-08-02', text: 'Bankavgift', rader: [{ konto: '6570', belopp: kr(600) }, { konto: '1930', belopp: -kr(600) }] }).ar;
  return a;
}

test('deklarationsfristen efter räkenskapsårets sista månad', () => {
  assert.equal(K.deklarationsfrist('2026-04-30'), '2026-12-01');
  assert.equal(K.deklarationsfrist('2026-06-30'), '2027-01-15');
  assert.equal(K.deklarationsfrist('2026-08-31'), '2027-04-01');
  assert.equal(K.deklarationsfrist('2026-12-31'), '2027-08-02', '1 augusti 2027 är en söndag');
});

test('intäkterna sorteras i Skatteverkets kategorier', () => {
  const u = K.deklarationsunderlag(ar(), {});
  assert.deepEqual(json(u.kategorier.map((k) => k.id + '=' + k.typ + ':' + k.summa)),
    ['medlem=ideell:200000', 'bidrag=ideell:500000', 'ranta=kapital:1200', 'trana=samband:3000000', 'klader=samband:300000', 'havd=havd:150000', 'uppdrag=annat:400000', 'ovrigt=bedom:50000']);
  assert.equal(u.rorelse, kr(39000));
  assert.equal(u.sambandHavd, kr(34500));
  assert.equal(u.slutsats, 'fraga', 'utan svar om allmännytta');
  assert.equal(u.frist, '2027-08-02');
});

test('allmännyttig: 75-procentsregeln och bilagan Särskild uppgift', () => {
  const u = K.deklarationsunderlag(ar(), { allmannyttig: 'ja' });
  assert.ok(u.andel > 0.88 && u.andel < 0.89);
  assert.equal(u.slutsats, 'troligen-skattefri', 'det finns intäkter att bedöma');
  const u2 = K.deklarationsunderlag(ar(), { allmannyttig: 'ja', typer: { ovrigt: 'samband' } });
  assert.equal(u2.slutsats, 'skattefri');
  assert.equal(u2.kategorier.find((k) => k.id === 'ovrigt').andrad, true);
  assert.deepEqual(json(u2.ink3suf), { '4.1': kr(2000), '4.2': kr(5000), '4.3': kr(12), '4.5': kr(39000), '4.6': 0, '4.7': kr(20600), '4.9': 0 });
  const u3 = K.deklarationsunderlag(ar(), { allmannyttig: 'ja', typer: { trana: 'annat' } });
  assert.equal(u3.slutsats, 'rorelse-skattepliktig', 'under 75 procent');
  assert.equal(K.deklarationsunderlag(ar(), { allmannyttig: 'nej' }).slutsats, 'skattepliktig');
  assert.equal(K.deklarationsunderlag(ar(), { typer: { trana: 'okänd' } }).kategorier.find((k) => k.id === 'trana').typ, 'samband', 'okänd typ ignoreras');
});

test('förslag om allmännytta från stadgegranskningen', () => {
  assert.equal(K.allmannyttaForslag(null).status, 'ej-granskad');
  assert.deepEqual(json(K.allmannyttaForslag({ granskningar: { skatteverket: { resultat: [{ krav: 'andamal', status: 'uppfylls' }, { krav: 'oppenhet', status: 'uppfylls' }, { krav: 'verksamhet', status: 'oklart' }] } } })), { status: 'ok', brister: [] });
  assert.deepEqual(json(K.allmannyttaForslag({ granskningar: { samlad: { resultat: [{ krav: 'skatteverket:oppenhet', lista: 'skatteverket', status: 'saknas' }, { krav: 'stockholm:oppen', lista: 'stockholm', status: 'saknas' }] } } })), { status: 'brister', brister: ['oppenhet'] });
});
