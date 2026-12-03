import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

test('inklistrade bilder och PDF:er får namn med datum och tid', () => {
  assert.equal(K.inklistratNamn('image.png', 'image/png', '2026-12-03T21:30'), 'Inklistrad bild 2026-12-03 21.30.png');
  assert.equal(K.inklistratNamn('', 'image/jpeg', '2026-12-03T21:30'), 'Inklistrad bild 2026-12-03 21.30.jpg');
  assert.equal(K.inklistratNamn('', 'application/pdf', '2026-12-03T08:05'), 'Inklistrad PDF 2026-12-03 08.05.pdf');
  assert.equal(K.inklistratNamn('blob', 'image/heic', '2026-12-03T08:05'), 'Inklistrad bild 2026-12-03 08.05.heic');
  assert.equal(K.inklistratNamn('Screenshot 2.png', 'image/png', '2026-12-03T08:05'), 'Inklistrad bild 2026-12-03 08.05.png');
});

test('ett riktigt filnamn behålls', () => {
  assert.equal(K.inklistratNamn('Faktura 123.pdf', 'application/pdf', '2026-12-03T21:30'), 'Faktura 123.pdf');
  assert.equal(K.inklistratNamn('kvitto-musik.jpg', 'image/jpeg', '2026-12-03T21:30'), 'kvitto-musik.jpg');
});

test('rader från banken eller Excel känns igen, en enstaka textrad inte', () => {
  assert.equal(K.arTabelltext('2026-12-01\tSwish\t-64,00'), true);
  assert.equal(K.arTabelltext('rad 1\nrad 2'), true);
  assert.equal(K.arTabelltext('bara en rad'), false);
  assert.equal(K.arTabelltext(''), false);
});
