import { test } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Allt är påhittat.
const json = (x) => JSON.parse(JSON.stringify(x));
const kr = (x) => Math.round(x * 100);
const personer = [{ epost: 'anna@exempel.se', namn: 'Anna Exempelsson' }, { epost: 'bo@exempel.se', namn: 'Bo Test' }, { epost: 'cia@exempel.se', namn: 'Cia Prov' }];

function medMote() {
  let s = K.tomStyrelse();
  const r = K.nyttMote(s, { typ: 'styrelse', datum: '2031-12-09', tid: '18:30', plats: 'Klubblokalen' });
  s = r.styr;
  // Punkterna får id första gången handlingarna förbereds.
  const m = K.medPunktIds(r.mote);
  s = Object.assign({}, s, { moten: s.moten.map((x) => (x.id === m.id ? m : x)) });
  return { s, m };
}

test('punkterna får unika id och behåller dem', () => {
  const { m } = medMote();
  const ids = json(m.paragrafer.map((p) => p.pid));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(json(K.medPunktIds(m).paragrafer.map((p) => p.pid)), ids);
});

test('underlag, beslutsförslag och bilagor på en punkt', () => {
  let { s, m } = medMote();
  const pid = m.paragrafer[4].pid; // Ekonomi
  s = K.andraPunkt(s, m.id, pid, { underlag: 'Kassören går igenom läget.', forslag: 'Styrelsen föreslås besluta att köpa nya mattor för högst 4 000 kr.' });
  s = K.laggTillBilaga(s, m.id, pid, { typ: 'lank', url: 'https://exempel.se/offert', namn: 'Offert' });
  s = K.laggTillBilaga(s, m.id, pid, { typ: 'fil', namn: 'Budget.pdf', odId: 'x1' });
  assert.throws(() => K.laggTillBilaga(s, m.id, pid, { typ: 'lank', url: 'http://osaker.se' }), /https/);
  assert.throws(() => K.laggTillBilaga(s, m.id, pid, { typ: 'okand' }), /Okänd/);
  const p = s.moten[0].paragrafer[4];
  assert.equal(p.underlag, 'Kassören går igenom läget.');
  assert.deepEqual(json(p.bilagor.map((b) => b.namn)), ['Offert', 'Budget.pdf']);
  s = K.taBortBilaga(s, m.id, pid, p.bilagor[0].id);
  assert.deepEqual(json(s.moten[0].paragrafer[4].bilagor.map((b) => b.namn)), ['Budget.pdf']);
  assert.equal(K.protokolltext(s.moten[0]), K.protokolltext(m), 'handlingarna påverkar inte protokollets text');
});

test('ögonblicksbild av ekonomin', () => {
  let ar = K.skapaAr({ start: '2031-01-01', ingaendeBalans: { 1930: kr(1000), 2067: kr(-1000) } });
  ar = K.bokfor(ar, { datum: '2031-02-01', text: 'Avgifter', rader: [{ konto: '1930', belopp: kr(3000) }, { konto: '3100', belopp: kr(-3000) }] }).ar;
  ar = K.bokfor(ar, { datum: '2031-03-01', text: 'Hyra', rader: [{ konto: '5010', belopp: kr(1200) }, { konto: '1930', belopp: kr(-1200) }] }).ar;
  ar = K.bokfor(ar, { datum: '2031-12-01', text: 'Hyra', rader: [{ konto: '5010', belopp: kr(500) }, { konto: '1930', belopp: kr(-500) }] }).ar;
  assert.deepEqual(json(K.ekonomiOgonblick(ar, '2031-06-30')), { datum: '2031-06-30', ar: '2031', intakter: kr(3000), kostnader: kr(1200), resultat: kr(1800), likvida: kr(2800) });
  let { s, m } = medMote();
  s = K.laggTillBilaga(s, m.id, m.paragrafer[4].pid, { typ: 'ekonomi', ekonomi: K.ekonomiOgonblick(ar, '2031-06-30') });
  assert.equal(s.moten[0].paragrafer[4].bilagor[0].namn, 'Ekonomin 2031-06-30');
  assert.match(K.paketText(s.moten[0], s), /intäkter 3\s000,00 kr, kostnader 1\s200,00 kr, resultat 1\s800,00 kr, likvida medel 2\s800,00 kr/);
});

test('skicka ut, läst och ändrat efter utskick', () => {
  let { s, m } = medMote();
  assert.throws(() => K.skickaUtPaket(s, m.id, 'anna@exempel.se', 't1'), /Lägg till underlag/);
  const pid = m.paragrafer[4].pid;
  s = K.andraPunkt(s, m.id, pid, { underlag: 'Läget i kassan.' });
  s = K.skickaUtPaket(s, m.id, 'Anna@Exempel.se', '2031-12-01T10:00');
  assert.equal(s.moten[0].paket.version, 1);
  assert.deepEqual(json(K.handlingarAttLasa(s, 'bo@exempel.se', '2031-12-02').map((h) => h.id)), [m.id]);
  s = K.markeraPaketLast(s, m.id, 'bo@exempel.se', '2031-12-02T09:00');
  assert.deepEqual(json(K.handlingarAttLasa(s, 'bo@exempel.se', '2031-12-02')), []);
  let st = K.paketStatus(s, m.id, personer);
  assert.deepEqual(json(st.lasta.map((x) => x.namn)), ['Bo Test']);
  assert.deepEqual(json(st.ejLasta.map((x) => x.namn)), ['Anna Exempelsson', 'Cia Prov']);
  assert.deepEqual(json(st.andrade), []);
  // Ändras något efter utskicket syns det, och efter ett nytt utskick ska alla läsa igen.
  s = K.andraPunkt(s, m.id, pid, { underlag: 'Läget i kassan, uppdaterat.' });
  assert.deepEqual(json(K.paketStatus(s, m.id, personer).andrade), [pid]);
  s = K.skickaUtPaket(s, m.id, 'anna@exempel.se', '2031-12-03T10:00');
  st = K.paketStatus(s, m.id, personer);
  assert.equal(st.version, 2);
  assert.deepEqual(json(st.aldre.map((x) => x.namn)), ['Bo Test']);
  assert.deepEqual(json(K.handlingarAttLasa(s, 'bo@exempel.se', '2031-12-04')), [{ id: m.id, typ: 'styrelse', datum: '2031-12-09', tid: '18:30', plats: 'Klubblokalen', andrat: true }]);
  assert.deepEqual(json(K.handlingarAttLasa(s, 'bo@exempel.se', '2031-12-10')), [], 'mötet har varit');
});

