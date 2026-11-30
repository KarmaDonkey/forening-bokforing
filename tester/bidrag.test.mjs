import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// En påhittad förening i Stockholm.
const json = (x) => JSON.parse(JSON.stringify(x));
const profil = { kommun: 'Stockholm', rfMedlem: true, kultur: true, traningarPerVecka: 2, veckorPerAr: 36, medlemmar7_12: 14, medlemmar13_20: 6,
  deltagare7_12: 10, deltagare13_20: 4, avgift7_12: 130000, avgift13_20: 150000, lovVeckor: 2, lovTimmarPerVecka: 6, lovLedare: 2 };
const hitta = (koll, id) => koll.find((x) => x.id === id);

test('profilen normaliseras: tal, ja/nej/vet inte och listan över ej aktuella', () => {
  const p = json(K.normaliseraBidragsprofil({ kommun: ' Stockholm ', rfMedlem: 'x', traningarPerVecka: '3', medlemmar7_12: -5, veckorPerAr: 0, ejAktuella: ['lok', 3] }));
  assert.equal(p.kommun, 'Stockholm');
  assert.equal(p.rfMedlem, null);
  assert.equal(p.traningarPerVecka, 3);
  assert.equal(p.medlemmar7_12, 0);
  assert.equal(p.veckorPerAr, 36);
  assert.deepEqual(p.ejAktuella, ['lok']);
});

test('medlemsaktivitetsstödet räknas på aktiviteter och tak per medlem', () => {
  const x = hitta(K.bidragskoll(profil, '2026-11-30'), 'sthlm-medlemsaktivitet');
  assert.equal(x.passar, 'ja');
  // 7–12: min(10×72, 14×40)=560 à 3,50; 13–20: min(4×72, 6×120)=288 à 13,80; plus 5 000 kr.
  assert.equal(x.belopp, 500000 + 560 * 350 + 288 * 1380);
  assert.equal(x.frist, '2027-02-25');
});

test('under 20 medlemmar 7–20 år: kanske, och tillägget för låga avgifter passar inte', () => {
  const koll = K.bidragskoll(Object.assign({}, profil, { medlemmar7_12: 5, medlemmar13_20: 2 }), '2026-11-30');
  assert.equal(hitta(koll, 'sthlm-medlemsaktivitet').passar, 'kanske');
  assert.equal(hitta(koll, 'sthlm-laga-avgifter').passar, 'nej');
});

test('låga avgifter, lov och lokal', () => {
  const koll = K.bidragskoll(Object.assign({}, profil, { egenLokal: true, lokalkostnad: 4000000, lokalDagarPerVecka: 5 }), '2026-11-30');
  const lag = hitta(koll, 'sthlm-laga-avgifter');
  assert.equal(lag.passar, 'ja');
  assert.equal(lag.belopp, 560 * 150 + 288 * 250);
  assert.equal(hitta(koll, 'sthlm-lov').belopp, 2 * Math.min(20000 * 6 * 2, 1000000));
  assert.equal(hitta(koll, 'sthlm-lokal').belopp, Math.min(3000000 + 60000 * 20, 3600000));
  assert.equal(hitta(K.bidragskoll(Object.assign({}, profil, { avgift7_12: 300000, avgift13_20: 300000 }), '2026-11-30'), 'sthlm-laga-avgifter').passar, 'nej');
});

test('en förening utanför Stockholm får inte stadens stöd, men LOK om den är med i RF', () => {
  const koll = K.bidragskoll(Object.assign({}, profil, { kommun: 'Uppsala' }), '2026-11-30');
  assert.equal(hitta(koll, 'sthlm-medlemsaktivitet').passar, 'nej');
  assert.equal(hitta(koll, 'lok').passar, 'ja');
  assert.equal(hitta(K.bidragskoll(Object.assign({}, profil, { rfMedlem: false }), '2026-11-30'), 'lok').passar, 'nej');
});

test('nästa frist, sortering och summering', () => {
  assert.equal(K.nastaBidragsfrist(['02-25', '08-25'], '2026-11-30'), '2027-02-25');
  assert.equal(K.nastaBidragsfrist(['02-25', '08-25'], '2026-03-01'), '2026-08-25');
  assert.equal(K.nastaBidragsfrist([], '2026-03-01'), null);
  const koll = K.bidragskoll(profil, '2026-11-30');
  const ordning = { ja: 0, kanske: 1, nej: 2 };
  for (let i = 1; i < koll.length; i++) assert.ok(ordning[koll[i - 1].passar] <= ordning[koll[i].passar]);
  const sum = K.bidragssummering(koll);
  assert.equal(sum.summa, koll.filter((x) => x.passar === 'ja').reduce((s, x) => s + (x.belopp || 0), 0));
  assert.equal(sum.nasta.frist, '2027-01-15');
});

test('ej aktuella stöd hamnar sist och räknas inte', () => {
  const koll = K.bidragskoll(Object.assign({}, profil, { ejAktuella: ['sthlm-medlemsaktivitet'] }), '2026-11-30');
  assert.equal(koll[koll.length - 1].id, 'sthlm-medlemsaktivitet');
  assert.equal(K.bidragssummering(koll).summa, K.bidragssummering(K.bidragskoll(profil, '2026-11-30')).summa - hitta(K.bidragskoll(profil, '2026-11-30'), 'sthlm-medlemsaktivitet').belopp);
});

test('frister inom 30 dagar för påminnelser', () => {
  const koll = K.bidragskoll(profil, '2027-01-01');
  assert.deepEqual(json(K.bidragsfristerInom(koll, '2027-01-01', 30).map((x) => x.id)), ['sthlm-lov']);
});

test('katalogen: varje stöd har källa, givare och en giltig typ', () => {
  K.BIDRAGSKATALOG.forEach((s) => {
    assert.match(s.kalla, /^https:\/\//, s.id);
    assert.ok(s.givare && s.namn && s.kort && s.sokVar, s.id);
    assert.ok(['kommun', 'rf', 'kultur', 'stiftelse', 'ovrigt'].includes(s.typ), s.id);
    (s.frister || []).forEach((f) => assert.match(f, /^\d{2}-\d{2}$/, s.id));
  });
  assert.match(K.BIDRAG_KONTROLLERAD, /^\d{4}-\d{2}-\d{2}$/);
});
