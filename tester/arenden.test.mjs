import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = x => JSON.parse(JSON.stringify(x));
const personer = [{ epost: 'anna@exempel.se', namn: 'Anna Exempelsson' }, { epost: 'bo@exempel.se', namn: 'Bo Test' }];

test('ärende med @namn: den nämnda ser det, men inte den som skrev det', () => {
  let s = K.laggTillArende(K.tomStyrelse(), { typ: 'stadgar', text: '@Anna tar fram förslag på ny § 7', av: 'bo@exempel.se' }, personer);
  const a = s.arenden[0];
  assert.deepEqual(json(a.namnda), ['anna@exempel.se']);
  assert.equal(K.arendenTill(s, 'anna@exempel.se').length, 1);
  assert.equal(K.arendenTill(s, 'bo@exempel.se').length, 0);
  const p = K.paminnelseFor(s, personer[0], '', '2026-11-28');
  assert.equal(p.arenden.length, 1);
  assert.match(K.paminnelseMejl(p, { lank: 'https://exempel.se/app/' }).text, /Ärenden där du är nämnd:\n- @Anna tar fram förslag på ny § 7 https:\/\/exempel\.se\/app\/#arende=/);
  s = K.andraArende(s, a.id, { status: 'antaget' });
  assert.equal(K.arendenTill(s, 'anna@exempel.se').length, 0, 'avgjorda ärenden väntar inte');
});

test('gör till uppgift: den nämnda blir ansvarig och de pekar på varandra', () => {
  let s = K.laggTillArende(K.tomStyrelse(), { text: '@Bo fixa lokalen', av: 'anna@exempel.se' }, personer);
  const id = s.arenden[0].id;
  s = K.arendeTillUppgift(s, id, personer, 'anna@exempel.se');
  const u = s.uppgifter[0];
  assert.equal(u.text, 'Bo fixa lokalen');
  assert.equal(u.ansvarigEpost, 'bo@exempel.se');
  assert.equal(u.arende, id);
  assert.equal(s.arenden[0].uppgift, u.id);
  assert.equal(K.arendenTill(s, 'bo@exempel.se').length, 0, 'uppgiften tar över');
  const utan = K.laggTillArende(K.tomStyrelse(), { text: 'Ingen nämnd' }, personer);
  assert.throws(() => K.arendeTillUppgift(utan, utan.arenden[0].id, personer, 'anna@exempel.se'), /@namn/);
});

test('ändra och ta bort ärenden', () => {
  let s = K.laggTillArende(K.tomStyrelse(), { text: 'Höj avgiften' }, personer);
  const id = s.arenden[0].id;
  s = K.andraArendeText(s, id, 'Höj avgiften, @Anna räknar', personer);
  assert.deepEqual(json(s.arenden[0].namnda), ['anna@exempel.se']);
  assert.throws(() => K.andraArendeText(s, id, '  ', personer), /Beskriv/);
  s = K.laggTillKommentar(s, { typ: 'arende', mal: id, text: 'Bra idé', av: 'bo@exempel.se', tid: '2026-11-28T10:00:00Z' }, personer);
  s = K.laggTillKommentar(s, { typ: 'mote', mal: 'm1', text: 'Annat', av: 'bo@exempel.se', tid: '2026-11-28T10:00:00Z' }, personer);
  s = K.taBortArende(s, id);
  assert.equal(s.arenden.length, 0);
  assert.deepEqual(json(s.kommentarer.map(k => k.typ)), ['mote'], 'ärendets kommentarer tas bort, andra blir kvar');
});

test('testmappar: bara märkta mappar, en tom mapp märks, en mapp med bokföring vägras', () => {
  assert.equal(K.testmappBeslut({ markt: true, harData: true, kanSkriva: true }), 'ok');
  assert.equal(K.testmappBeslut({ markt: false, harData: false, kanSkriva: true }), 'marka');
  assert.equal(K.testmappBeslut({ markt: false, harData: true, kanSkriva: true }), 'vagra');
  assert.equal(K.testmappBeslut({ markt: false, harData: false, kanSkriva: false }), 'vagra', 'delad mapp kan inte märkas');
  assert.equal(K.testmappBeslut({ huvudmapp: true, markt: true, harData: true, kanSkriva: true }), 'vagra', 'huvudversionens mapp vägras även med märkfil');
  assert.equal(K.TESTMARKFIL, 'plätt-testmapp.txt');
});
