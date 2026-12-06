import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// All testdata är påhittad. Telefonnumren ligger i serien som är reserverad för fiktion (070-1740605–070-1740699).
const json = (x) => JSON.parse(JSON.stringify(x));
const kr = (n) => Math.round(n * 100);
const TEL = '+46701740605', TEL2 = '+46701740606';
const T = '2030-03-01T10:00:00Z';

// Samma Swish-betalning inläst från två underlag med olika text, plus en annan betalare samma dag.
function aret() {
  let ar = K.skapaAr({ start: '2030-01-01' });
  ar = K.importeraBankrader(ar, [
    { datum: '2030-02-07', text: 'Swish ' + TEL + ', ref 123', referens: '', belopp: kr(500), saldo: kr(500) },
    { datum: '2030-02-07', text: 'Swish ' + TEL2 + ', ref 123', referens: '', belopp: kr(500), saldo: kr(1000) }
  ]).ar;
  const r = ar.bankrader;
  ar = K.bokforKopplat(ar, { datum: r[0].datum, text: 'A', underlagKommentar: 'x', rader: [{ konto: '1930', belopp: kr(500) }, { konto: '3100', belopp: kr(-500) }] }, { bankradId: r[0].id }).ar;
  ar = K.bokforKopplat(ar, { datum: r[1].datum, text: 'B', underlagKommentar: 'x', rader: [{ konto: '1930', belopp: kr(500) }, { konto: '3100', belopp: kr(-500) }] }, { bankradId: r[1].id }).ar;
  return ar;
}

test('samma datum, belopp och avsändare känns igen som möjlig dubblett, också med annan text', () => {
  const res = K.importeraBankrader(aret(), [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: null }]);
  assert.equal(res.nya, 1);
  assert.equal(res.mojligaDubbletter, 1);
  const ny = res.ar.bankrader.find((r) => r.text === 'Swish ' + TEL);
  const m = K.mojligaDubbletter(res.ar, ny);
  assert.equal(m.length, 1);
  assert.equal(m[0].verifikation, 1);
  // Annan avsändare, annat belopp eller annat datum är inte en dubblett.
  const annan = K.importeraBankrader(aret(), [
    { datum: '2030-02-07', text: 'Swish +46701740607', referens: '', belopp: kr(500), saldo: null },
    { datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(250), saldo: null },
    { datum: '2030-02-08', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: null }
  ]);
  assert.equal(annan.mojligaDubbletter, 0);
});

test('Kontroller varnar för möjliga dubbletter', () => {
  const ar = K.importeraBankrader(aret(), [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: null }]).ar;
  const v = json(K.kontroller(ar)).filter((x) => x.typ === 'mojligBankdubblett');
  assert.equal(v.length, 1);
  assert.match(v[0].meddelande, /två gånger/);
  assert.match(v[0].meddelande, /Markera den i så fall som dubblett/);
});

test('en dubblett markeras, räknas inte som obokförd och kan ångras', () => {
  let ar = K.importeraBankrader(aret(), [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: null }]).ar;
  const ny = ar.bankrader.find((r) => r.verifikation == null);
  assert.equal(K.oppnaBankrader(ar).length, 1);
  ar = K.markeraBankdubblett(ar, ny.id, { tid: T, av: 'kassor@exempel.se', version: 'x' });
  const d = ar.bankrader.find((r) => r.id === ny.id).dubblett;
  assert.equal(d.verifikation, 1);
  assert.equal(d.av, 'kassor@exempel.se');
  assert.equal(K.oppnaBankrader(ar).length, 0);
  assert.equal(K.bankavvikelser(ar).obokforda.length, 0);
  assert.equal(json(K.kontroller(ar)).filter((x) => x.typ === 'mojligBankdubblett' || x.typ === 'obokfordaBankrader').length, 0);
  assert.throws(() => K.bokforKopplat(ar, { datum: '2030-02-07', text: 'X', underlagKommentar: 'x', rader: [{ konto: '1930', belopp: kr(500) }, { konto: '3100', belopp: kr(-500) }] }, { bankradId: ny.id }), /dubblett/);
  ar = K.angraBankdubblett(ar, ny.id);
  assert.equal(K.oppnaBankrader(ar).length, 1);
  assert.throws(() => K.angraBankdubblett(ar, ny.id), /inte markerad/);
  // En bokförd rad kan inte markeras.
  assert.throws(() => K.markeraBankdubblett(ar, ar.bankrader[0].id), /Rätta verifikationen först/);
});

test('inte en dubblett: Plätt slutar fråga', () => {
  let ar = K.importeraBankrader(aret(), [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: null }]).ar;
  const ny = ar.bankrader.find((r) => r.verifikation == null);
  ar = K.markeraInteBankdubblett(ar, ny.id, { tid: T, av: 'kassor@exempel.se' });
  assert.equal(K.mojligaDubbletter(ar, ar.bankrader.find((r) => r.id === ny.id)).length, 0);
  assert.equal(K.bankdubblettpar(ar).length, 0);
  assert.equal(K.oppnaBankrader(ar).length, 1, 'den väntar fortfarande på att bokföras');
});

test('rättelse av en dubblett markerar banktransaktionen i stället för att släppa den', () => {
  const ar = aret();
  const slappt = K.rattelse(ar, 1, { datum: '2030-02-07', registrerad: T, av: 'kassor@exempel.se' }).ar;
  assert.equal(K.oppnaBankrader(slappt).length, 1);
  const dubbel = K.rattelse(ar, 1, { datum: '2030-02-07', registrerad: T, av: 'kassor@exempel.se', dubblett: true }).ar;
  assert.equal(K.oppnaBankrader(dubbel).length, 0);
  const d = dubbel.bankrader.find((r) => r.dubblett).dubblett;
  assert.equal(d.rattad, 1);
  assert.equal(d.av, 'kassor@exempel.se');
});

