import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat. Stadgarna och kravlistorna nedan är exempel.
const json = (x) => JSON.parse(JSON.stringify(x));
const st = K.normaliseraStadgar({ titel: 'Stadgar', andringsregel: '', paragrafer: [
  { nr: '1', rubrik: 'Ändamål', text: 'Föreningen ska bedriva idrott.' },
  { nr: '2', rubrik: 'Medlemskap', text: 'Medlem blir den som rekommenderas av två medlemmar.' },
  { nr: '3', rubrik: 'Rösträtt', text: 'Rösträtt har medlem som fyllt 18 år.' }] }, { id: 'st1' });
const A = { id: 'a', namn: 'Lista A', krav: [['rost', 'Rösträtt från 12 år', 'x'], ['oppen', 'Öppen för alla', 'x'], ['barn', 'Barnkonventionen', 'x']] };
const B = { id: 'b', namn: 'Lista B', krav: [['oppen', 'Öppenhetskravet', 'x'], ['andamal', 'Ändamål', 'x']] };

test('uppdraget kräver minst en lista och tar med alla krav', () => {
  assert.throws(() => K.samladGranskningsUppdrag(st, []), /minst en/);
  assert.match(K.samladGranskningsUppdrag(st, [A]).text, /a:rost/, 'en källa går också');
  const u = K.samladGranskningsUppdrag(st, [A, B]);
  assert.match(u.text, /- a:rost: Rösträtt från 12 år/);
  assert.match(u.text, /- b:andamal: Ändamål/);
  assert.match(u.system, /niva minimal/);
  assert.equal(K.samladeKrav([A, B]).length, 5);
});

const svar = { sammanfattning: 'Rösträtten och medlemskapet behöver ändras.', resultat: [
  { krav: 'a:rost', status: 'saknas', paragraf: '3', citat: 'Rösträtt har medlem som fyllt 18 år.', kommentar: '18 år.', utanStadgeandring: '' },
  { krav: 'a:oppen', status: 'delvis', paragraf: '2', citat: 'rekommenderas av två medlemmar', kommentar: '', utanStadgeandring: '' },
  { krav: 'b:oppen', status: 'saknas', paragraf: '2', citat: 'påhittat citat', kommentar: '', utanStadgeandring: '' },
  { krav: 'a:barn', status: 'saknas', paragraf: '', citat: '', kommentar: '', utanStadgeandring: 'Ett styrelsebeslut om att arbeta efter barnkonventionen.' },
  { krav: 'b:andamal', status: 'uppfylls', paragraf: '1', citat: 'Föreningen ska bedriva idrott.', kommentar: '', utanStadgeandring: 'ska bort' },
  { krav: 'okänt', status: 'saknas', paragraf: '', citat: '', kommentar: '', utanStadgeandring: '' }],
  forslag: [
    { niva: 'minimal', paragraf: '§ 3', rubrik: 'Rösträtt', text: 'Rösträtt har medlem som fyller 12 år under året.', krav: ['a:rost'], kommentar: '', krock: '', omNiAvstar: 'Stödet kan nekas.' },
    { niva: 'minimal', paragraf: '2', rubrik: 'Medlemskap', text: 'Medlem blir den som delar ändamålet.', krav: ['a:oppen', 'b:oppen', 'okänt'], kommentar: '', krock: '', omNiAvstar: '' },
    { niva: 'minimal', paragraf: '2', rubrik: 'Medlemskap', text: 'Alla får bli medlemmar.', krav: ['b:oppen'], kommentar: '', krock: '', omNiAvstar: '' },
    { niva: 'utokad', paragraf: '3', rubrik: 'Rösträtt', text: 'Rösträtt har medlem som fyller 12 år under året. Vårdnadshavare företräder barn under 12.', krav: ['a:rost'], kommentar: '', krock: '', omNiAvstar: '' },
    { niva: 'utokad', paragraf: '', rubrik: 'Barn och unga', text: 'Föreningen arbetar efter barnkonventionen.', krav: ['a:barn'], kommentar: '', krock: '', omNiAvstar: 'En rekommendation.' },
    { niva: 'minimal', paragraf: '99', rubrik: 'Okänd', text: 'Paragrafen finns inte.', krav: [], kommentar: '', krock: '', omNiAvstar: '' },
    { niva: 'minimal', paragraf: '1', rubrik: '', text: '', krav: [], kommentar: '', krock: '', omNiAvstar: '' }] };

