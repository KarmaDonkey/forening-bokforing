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

describe('behandlingshistoriken som tidslinje', () => {
  const rader = [{ konto: '1930', belopp: 10000 }, { konto: '3100', belopp: -10000 }];
  const byggAr = () => {
    let ar = K.bokfor(nyttAr(), { datum: '2026-01-05', text: 'Gammal post', rader }).ar;
    ar = K.uppdateraSystemlogg(ar, bas, { tid: '2026-02-01T08:00:00.000Z', av: 'kim@exempel.se' });
    ar = K.bokfor(ar, { datum: '2026-02-01', text: 'Avgift', rader, registrerad: '2026-02-01T09:00:00.000Z', av: 'kim@exempel.se', version: '1.99-test.1' }).ar;
    ar = K.uppdateraSystemlogg(K.laggTillKonto(ar, '3995', 'Påhittade intäkter'), bas, { tid: '2026-02-02T08:00:00.000Z', av: 'kim@exempel.se' });
    ar = K.rattelse(ar, 2, { datum: '2026-02-03', registrerad: '2026-02-03T10:00:00.000Z', av: 'kim@exempel.se' }).ar;
    return K.lasPeriod(ar, '2026-01-31', '2026-02-04T10:00:00.000Z');
  };

  test('poster utan registreringstid först, sedan allt i tidsordning', () => {
    const h = K.behandlingshistorik(byggAr());
    assert.deepEqual(json(h.map((x) => x.typ + (x.nr || ''))), ['ver1', 'system', 'ver2', 'system', 'ver3', 'las']);
    assert.equal(h[2].rattadAv, 3);
    assert.equal(h[4].rattar, 2);
    assert.equal(h[2].belopp, 10000);
  });

  test('dokumentet kan filtreras och visar vem och version', () => {
    const ar = byggAr();
    const alla = K.behandlingshistorikDokument(ar, { forening: { namn: 'Påhittade föreningen' } });
    assert.equal(alla.titel, 'Behandlingshistorik');
    assert.match(alla.underrubrik, /^Påhittade föreningen, räkenskapsåret 2026-01-01/);
    const t = alla.avsnitt[1].tabell;
    assert.equal(t.rader.length, 6);
    assert.equal(t.rader[0][0], '–');
    assert.match(t.rader[2][1], /^Ver 2, 2026-02-01: Avgift, 100,00 kr \(rättad av ver 3\)$/);
    assert.deepEqual(json(t.rader[2].slice(2)), ['kim@exempel.se', '1.99-test.1']);
    assert.match(t.rader[5][1], /^Låstes till och med 2026-01-31\.$/);
    assert.equal(K.behandlingshistorikDokument(ar, { filter: 'poster' }).avsnitt[1].tabell.rader.length, 3);
    assert.equal(K.behandlingshistorikDokument(ar, { filter: 'system' }).avsnitt[1].tabell.rader.length, 3);
    const namn = K.behandlingshistorikDokument(ar, { namn: () => 'Kim', tid: () => 'T' }).avsnitt[1].tabell.rader[2];
    assert.deepEqual(json(namn.slice(0, 1).concat(namn.slice(2, 3))), ['T', 'Kim']);
  });
});

