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
  assert.match(K.revisionsberattelseText({ forening: 'Testföreningen', revisorer: ['A', 'B'] }), /^Till årsmötet i Testföreningen\n\nVi har granskat/);
});

const S1 = 'a'.repeat(64), S2 = 'b'.repeat(64);
test('revisionsberättelsen skrivs under elektroniskt av alla revisorer', () => {
  assert.equal(K.revisionsBehorighet(['revisor']), 'write');
  assert.equal(K.revisionsBehorighet(['kassor']), null);
  let rev = K.tomRevision();
  assert.throws(() => K.sparaBerattelseUtkast(rev, { arId: '2026', text: ' ' }), /Skriv/);
  rev = K.sparaBerattelseUtkast(rev, { arId: '2026', arNamn: '2026', text: 'Vi tillstyrker. 19800101-1234', av: 'Rut@exempel.se', tid: 't1' });
  assert.equal(K.hittaBerattelse(rev, '2026').text, 'Vi tillstyrker. …', 'personnummer tas bort');
  rev = K.sparaBerattelseUtkast(rev, { arId: '2026', text: 'Vi tillstyrker ansvarsfrihet.', tid: 't2' });
  assert.equal(rev.berattelser.length, 1);
  rev = K.lasBerattelse(rev, '2026', [{ epost: 'Rut@exempel.se', namn: 'Rut' }, { epost: 'sten@exempel.se', namn: 'Sten' }], S1, 't3');
  assert.throws(() => K.sparaBerattelseUtkast(rev, { arId: '2026', text: 'Ändrad' }), /låst/);
  assert.equal(K.berattelserAttSkrivaUnder(rev, 'rut@exempel.se').length, 1);
  assert.throws(() => K.signeraBerattelse(rev, '2026', 'rut@exempel.se', 'Rut', S2), /ändrats/);
  assert.throws(() => K.signeraBerattelse(rev, '2026', 'kassor@exempel.se', 'K', S1), /står inte/);
  rev = K.signeraBerattelse(rev, '2026', 'rut@exempel.se', 'Rut', S1, 't4');
  assert.throws(() => K.lasUppBerattelse(rev, '2026'), /redan skrivit under/);
  assert.throws(() => K.signeraBerattelse(rev, '2026', 'rut@exempel.se', 'Rut', S1), /redan skrivit/);
  let st = K.berattelseStatus(K.hittaBerattelse(rev, '2026'));
  assert.deepEqual(json({ klar: st.klar, signerade: st.signerade, antal: st.antal, vantar: st.vantar.map((u) => u.epost) }), { klar: false, signerade: 1, antal: 2, vantar: ['sten@exempel.se'] });
  rev = K.signeraBerattelse(rev, '2026', 'sten@exempel.se', 'Sten', S1, 't5');
  st = K.berattelseStatus(K.hittaBerattelse(rev, '2026'));
  assert.equal(st.klar, true);
  assert.equal(K.hittaBerattelse(rev, '2026').status, 'signerad');
  assert.equal(K.berattelserAttSkrivaUnder(rev, 'sten@exempel.se').length, 0);
  assert.deepEqual(json(K.normaliseraRevision(null)), { format: 'foreningsbokforing-revision', berattelser: [] });
});

test('lås upp innan någon har skrivit under', () => {
  let rev = K.sparaBerattelseUtkast(K.tomRevision(), { arId: '2026', text: 'Text', tid: 't' });
  rev = K.lasBerattelse(rev, '2026', [{ epost: 'rut@exempel.se' }], S1, 't');
  rev = K.lasUppBerattelse(rev, '2026');
  assert.equal(K.hittaBerattelse(rev, '2026').status, 'utkast');
  assert.equal(K.hittaBerattelse(rev, '2026').kontrollsumma, undefined);
  assert.throws(() => K.lasBerattelse(rev, '2026', [], S1), /Välj/);
});

test('vilka som skriver under årsrapporten', () => {
  const upp = { uppdrag: [
    { roll: 'Ledamot', namn: 'Bo Ledamot', tillArsmote: '2027' },
    { roll: 'Kassör', namn: 'Kim Kassör', tillArsmote: '2027' },
    { roll: 'Ordförande', namn: 'Anna Ordf', tillArsmote: '2027' },
    { roll: 'Sekreterare', namn: 'kim kassör', tillArsmote: '2027' },
    { roll: 'Suppleant', namn: 'Sam Supp', tillArsmote: '2027' },
    { roll: 'Revisor', namn: 'Rut Granskare', tillArsmote: '2027' },
    { roll: 'Ledamot', namn: 'Gammal Ledamot', till: '2026-03-01' }] };
  assert.deepEqual(json(K.styrelseUndertecknare(upp, '2026-11-30', { 2027: '2027-03-15' })), [
    { namn: 'Anna Ordf', roll: 'ordförande' }, { namn: 'Kim Kassör', roll: 'kassör och sekreterare' }, { namn: 'Bo Ledamot', roll: 'ledamot' }]);
  assert.deepEqual(json(K.styrelseUndertecknare({ uppdrag: [] }, '2026-11-30')), []);
  assert.deepEqual(json(K.tolkaUnderskriftsrader('Anna Ordf, ordförande\n\nBo Ledamot\n')), [{ namn: 'Anna Ordf', roll: 'ordförande' }, { namn: 'Bo Ledamot', roll: '' }]);
});
