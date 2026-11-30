import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

const json = (x) => JSON.parse(JSON.stringify(x));

test('villkor för att skriva en fil i OneDrive', () => {
  assert.deepEqual(json(K.skrivVillkor('"e1"')), { 'If-Match': '"e1"' });
  assert.deepEqual(json(K.skrivVillkor(null)), { 'If-None-Match': '*' }, 'utan eTag skapas filen bara om den inte finns');
  assert.deepEqual(json(K.skrivVillkor('')), { 'If-None-Match': '*' });
});

test('ett tomt register skrivs aldrig över ett register i OneDrive', () => {
  // Felet i 1.90: webbläsarens register var tomt, och det skrevs över filen i OneDrive.
  assert.equal(K.farSkrivaRegister({ lastIn: true, filFinns: true, lokaltHarData: false }), false);
  assert.equal(K.farSkrivaRegister({ lastIn: false, filFinns: true, lokaltHarData: true }), false, 'inte innan filen har lästs i sessionen');
  assert.equal(K.farSkrivaRegister({ lastIn: false, lokaltHarData: true }), false, 'okänt om filen finns: vänta');
  assert.equal(K.farSkrivaRegister({ lastIn: true, filFinns: true, lokaltHarData: true }), true);
  assert.equal(K.farSkrivaRegister({ filFinns: false, lokaltHarData: true }), true, 'ny fil med data');
  assert.equal(K.farSkrivaRegister({ filFinns: false, lokaltHarData: false }), false, 'ingen tom fil skapas');
  assert.equal(K.farSkrivaRegister(), false);
});

test('logotypen i PDF:er krymps till högst 800 pixlar utan att förstoras', () => {
  assert.deepEqual(json(K.logoPdfStorlek(2000, 1000, 800)), { b: 800, h: 400 });
  assert.deepEqual(json(K.logoPdfStorlek(300, 600, 800)), { b: 300, h: 600 }, 'små bilder förstoras inte');
  assert.deepEqual(json(K.logoPdfStorlek(0, 0)), { b: 800, h: 800 }, 'okänd storlek, t.ex. SVG');
});

test('PDF-visarens zoom och skala', () => {
  assert.equal(K.pdfZoomSteg(1, 1), 1.25);
  assert.equal(K.pdfZoomSteg(1, -1), 0.75);
  assert.equal(K.pdfZoomSteg(3, 1), 3, 'högst 300 procent');
  assert.equal(K.pdfZoomSteg(0.5, -1), 0.5, 'minst 50 procent');
  assert.equal(K.pdfZoomSteg(1.1, 1), 1.25, 'okänd zoom börjar från 100 procent');
  assert.equal(K.pdfSkala(400, 595, 1), 400 / 595, 'sidan blir lika bred som ytan');
  assert.equal(K.pdfSkala(400, 595, 2), 800 / 595);
  assert.equal(K.pdfSkala(0, 595, 1), 1);
});

test('läget för OneDrive-statusen', () => {
  assert.equal(K.synkLage('Synkad med OneDrive', false, true, false), 'ok');
  assert.equal(K.synkLage('', false, true, false), 'ok');
  assert.equal(K.synkLage('', false, true, true), 'vantar', 'osparade ändringar');
  assert.equal(K.synkLage('Ej sparat i OneDrive ännu…', false, true, true), 'vantar');
  assert.equal(K.synkLage('Sparar i OneDrive…', false, true, true), 'sparar');
  assert.equal(K.synkLage('Hämtar från OneDrive…', false, true, false), 'sparar');
  assert.equal(K.synkLage('Krock med OneDrive', true, true, true), 'fel');
  assert.equal(K.synkLage('Kunde inte spara i OneDrive: nätverksfel', false, true, true), 'fel');
  assert.equal(K.synkLage('Synkad med OneDrive', false, false, false), 'lokal', 'inte kopplad');
});
