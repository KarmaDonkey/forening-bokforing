import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const kr = (x) => Math.round(x * 100);

test('belopp inklusive moms delas i netto och moms', () => {
  assert.deepEqual(json(K.momsDelning(kr(125), 25)), { netto: kr(100), moms: kr(25) });
  assert.deepEqual(json(K.momsDelning(kr(112), 12)), { netto: kr(100), moms: kr(12) });
  assert.deepEqual(json(K.momsDelning(kr(106), 6)), { netto: kr(100), moms: kr(6) });
  assert.deepEqual(json(K.momsDelning(kr(99.99), 25)), { netto: 7999, moms: 2000 }, 'avrundat till hela ören');
  assert.throws(() => K.momsDelning(100, 20), /25, 12 eller 6/);
});

test('rader för intäkt och kostnad med moms', () => {
  assert.deepEqual(json(K.momsRader({ typ: 'intakt', brutto: kr(250), sats: 25, motkonto: '1930' })),
    [{ konto: '1930', belopp: kr(250) }, { konto: '3001', belopp: -kr(200) }, { konto: '2611', belopp: -kr(50) }]);
  assert.deepEqual(json(K.momsRader({ typ: 'kostnad', brutto: kr(125), sats: 25, motkonto: '1930', konto: '4000', avdrag: true })),
    [{ konto: '4000', belopp: kr(100) }, { konto: '2641', belopp: kr(25) }, { konto: '1930', belopp: -kr(125) }]);
  assert.deepEqual(json(K.momsRader({ typ: 'kostnad', brutto: kr(125), sats: 25, motkonto: '1930', konto: '5010', avdrag: false })),
    [{ konto: '5010', belopp: kr(125) }, { konto: '1930', belopp: -kr(125) }], 'utan avdrag blir hela beloppet kostnad');
  assert.throws(() => K.momsRader({ typ: 'intakt', brutto: 0, sats: 25, motkonto: '1930' }), /Ange beloppet/);
});

function arMedMoms() {
  let ar = K.sakraMomskonton(K.skapaAr({ start: '2026-01-01' }));
  const b = (datum, text, rader) => { ar = K.bokfor(ar, { datum, text, rader }).ar; };
  b('2026-02-10', 'Försäljning t-shirts', K.momsRader({ typ: 'intakt', brutto: kr(1250), sats: 25, motkonto: '1930' }));
  b('2026-03-05', 'Fika på tävling', K.momsRader({ typ: 'intakt', brutto: kr(112), sats: 12, motkonto: '1930' }));
  b('2026-03-20', 'Inköp av t-shirts', K.momsRader({ typ: 'kostnad', brutto: kr(500), sats: 25, motkonto: '1930', konto: '4000', avdrag: true }));
  b('2026-04-15', 'Försäljning t-shirts', K.momsRader({ typ: 'intakt', brutto: kr(250), sats: 25, motkonto: '1930' }));
  b('2026-03-25', 'Terminsavgift', [{ konto: '1930', belopp: kr(1000) }, { konto: '3100', belopp: -kr(1000) }]);
  return ar;
}

test('momskontona läggs till i kontoplanen en gång', () => {
  const ar = K.sakraMomskonton(K.skapaAr({ start: '2026-01-01' }));
  assert.ok(ar.kontoplan.some((k) => k.nr === '2650'));
  assert.equal(K.sakraMomskonton(ar), ar);
});

test('momsrapport per period med fälten i momsdeklarationen', () => {
  const ar = arMedMoms();
  const r = K.momsrapport(ar, '2026-01-01', '2026-03-31');
  assert.deepEqual(json(r.falt), { '05': kr(1100), '10': kr(250), '11': kr(12), '12': 0, '48': kr(100), '49': kr(162) });
  assert.equal(K.helaKronor(kr(162.75)), 162);
  assert.equal(K.helaKronor(-kr(10.5)), -10);
  // Avräkningen nollar momskontona mot 2650 och räknas inte i rapporten.
  const v = K.momsavrakning(r);
  assert.deepEqual(json(v.rader), [{ konto: '2611', belopp: kr(250) }, { konto: '2621', belopp: kr(12) }, { konto: '2641', belopp: -kr(100) }, { konto: '2650', belopp: -kr(162) }]);
  assert.equal(v.datum, '2026-03-31');
  const ar2 = K.bokfor(ar, v).ar;
  assert.deepEqual(json(K.momsrapport(ar2, '2026-01-01', '2026-03-31').falt), json(r.falt));
  assert.equal(K.momsavraknadFor(ar2, { fran: '2026-01-01', tom: '2026-03-31' }), true);
  assert.equal(K.momsavraknadFor(ar2, { fran: '2026-04-01', tom: '2026-06-30' }), false);
  assert.throws(() => K.momsavrakning(K.momsrapport(ar, '2026-07-01', '2026-09-30')), /ingen moms/);
});

