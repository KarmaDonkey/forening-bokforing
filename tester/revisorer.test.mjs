import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const stadgar = (text) => ({ paragrafer: [{ nr: '1', rubrik: 'Ändamål', text: 'Idrott.' }, { nr: '9', rubrik: 'Revision', text }] });

test('antalet revisorer och suppleanter i stadgarna', () => {
  assert.deepEqual(json(K.revisorKravIStadgar(stadgar('Årsmötet väljer två revisorer och en revisorssuppleant för ett år.'))), { revisorer: 2, suppleanter: 1, paragraf: '9' });
  assert.deepEqual(json(K.revisorKravIStadgar(stadgar('Årsmötet väljer en revisor och en suppleant.'))), { revisorer: 1, suppleanter: 1, paragraf: '9' });
  assert.deepEqual(json(K.revisorKravIStadgar(stadgar('Val av 2 revisorer jämte 2 ersättare.'))), { revisorer: 2, suppleanter: 2, paragraf: '9' });
  assert.deepEqual(json(K.revisorKravIStadgar(stadgar('Räkenskaperna granskas av revisorerna.'))), { revisorer: null, suppleanter: null, paragraf: '' });
  assert.deepEqual(json(K.revisorKravIStadgar(null)), { revisorer: null, suppleanter: null, paragraf: '' });
});

test('valda revisorer jämfört med stadgarna, och jäv', () => {
  const upp = { uppdrag: [
    { roll: 'Revisor', namn: 'Rut Granskare', tillArsmote: '2027' },
    { roll: 'Revisor', namn: 'Gammal Revisor', till: '2025-03-01' },
    { roll: 'Revisorssuppleant', namn: 'Kassa Kassör', tillArsmote: '2027' },
    { roll: 'Kassör', namn: 'kassa kassör', tillArsmote: '2027' },
    { roll: 'Ordförande', namn: 'Olle Ordf', tillArsmote: '2027' }] };
  const k = K.revisorKontroll(upp, { revisorer: 2, suppleanter: 1, paragraf: '9' }, '2026-11-29', { 2027: '2027-03-15' });
  assert.deepEqual(json(k.revisorer), ['Rut Granskare'], 'utgånget mandat räknas inte');
  assert.equal(k.saknasRevisorer, 1);
  assert.equal(k.saknasSuppleanter, 0);
  assert.deepEqual(json(k.jav), ['Kassa Kassör'], 'samma person som kassör');
  const utan = K.revisorKontroll({ uppdrag: [] }, {}, '2026-11-29');
  assert.equal(utan.saknasRevisorer, 1, 'utan krav i stadgarna behövs minst en');
  assert.equal(K.revisorKontroll(upp, {}, '2026-11-29', {}).saknasRevisorer, 0);
});

test('mall för revisionsberättelsen', () => {
  const x = K.revisionsberattelseXml({ forening: 'Testföreningen', orgnr: '000000-0000', start: '2026-01-01', slut: '2026-12-31', revisorer: ['Rut Granskare', 'Sten Sten'], ort: 'Stockholm' });
  assert.match(x, /Revisionsberättelse/);
  assert.match(x, /Till årsmötet i Testföreningen, org\.nr 000000-0000/);
  assert.match(x, /Vi har granskat föreningens räkenskaper/);
  assert.match(x, /räkenskapsåret 2026-01-01–2026-12-31/);
  assert.match(x, /Rut Granskare, revisor/);
  assert.match(x, /Sten Sten, revisor/);
  assert.match(K.revisionsberattelseXml({ revisorer: ['Rut Granskare'] }), /Jag har granskat/);
});
