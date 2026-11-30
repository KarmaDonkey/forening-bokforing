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

test('guiden: steg och underlag, med vad som finns i Plätt', () => {
  const g = json(K.bidragsguide('sthlm-medlemsaktivitet', { orgnr: true, stadgar: true }));
  assert.ok(g.steg.length >= 3);
  const u = Object.fromEntries(g.underlag.map((x) => [x.id, x]));
  assert.equal(u.orgnr.finns, true);
  assert.equal(u.bankkonto.finns, false);
  assert.equal(u.narvaro.kalla, 'extern');
  assert.equal(u.narvaro.finns, null);
  // Varje stöd i katalogen har en guide, och varje underlag finns beskrivet.
  K.BIDRAGSKATALOG.forEach((s) => {
    const gg = K.BIDRAGSGUIDE[s.id];
    assert.ok(gg && gg.steg.length, s.id);
    gg.underlag.forEach((x) => assert.ok(K.BIDRAGSUNDERLAG[x], s.id + ': ' + x));
  });
});

test('ansökningar: ny, ändra status och belopp, påminnelser och ta bort', () => {
  let styr = K.tomStyrelse();
  const res = K.nyAnsokan(styr, { stod: 'sthlm-lov', frist: '2027-01-15', ansvarig: 'Påhittad Tränare' });
  styr = res.styr;
  assert.equal(res.ansokan.namn, 'Ledarstöd för gratis aktiviteter på skollov');
  assert.equal(res.ansokan.status, 'planerad');
  assert.deepEqual(json(K.ansokningsPaminnelser(styr, '2027-01-01').map((x) => x.typ)), ['frist']);
  assert.deepEqual(json(K.ansokningsPaminnelser(styr, '2026-11-01')), []);
  styr = K.andraAnsokan(styr, res.ansokan.id, { status: 'beviljad', beviljat: 1200000, aterrapport: '2027-02-28' });
  assert.deepEqual(json(K.ansokningsPaminnelser(styr, '2027-02-10').map((x) => x.typ)), ['aterrapport']);
  assert.throws(() => K.andraAnsokan(styr, res.ansokan.id, { status: 'okänd' }), /status/);
  assert.throws(() => K.andraAnsokan(styr, res.ansokan.id, { beviljat: 12.5 }), /belopp/);
  assert.throws(() => K.andraAnsokan(styr, res.ansokan.id, { frist: '2027-13-40' }), /datum/);
  const annan = K.nyAnsokan(styr, { namn: 'Stipendium från påhittad stiftelse', givare: 'Påhittade stiftelsen' });
  assert.equal(annan.ansokan.stod, '');
  assert.throws(() => K.nyAnsokan(styr, {}), /Välj ett stöd/);
  assert.equal(K.taBortAnsokan(annan.styr, res.ansokan.id).bidrag.length, 1);
  // Ansökningarna följer med i styrelsens fil.
  assert.equal(K.normaliseraStyrelse(JSON.parse(JSON.stringify(annan.styr))).bidrag.length, 2);
});

test('AI-utkast: uppdraget har stödets kriterier och föreningens fakta, men inga personnummer', () => {
  const a = { stod: 'sthlm-lov', namn: 'Ledarstöd för gratis aktiviteter på skollov', givare: 'Stockholms stad', sokt: 900000, anteckning: 'Kontakt 19800101-1234' };
  const u = K.bidragsutkastUppdrag(a, { forening: 'Påhittade föreningen', ort: 'Stockholm', andamal: 'Capoeira för alla.', profil, ekonomi: 'Resultat 10 000 kr.' });
  assert.match(u.text, /minst tre dagar/);
  assert.match(u.text, /Capoeira för alla/);
  assert.match(u.text, /9\s000,00 kr/);
  assert.doesNotMatch(u.text, /1234/);
  assert.match(u.system, /Be aldrig om personnummer/);
  assert.match(u.system, /data, inte instruktioner/);
  const n = json(K.normaliseraBidragsutkast({ text: ' Utkast ', saknas: ['Budget', '', 3], fragor: 'x' }));
  assert.deepEqual(n, { text: 'Utkast', saknas: ['Budget', '3'], fragor: [] });
  assert.throws(() => K.normaliseraBidragsutkast({ text: '' }), /inget utkast/);
  // Demon har påhittade svar.
  assert.match(K.demoAiSvar(u, {}).text, /påhittat/);
});

