import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Alla e-postadresser, id:n och länkar är påhittade.
const json = (x) => JSON.parse(JSON.stringify(x));
const LAGER = 'platt@exempelforening.se', ADM = 'kassor@exempel.se', RES = 'ordf@exempel.se';

test('lagringskontot känns igen på namnet', () => {
  assert.equal(K.serUtSomLagringskonto(LAGER), true);
  assert.equal(K.serUtSomLagringskonto('Plätt@exempel.se'), true);
  assert.equal(K.serUtSomLagringskonto('lagring@exempel.se'), true);
  assert.equal(K.serUtSomLagringskonto(ADM), false);
  assert.equal(K.serUtSomLagringskonto(''), false);
});

test('lagringskontot sätter upp rollfilen utan att själv få någon roll', () => {
  const f = K.uppsattningsRollfil(' Kassor@Exempel.se ', RES, LAGER, '2026-12-29T10:00');
  assert.deepEqual(json(f.personer), [{ epost: ADM, roller: ['admin', 'kassor'] }, { epost: RES, roller: ['reservadmin'] }]);
  assert.equal(f.skrivratt, ADM);
  assert.equal(K.rollerFor(f, LAGER).length, 0);
  assert.match(f.logg[0].text, /uppsatt av lagringskontot/);
  assert.equal(f.logg[0].av, LAGER);
  // Filen går att läsa och ger systemadministratören skrivrätten och reserven läsrätt.
  const l = K.lasRollfil(json(f));
  assert.equal(K.behorighet(K.rollerFor(l, ADM)).data, 'write');
  assert.equal(K.harRoll(l, RES, 'reservadmin'), true);
});

test('reserven kan läggas till senare', () => {
  const f = K.uppsattningsRollfil(ADM, '', LAGER);
  assert.equal(f.personer.length, 1);
});

test('uppsättningen kräver riktiga och olika konton', () => {
  assert.throws(() => K.uppsattningsRollfil('', RES, LAGER), /systemadministratörens e-post/);
  assert.throws(() => K.uppsattningsRollfil(LAGER, RES, LAGER), /Lagringskontot ska inte ha någon roll/);
  assert.throws(() => K.uppsattningsRollfil(ADM, LAGER, LAGER), /Lagringskontot ska inte ha någon roll/);
  assert.throws(() => K.uppsattningsRollfil(ADM, ADM, LAGER), /annan person/);
  assert.throws(() => K.uppsattningsRollfil(ADM, 'inte-en-adress', LAGER), /inte giltig/);
});

test('delningslänken blir ett id för Graph enligt Microsofts exempel', () => {
  // Exemplet i Microsofts dokumentation för /shares.
  assert.equal(K.delningsId('https://onedrive.live.com/redir?resid=1231244193912!12&authKey=1201919!12921!1'),
    'u!aHR0cHM6Ly9vbmVkcml2ZS5saXZlLmNvbS9yZWRpcj9yZXNpZD0xMjMxMjQ0MTkzOTEyITEyJmF1dGhLZXk9MTIwMTkxOSExMjkyMSEx');
  // Utan utfyllnad, med - och _ i stället för + och /, och med svenska tecken som UTF-8.
  const id = K.delningsId('https://exempel.sharepoint.com/:f:/g/personal/x/Plätt?e=ab~?>');
  assert.doesNotMatch(id, /[=+/]/);
  const tillbaka = Buffer.from(id.slice(2).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  assert.equal(tillbaka, 'https://exempel.sharepoint.com/:f:/g/personal/x/Plätt?e=ab~?>');
});

test('en inklistrad länk tolkas som inbjudan eller delning', () => {
  assert.deepEqual(json(K.tolkaMapplank('  https://exempel.github.io/platt/#inbjudan=eyJkIjoiMSJ9 ')), { typ: 'inbjudan', slag: 'inbjudan', kod: 'eyJkIjoiMSJ9' });
  assert.equal(K.tolkaMapplank('https://1drv.ms/f/s!Aexempel').typ, 'delning');
  assert.equal(K.tolkaMapplank('https://exempelforening-my.sharepoint.com/:f:/g/personal/platt/EabC?e=1').typ, 'delning');
  assert.equal(K.tolkaMapplank('https://onedrive.live.com/?id=1&cid=2').typ, 'delning');
  assert.throws(() => K.tolkaMapplank(''), /Klistra in/);
  assert.throws(() => K.tolkaMapplank('Plätt'), /ingen länk/);
  assert.throws(() => K.tolkaMapplank('http://1drv.ms/f/s!A'), /ingen länk/);
  assert.throws(() => K.tolkaMapplank('https://exempel.se/sharepoint.com/x'), /inte till OneDrive/);
  assert.throws(() => K.tolkaMapplank('https://falsk-sharepoint.com.exempel.se/x'), /inte till OneDrive/);
});

const delad = (id, namn, drive, agare) => ({ id: 'lokal-' + id, name: namn, remoteItem: { id, name: namn, folder: {}, parentReference: { driveId: drive }, shared: { owner: { user: { displayName: agare } } } } });

test('listan över delade mappar tar bara med mappar', () => {
  const lista = K.deladeMappar([delad('a1', 'Plätt', 'd2', 'Föreningen'), { id: 'f1', name: 'kvitto.pdf', remoteItem: { id: 'f1', file: {}, parentReference: { driveId: 'd2' } } }]);
  assert.deepEqual(json(lista), [{ driveId: 'd2', id: 'a1', namn: 'Plätt', agare: 'Föreningen', sok: false }]);
  assert.deepEqual(json(K.deladeMappar(undefined)), []);
});

test('sökningen tar med andras mappar med Plätts namn, en gång var', () => {
  const egen = { id: 'e1', name: 'Plätt', folder: {}, parentReference: { driveId: 'min' } };
  const annan = { id: 'x1', name: 'Semesterbilder', folder: {}, parentReference: { driveId: 'd3' } };
  const lista = K.deladeMappar([egen, delad('a1', 'Plätt', 'd2', 'Föreningen'), delad('a1', 'Plätt', 'd2', 'Föreningen'), annan, delad('b1', 'Bokföring', 'd4', '')],
    { sok: true, egenDrive: 'min', namn: ['Plätt', 'Bokföring', 'Bokföring och underlag'] });
  assert.deepEqual(json(lista.map((m) => m.id)), ['a1', 'b1']);
  assert.equal(lista[0].sok, true);
});
