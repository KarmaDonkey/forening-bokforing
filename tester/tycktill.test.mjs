import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
test('mejlet till supporten har typ, text och tekniska uppgifter, men inga personnummer', () => {
  const m = K.supportMejl({ typ: 'fel', text: 'Knappen fungerar inte. Mitt pnr 19800101-1234', version: '1.98-test.10', kanal: 'testversionen', sida: 'Bidragskollen', enhet: 'Safari på iPhone/iPad', roll: 'Kassör', tid: '2026-11-30 22:00' });
  assert.equal(m.till, K.SUPPORTADRESS);
  assert.equal(m.amne, 'Plätt – Något fungerar inte (1.98-test.10)');
  assert.match(m.text, /Knappen fungerar inte/);
  assert.doesNotMatch(m.text, /1234/);
  assert.match(m.text, /Sida: Bidragskollen/);
  assert.match(m.text, /inga uppgifter om föreningen/);
  assert.match(K.mailtoLank(m), /^mailto:plattsupport%40kitsor\.se\?subject=/);
});

test('okänd typ blir förslag, och tom text får en platshållare', () => {
  const m = K.supportMejl({ typ: 'x' });
  assert.match(m.amne, /Förslag/);
  assert.match(m.text, /Skriv här/);
});

test('enheten beskrivs bara med webbläsare och operativsystem', () => {
  assert.equal(K.enhetFran('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'), 'Safari på iPhone/iPad');
  assert.equal(K.enhetFran('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0'), 'Edge på Windows');
  assert.equal(K.enhetFran('Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0'), 'Firefox på Linux');
  assert.equal(K.enhetFran(''), 'annan webbläsare på annat');
});

test('föreningens namn och org.nr följer med när de skickas in, annars inte', () => {
  const med = K.supportMejl({ typ: 'fraga', text: 'Hej', forening: { namn: 'Påhittade föreningen', orgnr: '000000-0000' } });
  assert.match(med.text, /Förening: Påhittade föreningen \(org\.nr 000000-0000\)/);
  assert.doesNotMatch(med.text, /inga uppgifter om föreningen/);
  assert.match(med.info, /^Förening:/);
  const utanOrg = K.supportMejl({ text: 'Hej', forening: { namn: 'Påhittade föreningen' } });
  assert.match(utanOrg.text, /Förening: Påhittade föreningen\n/);
  const utan = K.supportMejl({ text: 'Hej', forening: null });
  assert.doesNotMatch(utan.text, /Förening:/);
  assert.match(utan.text, /inga uppgifter om föreningen/);
});
