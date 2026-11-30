import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { K } from './ladda-karna.mjs';

// Påhittade SIE-filer. Inga riktiga föreningar, namn eller nummer.
const json = (x) => JSON.parse(JSON.stringify(x));
const eq = (a, b) => assert.deepEqual(json(a), json(b));
const utf8 = (s) => Array.from(new TextEncoder().encode(s));
const cp437 = (s) => Array.from(K.tillCp437(s));

const SIE4 = [
  '#FLAGGA 0',
  '#PROGRAM "Påhittat Bokföringsprogram" 2.1',
  '#FORMAT PC8',
  '#SIETYP 4',
  '#ORGNR 000000-0000',
  '#FNAMN "Exempelföreningen Lärkan"',
  '#RAR 0 20230701 20240630',
  '#RAR -1 20220701 20230630',
  '#KONTO 1930 "Företagskonto"',
  '#KONTO 2069 "Årets resultat"',
  '#KONTO 2010 "Eget kapital"',
  '#KONTO 3010 "Medlemsavgifter"',
  '#KONTO 5010 "Lokalhyra"',
  '#IB -1 1930 999.00',
  '#IB 0 1930 5000.00',
  '#IB 0 2010 -5000.00',
  '#UB 0 1930 5450.50',
  '#UB 0 2010 -5000.00',
  '#RES 0 3010 -1250.50',
  '#RES 0 5010 800.00',
  '#VER A 1 20230801 "Medlemsavgift \\"höst\\"" 20230802',
  '{',
  '#TRANS 1930 {} 1250.50',
  '#TRANS 3010 {} -1250.50',
  '}',
  '#VER "A" 2 20230905 "Lokalhyra"',
  '{',
  '#TRANS 5010 {1 "Ungdom"} 800',
  '#TRANS 1930 {} -800.00',
  '#BTRANS 1930 {} -80.00',
  '}'
].join('\r\n');

