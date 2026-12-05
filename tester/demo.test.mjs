import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { K } from './ladda-karna.mjs';

// Demoföreningen är påhittad. Testerna kontrollerar att den går ihop och täcker appens delar.
const json = (x) => JSON.parse(JSON.stringify(x));
const html = readFileSync(fileURLToPath(new URL('../test/index.html', import.meta.url)), 'utf8');

describe('demoföreningen', () => {
  const idag = '2026-11-30';
  const d = K.demoForening(idag);
  const b = d.bokforing;
  test('har ett arkivår från SIE, ett år med bokslut och ett öppet år', () => {
    assert.deepEqual(Object.keys(b.ar).sort(), ['2024', '2025', '2026']);
    assert.equal(b.ar['2024'].grovkopia.kalla, 'sie');
    assert.equal(b.ar['2025'].lastTom, '2025-12-31');
    assert.equal(b.ar['2026'].lastTom, null);
    assert.equal(b.aktivt, '2026');
  });
  test('alla år är giltiga och varje år går ihop', () => {
    Object.keys(b.ar).forEach((id) => {
      assert.deepEqual(json(K.valideraAr(b.ar[id])), [], id);
      assert.deepEqual(json(b.ar[id].grovkopia ? b.ar[id].grovkopia.avvikelser : []), [], id);
      const s = K.saldon(b.ar[id]);
      assert.equal(Object.keys(s).reduce((x, k) => x + s[k], 0), 0, id);
    });
  });
  test('utgående balans blir nästa års ingående balans', () => {
    assert.deepEqual(json(K.ubMotIb(b.ar['2024'], b.ar['2025'])), []);
    const ub = K.saldon(b.ar['2025']), ib = b.ar['2026'].ingaendeBalans;
    assert.equal(ib['1930'], ub['1930']);
  });
  test('inget bokförs efter dagens datum', () => {
    Object.keys(b.ar).forEach((id) => b.ar[id].verifikationer.forEach((v) => assert.ok(v.datum <= idag, id + ' ' + v.datum)));
    const tidigt = K.demoForening('2026-02-01');
    assert.ok(tidigt.bokforing.ar['2026'].verifikationer.every((v) => v.datum <= '2026-02-01'));
    assert.deepEqual(json(K.valideraAr(tidigt.bokforing.ar['2026'])), []);
  });
  test('medlemsbetalningarna pekar på verifikationer med samma belopp', () => {
    assert.ok(d.medlemsregister.medlemmar.length >= 20);
    assert.ok(d.medlemsregister.betalningar.length > 40);
    d.medlemsregister.betalningar.forEach((p) => {
      const v = b.ar[p.arId].verifikationer.find((x) => x.nr === p.ver);
      assert.ok(v, 'verifikation ' + p.ver);
      assert.equal(v.rader.find((r) => r.konto === '1930').belopp, p.belopp);
    });
  });
  test('styrelsen har möten, uppgifter, ärenden, kontakter och förtroendeuppdrag', () => {
    const s = d.styrelsen;
    assert.ok(s.moten.some((m) => m.typ === 'arsmote'));
    assert.ok(s.moten.some((m) => m.paket), 'ett möte med utskickade handlingar');
    assert.ok(s.uppgifter.some((u) => u.klar) && s.uppgifter.some((u) => !u.klar));
    assert.equal(s.arenden.length, 2);
    assert.ok(s.kontakter.length >= 3);
    assert.ok(s.kommentarer.length >= 1);
    assert.equal(d.uppdrag.uppdrag.length, K.DEMO_PERSONER.length);
    assert.ok(d.signera.length >= 4);
  });
  test('varje roll i rollbytet finns hos en person i rollfilen', () => {
    K.DEMO_ROLLER.forEach((r) => assert.ok(K.harRoll(d.roller, r[2], r[0]), r[0]));
    assert.equal(d.roller.skrivratt, 'jonas@kvarnbacken.example');
  });
  test('rollerna ser olika mycket', () => {
    const beh = (r) => json(K.behorighet(K.rollerFor(d.roller, K.DEMO_ROLLER.find((x) => x[0] === r)[2])));
    assert.deepEqual(beh('kassor'), { data: 'write', reg: 'write', styr: 'write', uppdrag: 'write' });
    assert.deepEqual(beh('ordforande'), { data: 'read', reg: 'read', styr: 'write', uppdrag: 'write' });
    assert.deepEqual(beh('revisor'), { data: 'read', reg: null, styr: 'read', uppdrag: 'read' });
    assert.deepEqual(beh('valberedning'), { data: null, reg: null, styr: null, uppdrag: 'read' });
  });
  test('inga riktiga uppgifter: påhittade adresser och organisationsnummer', () => {
    const text = JSON.stringify(d);
    const adresser = text.match(/[\w.+-]+@[\w.-]+/g) || [];
    assert.ok(adresser.length > 0);
    adresser.forEach((a) => assert.match(a, /\.example$/, a));
    assert.equal(b.forening.orgnr, '000000-0000');
  });
  test('demon täcker varje vy i nyhetslistan', () => {
    const lista = html.match(/var NYHETER = \[([\s\S]*?)\n\];/)[1];
    const vyer = [...new Set([...lista.matchAll(/vy: '([^']+)'/g)].map((m) => m[1]))];
    assert.ok(vyer.length > 5);
    vyer.forEach((v) => assert.ok(K.DEMO_VYER[v], 'Demon saknar innehåll för vyn ' + v + '. Lägg till det i demoForening och i DEMO_VYER.'));
  });
});

describe('påhittade AI-svar i demon', () => {
  const d = K.demoForening('2026-11-30');
  const m = d.styrelsen.moten[0];
  const opt = { idag: '2026-11-30' };
  test('tolkning av ett kvitto ger ett giltigt förslag', () => {
    const svar = K.demoAiSvar({ schema: K.TOLKNING_SCHEMA, text: 'Tolka underlaget.' }, opt);
    const t = json(K.normaliseraTolkning(svar));
    assert.ok(t);
    assert.equal(svar.dokumenttyp, 'kvitto');
    assert.match(svar.osakerhet, /Påhittad/);
  });
  test('protokollutkast, stadgar och fråga om stadgarna', () => {
    const p = K.normaliseraProtokollutkast(K.demoAiSvar(K.protokollUppdrag(m, 'anteckningar'), opt), m);
    assert.ok(p);
    const st = K.normaliseraStadgar(K.demoAiSvar(K.stadgeStrukturUppdrag('text'), opt), { filnamn: 'stadgar.txt', inlast: '2026-11-30' });
    assert.equal(st.paragrafer.length, 10);
    assert.deepEqual(json(K.demoAiSvar(K.stadgeFragaUppdrag(st, 'Hur många revisorer?'), opt).paragrafer), ['8']);
  });
  test('granskningen svarar för varje krav i listan', () => {
    const st = K.normaliseraStadgar(K.demoAiSvar(K.stadgeStrukturUppdrag('text'), opt), { filnamn: 's.txt', inlast: '2026-11-30' });
    const lista = K.KRAVLISTOR[0];
    const svar = K.demoAiSvar(K.granskningsUppdrag(st, lista), opt);
    assert.equal(svar.resultat.length, lista.krav.length);
    assert.ok(K.normaliseraGranskning(svar, lista));
    const samlad = K.demoAiSvar(K.samladGranskningsUppdrag(st, K.KRAVLISTOR), opt);
    assert.ok(samlad.resultat.length > 0 && samlad.forslag.length === 1);
    assert.ok(K.normaliseraSamlad(samlad, K.KRAVLISTOR));
  });
  test('texter och Fråga Plätt', () => {
    assert.match(K.demoAiSvar(K.kallelseUppdrag({}), opt).text, /Kallelse/);
    assert.match(K.demoAiSvar(K.paketSammanfattningUppdrag(m, d.styrelsen), opt).text, /Sammanfattning/);
    assert.match(K.demoAiSvar(K.verksamhetsberattelseUppdrag({}), opt).text, /Verksamhetsberättelse/);
    const h = K.normaliseraHjalpsvar(K.demoAiSvar(K.hjalpUppdrag('Hur lägger jag till en medlem?', [], 'k', 'l'), opt), ['oversikt', 'm-lista']);
    assert.equal(h.vy, 'm-lista');
    assert.match(h.svar, /Tryck på Lägg till/);
  });
  test('Fråga Plätt har förberedda svar på vanliga frågor, och ett besked om demon för andra', () => {
    const svar = (q) => K.demoAiSvar(K.hjalpUppdrag(q, [], 'k', 'l'), opt);
    const arsmote = svar('Vi ska ha årsmöte, vad behöver jag tänka på?');
    assert.equal(arsmote.vy, 'arsmote');
    assert.equal(arsmote.knapptext, 'Till Årsmötet');
    assert.match(arsmote.svar, /verksamhetsberättelsen/);
    assert.equal(svar('Vilket bidrag är lättast att börja med för oss?').vy, 'b-kollen');
    assert.equal(svar('Hur mycket pengar har föreningen?').vy, 'oversikt');
    assert.equal(svar('Vilka har betalat terminen?').vy, 'm-statistik');
    assert.equal(svar('Hur bokför jag en faktura för lokalhyra?').vy, 'inlasning');
    assert.match(svar('Vad tycker du om väder?').svar, /I demon svarar Plätt med förberedda svar/);
  });
  test('okänt schema ger ett svar som följer schemat', () => {
    const svar = K.demoAiSvar({ schema: { type: 'object', properties: { a: { type: 'string' }, b: { type: 'array', items: { type: 'string', enum: ['x', 'y'] } }, c: { type: 'boolean' } } } }, opt);
    assert.deepEqual(json(svar), { a: 'Påhittat svar i demon (a).', b: ['x'], c: true });
  });
});

test('demovideornas adresser i huvud- och testversionen', () => {
  assert.equal(K.demoVideoAdress('skarp', 'sv'), 'media/platt-demo-sv.mp4');
  assert.equal(K.demoVideoAdress('test', 'pt'), '../media/platt-demo-pt.mp4');
  assert.equal(K.demoVideoAdress('skarp', 'xx'), 'media/platt-demo-sv.mp4');
  assert.deepEqual(JSON.parse(JSON.stringify(K.DEMOVIDEOR.map((v) => v[0]))), ['sv', 'pt']);
});

test('QR-koden pekar på huvudversionens demo, också från testversionen', () => {
  assert.equal(K.demoAdress('https://karmadonkey.github.io', '/forening-bokforing/'), 'https://karmadonkey.github.io/forening-bokforing/?demo');
  assert.equal(K.demoAdress('https://karmadonkey.github.io', '/forening-bokforing/test/'), 'https://karmadonkey.github.io/forening-bokforing/?demo');
  assert.equal(K.demoAdress('https://karmadonkey.github.io', '/forening-bokforing/test/index.html'), 'https://karmadonkey.github.io/forening-bokforing/?demo');
  assert.equal(K.demoAdress('http://127.0.0.1:8124', '/index.html'), 'http://127.0.0.1:8124/?demo');
});
