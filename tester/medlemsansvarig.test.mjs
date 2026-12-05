import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Alla namn och nummer är påhittade.
const json = (x) => JSON.parse(JSON.stringify(x));
const T = '2026-11-30T10:00:00Z';

function register() {
  let r = K.tomtRegister();
  r = K.sattTermin(r, 'HT-26', { barn: 60000 });
  r = K.laggTillMedlem(r, { namn: 'Ada Påhittad', kategori: 'barn' }).reg;
  r = K.laggTillMedlem(r, { namn: 'Bo Påhittad', kategori: 'barn', tillagd: '2026-09-01' }).reg;
  r = K.laggTillMedlem(r, { namn: 'Cia Påhittad', kategori: 'vuxen', tillagd: '2020-01-01' }).reg;
  r = K.registreraBetalning(r, { datum: '2026-09-01', belopp: 60000, termin: 'HT-26', poster: [{ medlem: 'm1', typ: 'termin', belopp: 60000 }] });
  return r;
}

test('registernivå per roll', () => {
  assert.equal(K.registerNiva(['kassor']), 'full');
  // Systemadministratören läser registret men ändrar det inte; det gör kassören och medlemsansvarig.
  assert.equal(K.registerNiva(['admin']), 'las');
  assert.equal(K.registerNiva(['admin', 'kassor']), 'full');
  assert.equal(K.registerNiva(['bokforare']), 'full');
  assert.equal(K.registerNiva(['medlemsansvarig']), 'medlemmar');
  assert.equal(K.registerNiva(['ordforande', 'medlemsansvarig']), 'medlemmar');
  assert.equal(K.registerNiva(['ordforande']), 'las');
  assert.equal(K.registerNiva(['revisor']), null);
  const b = json(K.behorighet(['medlemsansvarig']));
  assert.equal(b.reg, 'write');
  assert.equal(b.data, 'read');
  assert.equal(b.styr, null);
});

test('den medlemsansvarige avför inte den som betalat i år, och bara vid utträde eller enligt stadgarna', () => {
  const r = register();
  const opt = { datum: '2026-11-30', arMap: {} };
  assert.equal(K.avforTillatet(r, 'm1', 'medlemmar', Object.assign({ uttrade: true }, opt)).ok, false);
  assert.match(K.avforTillatet(r, 'm1', 'medlemmar', Object.assign({ uttrade: true }, opt)).skal, /betalat i år/);
  assert.equal(K.avforTillatet(r, 'm1', 'full', opt).ok, true);
  assert.equal(K.avforTillatet(r, 'm2', 'medlemmar', Object.assign({ uttrade: true }, opt)).ok, true);
  assert.equal(K.avforTillatet(r, 'm2', 'medlemmar', opt).ok, false, 'm2 är ny i år och omfattas inte av stadgarnas regel');
  assert.equal(K.avforTillatet(r, 'm3', 'medlemmar', opt).ok, true, 'm3 har inte betalat på två år');
  assert.equal(K.avforTillatet(r, 'm2', 'las', Object.assign({ uttrade: true }, opt)).ok, false);
});

test('en medlem med betalningar kan inte tas bort, oavsett roll', () => {
  assert.throws(() => K.taBortMedlem(register(), 'm1'), /betalningar/);
});

test('ändringar loggas och kan ångras', () => {
  const fore = register();
  const efter = K.loggaRegister(fore, K.andraMedlem(fore, 'm2', { namn: 'Bo Rättad' }), 'tranare@exempel.example', T);
  assert.equal(efter.logg.length, 1);
  assert.match(efter.logg[0].text, /Bo Rättad|Ändrade/);
  assert.equal(efter.logg[0].av, 'tranare@exempel.example');
  const angrad = K.angraRegister(efter, efter.logg[0].id, 'kassor@exempel.example', T);
  assert.equal(angrad.medlemmar.find((m) => m.id === 'm2').namn, 'Bo Påhittad');
  assert.ok(angrad.logg[0].angrad);
  assert.throws(() => K.angraRegister(angrad, efter.logg[0].id), /redan ångrad/);
  // Ingen ändring, ingen loggrad.
  assert.equal(K.loggaRegister(fore, fore, 'x', T).logg.length, 0);
});

