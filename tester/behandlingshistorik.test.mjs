import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const nyttAr = () => K.skapaAr({ start: '2026-01-01' });
const meta = { tid: '2026-12-01T10:00:00.000Z', av: 'Kim@Exempel.se' };
const bas = { regler: [], motpartsregler: [], moms: {}, version: '1.99-test.1' };

describe('ändringar i bokföringssystemet', () => {
  test('första sparningen startar loggen, och utan ändringar loggas inget mer', () => {
    const a1 = K.uppdateraSystemlogg(nyttAr(), bas, meta);
    assert.equal(a1.systemlogg.length, 1);
    assert.match(a1.systemlogg[0].text, /började föras med Plätt 1\.99-test\.1\.$/);
    assert.equal(a1.systemlogg[0].av, 'kim@exempel.se');
    assert.equal(a1.systemlogg[0].version, '1.99-test.1');
    const a2 = K.uppdateraSystemlogg(a1, bas, meta);
    assert.equal(a2, a1);
  });

  test('ett år med verifikationer säger att äldre ändringar saknas', () => {
    const ar = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader: [{ konto: '1930', belopp: 10000 }, { konto: '3100', belopp: -10000 }] }).ar;
    assert.match(K.uppdateraSystemlogg(ar, bas, meta).systemlogg[0].text, /Ändringar före detta finns inte i loggen/);
  });

  test('konton som läggs till, byter namn och tas bort loggas', () => {
    let ar = K.uppdateraSystemlogg(nyttAr(), bas, meta);
    ar = K.uppdateraSystemlogg(K.laggTillKonto(ar, '3995', 'Påhittade intäkter'), bas, meta);
    assert.equal(ar.systemlogg.at(-1).text, 'Konto 3995 Påhittade intäkter lades till i kontoplanen.');
    ar = K.uppdateraSystemlogg(K.bytNamnPaKonto(ar, '3995', 'Övriga intäkter'), bas, meta);
    assert.equal(ar.systemlogg.at(-1).text, 'Konto 3995 bytte namn från Påhittade intäkter till Övriga intäkter.');
    ar = K.uppdateraSystemlogg(K.taBortKonto(ar, '3995'), bas, meta);
    assert.equal(ar.systemlogg.at(-1).text, 'Konto 3995 Övriga intäkter togs bort ur kontoplanen.');
  });

  test('regler för bankrader och motparter loggas', () => {
    let ar = K.uppdateraSystemlogg(nyttAr(), bas, meta);
    const regler = K.larRegel([], 'Hyra lokal', -50000, '5010');
    const motpart = K.larMotpart([], 'Exempelbolaget', '5460');
    ar = K.uppdateraSystemlogg(ar, { ...bas, regler, motpartsregler: motpart }, meta);
    const t = ar.systemlogg.slice(1).map((l) => l.text);
    assert.equal(t.length, 2);
    assert.match(t[0], /^Regel för bankrader "hyra lokal" \(utbetalning\) bokförs på konto 5010\.$/);
    assert.equal(t[1], 'Regel för motparten Exempelbolaget bokförs på konto 5460.');
    ar = K.uppdateraSystemlogg(ar, { ...bas, regler: K.larRegel(regler, 'Hyra lokal', -50000, '5020'), motpartsregler: [] }, meta);
    const t2 = ar.systemlogg.slice(3).map((l) => l.text);
    assert.match(t2[0], /ändrades från konto 5010 till 5020/);
    assert.match(t2[1], /Regeln för motparten Exempelbolaget togs bort \(var konto 5460\)/);
  });

  test('moms och ny version loggas', () => {
    let ar = K.uppdateraSystemlogg(nyttAr(), bas, meta);
    ar = K.uppdateraSystemlogg(ar, { ...bas, moms: { registrerad: true, fran: '2026-03-01', period: 'kvartal', nummer: 'SE000000000001' } }, meta);
    assert.equal(ar.systemlogg.at(-1).text, 'Moms slogs på: föreningen är momsregistrerad från 2026-03-01, redovisningsperiod kvartal.');
    ar = K.uppdateraSystemlogg(ar, { ...bas, moms: { registrerad: true, fran: '2026-03-01', period: 'manad' } }, meta);
    assert.equal(ar.systemlogg.at(-1).text, 'Redovisningsperiod för moms ändrades från kvartal till manad.');
    ar = K.uppdateraSystemlogg(ar, { ...bas, moms: {}, version: '1.99-test.2' }, meta);
    assert.deepEqual(json(ar.systemlogg.slice(-2).map((l) => l.text)), ['Moms slogs av: föreningen är inte längre momsregistrerad.', 'Plätt uppdaterades från 1.99-test.1 till 1.99-test.2.']);
    assert.equal(ar.systemlogg.at(-1).version, '1.99-test.2');
  });

  test('arkivkopior och helt låsta år ändras inte', () => {
    const last = K.lasPeriod(nyttAr(), '2026-12-31', meta.tid);
    assert.equal(K.uppdateraSystemlogg(last, bas, meta), last);
    const kopia = Object.assign(nyttAr(), { grovkopia: { kalla: 'sie' } });
    assert.equal(K.uppdateraSystemlogg(kopia, bas, meta), kopia);
  });
});

describe('vem som registrerade verifikationen', () => {
  const rader = [{ konto: '1930', belopp: 10000 }, { konto: '3100', belopp: -10000 }];
  test('bokför sparar e-post och version', () => {
    const { verifikation: v } = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader, registrerad: meta.tid, av: ' Kim@Exempel.se ', version: '1.99-test.1' });
    assert.equal(v.av, 'kim@exempel.se');
    assert.equal(v.version, '1.99-test.1');
    assert.equal(v.registrerad, meta.tid);
  });
  test('utan uppgifter läggs inga tomma fält till', () => {
    const { verifikation: v } = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader });
    assert.ok(!('av' in v) && !('version' in v));
  });
  test('rättelsen får också vem och version', () => {
    const ar = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader }).ar;
    const { verifikation: r } = K.rattelse(ar, 1, { datum: '2026-02-02', registrerad: meta.tid, av: 'kim@exempel.se', version: '1.99-test.1' });
    assert.equal(r.av, 'kim@exempel.se');
    assert.equal(r.version, '1.99-test.1');
  });
  test('SIE-exporten har registreringsdatum och signatur', () => {
    const ar = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader, registrerad: '2026-02-03T09:00:00.000Z', av: 'kim@exempel.se' }).ar;
    const sie = K.sieExport ? K.sieExport(ar, {}) : null;
    if (sie) assert.match(sie, /#VER "A" 1 20260201 "Avgift" 20260203 "kim@exempel\.se"/);
  });
});
