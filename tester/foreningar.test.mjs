import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = x => JSON.parse(JSON.stringify(x));
const forsta = { mapp: { id: 'A' }, rot: { id: 'AR' }, lage: 'agare', namn: 'Testföreningen', claude: { nyckel: 'x' } };

test('flera föreningar: den första ligger överst, fler under foreningar', () => {
  assert.deepEqual(json(K.appinstallningarFor(forsta, '')), json(forsta));
  const tom = json(K.appinstallningarFor(forsta, 'f2'));
  assert.equal(tom.mapp, null); assert.equal(tom.rot, null); assert.equal(tom.lage, null);
  assert.deepEqual(tom.claude, { nyckel: 'x' }, 'personliga inställningar delas');
  let raw = K.appinstallningarAndring(forsta, 'f2', { mapp: { id: 'B' }, lage: 'agare', namn: 'Andra föreningen', bild: 'b.png' });
  assert.equal(raw.mapp.id, 'A', 'den första föreningen rörs inte');
  assert.equal(raw.foreningar.f2.mapp.id, 'B');
  assert.equal(raw.bild, 'b.png', 'bilden är personlig');
  assert.equal(K.appinstallningarFor(raw, 'f2').mapp.id, 'B');
  raw = K.appinstallningarAndring(raw, '', { lage: 'medarbetare' });
  assert.equal(raw.lage, 'medarbetare'); assert.equal(raw.foreningar.f2.lage, 'agare');
  assert.deepEqual(json(K.foreningarIInstallningar(raw)), [{ id: '', namn: 'Testföreningen' }, { id: 'f2', namn: 'Andra föreningen' }]);
  raw.foreningar.f2 = { borttagen: true };
  assert.deepEqual(json(K.foreningarIInstallningar(raw)).map(f => f.id), ['']);
  assert.deepEqual(json(K.foreningarIInstallningar({})), []);
});