test('perioder och sista dag att deklarera', () => {
  const ar = K.skapaAr({ start: '2026-01-01' });
  assert.deepEqual(json(K.momsperioder(ar, { period: 'kvartal' }).map((p) => p.namn + ' ' + p.fran + ' ' + p.tom + ' ' + p.frist)), [
    'Kvartal 1 2026 2026-01-01 2026-03-31 2026-05-12', 'Kvartal 2 2026 2026-04-01 2026-06-30 2026-08-17',
    'Kvartal 3 2026 2026-07-01 2026-09-30 2026-11-12', 'Kvartal 4 2026 2026-10-01 2026-12-31 2027-02-12']);
  assert.deepEqual(json(K.momsperioder(ar, { period: 'kvartal', fran: '2026-05-10' }).map((p) => p.fran)), ['2026-05-10', '2026-07-01', '2026-10-01'], 'från registreringsdatumet');
  assert.equal(K.momsperioder(ar, { period: 'manad' }).length, 12);
  assert.deepEqual(json(K.momsperioder(ar, { period: 'ar' })), [{ id: '2026-ar', namn: 'Helår 2026', fran: '2026-01-01', tom: '2026-12-31', frist: '2027-08-17' }]);
  assert.equal(K.momsfrist('2026-11-30', 'manad'), '2027-01-18', '17 januari 2027 är en söndag');
  assert.equal(K.momsfrist('2026-04-30', 'ar'), '2026-12-14', '12 december 2026 är en lördag');
  assert.deepEqual(json(K.momsperioder(ar, { period: 'ar', fran: '2027-02-01' })), []);
});

test('moms på fakturan: per sats, delning på konton och underlag', () => {
  const dok = { typ: 'faktura', rader: [
    { antal: 2, pris: kr(200), moms: 25, beskrivning: 'T-shirt' },
    { antal: 1, pris: kr(100), moms: 12, beskrivning: 'Fika' },
    { antal: 1, pris: kr(300), moms: 0, konto: '3100', beskrivning: 'Medlemsavgift' }] };
  const m = K.dokumentMoms(dok);
  assert.deepEqual(json(m), { netto: kr(800), moms: [{ sats: 25, underlag: kr(400), moms: kr(100) }, { sats: 12, underlag: kr(100), moms: kr(12) }], momsSumma: kr(112), total: kr(912) });
  assert.equal(K.dokumentSumma(dok), kr(912));
  assert.deepEqual(json(K.dokumentDelning(dok)), [{ konto: '3001', belopp: kr(400) }, { konto: '3002', belopp: kr(100) }, { konto: '3100', belopp: kr(300) }, { konto: '2611', belopp: kr(100) }, { konto: '2621', belopp: kr(12) }]);
  assert.equal(K.dokumentDelning({ rader: [{ antal: 1, pris: kr(100) }] }), null, 'utan moms ingen delning');
  const u = K.fakturaTillUnderlag(Object.assign({ id: 'd1', nummer: '2026-02:01', datum: '2026-02-01', forfallodatum: '2026-03-01', mottagare: { namn: 'Påhittad AB' } }, dok), 'f.pdf');
  assert.equal(u.belopp, kr(912));
  assert.equal(u.foreslagetKonto, '3001');
  assert.equal(u.delning.length, 5);
});

test('inbetalning av en faktura med moms delas på kontona', () => {
  let ar = K.sakraMomskonton(K.skapaAr({ start: '2026-01-01' }));
  const dok = { id: 'd1', typ: 'faktura', nummer: '2026-02:01', datum: '2026-02-01', forfallodatum: '2026-03-01', mottagare: { namn: 'Påhittad AB' }, rader: [{ antal: 1, pris: kr(1000), moms: 25, beskrivning: 'Uppvisning' }] };
  ar = Object.assign({}, ar, { underlag: [K.fakturaTillUnderlag(dok, 'f.pdf')] });
  ar = K.importeraBankrader(ar, [{ datum: '2026-02-20', text: 'Påhittad AB', referens: '2026-02:01', belopp: kr(1250), saldo: kr(1250) }], { konto: '1930' }).ar;
  const f = K.forslagForBankrad(ar, ar.bankrader[0], []);
  assert.deepEqual(json(f.rader), [{ konto: '1930', belopp: kr(1250) }, { konto: '3001', belopp: -kr(1000) }, { konto: '2611', belopp: -kr(250) }]);
});

test('ingående moms dras av bara när kassören väljer det', () => {
  const t = { dokumenttyp: 'kvitto', motpart: 'Påhittad butik', datum: '2026-03-01', forfallodatum: '', belopp: '125.00', valuta: 'SEK', belopp_sek: '', moms: '25.00', fakturanummer: '', ocr: '', beskrivning: 'T-shirts för försäljning', riktning: 'utgift', foreslaget_konto: '4000', stalld_till_foreningen: 'ja', osakerhet: '', transaktioner: [] };
  const u = K.normaliseraTolkning(t, { id: 'u1', filnamn: 'k.pdf' }).underlag;
  assert.equal(u.moms, kr(25));
  assert.equal(K.underlagDelning(u), null, 'utan val bokförs hela beloppet som kostnad');
  assert.deepEqual(json(K.underlagDelning(Object.assign({}, u, { momsAvdrag: true }))), [{ konto: '4000', belopp: kr(100) }, { konto: '2641', belopp: kr(25) }]);
  let ar = K.sakraMomskonton(K.skapaAr({ start: '2026-01-01' }));
  ar = Object.assign({}, ar, { underlag: [Object.assign({}, u, { momsAvdrag: true })] });
  ar = K.importeraBankrader(ar, [{ datum: '2026-03-01', text: 'Påhittad butik', referens: '', belopp: -kr(125), saldo: kr(0) }], { konto: '1930' }).ar;
  assert.deepEqual(json(K.forslagForBankrad(ar, ar.bankrader[0], [], { underlagIds: ['u1'] }).rader), [{ konto: '1930', belopp: -kr(125) }, { konto: '4000', belopp: kr(100) }, { konto: '2641', belopp: kr(25) }]);
});
