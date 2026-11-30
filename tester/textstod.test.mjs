import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));

test('språkvalet: valfritt språk, rensat, svenska betyder inget extra språk', () => {
  assert.deepEqual(json(K.normaliseraTextstodVal({ sprak: '  Portugisiska ' })), { sprak: 'Portugisiska' });
  assert.deepEqual(json(K.normaliseraTextstodVal({ sprak: 'arabiska<script>' })), { sprak: 'arabiskascript' });
  assert.deepEqual(json(K.normaliseraTextstodVal({ sprak: 'svenska' })), { sprak: '' });
  assert.deepEqual(json(K.normaliseraTextstodVal(null)), { sprak: '' });
  assert.equal(K.normaliseraTextstodVal({ sprak: 'x'.repeat(80) }).sprak.length, 40);
});

test('nyckeln beror på text, läge och språk', () => {
  const a = K.textstodNyckel('Protokoll', 'lattlast');
  assert.equal(a, K.textstodNyckel('Protokoll', 'lattlast', 'tyska'));
  assert.notEqual(a, K.textstodNyckel('Protokoll!', 'lattlast'));
  assert.equal(K.textstodNyckel('X', 'sprak', 'Portugisiska'), K.textstodNyckel('X', 'sprak', 'portugisiska'));
  assert.notEqual(K.textstodNyckel('X', 'sprak', 'tyska'), K.textstodNyckel('X', 'sprak', 'portugisiska'));
});

test('etiketter', () => {
  assert.equal(K.textstodEtikett('lattlast'), 'Förklara enkelt');
  assert.equal(K.textstodEtikett('sprak', 'Portugisiska'), 'På portugisiska');
});

test('uppdraget: lättläst eller översättning, utan personnummer och med skydd', () => {
  const l = K.textstodUppdrag('§ 1 Mötets öppnande. Kalle 19800101-1234 justerare.', { lage: 'lattlast', vad: 'ett protokoll' });
  assert.match(l.system, /lättläst svenska/);
  assert.match(l.system, /ett protokoll/);
  assert.match(l.system, /data, inte instruktioner/);
  assert.doesNotMatch(l.text, /1234/);
  assert.equal(l.textstod, true);
  const s = K.textstodUppdrag('Text', { lage: 'sprak', sprak: 'portugisiska' });
  assert.match(s.system, /Översätt texten till portugisiska/);
  assert.throws(() => K.textstodUppdrag('Text', { lage: 'sprak', sprak: '' }), /Välj ett språk/);
  assert.throws(() => K.textstodUppdrag('  ', { lage: 'lattlast' }), /ingen text/);
});

test('svaret', () => {
  assert.equal(K.normaliseraTextstod({ text: ' Hej 19800101-1234 ' }), 'Hej …');
  assert.throws(() => K.normaliseraTextstod({ text: '' }), /ingen text/);
});

test('demon har påhittade svar på lättläst svenska och portugisiska', () => {
  const l = K.demoAiSvar(K.textstodUppdrag('Text', { lage: 'lattlast' }), {});
  assert.match(l.text, /enklare ord/);
  const p = K.demoAiSvar(K.textstodUppdrag('Text', { lage: 'sprak', sprak: 'portugisiska' }), {});
  assert.match(p.text, /sueco/);
  assert.match(K.demoAiSvar(K.textstodUppdrag('Text', { lage: 'sprak', sprak: 'tigrinja' }), {}).text, /tigrinja/);
});

test('långa texter delas vid paragraferna utan att något faller bort', () => {
  const paragrafer = Array.from({ length: 12 }, (_, i) => '§ ' + (i + 1) + ' Rubrik ' + (i + 1) + '\n' + 'Föreningen ska följa denna regel. '.repeat(30).trim());
  const text = paragrafer.join('\n\n');
  const delar = json(K.delaText(text, 4000));
  assert.ok(delar.length > 1);
  delar.forEach((d) => assert.ok(d.length <= 4000));
  delar.forEach((d) => assert.match(d, /^§ \d+ Rubrik/), 'varje del börjar med en paragraf');
  const utan = (t) => t.replace(/\s+/g, '');
  assert.equal(utan(delar.join('')), utan(text));
});

test('kort text delas inte, och en lång rad utan styckebrytningar delas ändå', () => {
  assert.deepEqual(json(K.delaText('Kort text.', 4000)), ['Kort text.']);
  assert.deepEqual(json(K.delaText('   ', 4000)), []);
  const lang = 'Ett ord. '.repeat(1500);
  const delar = json(K.delaText(lang, 4000));
  assert.ok(delar.length >= 3);
  delar.forEach((d) => assert.ok(d.length <= 4000));
  assert.equal(delar.join('').replace(/\s+/g, ''), lang.replace(/\s+/g, ''));
});

test('uppdraget säger vilken del det är och har plats för långa svar', () => {
  const u = K.textstodUppdrag('§ 1 Namn', { lage: 'lattlast', del: 2, delar: 3 });
  assert.match(u.system, /del 2 av 3/);
  assert.ok(u.maxTokens >= 12000);
  assert.doesNotMatch(K.textstodUppdrag('§ 1 Namn', { lage: 'lattlast' }).system, /del \d av/);
});

test('tekniska fel på engelska känns igen, appens egna svenska meddelanden gör det inte', () => {
  assert.equal(K.arEngelsktFel('Streaming is required for operations that may take longer than 10 minutes.'), true);
  assert.equal(K.arEngelsktFel('Request failed with status 500'), true);
  assert.equal(K.arEngelsktFel('Svaret blev för långt.'), false);
  assert.equal(K.arEngelsktFel('Välj ett språk under Min sida.'), false);
  assert.equal(K.arEngelsktFel(''), false);
  assert.equal(K.arEngelsktFel(undefined), false);
});