test('bedömning per krav från alla listor', () => {
  const g = K.normaliseraSamlad(svar, [A, B], st);
  assert.deepEqual(json(g.resultat.map((r) => r.krav + '=' + r.status)), ['a:rost=saknas', 'a:oppen=delvis', 'a:barn=saknas', 'b:oppen=saknas', 'b:andamal=uppfylls']);
  assert.equal(g.resultat[3].citatOsakert, true);
  assert.equal(g.resultat[4].utanStadgeandring, '', 'uppfyllda krav behöver inget annat sätt');
  assert.deepEqual(json(g.annatSatt.map((r) => r.krav)), ['a:barn']);
  assert.deepEqual(json(g.utanForslag), []);
  const g2 = K.normaliseraSamlad({ resultat: [], forslag: [] }, [A, B], st);
  assert.equal(g2.ejBedomda.length, 5);
  assert.equal(g2.arbetssatt.length, 0, 'krav utan bedömning räknas inte som arbetssätt');
});

test('ett förslag per paragraf och nivå, dubbletter blir krock', () => {
  const g = K.normaliseraSamlad(svar, [A, B], st);
  assert.deepEqual(json(g.forslag.map((f) => f.niva + ' ' + (f.paragraf || 'ny'))), ['minimal 2', 'minimal 3', 'utokad 3', 'minimal ny', 'utokad ny']);
  const p2 = g.forslag[0];
  assert.deepEqual(json(p2.krav), ['a:oppen', 'b:oppen'], 'okända krav tas bort');
  assert.match(p2.krock, /två förslag till § 2/);
  assert.deepEqual(json(p2.alternativ), ['Alla får bli medlemmar.']);
  assert.deepEqual(json(p2.perLista), { a: 'delvis', b: 'saknas' });
  assert.equal(p2.nuvarande, 'Medlem blir den som rekommenderas av två medlemmar.');
  assert.equal(g.forslag[1].omNiAvstar, 'Stödet kan nekas.');
  assert.equal(g.forslag[3].rubrik, 'Okänd', 'en paragraf som inte finns blir en ny paragraf');
});

test('minimal och utökad nivå', () => {
  const g = K.normaliseraSamlad(svar, [A, B], st);
  assert.deepEqual(json(K.samladForslag(g, 'minimal').map((f) => f.niva + ' ' + (f.paragraf || f.rubrik))), ['minimal 2', 'minimal 3', 'minimal Okänd']);
  assert.deepEqual(json(K.samladForslag(g, 'utokad').map((f) => f.niva + ' ' + (f.paragraf || f.rubrik))), ['minimal 2', 'utokad 3', 'minimal Okänd', 'utokad Barn och unga']);
});

test('förslagen läggs i utkastet', () => {
  const g = K.normaliseraSamlad(svar, [A, B], st);
  const u0 = K.nyttStadgeutkast(st);
  const r = K.samladTillUtkast(st, u0, K.samladForslag(g, 'utokad'));
  assert.equal(r.andrade, 2);
  assert.equal(r.nya, 2);
  assert.equal(r.utkast.paragrafer[2].text, 'Rösträtt har medlem som fyller 12 år under året. Vårdnadshavare företräder barn under 12.');
  assert.deepEqual(json(r.utkast.paragrafer.slice(3).map((p) => p.nr + ' ' + p.rubrik)), ['4 Okänd', '5 Barn och unga']);
  assert.equal(u0.paragrafer.length, 3, 'originalet ändras inte');
  const r2 = K.samladTillUtkast(st, r.utkast, K.samladForslag(g, 'utokad'));
  assert.equal(r2.nya, 0, 'samma nya paragraf läggs inte in två gånger');
  assert.deepEqual(json(K.stadgeandringar(st, r.utkast).map((a) => a.typ)), ['andrad', 'andrad', 'ny', 'ny']);
});