test('en ny medlem som fått betalningar tas inte bort när man ångrar', () => {
  const fore = register();
  let efter = K.loggaRegister(fore, K.laggTillMedlem(fore, { namn: 'Dan Ny', kategori: 'barn' }).reg, 'x', T);
  efter = K.registreraBetalning(efter, { datum: '2026-11-01', belopp: 60000, termin: 'HT-26', poster: [{ medlem: 'm4', typ: 'termin', belopp: 60000 }] });
  assert.throws(() => K.angraRegister(efter, efter.logg[0].id, 'k', T), /betalningar/);
});

test('avförda medlemmars personuppgifter i loggen rensas efter sju dagar', () => {
  const fore = register();
  const efter = K.loggaRegister(fore, K.avforMedlem(fore, 'm3', '2026-11-01', 'stadgarna'), 'x', '2026-11-01T10:00:00Z');
  assert.equal(efter.logg[0].avforande, true);
  assert.equal(efter.logg[0].fore.medlemmar.m3.namn, 'Cia Påhittad');
  assert.ok(K.rensaRegisterlogg(efter, '2026-11-05').logg[0].fore, 'inom sju dagar finns uppgifterna kvar');
  const rensad = K.rensaRegisterlogg(efter, '2026-11-30');
  assert.equal(rensad.logg[0].fore, null);
  assert.doesNotMatch(JSON.stringify(rensad.logg), /Cia Påhittad/);
  assert.throws(() => K.angraRegister(rensad, rensad.logg[0].id), /inte ångras längre/);
});

test('ändringar sedan senast, utan mina egna', () => {
  const fore = register();
  let r = K.loggaRegister(fore, K.andraMedlem(fore, 'm2', { namn: 'B1' }), 'tranare@exempel.example', '2026-11-29T10:00:00Z');
  r = K.loggaRegister(r, K.andraMedlem(r, 'm2', { namn: 'B2' }), 'kassor@exempel.example', '2026-11-30T10:00:00Z');
  assert.equal(K.registerandringarSedan(r, null, 'kassor@exempel.example').length, 1);
  assert.equal(K.registerandringarSedan(r, '2026-11-29T12:00:00Z', 'kassor@exempel.example').length, 0);
});

test('samtidiga ändringar slås ihop rad för rad', () => {
  const bas = register();
  const kassor = K.andraMedlem(bas, 'm1', { namn: 'Ada Kassör' });
  const tranare = K.laggTillMedlem(K.andraMedlem(bas, 'm2', { namn: 'Bo Tränare' }), { namn: 'Eva Ny', kategori: 'barn' }).reg;
  const res = K.slaIhopRegister(bas, kassor, tranare);
  const namn = json(res.data.medlemmar.map((m) => m.namn)).sort();
  assert.deepEqual(namn, ['Ada Kassör', 'Bo Tränare', 'Cia Påhittad', 'Eva Ny']);
  assert.deepEqual(json(res.krockar), []);
  // Samma rad ändrad av båda: min ändring gäller och raden räknas som krock.
  const krock = K.slaIhopRegister(bas, K.andraMedlem(bas, 'm2', { namn: 'Min' }), K.andraMedlem(bas, 'm2', { namn: 'Deras' }));
  assert.equal(krock.data.medlemmar.find((m) => m.id === 'm2').namn, 'Min');
  assert.equal(krock.krockar.length, 1);
  // Betalningar från båda finns kvar.
  const b2 = K.registreraBetalning(bas, { datum: '2026-10-01', belopp: 60000, termin: 'HT-26', poster: [{ medlem: 'm2', typ: 'termin', belopp: 60000 }] });
  assert.equal(K.slaIhopRegister(bas, b2, tranare).data.betalningar.length, 2);
});
