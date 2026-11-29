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