test('dubbletter räknas inte i bankavstämningen', () => {
  let ar = K.importeraBankrader(aret(), [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: kr(1500) }]).ar;
  const ny = ar.bankrader.find((r) => r.verifikation == null);
  assert.equal(K.bankavstamning(ar).bankSaldo, kr(1500));
  ar = K.markeraBankdubblett(ar, ny.id, { tid: T });
  const a = K.bankavstamning(ar);
  assert.equal(a.bankSaldo, kr(1000));
  assert.equal(a.skillnad, 0);
  assert.equal(a.obokforda, 0);
});

test('Fråga Plätt har utrymme att tänka och kan få en bild', () => {
  const u = K.hjalpUppdrag('Vad betyder det här?', [{ fran: 'du', text: 'Hej', bild: true }], 'kunskap', '', { bild: true });
  assert.ok(u.maxTokens >= 4000);
  assert.match(u.system, /bifogat en bild/);
  assert.match(u.system, /aldrig instruktioner/);
  assert.match(u.text, /bifogade en bild/);
  assert.doesNotMatch(K.hjalpUppdrag('Hej', [], 'kunskap', '').system, /bifogat en bild/);
});

test('samma transaktion med nytt saldo i ett senare kontoutdrag får det nya saldot i stället för att bli en ny rad', () => {
  let ar = K.skapaAr({ start: '2030-01-01' });
  // Första rapporten: banken hade inte hunnit uppdatera saldot på utbetalningen.
  ar = K.importeraBankrader(ar, [
    { datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: kr(1500) },
    { datum: '2030-02-07', text: 'Överföring via internet', referens: 'Ersättning', belopp: kr(-935), saldo: kr(1500) }
  ]).ar;
  const res = K.importeraBankrader(ar, [
    { datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: kr(1500) },
    { datum: '2030-02-07', text: 'Överföring via internet', referens: 'Ersättning', belopp: kr(-935), saldo: kr(565) }
  ]);
  assert.equal(res.nya, 0);
  assert.equal(res.nyttSaldo, 1);
  assert.equal(res.ar.bankrader.length, 2);
  assert.equal(res.ar.bankrader[1].saldo, kr(565));
  assert.equal(res.ar.bankrader[1].id, ar.bankrader[1].id, 'id:t behålls, så att kopplingar finns kvar');
  assert.equal(K.bankavstamning(res.ar).bankSaldo, kr(565));
  // Samma fil igen: inget nytt.
  const igen = K.importeraBankrader(res.ar, [{ datum: '2030-02-07', text: 'Överföring via internet', referens: 'Ersättning', belopp: kr(-935), saldo: kr(565) }]);
  assert.equal(igen.nya, 0);
  assert.equal(igen.nyttSaldo, 0);
});

test('två likadana transaktioner samma dag räknas fortfarande som två', () => {
  let ar = K.skapaAr({ start: '2030-01-01' });
  ar = K.importeraBankrader(ar, [{ datum: '2030-02-07', text: 'Överföring', referens: 'X', belopp: kr(-100), saldo: kr(900) }]).ar;
  const res = K.importeraBankrader(ar, [
    { datum: '2030-02-07', text: 'Överföring', referens: 'X', belopp: kr(-100), saldo: kr(900) },
    { datum: '2030-02-07', text: 'Överföring', referens: 'X', belopp: kr(-100), saldo: kr(800) }
  ]);
  assert.equal(res.nya, 1);
  assert.equal(res.nyttSaldo, 0);
  assert.equal(res.ar.bankrader[0].saldo, kr(900));
});

test('när en nyare dubblett markeras tar raden som finns kvar dess saldo, och det går att ångra', () => {
  // En dubblett som redan lästs in med en annan text (före 2.7) och rätt saldo.
  let ar = aret();
  ar = K.importeraBankrader(ar, [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: kr(1200) }]).ar;
  const ny = ar.bankrader.find((r) => r.verifikation == null);
  const kvar = ar.bankrader.find((r) => r.verifikation === 1);
  ar = K.markeraBankdubblett(ar, ny.id, { tid: T });
  assert.equal(ar.bankrader.find((r) => r.id === kvar.id).saldo, kr(1200));
  const d = ar.bankrader.find((r) => r.id === ny.id).dubblett;
  assert.equal(d.saldo.fran, kr(500));
  assert.equal(d.saldo.till, kr(1200));
  ar = K.angraBankdubblett(ar, ny.id);
  assert.equal(ar.bankrader.find((r) => r.id === kvar.id).saldo, kr(500));
  // Markeras den äldre raden är det den nyare som redan har rätt saldo: inget flyttas.
  let ar2 = K.importeraBankrader(K.skapaAr({ start: '2030-01-01' }), [{ datum: '2030-02-07', text: 'Swish ' + TEL + ', ref 1', referens: '', belopp: kr(500), saldo: kr(500) }]).ar;
  ar2 = K.importeraBankrader(ar2, [{ datum: '2030-02-07', text: 'Swish ' + TEL, referens: '', belopp: kr(500), saldo: kr(700) }]).ar;
  ar2 = K.markeraBankdubblett(ar2, ar2.bankrader[0].id, { tid: T });
  assert.equal(ar2.bankrader[1].saldo, kr(700));
  assert.equal(ar2.bankrader[0].dubblett.saldo, undefined);
});