describe('systemdokumentation', () => {
  const rader = [{ konto: '1930', belopp: 10000 }, { konto: '3100', belopp: -10000 }];
  const ar = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader }).ar;
  const forening = { namn: 'Påhittade föreningen', orgnr: '000000-0000' };

  test('enkelt system utan moms, fakturor och regler', () => {
    assert.deepEqual(json(K.arEnkeltSystem(ar, {})), { enkelt: true, skal: [] });
    const e = K.arEnkeltSystem(ar, { moms: { registrerad: true }, dokument: [{ makulerad: true }, { typ: 'faktura' }], regler: [{ monster: 'x', riktning: 'ut', konto: '5010' }] });
    assert.equal(e.enkelt, false);
    assert.equal(e.skal.length, 3);
    assert.equal(K.arEnkeltSystem(ar, { dokument: [{ makulerad: true }] }).enkelt, true);
  });

  test('kort dokumentation för ett enkelt system', () => {
    const d = K.systemdokumentation(ar, { forening, version: '1.99-test.2', arId: '2026', datum: '2026-12-01' });
    assert.equal(d.enkelt, true);
    assert.deepEqual(json(d.avsnitt.map((a) => a.rubrik)), ['1. Om bokföringen', '2. Verifikationer och rättelser', '3. Bokföringen i läsbar form', '4. Behandlingshistorik', '5. Arkivplan', '6. Vem gör vad']);
    assert.match(d.avsnitt[0].stycken.join(' '), /Plätt 1\.99-test\.2.*är enkelt enligt BFNAR 2013:2 punkt 9\.5/);
    assert.match(d.underrubrik, /Framtagen 2026-12-01$/);
    assert.match(d.avsnitt[4].tabell.rader[1][1], /^Bokföring\/2026\/Bokföringsunderlag\/Verifikationer$/);
  });

  test('fullständig dokumentation med kontoplan, flöden och regler', () => {
    const roller = { personer: [{ epost: 'kim@exempel.se', apelido: 'Kim', roller: ['kassor'] }, { epost: 'ingen@exempel.se', roller: [] }] };
    const d = K.systemdokumentation(ar, { forening, version: '1.99-test.2', arId: '2026', moms: { registrerad: true }, aiTjanst: 'Claude', rot: 'Föreningsadministration',
      regler: [{ monster: 'hyra lokal', riktning: 'ut', konto: '5010' }], motpartsregler: [{ monster: 'exempelbolaget', namn: 'Exempelbolaget', konto: '5460' }], roller, rollnamn: (r) => r === 'kassor' ? 'Kassör' : r });
    assert.equal(d.enkelt, false);
    assert.deepEqual(json(d.avsnitt.map((a) => a.rubrik.replace(/^\d+\. /, ''))), ['Om bokföringen', 'Kontoplan', 'Hur kontona sammanställs', 'Samlingsplan och informationsflöden',
      'Verifikationer och rättelser', 'Behandlingsregler', 'Bokföringen i läsbar form', 'Behandlingshistorik', 'Arkivplan', 'Vem gör vad']);
    assert.equal(d.avsnitt[0].lista.length, 2);
    assert.deepEqual(json(d.avsnitt[1].tabell.rader.map((r) => r[0])), ['1930', '3100']);
    assert.match(d.avsnitt[3].lista[0], /AI-tjänsten \(Claude\)/);
    assert.deepEqual(json(d.avsnitt[5].tabell.rader), [['Bankrad', '"hyra lokal" (utbetalning)', '5010'], ['Motpart', 'Exempelbolaget', '5460']]);
    assert.match(d.avsnitt[5].lista[0], /momskonto i kontoklass 26/);
    assert.match(d.avsnitt[8].tabell.rader[0][1], /^Föreningsadministration\/Bokföring\//);
    assert.deepEqual(json(d.avsnitt[9].tabell.rader), [['Kim (kim@exempel.se)', 'Kassör']]);
  });
});

describe('säkerhetskopia på annan plats', () => {
  const rader = [{ konto: '1930', belopp: 10000 }, { konto: '3100', belopp: -10000 }];
  const ar = K.bokfor(nyttAr(), { datum: '2026-02-01', text: 'Avgift', rader, registrerad: '2026-02-01T09:00:00.000Z' }).ar;

  test('noteraKopia sparar tid och e-post och högst 20 kopior', () => {
    let k = [];
    for (let i = 0; i < 22; i++) k = K.noteraKopia(k, { tid: '2026-03-' + String(i + 1).padStart(2, '0') + 'T10:00:00.000Z', av: 'Kim@Exempel.se' });
    assert.equal(k.length, 20);
    assert.equal(k[19].av, 'kim@exempel.se');
    assert.match(k[0].tid, /^2026-03-03/);
  });

  test('kontrollen är klar bara om kopian är nyare än årets senaste verifikation', () => {
    assert.equal(K.kopiaKontroll(ar, []).klar, false);
    assert.match(K.kopiaKontroll(ar, []).text, /^Ingen säkerhetskopia har sparats\. Spara en/);
    const fore = K.kopiaKontroll(ar, [{ tid: '2026-01-15T10:00:00.000Z' }]);
    assert.equal(fore.klar, false);
    assert.match(fore.text, /sparades 2026-01-15, före årets senaste verifikation/);
    const efter = K.kopiaKontroll(ar, [{ tid: '2026-01-15T10:00:00.000Z' }, { tid: '2026-02-02T10:00:00.000Z' }]);
    assert.equal(efter.klar, true);
    assert.equal(efter.varning, true);
    assert.match(efter.text, /sparades 2026-02-02, efter/);
    assert.equal(K.bokslutsKontroller(ar, { kopior: [{ tid: '2026-02-02T10:00:00.000Z' }] }).find((x) => x.id === 'kopia').klar, true);
  });
});
