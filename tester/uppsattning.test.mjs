import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Alla e-postadresser är påhittade.
const json = (x) => JSON.parse(JSON.stringify(x));
const SYS = 'sys@exempel.se', ORD = 'ordf@exempel.se', KAS = 'kassor@exempel.se', LED = 'ledamot@exempel.se';
const T0 = '2026-12-06T10:00:00.000Z';
function fil() {
  let f = K.nyRollfil(SYS);
  f = K.sattRoller(f, SYS, SYS, ['admin']);
  f = K.sattRoller(f, SYS, KAS, ['kassor']);
  f = K.sattRoller(f, SYS, ORD, ['ordforande', 'reservadmin']);
  f = K.sattRoller(f, SYS, LED, ['ledamot', 'reservadmin']);
  return f;
}

test('en gammal systemadministratör med skrivrätten får rollen kassör', () => {
  const gammal = { format: 'foreningsbokforing-roller', personer: [{ epost: SYS, roller: ['admin'] }, { epost: ORD, roller: ['ordforande'] }], skrivratt: SYS, logg: [] };
  const { fil: f, andrad } = K.migreraRollfil(K.lasRollfil(gammal), T0);
  assert.equal(andrad, true);
  assert.deepEqual(json(K.rollerFor(f, SYS)), ['admin', 'kassor']);
  assert.match(f.logg.at(-1).text, /fick rollen kassör/);
  assert.equal(K.migreraRollfil(f, T0).andrad, false);
});

test('systemadministratören kan inte få skrivrätten utan att vara kassör eller bokförare', () => {
  const f = fil();
  assert.equal(K.kanFaSkrivratt(f, SYS), false);
  assert.equal(K.kanTaSkrivratt(f, SYS), true);
  const g = K.flyttaSkrivratt(f, SYS, KAS, T0);
  assert.equal(g.skrivratt, KAS);
  assert.throws(() => K.flyttaSkrivratt(g, SYS, SYS, T0));
});

test('en ensam systemadministratör kräver en reserv', () => {
  let f = K.sattRoller(K.nyRollfil(SYS), SYS, ORD, ['ordforande']);
  assert.equal(K.adminStatus(f).kravReserv, true);
  f = K.sattRoller(f, SYS, ORD, ['ordforande', 'reservadmin']);
  assert.equal(K.adminStatus(f).kravReserv, false);
  let tva = K.sattRoller(K.nyRollfil(SYS), SYS, KAS, ['admin', 'kassor']);
  assert.equal(K.adminStatus(tva).kravReserv, false);
  assert.deepEqual(json(K.adminStatus(tva).admin), [SYS, KAS]);
});

test('ordföranden tar över efter 3 dagar, andra reserver efter 7', () => {
  const f = fil();
  assert.equal(K.overtagandeDagar(f, ORD), 3);
  assert.equal(K.overtagandeDagar(f, LED), 7);
  assert.throws(() => K.begarOvertagande(f, KAS, 'x', T0), /reservadministratören/);
  assert.throws(() => K.begarOvertagande(f, ORD, ' ', T0), /varför/);
  const b = K.begarOvertagande(f, ORD, 'Systemadministratören har lämnat föreningen', T0);
  assert.equal(b.overtagande.dagar, 3);
  assert.equal(b.overtagande.klarFran, '2026-12-09T10:00:00.000Z');
  assert.throws(() => K.begarOvertagande(b, LED, 'x', T0), /pågår redan/);
  assert.throws(() => K.slutforOvertagande(b, ORD, '2026-12-08T10:00:00.000Z'), /Väntetiden är inte slut/);
  const klar = K.slutforOvertagande(b, ORD, '2026-12-09T10:00:00.000Z');
  assert.deepEqual(json(K.rollerFor(klar, ORD)), ['admin', 'ordforande']);
  assert.equal(K.harRoll(klar, SYS, 'admin'), false);
  assert.equal(klar.personer.some((p) => p.epost === SYS), false, 'den som bara var systemadministratör har inga roller kvar');
  assert.equal(klar.overtagande, null);
  assert.match(klar.logg.at(-1).text, /väntetiden har gått/);
});

test('systemadministratören kan avbryta eller godkänna direkt', () => {
  const b = K.begarOvertagande(fil(), LED, 'Semester utan nåbarhet', T0);
  assert.equal(K.avbrytOvertagande(b, SYS, T0).overtagande, null);
  assert.throws(() => K.avbrytOvertagande(b, KAS, T0), /Bara en systemadministratör/);
  const g = K.slutforOvertagande(b, SYS, T0);
  assert.equal(K.harRoll(g, LED, 'admin'), true);
  assert.match(g.logg.at(-1).text, /godkänt av sys@exempel\.se/);
});

test('SHA-256 stämmer med standarden', () => {
  assert.equal(K.sha256(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(K.sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(K.sha256('Plätt åäö'), 'b90dc524916ecba09f2803d7c810ba32fafa4dd1438d69ae89473f52c2f20e70');
  const lang = 'x'.repeat(1000);
  assert.equal(K.sha256(lang).length, 64);
});

test('stämpeln visar om en fil har ändrats utanför Plätt', () => {
  const d = { format: 1, forening: { namn: 'Påhittade föreningen' }, ar: { 2026: { verifikationer: [{ nr: 1, belopp: 100 }] } } };
  const s = K.stampla(d, { av: SYS, tid: T0, version: '2.7' });
  assert.equal(K.kontrolleraStampel(s), 'ok');
  assert.equal(K.kontrolleraStampel(json(s)), 'ok');
  assert.equal(K.kontrolleraStampel(d), 'saknas');
  const andrad = json(s); andrad.ar[2026].verifikationer[0].belopp = 999;
  assert.equal(K.kontrolleraStampel(andrad), 'andrad');
  assert.deepEqual(json(K.utanStampel(s)), d);
  const om = K.stampla(s, { av: KAS, tid: T0 });
  assert.equal(om._platt.av, KAS);
  assert.equal(K.kontrolleraStampel(om), 'ok');
});

test('granskade ändringar varnas inte igen för samma version', () => {
  let f = fil();
  assert.equal(K.arGranskad(f.granskat, 'Föreningsbokföring.json', 'e1'), false);
  f = K.markeraGranskad(f, 'Föreningsbokföring.json', 'e1', SYS, T0);
  assert.equal(K.arGranskad(f.granskat, 'Föreningsbokföring.json', 'e1'), true);
  assert.equal(K.arGranskad(f.granskat, 'Föreningsbokföring.json', 'e2'), false);
  assert.match(f.logg.at(-1).text, /granskade/);
  assert.deepEqual(json(K.lasRollfil(json(f)).granskat.map((g) => g.etag)), ['e1']);
});