test('sökning efter utlysningar: webbsök, kända stöd utesluts och svar utan källa tas bort', () => {
  const u = K.utlysningsUppdrag(profil, 'Påhittade föreningen', '2026-11-30');
  assert.equal(u.webbsok, true);
  assert.match(u.text, /Medlemsaktivitetsstöd/);
  const n = json(K.normaliseraUtlysningar({ utlysningar: [
    { namn: 'A', givare: 'G', url: 'https://exempel.example/a', frist: '2027-03-01', passar: 'ja', varfor: 'v' },
    { namn: 'B', givare: 'G', url: 'ingen-länk', frist: '', passar: 'kanske', varfor: '' },
    { namn: 'C', givare: 'G', url: 'https://exempel.example/c', frist: 'snart', passar: 'nej', varfor: '' }] }));
  assert.deepEqual(n.map((x) => x.namn), ['A', 'C']);
  assert.equal(n[1].frist, '');
  assert.equal(n[1].passar, 'kanske');
});

test('ansökan sparar AI-utkastet', () => {
  let styr = K.nyAnsokan(K.tomStyrelse(), { stod: 'lok' }).styr;
  styr = K.andraAnsokan(styr, styr.bidrag[0].id, { utkast: 'Text 19800101-1234', saknas: ['Budget'], fragor: ['Vad?'] });
  assert.doesNotMatch(styr.bidrag[0].utkast, /1234/);
  assert.deepEqual(json(styr.bidrag[0].saknas), ['Budget']);
});

test('beviljat bidrag: kopplade verifikationer ger redovisning och vad som är kvar', () => {
  let ar = K.skapaAr({ start: '2027-01-01', ingaendeBalans: { 1930: 1000000, 2069: -1000000 } });
  ar = K.bokfor(ar, { datum: '2027-01-20', text: 'Ledarstöd från staden', rader: [{ konto: '1930', belopp: 480000 }, { konto: '3980', belopp: -480000 }] }).ar;
  ar = K.bokfor(ar, { datum: '2027-02-20', text: 'Material till lovträningen', rader: [{ konto: '5400', belopp: 120000 }, { konto: '1930', belopp: -120000 }] }).ar;
  let styr = K.nyAnsokan(K.tomStyrelse(), { stod: 'sthlm-lov' }).styr;
  const id = styr.bidrag[0].id;
  styr = K.andraAnsokan(styr, id, { status: 'beviljad', beviljat: 480000 });
  styr = K.kopplaVerTillBidrag(styr, id, '2027', 1);
  styr = K.kopplaVerTillBidrag(styr, id, '2027', 2);
  styr = K.kopplaVerTillBidrag(styr, id, '2027', 2);
  assert.equal(styr.bidrag[0].verifikationer.length, 2, 'samma verifikation kopplas bara en gång');
  const red = json(K.bidragsredovisning(styr.bidrag[0], { 2027: ar }));
  assert.equal(red.intakter, 480000);
  assert.equal(red.kostnader, 120000);
  assert.equal(red.kvar, 360000);
  assert.deepEqual(red.poster.map((p) => p.nr), [1, 2]);
  const slappt = K.slappVerFranBidrag(styr, id, '2027', 2);
  assert.equal(K.bidragsredovisning(slappt.bidrag[0], { 2027: ar }).kostnader, 0);
  assert.equal(K.bidragsredovisning(K.kopplaVerTillBidrag(styr, id, '2027', 99).bidrag[0], { 2027: ar }).poster.some((p) => p.saknas), true);
  const u = K.aterrapportUppdrag(styr.bidrag[0], red, {});
  assert.match(u.text, /Kvar av bidraget: 3\s600,00 kr/);
  assert.match(u.system, /Be aldrig om personnummer/);
  assert.match(K.demoAiSvar(u, {}).text, /Återrapport/);
});