test('handlingarna syns under Väntar på dig och i påminnelsen', () => {
  let { s, m } = medMote();
  s = K.andraPunkt(s, m.id, m.paragrafer[4].pid, { underlag: 'Läget i kassan.' });
  s = K.skickaUtPaket(s, m.id, 'anna@exempel.se', '2031-12-01T10:00');
  const v = K.vantarPaMig(s, 'bo@exempel.se', { idag: '2031-12-02' });
  assert.equal(v.handlingar.length, 1);
  const p = K.paminnelseFor(s, personer[1], '', '2031-12-02');
  const mejl = K.paminnelseMejl(p, { lank: 'https://exempel.se/app' });
  assert.match(mejl.text, /Handlingar att läsa inför mötet:\n- Styrelsemöte 2031-12-09 https:\/\/exempel\.se\/app#mote=/);
});

test('stöd för beslutsförslag och förslag till beslut i protokollet', () => {
  let { s, m } = medMote();
  const pid = m.paragrafer[6].pid;
  assert.throws(() => K.sattStod(s, m.id, pid, 'bo@exempel.se', 'ja'), /inget beslutsförslag/);
  s = K.andraPunkt(s, m.id, pid, { forslag: 'Styrelsen föreslås besluta att köpa nya mattor.' });
  s = K.sattStod(s, m.id, pid, 'bo@exempel.se', 'ja', 't');
  s = K.sattStod(s, m.id, pid, 'cia@exempel.se', 'diskutera', 't');
  s = K.sattStod(s, m.id, pid, 'bo@exempel.se', 'nej', 't2');
  assert.deepEqual(json(K.stodFor(s, m.id, pid)), { ja: [], nej: ['bo@exempel.se'], diskutera: ['cia@exempel.se'] });
  s = K.sattStod(s, m.id, pid, 'bo@exempel.se', '', 't3');
  assert.deepEqual(json(K.stodFor(s, m.id, pid)), { ja: [], nej: [], diskutera: ['cia@exempel.se'] });
  assert.equal(K.beslutsText('Styrelsen föreslås besluta att köpa nya mattor.'), 'att köpa nya mattor.');
  assert.equal(K.beslutsText('Köpa mattor'), 'Köpa mattor');
  let r = K.forslagTillBeslut(s, m.id);
  assert.equal(r.antal, 1);
  assert.deepEqual(json(r.styr.moten[0].beslut), [{ text: 'att köpa nya mattor.', belopp: 0, verifikation: null, punkt: pid }]);
  r = K.forslagTillBeslut(r.styr, m.id);
  assert.equal(r.antal, 0, 'samma förslag läggs inte till två gånger');
});

test('mejl om handlingarna och AI-uppdraget', () => {
  let { s, m } = medMote();
  s = K.andraPunkt(s, m.id, m.paragrafer[6].pid, { forslag: 'att köpa mattor' });
  s = K.sparaPaketSammanfattning(s, m.id, 'Mattor ska köpas.');
  const mejl = K.paketMejl(s.moten[0], personer[1], { forening: 'Testföreningen', lank: 'https://exempel.se/app', fran: 'Anna' });
  assert.equal(mejl.amne, 'Handlingar till styrelsemöte 2031-12-09 i Testföreningen');
  assert.match(mejl.text, /^Hej Bo!/);
  assert.match(mejl.text, /I korthet:\nMattor ska köpas\./);
  assert.match(mejl.text, /7\. Beslut \(beslut\)/);
  assert.match(mejl.text, /#mote=/);
  assert.match(K.paketMejl(s.moten[0], personer[1], { andrat: true }).amne, /^Uppdaterade handlingar/);
  const u = K.paketSammanfattningUppdrag(s.moten[0], s);
  assert.match(u.text, /Beslutsförslag: att köpa mattor/);
});

test('kommentarer på en punkt och djuplänk', () => {
  let { s, m } = medMote();
  const mal = m.id + '/' + m.paragrafer[4].pid;
  s = K.laggTillKommentar(s, { typ: 'punkt', mal, text: '@Anna vad kostar det?', av: 'bo@exempel.se', tid: 't' }, personer);
  assert.equal(K.kommentarerFor(s, 'punkt', mal).length, 1);
  assert.equal(K.kommentarerTill(s, 'anna@exempel.se', '').length, 1);
  assert.deepEqual(json(K.tolkaDjuplank('#punkt=' + encodeURIComponent(mal))), { typ: 'punkt', id: mal });
});

test('läsningar och stöd sparas per person', () => {
  assert.deepEqual(json(K.normaliseraStyrelse({ paketsvar: [{ id: 'x' }] }).paketsvar), [{ id: 'x' }]);
  assert.deepEqual(json(K.tomStyrelse().paketsvar), []);
});
