import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const data = () => ({
  bokforing: {
    forening: { namn: 'Påhittade föreningen', logoOdId: 'L1' },
    ar: { 2026: { underlag: [{ id: 'u1', filnamn: 'kvitto.pdf', odId: 'F1', odMal: '2026/Bokföringsunderlag/Verifikationer/V1 kvitto.pdf' }, { id: 'u2', filnamn: 'lokal.pdf' }] } },
    dokument: [{ id: 'd1', typ: 'kvitto', nummer: 1, odId: 'F2' }]
  },
  styrelse: {
    moten: [{ id: 'm1', underskrift: { fil: { namn: 'Protokoll.pdf', odId: 'F3' } }, paragrafer: [{ pid: 'p1', bilagor: [{ id: 'b1', typ: 'fil', odId: 'F4', driveId: 'D1', webUrl: 'https://gammal/f4' }, { id: 'b2', typ: 'lank', url: 'https://example.com' }] }] }],
    rapporter: [{ id: 'r1', fil: { namn: 'Årsrapport.pdf', odId: 'F5', driveId: 'D1', webUrl: 'https://gammal/f5' } }]
  },
  roller: { regMapp: { driveId: 'D1', id: 'M1', namn: 'Medlemsregister' }, styrMapp: { driveId: 'D1', id: 'M2', namn: 'Appens filer' } }
});

test('alla filreferenser samlas, en gång var', () => {
  const r = K.samlaFilreferenser(data());
  assert.deepEqual(json(r.map((x) => x.id).sort()), ['F1', 'F2', 'F3', 'F4', 'F5', 'L1', 'M1', 'M2']);
  assert.equal(r.find((x) => x.id === 'M1').typ, 'mapp');
  assert.equal(r.find((x) => x.id === 'F4').driveId, 'D1');
  assert.equal(r.find((x) => x.id === 'F1').driveId, null);
});

test('id:n byts mot de nya, med drive och webbadress där de finns', () => {
  const nya = { F1: { id: 'N1', driveId: 'D2' }, F4: { id: 'N4', driveId: 'D2', webUrl: 'https://ny/n4' }, F5: { id: 'N5', driveId: 'D2', webUrl: 'https://ny/n5' }, L1: { id: 'NL', driveId: 'D2' }, M1: { id: 'NM1', driveId: 'D2' } };
  const fore = data();
  const { data: d, antal } = K.ersattFilreferenser(fore, nya);
  assert.equal(antal, 5);
  assert.equal(d.bokforing.ar[2026].underlag[0].odId, 'N1');
  assert.equal(d.bokforing.ar[2026].underlag[0].odMal, '2026/Bokföringsunderlag/Verifikationer/V1 kvitto.pdf');
  assert.equal('driveId' in d.bokforing.ar[2026].underlag[0], false);
  assert.deepEqual(json(d.styrelse.moten[0].paragrafer[0].bilagor[0]), { id: 'b1', typ: 'fil', odId: 'N4', driveId: 'D2', webUrl: 'https://ny/n4' });
  assert.equal(d.styrelse.rapporter[0].fil.webUrl, 'https://ny/n5');
  assert.equal(d.bokforing.forening.logoOdId, 'NL');
  assert.deepEqual(json(d.roller.regMapp), { driveId: 'D2', id: 'NM1', namn: 'Medlemsregister' });
  assert.equal(d.roller.styrMapp.id, 'M2');
  assert.equal(d.bokforing.dokument[0].odId, 'F2');
  assert.equal(fore.bokforing.ar[2026].underlag[0].odId, 'F1');
});

test('sökvägar relativt huvudmappen', () => {
  assert.equal(K.relativSokvag('Föreningsadministration', 'Föreningsadministration/Bokföring/2026/a.pdf'), 'Bokföring/2026/a.pdf');
  assert.equal(K.relativSokvag('/Mina filer/Förening/', 'Mina filer/Förening/Medlemsregister'), 'Medlemsregister');
  assert.equal(K.relativSokvag('Föreningsadministration', 'Annat/fil.pdf'), null);
  assert.equal(K.relativSokvag('Föreningsadministration', 'FöreningsadministrationX/fil.pdf'), null);
  assert.equal(K.relativSokvag('Föreningsadministration', 'Föreningsadministration'), '');
});

test('flyttkartan och när en flytt väntar', () => {
  const k = K.nyFlyttkarta({ tid: '2026-12-05T10:00:00.000Z', av: 'kim@exempel.se', version: '2.7', driveId: 'D1', rotId: 'R1', rot: 'Föreningsadministration', poster: [{ id: 'F1', sokvag: 'Bokföring/a.pdf' }] });
  assert.equal(K.lasFlyttkarta(json(k)).poster.length, 1);
  assert.throws(() => K.lasFlyttkarta({ format: 'annat' }));
  assert.equal(K.flyttVantar(k, { driveId: 'D1', id: 'R1' }), false);
  assert.equal(K.flyttVantar(k, { driveId: 'D2', id: 'R9' }), true);
  assert.equal(K.flyttVantar({ ...k, klar: { tid: 'x' } }, { driveId: 'D2', id: 'R9' }), false);
});

// Påhittade id:n. En åtkomstnyckel är tre base64url-delar; bara den mittersta läses.
const nyckel = (payload) => 'x.' + Buffer.from(JSON.stringify(payload)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.y';
const KAT = '11111111-2222-3333-4444-555555555555';

test('gäster loggar in via föreningens katalog', () => {
  assert.equal(K.odAuktoritet('gast', KAT), 'https://login.microsoftonline.com/' + KAT);
  assert.equal(K.odAuktoritet('gast', 'inte-ett-id'), 'https://login.microsoftonline.com/consumers');
  assert.equal(K.odAuktoritet('forening'), 'https://login.microsoftonline.com/organizations');
  assert.equal(K.odAuktoritet('privat', KAT), 'https://login.microsoftonline.com/consumers');
});

test('föreningens katalog läses ur åtkomstnyckeln, men aldrig de privata kontonas', () => {
  assert.equal(K.katalogFranToken(nyckel({ tid: KAT })), KAT);
  assert.equal(K.katalogFranToken(nyckel({ tid: '9188040d-6c67-4c5b-b112-36a304b66dad' })), null);
  assert.equal(K.katalogFranToken('ogenomskinlig-nyckel'), null);
  assert.equal(K.katalogFranToken(null), null);
});

test('en gästs e-post läses ut ur det interna namnet', () => {
  assert.equal(K.kontoFranMe({ userPrincipalName: 'kim@exempel.se' }), 'kim@exempel.se');
  assert.equal(K.kontoFranMe({ userPrincipalName: 'anna.exempel_gmail.com#EXT#@foreningen.onmicrosoft.com', mail: null }), 'anna.exempel@gmail.com');
  assert.equal(K.kontoFranMe({ userPrincipalName: 'a_b_hotmail.com#EXT#@x.onmicrosoft.com' }), 'a_b@hotmail.com');
  assert.equal(K.kontoFranMe({ userPrincipalName: 'x#EXT#@y', mail: 'Anna@Exempel.se' }), 'anna@exempel.se');
  assert.equal(K.kontoFranMe({}), 'Microsoft-konto');
});