describe('SIE-inläsning', () => {
  test('avkodar PC8 (CP437), Windows-1252 och UTF-8', () => {
    const a = K.sieAvkoda(cp437('#FNAMN "Åkerö"'));
    eq([a.text, a.kodning], ['#FNAMN "Åkerö"', 'PC8 (CP437)']);
    const w = K.sieAvkoda([0x23, 0x41, 0x20, 0xC5, 0x6B, 0x65, 0x72, 0xF6]);
    eq([w.text, w.kodning], ['#A Åkerö', 'Windows-1252']);
    const u = K.sieAvkoda([0xEF, 0xBB, 0xBF].concat(utf8('#A Åkerö')));
    eq([u.text, u.kodning], ['#A Åkerö', 'UTF-8']);
  });
  test('delar rader i fält med citat och objektlistor', () => {
    eq(K.sieFalt('#TRANS 5010 {1 "Ung {d}om"} 800 "a \\"b\\""'), ['#TRANS', '5010', { lista: '1 "Ung {d}om"' }, '800', 'a "b"']);
  });
  test('belopp blir ören', () => {
    eq(['12', '12.5', '-12.50', '0,05', '1.005', 'x', ''].map(K.sieOre), [1200, 1250, -1250, 5, 101, null, null]);
  });
  test('tolkar en SIE 4-fil', () => {
    const t = K.tolkaSie(SIE4, 'lärkan.se');
    eq([t.sietyp, t.program, t.foretag, t.start, t.slut], [4, 'Påhittat Bokföringsprogram 2.1', 'Exempelföreningen Lärkan', '2023-07-01', '2024-06-30']);
    eq(t.ingaendeBalans, { 1930: 500000, 2010: -500000 });
    eq(t.verifikationer.map((v) => [v.nr, v.datum, v.text]), [[1, '2023-08-01', 'Medlemsavgift "höst"'], [2, '2023-09-05', 'Lokalhyra']]);
    eq(t.verifikationer[1].rader, [{ konto: '5010', belopp: 80000, objekt: '1 "Ungdom"' }, { konto: '1930', belopp: -80000 }]);
    eq(t.avvikelser, []);
    assert.equal(t.varningar.length, 3);
    assert.match(t.varningar.join(' '), /fler år/);
    assert.match(t.varningar.join(' '), /1 borttagen transaktion/);
    assert.match(t.varningar.join(' '), /1 transaktion har kostnadsställe/);
    eq(t.kontoplan.map((k) => k.nr), ['1930', '2010', '2069', '3010', '5010']);
  });
  test('arkivkopian blir ett låst år som är giltigt och har filens saldon', () => {
    const t = K.tolkaSie(SIE4, 'lärkan.se');
    const ar = K.sieArkivAr(t, { inlast: '2024-09-01' });
    eq([ar.start, ar.slut, ar.lastTom, K.arNamn(ar), ar.grovkopia.kalla, ar.grovkopia.fil], ['2023-07-01', '2024-06-30', '2024-06-30', '2023/24', 'sie', 'lärkan.se']);
    eq(K.valideraAr(ar), []);
    const s = K.saldon(ar);
    eq([s['1930'], s['3010'], s['5010']], [545050, -125050, 80000]);
    assert.equal(K.arkivKalla(ar), 'SIE-fil');
    assert.equal(K.arkivKalla({ grovkopia: {} }), 'Excel');
    assert.equal(K.arsrapportStatus(ar), 'Arkivkopia från SIE-fil');
  });
  test('nästa räkenskapsår får ingående balans från SIE-året', () => {
    const nytt = K.arFranArkiv(K.sieArkivAr(K.tolkaSie(SIE4, 'x.se')));
    eq([nytt.start, nytt.slut], ['2024-07-01', '2025-06-30']);
    eq(nytt.ingaendeBalans, { 1930: 545050, 2010: -500000, 2069: -45050 });
  });
  test('avvikelser: verifikation som inte går ihop och UB som inte stämmer', () => {
    const t = K.tolkaSie(['#RAR 0 20230101 20231231', '#IB 0 1930 100', '#IB 0 2010 -100', '#UB 0 1930 200', '#VER A 7 20230105 "Fel"', '{', '#TRANS 1930 {} 50', '#TRANS 3010 {} -40', '}', '#VER A 8 20240105 "Sent"', '{', '}'].join('\n'), 'x.se');
    assert.match(t.avvikelser.join(' | '), /Verifikation A 7 går inte ihop: skillnaden är 10,00 kr/);
    assert.match(t.avvikelser.join(' | '), /Verifikation A 8 \(2024-01-05\) ligger utanför räkenskapsåret/);
    assert.match(t.avvikelser.join(' | '), /Verifikation A 8 har inga transaktioner/);
    assert.match(t.avvikelser.join(' | '), /Konto 1930: utgående balans i filen är 200,00 kr, men verifikationerna ger 150,00 kr/);
    eq(K.valideraAr(K.sieArkivAr(t)), []);
  });
  test('flera serier numreras i datumordning med serien i texten', () => {
    const t = K.tolkaSie(['#RAR 0 20230101 20231231', '#VER B 1 20230301 "Kvitto"', '{', '#TRANS 5010 {} 1', '#TRANS 1930 {} -1', '}', '#VER A 1 20230201 "Avgift"', '{', '#TRANS 1930 {} 2', '#TRANS 3010 {} -2', '}'].join('\n'), 'x.se');
    eq(t.verifikationer.map((v) => [v.nr, v.text, v.ursprung]), [[1, 'A 1: Avgift', 'A 1'], [2, 'B 1: Kvitto', 'B 1']]);
  });
  test('SIE typ 1–3: bara saldon blir en verifikation för årets förändring', () => {
    const t = K.tolkaSie(['#SIETYP 2', '#RAR 0 20220101 20221231', '#IB 0 1930 1000', '#IB 0 2010 -1000', '#UB 0 1930 1300', '#UB 0 2010 -1000', '#RES 0 3010 -500', '#RES 0 5010 200'].join('\n'), 'saldon.se');
    assert.equal(t.baraSaldon, true);
    eq(t.verifikationer[0].rader, [{ konto: '1930', belopp: 30000 }, { konto: '3010', belopp: -50000 }, { konto: '5010', belopp: 20000 }]);
    eq(t.avvikelser, []);
    const s = K.saldon(K.sieArkivAr(t));
    eq([s['1930'], s['3010']], [130000, -50000]);
  });
  test('utan #RAR används verifikationernas kalenderår', () => {
    const t = K.tolkaSie('#VER A 1 20210510 "X"\n{\n#TRANS 1930 {} 1\n#TRANS 3010 {} -1\n}', 'x.se');
    eq([t.start, t.slut], ['2021-01-01', '2021-12-31']);
    assert.match(t.varningar[0], /Kalenderåret 2021/);
  });
  test('en fil som inte är SIE ger fel', () => {
    assert.throws(() => K.tolkaSie('Datum;Belopp\n2023-01-01;100', 'x.csv'), /ingen SIE-fil/);
    assert.throws(() => K.tolkaSie('#FLAGGA 0', 'x.se'), /räkenskapsår/);
  });
  test('export och inläsning ger samma bokföring', () => {
    let ar = K.skapaAr({ start: '2030-01-01', ingaendeBalans: { 1930: 100000, 2069: -100000 } });
    ar = K.bokfor(ar, { datum: '2030-02-01', text: 'Lokalhyra "februari" åäö', rader: [{ konto: '5010', belopp: 12345 }, { konto: '1930', belopp: -12345 }] }).ar;
    ar = K.bokfor(ar, { datum: '2030-03-01', text: 'Avgifter', rader: [{ konto: '1930', belopp: 50000 }, { konto: '3100', belopp: -50000 }] }).ar;
    const fil = K.tillCp437(K.sieExport(ar, { forening: { namn: 'Påhittad' } }));
    const t = K.tolkaSie(K.sieAvkoda(Array.from(fil)).text, 'export.se');
    eq(t.avvikelser, []);
    const kopia = K.sieArkivAr(t);
    eq(K.saldon(kopia), K.saldon(ar));
    eq(kopia.verifikationer.map((v) => [v.nr, v.datum, v.text]), ar.verifikationer.map((v) => [v.nr, v.datum, v.text]));
  });
  test('krock med år som finns', () => {
    const lista = { 2023: { start: '2023-01-01', slut: '2023-12-31' }, 2022: { start: '2022-01-01', slut: '2022-12-31', grovkopia: {} } };
    eq(K.arkivKrock(lista, '2022-01-01', '2022-12-31'), { id: '2022', ersatter: true, krock: null });
    eq(K.arkivKrock(lista, '2023-07-01', '2024-06-30'), { id: '2023/24', ersatter: false, krock: '2023' });
    eq(K.arkivKrock(lista, '2021-01-01', '2021-12-31'), { id: '2021', ersatter: false, krock: null });
  });
});
