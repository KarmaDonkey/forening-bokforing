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
