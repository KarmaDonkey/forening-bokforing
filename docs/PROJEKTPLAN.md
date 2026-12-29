# Föreningsbokföring – projektplan

Ett enkelt bokföringsverktyg för en liten ideell förening (capoeira, ca 15 medlemmar).
Först för vår egen förening; i andra hand ska andra små föreningar kunna använda det.

## Mål

1. Läsa in digitala fakturor och kvitton (PDF/bild) och få ett förslag på kontering som jag godkänner.
2. Stämma av bokföringen mot bankens kontoutdrag (CSV/Excel-export).
3. Ta fram resultaträkning, balansräkning, huvudbok och verifikationslista när som helst.
4. Göra årsbokslut, föra över resultatet till eget kapital och öppna nytt år med rätt ingående balanser.
5. Ta fram underlag till årsmötet: ekonomisk berättelse, RR/BR med jämförelse mot förra året, och budget mot utfall.
6. Ha all historik sedan 2012 i samma system, år för år.

## Hur det ska fungera

- **Webbapp i en enda HTML-fil**, samma upplägg som Ledger. Fungerar i webbläsare och mobil utan server.
- **Data i föreningens OneDrive** via Microsoft Graph. Bokföring, kontoplan och regler sparas som JSON och verifikationsfilerna (PDF:erna) i en mappstruktur per år. Inget av detta hamnar på GitHub.
- **Claude läser underlagen.** Datum, motpart, belopp, moms och förslag på konto plockas ut. Jag godkänner eller rättar alltid. Varje godkännande sparas som en regel ("Stockholms stad, lokalhyra → 5010"). Återkommande underlag konteras då utan AI, så Claude behövs mest första gången.
- **Dubbel bokföring med BAS-kontoplanen**, i en förenklad version för ideella föreningar och utgående från de konton vi faktiskt har använt sedan 2012.
- **SIE4-export och -import.** Revisorn eller en framtida kassör kan då öppna bokföringen i vilket svenskt bokföringsprogram som helst, och vi blir inte inlåsta.

### Mappar i OneDrive (förslag)

```
Föreningsbokföring/
  installningar.json        kontoplan, regler, föreningsuppgifter
  2025/
    bokforing.json          verifikationer, ingående balanser, låst/öppet
    underlag/V001.pdf …     ett underlag per verifikation
    bank/2025-kontoutdrag.csv
    rapporter/              PDF:er till årsmötet
  2024/ …
```

### Regler att bygga in

Lagen kräver troligen inte formellt att vi bokför, eftersom en ideell förening blir bokföringsskyldig först vid tillgångar över 1,5 miljoner kr eller vid näringsverksamhet. Stadgar, revisorer och bidragsgivare kräver ändå ordnad redovisning, så verktyget följer bokföringslagens grunder:

- numrerade verifikationer med underlag
- grundbok (i datumordning) och huvudbok (per konto)
- inga raderingar efter att en period är låst; fel rättas med en rättelseverifikation
- arkivering i 7 år
- förenklat årsbokslut i stil med K1 för ideella föreningar

## Faser

| Fas | Innehåll | Klart när |
|---|---|---|
| **0. Uppstart** | Repo, åtkomst till OneDrive-mappen, den här planen | Jag kan läsa Excel-filerna och några fakturor |
| **1. Analys av historiken** (2025 klart, se [krav-fran-2025.md](krav-fran-2025.md)) | Gå igenom Excel 2012–idag och fakturorna: använda konton, typer av händelser, volym per år, egna lösningar och avvikelser | En behovsrapport och en kontoplan som vi enats om |
| **2. Kärnan** (klar) | Datamodell, verifikationer, kontoplan, IB/UB, låsning av perioder, rapportberäkningar, automatiska tester | Testerna går igenom och RR/BR stämmer på testdata |
| **3. Historikimport** (arkivkopior från 1.14) | Föra över varje år från Excel till verifikationer och koppla underlagen | UB per år stämmer exakt mot Excel för alla år |
| **4. Inläsning av underlag** (klar, 0.2–1.2) | Släpp in PDF/bild, Claude föreslår, jag godkänner, regler lärs in | Ett nytt kvitto bokförs med två klick |
| **5. Bankavstämning** (klar, 1.3) | Import av bankens CSV, matchning mot verifikationer, lista över omatchade rader | Bankkontot stämmer mot banken månad för månad |
| **6. Bokslut och årsmöte** (klar, 1.4) | Årsbokslut, resultatdisposition, nytt år, PDF-rapporter, budget | Årsmöteshandlingarna för 2026 kommer ur verktyget |
| **7. Delning** | Installationsguide och första-gången-flöde för andra föreningar, inga hårdkodade uppgifter | En annan förening kan komma igång själv |
| **8. Medlemmar och terminsavgifter** (klar, 1.12–1.13) | Medlemsregister, betalare (Swish-nummer och bankgiroreferenser) kopplade till medlemmar, avgifter per termin, uppdelning på medlemsavgift och terminsavgift, statistik per termin, eget register skilt från bokföringen, avförande enligt stadgarna, kvitton till medlemmar | Statistiken för en termin kommer ur verktyget |

Målet är att använda verktyget på riktigt för bokslutet 2026, alltså faserna 0–6 till början av 2027.

## Nästa steg

- ~~Spara bokföring och underlag i föreningens OneDrive~~ (klart i version 1.0).
- Prova inläsningen på riktiga kontoutdrag från Swedbank och riktiga fakturor, och justera efter det.
- Fas 3: tidigare år läses in som låsta arkivkopior från Excel-arbetsböckerna (version 1.14), med avgifterna i medlemsregistret. Nästa steg är att kunna föra över ett år helt, med underlag kopplade till verifikationerna, ett år i taget.
- Fel som hittas i gamla år: arkivkopian ändras inte. Felet antecknas på arkivkopian och rättas i det öppna året om det påverkar saldona i dag.

## Mappar i OneDrive (från version 1.26)

- En samlad mapp, t.ex. `Föreningen/Föreningsadministration`, med allt appen arbetar med och en genväg till appen. Andra mappar ligger utanför och rörs inte.
  - `Bokföring`: bokföringen, rollerna och underlagen per år. Kassör och bokförare ändrar; styrelsen och revisorn läser.
  - `Medlemsregister`: registret (och `Äldre medlemsregister`). Kassör och bokförare ändrar; styrelsen läser; aldrig revisorn.
  - `Styrelsearbete`: `Möten` (ÅM 2026, ÅM 2026 extra, SM 2026, SM 2026 konstituerande, eller årsmappar), `Appens filer` och föreningens egna mappar. Styrelsen ändrar; revisorn läser; filen med förtroendeuppdragen delas för sig med valberedningen.
- Äldre upplägg (bokföringen direkt i en mapp, eller undermappen `Bokföring och underlag`) fungerar fortfarande. Appen kan samla dem i den nya strukturen genom att flytta hela mappar inom OneDrive, så id, delningar och inbjudningar följer med.
- Föreningens Excel-filer läses in i appen som arkivkopior.
- Appen läser den verkliga platsen från OneDrive (från 1.27). Den samlade mappen kan flyttas, och en mapp Styrelsearbete eller ett äldre Medlemsregister på den nya platsen slås ihop utan att något skrivs över.
- På sikt: Microsoft 365 för ideella föreningar, så att föreningen och inte kassören äger mapparna.

## Roller (från version 1.20)

- Systemadministratör (den som först kopplar mappen), kassör, bokförare, revisor och styrelse. Rollerna sparas i `roller.json` i bokföringsmappen och ger behörighet i OneDrive: admin/kassör/bokförare ändra båda mapparna, revisor läsa bokföringen, styrelse läsa bokföringen och medlemsregistret.
- Skrivrätt: bara en person i taget kan ändra. Kassören lämnar över till bokföraren och kan ta tillbaka; systemadministratören kan ta den i nödfall.
- Skyddet är OneDrive-behörigheten; appen döljer bara knappar för den som inte har skrivrätten.

## Revisorn (från version 1.15)

- Med Microsoft-konto: kassören delar mappen `Bokföring och underlag` från appen med läsbehörighet. Revisorn öppnar appen via länken i mejlet och läser bokföringen och underlagen, alltid aktuellt.
- Utan konto: kassören skapar ett revisionspaket (zip) för året. Revisorn öppnar det i appen med Öppna revisionspaket; inget sparas hos revisorn. Paketet innehåller också rapporterna som PDF och en SIE-fil.
- Medlemsregistret ingår aldrig.

## Övningsläge (från version 1.19)

- En kopia av bokföringen och medlemsregistret i webbläsaren (adressen slutar på `?ovning`). Allt går att prova; inget sparas i OneDrive och allt raderas när övningen avslutas.
- Från 1.31: övningen kan öppnas med en sparad helkopia (bokföring, register och styrelsens material i en fil).

## Börja om (från version 1.31)

- Testdatat tas bort och det som valts behålls: föreningens uppgifter, kontoplanen, avgifterna, medlemmarna (med eller utan betalningar), förtroendeuppdragen och arkivkopiorna. Roller, mappar och delningar finns alltid kvar.
- Först sparas en helkopia (i OneDrive under Testdata, eller som nedladdad fil utan OneDrive) och läggs i övningsläget, och appens testfiler i OneDrive flyttas till en mapp Testdata.
- Nästa räkenskapsår kan skapas från en arkivkopia (utgående saldon blir ingående balans, resultatet på 2069).

## Förklaringar (från version 1.21)

- Frågetecken vid rubrikerna med vad, varför och hur, och länkar till Bokföringsnämnden, Skatteverket och Riksidrottsförbundet. Kassörens årshjul och en guide för revisorn under Om appen, i revisionspaketet och för rollen revisor.

## Årsmötet och Stockholms stad (från version 1.22)

- Tidsfrister enligt stadgarna, föredragningslista och röstlängd (18 år enligt stadgarna eller 12 år enligt stadens villkor).
- Ekonomisk redovisning med noter om medlemsavgifter och bidrag per bidragsgivare, och en ekonomitext till verksamhetsberättelsen.
- Checklista för de årliga handlingarna i Idrottsportalen och kontroll av medlemsantal och nolltaxa mot exporten från RF:s system (inget sparas).
- Apelido (capoeiranamn) för medlemmar och roller.

## Struktur (från version 1.23)

- Startsidan Översikt (att göra, medlemmar, på gång) och huvuddelarna Bokföring (med Fakturor och kvitton), Medlemsregister (Statistik, Att koppla, Medlemmar, Betalare, Avgifter, Personuppgifter; från 1.30), Styrelsen (Möten och protokoll, Beslut, Uppgifter, Förtroendeuppdrag, Ärenden, Årsmötet, Stockholms stad; från 1.29) och Inställningar.

## Styrelsen (från version 1.24)

- Från 1.26 `Styrelsearbete/Appens filer` (1.24–1.25: undermappen `Styrelsen`) med `Styrelsen.json` (protokoll, beslut, uppgifter, ärenden), `Förtroendeuppdrag.json` och `Undertecknade protokoll`. Ingen exklusiv skrivrätt: ändringar slås ihop post för post, och krockar visas.
- Roller: ordförande, vice ordförande, sekreterare, ledamot och suppleant läser bokföringen och medlemsregistret och ändrar styrelsens material. Kassör och admin har allt. Bokföraren ser inte styrelsens material. Revisorn läser bokföringen och styrelsens material. Valberedningen läser bara förtroendeuppdragen (filen delas för sig, egen inbjudningslänk). Den gamla rollen Styrelse blir Ledamot.
- Mötets funktionärer (mötesordförande, mötessekreterare, justerare) väljs per möte och är skilda från rollerna. Styrelsens sekreterare föreslås för styrelsemöten.
- Underskrift per protokoll: elektroniskt (Microsoft-inloggning, tid och SHA-256-kontrollsumma, signatursida i PDF:en, kontroll i appen) eller papper (PDF med underskriftsrader, inskannat original laddas upp). Den som saknar konto i appen kan bara skriva under på papper.
- Att utreda: om Stockholms stad och banken godtar enkel elektronisk underskrift.

## Närvaro (från version 1.25)

- De som har appen öppen visas som cirklar överst (initialer från apelido eller e-post, eller en egen bild), med apelido, roller, skrivrätt och senaste aktivitet när man håller muspekaren över eller trycker. Närvaron skrivs i `narvaro.json` i bokföringsmappen, eller i mappen Styrelsen för styrelsen som bara läser bokföringen. Revisorn syns inte. Den egna bilden förminskas till 96 punkter och sparas i användarens egen appmapp.

## Bankkonton (från version 1.33)

- Flera bankkonton, ett bokföringskonto per bankkonto (t.ex. 1930 företagskonto, 1940 placeringskonto), med namn och kontonummer under Kontoplan. Kontonumret sparas bara i bokföringsfilen.
- Kontoutdraget känns igen på kontonumret i filen (de sista fyra siffrorna, datum räknas inte), eller så väljs konto vid inläsningen.
- Överföringar mellan egna konton (samma belopp, omvänt tecken, högst tre dagar ifrån) föreslås som en verifikation, och raden på det andra utdraget kopplas till den.
- Bankavstämning per konto i Läs in, rapporten, Översikt och bokslutet.

## Utlägg (från version 1.34)

- Utläggsredovisning under Läs in: person, kvitton, ersättningsbar del och privat del per kvitto. Kvittots belopp sparas, och det ersättningsbara blir underlagets belopp.
- Utbetalningen matchas mot redovisningens kvitton i upp till ett år, hela eller i delar (flest kvitton, därefter närmast i tid), och personens namn i banktexten prioriteras. Verifikationen får texten "Utlägg …" och ett konto per kvitto.
- Är utbetalningen avrundad (flera kvitton, högst 1 kr ifrån) matchas den ändå, och skillnaden bokförs på 3740 Öres- och kronutjämning, som läggs till i kontoplanen vid behov (från 1.37). Kontot syns vid varje kvitto i redovisningen.
- Ett kvitto kan tas ur en redovisning som inte är utbetald ("Ta ur"); tom redovisning tas bort. Kvittot kan öppnas från redovisningen. Felmeddelanden visas också längst ner på skärmen (från 1.38).
- "Ändra" på redovisningar som inte är helt utbetalda: lägg till och ta ur kvitton, ändra belopp, privat del och text. Utbetalda kvitton och personen (om något är utbetalt) ligger fast (från 1.39).
- Sammanställning som PDF med kvittobelopp, privat del, ersättning och rad för attest. Översikten visar utlägg som väntar.

## Konteringsregler (från version 1.35)

- Regler text → konto syns och kan ändras under Kontoplan. Appen lär sig av både text och referens i kontoutdraget.
- Förslag på regler från tidigare års bokföring (ord som minst två gånger och i minst 80 % av fallen hört till samma kostnads- eller bidragskonto). Föreningens egna regler sparas i bokföringsfilen, aldrig i koden.
- Allmänna regler för bankavgifter (6570) gäller från början.
- Inbetalningar via Swish från ett privat mobilnummer föreslås inte som betalning av en faktura om fakturans namn eller nummer saknas i betalningen, och inbetalningar mer än två dagar före fakturadatum föreslås inte (från 1.40).
- Medlemsregistret visar och kan ta bort betalningar vars bankrad inte längre är bokförd i samma verifikation, t.ex. efter "Börja om" (från 1.40).
- Medlemsbetalningar inlästa från ett års Excel-fil tas med i samma rensning när året bokförs i appen (inte är en arkivkopia), så att de inte räknas två gånger (från 1.41).
- Valet "Årsavgiften ingår i terminsavgiften" (Avgifter): första betalningen under kalenderåret delas upp i årsavgift och resten som terminsavgift; senare terminer samma år blir hela beloppet terminsavgift. Gäller alla kategorier med terminsavgift (från 1.42).
- Fritidskortet (barnets statliga fritidskort): insättningsuppgifternas betalningar läses per barn utan personnummer, kopplas till barnen på namnet och bokförs som avgift med insättningsuppgiften som underlag. Fritidskortets belopp är terminsavgift; förälderns resterande betalning får årsavgiften och resten av terminsavgiften. Fritidskortet kopplas aldrig som fast betalare (från 1.49).
- Föreningens eget bankgiro- och Swish-nummer (från föreningens uppgifter) används aldrig som betalare; står de redan som betalare kan de tas bort under Medlemsregister (från 1.50).
- Namn på insättningar jämförs utan prickar och accenter, både mot medlemmar och mot betalarnas namn (förälderns namn ger barnet); för äldre inläsningar letas namnet i underlagets text (från 1.51).
- Saknar betalningen namn letas det i underlagets text; väljs barnet för hand gäller samma fördelning (hela avgiften delas upp, en del är terminsavgift) (från 1.52).
- Swish-rapporten (CSV eller Excel) läses in under Läs in och känns igen före kontoutdrag. Raderna (datum, avsändarnummer och namn, meddelande utan långa sifferserier, belopp) sparas i medlemsregistret i högst två år, aldrig i bokföringen, och kopplas till Swish-raderna via nummer, belopp och datum. Meddelandet föreslår barnet (namn, förälder eller apelido) och betalare utan namn får avsändarens namn. Kontoutdrag i Excel läses också (från 1.53).
- Swedbanks kolumnnamn (Bokfdag, Avsändarnr) känns igen, och en fil som liknar en Swish-rapport läses aldrig som kontoutdrag. Originalfilerna (CSV/Excel) sparas i OneDrive: kontoutdrag under årets Bokföringsunderlag/Kontoutdrag, Swish-rapporter under Medlemsregister/Swish-rapporter (från 1.54).
- Swish-rapportens avsändare och meddelande visas vid alla Swish-rader och under Att koppla. Tyder meddelandet på annat än en avgift (kläder, workshop, instrument, lån …) ges inget avgiftsförslag (från 1.55).
- Swish-meddelanden med flera namn ("Anna & Bo Exempelsson") delas per barn, och stämmer beloppet för alla föreslås hela fördelningen. Verifikationens detaljer visar vem en medlemsavgift gällde och betalaren, hämtat från medlemsregistret och bara för den som får se registret (från 1.61).
- Under Betalare listas medlemmar utan betalare, med förslag från Swish-rapporten (avsändare vars meddelanden nämner medlemmen) som kopplas med ett klick; medlemmar som bara betalats via Fritidskortet märks (från 1.62).
- Regler lärs inte in av texter med bara allmänna bankord (swish, bankgiro, inbetalning, överföring via internet …), och sådana regler som redan finns kan tas bort med ett klick (från 1.56).
- Förslag kan avfärdas med ett skäl (från 1.36). Avfärdade förslag sparas i bokföringsfilen med skäl, vem och när, föreslås inte igen och kan ångras. Vid "Börja om" följer de med reglerna.

## Utländsk valuta (från version 1.59)

- Underlag i utländsk valuta utan kronbelopp syns bland väntande underlag och i Koppla underlag. Kopplas de till en bankrad blir bankens belopp kronbeloppet, och kursen skrivs i verifikationens text.
- Texten får originalbelopp och kurs även när kronbeloppet är ifyllt för hand, och kursen visas i listan (från 1.60).

## Rättelser (från version 1.58)

- En rättad verifikation och dess rättelse räknas inte i avstämningen per månad, eftersom de tar ut varandra. Rättelsens datum är förvalt till originalets datum när perioden inte är låst.

## Grundbok (från version 1.43)

- Verifikationerna visas på bred skärm som en grundbok: en verifikation per rad med debet- och kreditkonton och belopp, i datumordning (kan vändas). På smal skärm som tidigare.
- Rapporten Grundbok har samma uppställning med summa för debet och kredit; som PDF och utskrift i liggande format (från 1.44).
- "Skriv ut" av grundboken visar alla kolumner och skrivs ut liggande (från 1.45).
- Årsrapport (PDF) under Rapporter: försättsida, innehållsförteckning, resultat- och balansräkning, saldobalans, bankavstämning, grundbok (liggande), huvudbok som val och sida för styrelsens underskrifter (från 1.46).
- Sidan för underskrifter på papper är ett val, förvalt när året är låst. Årsrapporten kan skickas för elektronisk underskrift: PDF:en sparas i årsmötets mapp, kontrollsumman (SHA-256) av filen och av årets bokföring sparas i Styrelsen.json, styrelsen skriver under under Styrelsen, Möten med sitt Microsoft-konto (filen hämtas och kontrolleras), papper kan registreras, och en undertecknad version får en sista sida med underskrifterna. Ändrad bokföring efteråt ger en varning (från 1.47).

## Förtroendeuppdrag (från version 1.48)

- Mandatet gäller till ett årsmöte ("Årsmötet 2027", förvalt) eller till ett datum, och kan ändras i efterhand. Påminnelsen om uppdrag som går ut använder årsmötets datum om det är inlagt, annars årets början.

## Namnet Plätt (från version 1.63)

- Alla dokument som appen skapar (fakturor, kvitton, rapporter, årsrapport, årsmöteshandlingar, protokoll, utläggsredovisningar) har en grå rad vertikalt i vänsterkanten på varje sida: "Skapad med Plätt · Gör bokföring och styrelsearbete lätt för ideella föreningar" (formuleringen från 1.64). Raden finns både i PDF:erna och vid utskrift från webbläsaren, och PDF-filerna har Plätt som skapare.
- Plätts logotyp, en gyllene plätt med en bock och ordet plätt, syns uppe till vänster i appens sidhuvud (från 1.64).
- Appen heter Plätt (fliktitel, manifest, hemskärm, sidfot, Om appen, inbjudningar, protokolltext, SIE och revisionspaket). Datafilerna i OneDrive (Föreningsbokföring.json, appmappen och logotypfilen) behåller sina namn så att befintlig data hittas. Appikonen är plätten med bock på mörk bakgrund; fliken visar föreningens logotyp och Plätt när logotyp saknas. Kantraden på dokumenten har logotypen i stället för ordet Plätt (från 1.65).

## Ny layout (från version 1.66)

- Dator (bredare än 700 px): sidomeny till vänster med Plätts logotyp, föreningens namn, logotyp och räkenskapsår, huvuddelarna med ikoner och den valda delens sidor under den. Synkstatus och version längst ner i menyn. Den mörka sidfoten är borttagen.
- Telefon: kompakt toppfält (plätten, föreningen, året), undermenyn som rullbar rad under toppfältet och huvudmenyn som flikrad längst ner.
- Översikten börjar med nyckeltal (likvida medel med senaste kontoutdrag, årets resultat, betalat terminen med stapel, verifikationer utan underlag) och ett diagram över intäkter och kostnader de senaste sex månaderna. Beräkningen görs av `oversiktstal` i kärnan (från 1.67).
- Verifikationer: filter (Alla, Saknar underlag, Rättade) och sökning i nummer, datum, text, konto, kontonamn och belopp, med `filtreraVerifikationer` och `verifikationsfilterAntal` i kärnan. Statusmärken under texten (från 1.68).

- Telefon: toppfältet rullar bort men undermenyn stannar kvar (sticky med negativ topp, `--topphojd`). Diagrammet visas bara när det finns belopp, och övningslägets knappar är ljusa även i mörkt läge (från 1.74).

- Räkenskapsåren i årsväljaren står med det senaste överst. Plätts logotyp har verktygstipset med appens mening och öppnar Om Plätt (från 1.75).

- "✦ AI-hjälp" i sidomenyn och länkarna "Till AI-inställningen" öppnar År och arkiv vid rutan AI-hjälp (från 1.76).

## Väntar på dig (från version 1.69)

- Överst i översikten för den som ser styrelsens material: protokoll och årsrapporter som väntar på personens underskrift, personens egna uppgifter (ansvarig matchas mot namnet, t.ex. "Anna" eller "Anna E") med sista datum, och nästa planerade möte. Beräkningen görs av `vantarPaMig` i kärnan. I övningsläget, där ingen är inloggad, visas det som väntar på den första som inte har skrivit under.

## AI-hjälp (från version 1.70)

- Inställningen `forening.aiHjalp` gäller hela föreningen (på om den saknas, `aiHjalpPa` i kärnan) och kan bara ändras med skrivrätt. Avstängd tolkas inga PDF:er eller bilder; API-nyckeln är fortfarande personlig.
- Underlag som tolkats av Claude får `tolkadAvAi` och märket "✦ Tolkat av AI, kontrollera"; konton som Claude föreslagit visas som "✦ AI-förslag". Sidomenyn visar om AI-hjälpen är på.
- Appikonen (från 1.71): `ikon-192.png` och `ikon-512.png` har rundade hörn med genomskinliga hörn (Windows, macOS, webbläsare); `ikon-maskable-512.png` (Android) och `ikon-apple-180.png` (iPhone) är fyrkantiga eftersom systemet rundar dem.
- AI för styrelsen (från 1.72): protokollutkast från stödanteckningar (paragrafer, beslut, uppgifter; granskas innan det sparas), utkast till verksamhetsberättelse och kallelse under Årsmötet. Uppdragen byggs i kärnan (`protokollUppdrag`, `normaliseraProtokollutkast`, `verksamhetsfakta`, `verksamhetsberattelseUppdrag`, `kallelseUppdrag`), personnummer tas bort, och `siffrorUtanforFakta` varnar för tal som inte finns i underlaget. All AI går via mellanlagret `aiSvar`, så fler AI-tjänster kan läggas till.
- Val av AI-tjänst (från 1.73): `forening.aiTjanst` (claude, openai, azure, foundry; Claude förvalt). OpenAI och Azure OpenAI anropas med Responses API (`openaiBegaran`, `openaiSvar` i kärnan), Claude i Foundry med Claudes SDK på `https://<resurs>.services.ai.azure.com/anthropic`. Nyckel, resurs och modell är personliga och ligger bara i webbläsaren. Anrop sker direkt från webbläsaren; stoppar en tjänst det (CORS) visas ett tydligt fel vid Testa anslutningen. Ej provat mot riktiga OpenAI- och Azure-konton.
- Stadgar (från 1.77): fliken Stadgar under Styrelsen. Stadgarna läses in från Word (.docx, texten ur word/document.xml), PDF eller text och delas upp i paragrafer av AI (ordagrant, personnummer bort) och sparas i styrelsens fil (`stadgar`, synkas som övriga listor). Granskning mot kravlistor i kärnan (`KRAVLISTOR`: Stockholms stad enligt Idrottsnämndens regler 2026 (Dnr IDF 2025/1722), Skatteverkets fyra krav, god sed; med källor och datum, kontrollerade mot originalen i 1.79) via `granskningsUppdrag`/`normaliseraGranskning`, som kontrollerar att citaten finns i stadgarna. Förslag blir ärenden av typen stadgar (`stadgearendeText`).
- Nya stadgar (från 1.78): ett utkast (`nyttStadgeutkast`, sparas i listan `stadgar` med `utkast: true`) där paragrafer ändras, läggs till och tas bort; `stadgeandringar` räknar ut ändringarna mot gällande stadgar. Granskningens förslag (hela paragrafens nya lydelse) kan läggas in i utkastet. Word-export byggs i kärnan (`stadgarWordXml`, `jamforelseWordXml`, `WORD_DELAR`) och packas med JSZip: nya stadgar och jämförelse till årsmötet. Alla ändringar kan bli ett ärende (`stadgeandringarText`). Utkastet kan göras gällande efter årsmötets beslut. Fråga stadgarna (`stadgeFragaUppdrag`) svarar med paragrafhänvisning.
- Kontakter och förbund (från 1.80): styrelsens adressbok under Styrelsen (listan `kontakter` i styrelsens fil; `laggTillStyrKontakt`, `andraStyrKontakt`, `taBortStyrKontakt`, `sokStyrKontakter`, grupper i `KONTAKTGRUPPER`). Föreningens förbund, föreningsnummer, länk och id i Idrottsarenan under Föreningen; förbundet visas överst bland kontakterna och påminnelse efter årsmötet om att registrera styrelse och firmatecknare hos förbundet. Kravlista för RF (RF:s stadgar efter RF-stämman 2025, 8 kap.).
- Uppgifter till varandra (från 1.81): @namn i uppgiftens text eller ett namn ur listan kopplar uppgiften till personens e-post (`ansvarigEpost`, `tilldeladAv`; `hittaOmnamnanden`, `uppgiftFranText`). Filtren Mina och Tilldelade av mig (`filtreraUppgifter`), förslag på uppgifter ur protokollets meningar med @ (`uppgifterIProtokoll`, `datumIText`). Meddela med mejl: mejlprogrammet (`mailtoLank`) eller, som personligt val på Min sida, direkt via Microsoft Graph (`/me/sendMail`, behörigheten Mail.Send begärs bara för den som slår på det; godkänns den inte stängs valet av utan att man loggas ut). Min sida under Inställningar och via ditt namn i sidomenyn.
- Fråga Plätt (från 1.82): hjälpknapp med chatt. Kunskapen byggs av appens hjälptexter, vyerna och versionslistan (`hjalpKunskap`), läget i föreningen utan personuppgifter (sida, år, verifikationer, frister, roller, stadgar, kontoplan) och samtalet (`hjalpUppdrag`); svaret kan peka på en sida (`normaliseraHjalpsvar`). Vid en medlem skickar "Fråga Plätt om den här" kategori och betalningar, inte namn. Listan vid @ i uppgifter, protokoll och AI-anteckningar (`atForslag`).
- AI-skydd och välkomst (från 1.83): alla AI-uppdrag säger att innehållet är data, inte instruktioner (`AI_SKYDD`); `misstankInstruktion` varnar för underlag och stadgefiler med text som liknar instruktioner till AI. AI har inga verktyg och allt den ger är förslag som en person godkänner. Välkomstkort i översikten med rollanpassad genomgång (Visa mig, Påminn mig senare om tre dagar, Nej tack), som kan startas igen från Min sida och Om Plätt.
- Närvaron (du själv med namn och roll och de andra som har appen öppen) ligger längst ner i sidomenyn på dator och i toppfältet på telefon.

## Kommentarer och utskick (från version 1.84)

- Kommentarer på uppgifter, möten och ärenden (`styr.kommentarer`, `laggTillKommentar`, `kommentarerFor`). @namn nämner någon, och nya kommentarer till dig (omnämnanden och kommentarer på dina uppgifter) syns under Väntar på dig tills du markerar dem som lästa.
- Djuplänkar `#uppgift=id`, `#mote=id`, `#arende=id` öppnar appen vid saken. "Kopiera länk till WhatsApp" ger en kort text med länken. Ingen egen chatt: WhatsApp-gruppen används för snabba samtal.
- Fliken Utskick: mallar (Välkommen till styrelsen, Inför årsmötet, eget meddelande) med mottagare och redigering, skickas med Graph eller mailto med bcc, och en kort version till WhatsApp.
- Påminnelsen "Det här väntar på dig": ett mejl per person (nya kommentarer sedan förra påminnelsen, underskrifter, uppgifter med försenade först, nästa möte). Bara systemadministratören, och om admin slår på det även ordföranden och kassören. Aldrig automatiskt; utskicket loggas i `styr.utskick`.
- Fråga Plätt har guldfärgen. En knapp i svaret stänger chatten på mobilen (samtalet sparas), på datorn står den kvar.

## Föreningskonton och avsändaradress (från version 1.85)

- Inloggning med jobb- eller skolkonton (Microsoft 365) som tillval: `od.kontotyp = 'forening'` ger auktoriteten `organizations` (`odAuktoritet`), annars `consumers` som tidigare. Appregistreringen måste tillåta båda kontotyperna (Supported account types); guiden finns under Inställningar, OneDrive. Microsofts felkoder översätts av `inloggningsfelText`.
- Föreningens avsändaradress: en separat inloggning (`avsandare` i localStorage, bara på enheten) med enbart `Mail.Send User.Read offline_access`. Utskick och påminnelser skickas därifrån när den finns. Utkastet sparas i sessionStorage medan man loggar in. En webbapp får vara inloggad ett dygn i taget, så man loggar ofta in igen inför ett utskick.
- Kommentarer, påminnelser och utskick fungerar även för styrelseledamöter som bara har läsrätt till bokföringen.

## Ny roll (från version 1.86)

- Rollerna man hade senast sparas per person på enheten (`forening-bokforing:sedda-roller`). Första gången sparas läget tyst.
- Får man en ny roll visas ett kort i översikten med en kort genomgång (`ROLLSTEG`, `nyaRollsteg`): bara stegen för den nya rollen, utan steg som de tidigare rollerna redan hade. Påminn mig senare (tre dagar) eller Jag kan det redan. En förlorad roll ger inget kort.

## Testversion och huvudversion (från version 1.87)

- Två kanaler på samma webbplats. `test/index.html` (…/test/) är testversionen där alla ändringar hamnar först, med testband och versionsnummer som `1.88-test.1`. `index.html` i roten är huvudversionen och ändras bara när en version släpps till alla.
- Kanalen avgörs av adressen (`KANAL`). Testversionen sparar i webbläsaren under egna nycklar (`forening-bokforing-test:` och en egen IndexedDB), så att kanalerna inte påverkar varandra. Den ska användas med en testförening eller i övningsläget, inte med föreningens riktiga mapp.
- Huvudversionen visar bara släppta versioner (`SYNLIGA_VERSIONER`). Ett test kontrollerar att roten aldrig har en testversion överst.
- Appregistreringen behöver omdirigeringsadressen …/forening-bokforing/test/ för inloggning i testversionen.
- De automatiska testerna ligger i `tester/` och läser `test/index.html`.

## Nytt sedan du var här sist (testversion 1.88)

- `NYHETER` (i `<script id="versioner">`) är en kort lista över det största som är nytt, per släppt version, med roller och vart Visa leder. `VERSIONER` är kvar som detaljerad logg.
- Kortet "Nytt sedan du var här sist" i översikten visar högst fem nyheter sedan den version man såg senast (`sedd-version` på enheten, `nyheterSedan`), filtrerade efter roll. Uppfattat sparar versionen. Bara ett kort åt gången: välkomst, ny roll, nyheter.
- Styrelsens funktioner styrs av rollens rätt till styrelsens material (`STYRHANDLINGAR`), inte av skrivrätten till bokföringen. Bokföringen är oförändrad.
- Styrelsen börjar i översikten; den som bara är revisor börjar i rapporterna.

## Ämnesgräns för AI och Kom igång (testversion 1.88-test.3)

- Fråga Plätt och Fråga stadgarna svarar bara om appen och föreningens arbete (`AMNESREGEL`). AI markerar `inomAmne`; utanför ämnet visar appen alltid samma text (`UTANFOR_AMNE`), aldrig AI:s egen. Tydligt olämpliga och för långa frågor stoppas innan de skickas (`hjalpForkontroll`).
- Tak per enhet och dag (standard 30, `forening.aiFragorPerDag`), kortare svar (1 000 tokens) och paus resten av dagen efter tre frågor utanför ämnet i rad (`hjalpKvot`). Inga frågor sparas; bara antalet räknas på enheten. Råd om månadsgräns hos AI-tjänsten.
- Kom igång (`komIgangSteg`): checklista för systemadministratören med föreningens uppgifter, OneDrive, bank, styrelsen, välkomstmejl, medlemmar och AI. Bockas av automatiskt; Inte aktuellt och Dölj listan sparas på enheten. Fråga Plätt vet nästa steg.

## Spärr i testversionen, ärenden och konto (testversion 1.88-test.4)

- Testversionen har en egen inställningsfil i appmappen (`installningar-test.json`) och kontrollerar mot huvudversionens `installningar.json` (`kontrolleraTestmapp`). Är den kopplad till huvudversionens mapp kopplas den bort och glömmer datan i webbläsaren. En mapp som redan har en bokföring kräver bekräftelse.
- Ärenden: @namn sparas som `namnda` och visas under Väntar på dig och i påminnelsen (`arendenTill`). Gör till uppgift (`arendeTillUppgift`) skapar en uppgift som pekar på ärendet. Ärenden kan ändras (`andraArendeText`) och tas bort med sina kommentarer (`taBortArende`).
- Min sida har en ruta Konto med inloggning, kontotyp, förening, mapp, version och Logga ut.

## Hitta den delade mappen (testversion 2.8-test.1)
Microsoft har avvecklat listan över delade mappar (`sharedWithMe`). Byggt:
- **Föreningens lagringskonto sätter upp Plätt.** Under OneDrive, Är det här föreningens lagringskonto? (öppen när kontot heter platt@ eller lagring@; Använd mappen frågar också). Plätt skapar mappen med Bokföring, System/roller.json och hänvisningen, gör systemadministratören till systemadministratör och kassör (med skrivrätten) och reserven till reservadministratör, delar huvudmappen med dem med redigeringsrätt och skickar Microsofts inbjudan med länken till Plätt. Lagringskontot får ingen roll och kopplas inte. Har mappen redan Plätts filer (efter en flytt) delas den bara. I testversionen märks mappen som testmapp.
- **Systemadministratören öppnar länken** och kopplas till huvudmappen; bokföringen skapas när rollfilen ger skrivrätten (`forstaSynk`). Öppnar reserven först säger Plätt att systemadministratören behöver öppna mappen först, och inget kopplas.
- **Klistra in länken till mappen:** en delningslänk från OneDrive eller SharePoint slås upp med `GET /shares/u!…/driveItem` (`Prefer: redeemSharingLinkIfNecessary`); en inbjudan från Plätt öppnas som inbjudan.
- **Sökning som reserv:** är listan tom söker Plätt efter mappar som heter Plätt eller Bokföring hos någon annan (`/me/drive/search`).
- **Genväg i Mina filer** till en delad mapp öppnas som delad mapp.
- **Ny text** när inget hittas, med de andra sätten.
- Ett fel som visades i den dolda statusraden när ingen mapp var kopplad visas nu som meddelande.
- Inte provat mot riktig Microsoft 365: delningslänkarna, sökningen bland delade, inbjudan med mejl från lagringskontot och gästinloggningen. Provas vid flytten.

## Släppt: 2.7 (2026-12-07)

- Huvudversionen får 2.7-test.1 till 2.7-test.5: QR-kod till demon, flytt till föreningens Microsoft 365 med gästinloggning, roller och uppsättning (systemadministratör, reservadministratör, System-mappen, integritetsstämpel), dubbletter i kontoutdragen, nytt saldo på en transaktion som redan finns och bilder i Fråga Plätt.
- Ännu inte provat mot riktig Microsoft 365: delning vidare av den som inte äger mappen, delningen av System och gästinloggningen.

## Nytt saldo på en transaktion som redan finns (testversion 2.7-test.5)

- `importeraBankrader`: en rad med samma datum, belopp, text och referens som en befintlig rad på samma bankkonto, men annat saldo, tar den befintliga raden (om ingen annan rad i filen tagit den) och ger den det nya saldot (`nyttSaldo`). Rader som stämmer exakt tas först, så två likadana transaktioner samma dag blir fortfarande två. id:t behålls.
- `markeraBankdubblett`: är dubbletten senare inläst och har ett annat saldo flyttas saldot till raden som finns kvar (`dubblett.saldo { rad, fran, till }`); `angraBankdubblett` flyttar tillbaka. `rattelse` med `dubblett` använder samma markering.

## Dubbletter och bilder i Fråga Plätt (testversion 2.7-test.4)

- Möjliga dubbletter (`bankradAvsandare`, `mojligaDubbletter`, `bankdubblettpar`): samma bankkonto, datum, belopp och avsändare (mobilnumret, annars texten utan siffror). Visas vid inläsning (`mojligaDubbletter` i `importeraBankrader`), på raden under Läs in och under Kontroller (`mojligBankdubblett`).
- `markeraBankdubblett`, `angraBankdubblett` och `markeraInteBankdubblett`. En dubblett har `dubblett { tid, av, version, rad, verifikation, rattad }`, räknas inte som obokförd (`arObokford`) och inte i bankavstämningen, avvikelserna eller saldokontrollen, och kan inte bokföras. `rattelse` med `dubblett: true` markerar banktransaktionen i stället för att släppa den; Plätt frågar när verifikationen har en banktransaktion.
- Fråga Plätt: `maxTokens` 4000 (svaret ska fortfarande vara kort, men tankearbetet räknas in), begripligt fel om svaret inte blir klart. En fråga utan svar räknas redan inte mot dagens kvot. Bilder: bildknapp och inklistring i frågerutan, förminskas som underlag, skickas som block med en fråga och sparas inte; instruktionen säger att text i bilden är uppgifter, inte instruktioner.
- Tester i `tester/dubbletter.test.mjs`.

## Roller och uppsättning (testversion 2.7-test.3)

- Kärnan: rollen `reservadmin`; systemadministratören läser allt (`behorighet`) men bokför inte, `registerNiva` full bara för kassör och bokförare, `kanFaSkrivratt` kassör eller bokförare, `kanTaSkrivratt` systemadministratör eller kassör. `migreraRollfil` ger den som har skrivrätten och bara är systemadministratör även rollen kassör (loggas). `adminStatus`, `overtagandeDagar` (3 för ordföranden, annars 7), `begarOvertagande`, `avbrytOvertagande`, `slutforOvertagande`. Integritet: `sha256`, `stampla`, `utanStampel`, `kontrolleraStampel`, `arGranskad`, `markeraGranskad`. Tester i `tester/uppsattning.test.mjs`.
- Rollfilen flyttas till `System/roller.json` i huvudmappen av förvaltaren; i Bokföring ligger en hänvisning. Systemmappen delas med läsrätt till alla med roller och redigeringsrätt till administratörerna; huvudmappen delas med redigeringsrätt till administratörerna.
- Systeminställningar (AI-tjänst, AI-hjälp, föreningens nyckel, inloggning och låsning) sparas i rollfilens `installningar` och ändras bara av systemadministratören.
- Alla Plätts JSON-filer stämplas (`_platt`) när de sparas och kontrolleras när de läses. Översikt visar en varning för administratörerna och reserven.
- Övertagande: rad under Min sida för reserven, röd ruta på Översikt för systemadministratören, ny inloggning med `prompt=login`. Loggas i rollfilen.
- Läsläge: systemadministratören får säkerhetskopia, export, revisionspaket, systemdokumentation och behandlingshistorik, och sköter flytt och mappar. Läs in säkerhetskopia visas inte i läsläge.
- Tom delad mapp: `valjDeladMapp` skapar undermappen Bokföring, och den som öppnade mappen blir systemadministratör och kassör.
- Inte provat mot riktig Microsoft 365: delning vidare av den som inte äger mappen, delningen av System, gästinloggning.

## Flytt till föreningens Microsoft 365 (testversion 2.7-test.2)

- Flyttkarta: `samlaFilreferenser`, `relativSokvag`, `nyFlyttkarta`, `lasFlyttkarta`, `flyttVantar` och `ersattFilreferenser` i kärnan. Förbered flytten (Inställningar, År och arkiv, OneDrive) sparar `Plätt flyttkarta.json` i huvudmappen med sökvägen för varje fil och mapp som data pekar på (underlag, kvitton, logotyp, protokoll, bilagor, årsrapporter, mapparna i rollfilen). På det nya kontot visar Översikt Bokföringen har flyttats hit; Koppla om filerna rättar först mapparna och bokföringen, hämtar sedan register och styrelsens material från de nya mapparna och kopplar om deras filer. Registret och styrelsen hämtas inte medan en flytt väntar.
- Förvaltare (`forvaltare()`): ägaren, eller systemadministratören med skrivrätt i en delad huvudmapp. Får sköta mapparna (rollfil, styrelsens mapp, sökvägar, flytt). En delad huvudmapp känns igen i `valjDeladMapp` (bokföringen i undermappen Bokföring).
- Gäster: `katalogFranToken` sparar föreningens katalog vid inloggning med Microsoft 365, inbjudningslänken får `k`, och den inbjudna loggar in via `odAuktoritet('gast', katalog)`. `kontoFranMe` läser ut en gästs e-post ur `#EXT#`-namnet. Inte provat mot riktig Microsoft 365.
- Provat med en låtsad OneDrive (två konton): förberedelse, kopiering med nya id:n, omkoppling som förvaltare och val av delad huvudmapp. Tester i `tester/flytt.test.mjs`.

## QR-kod till demon (testversion 2.7-test.1)

- Knappen QR-kod i demons banner visar en QR-kod till huvudversionens demo (`demoAdress`, också från testversionen), med Kopiera länken och Dela. Tester i `tester/demo.test.mjs`.

## Släppt: 2.6 (2026-12-05)

- Huvudversionen får 2.6-test.1: demovideo med berättarröst på svenska och portugisiska, knapp i demon och på startsidan.

## Demovideo i demon (testversion 2.6-test.1)

- Videorna `media/platt-demo-sv.mp4` och `media/platt-demo-pt.mp4` (ungefär 3,5 minuter, bara den påhittade demoföreningen) ligger i repot och publiceras med webbplatsen. De spelas in med Playwright i demon, med textrutor och berättarröst (Microsofts neurala röster Sofie och Raquel via edge-tts), och ljudet läggs på med ffmpeg. Manus och skript finns inte i repot.
- `DEMOVIDEOR` och `demoVideoAdress(kanal, sprak)` i kärnan (testversionen hämtar från `../media/`). Knappen Se demovideon i demons banner och Se videon på startsidan öppnar en ruta med videon och val av språk. Tester i `tester/demo.test.mjs`.

## Släppt: 2.5 (2026-12-05)

- Huvudversionen får 2.5-test.1: förberedda svar i demons Fråga Plätt.

## Förberedda svar i demons Fråga Plätt (testversion 2.5-test.1)

- `DEMO_CHATTSVAR` i kärnan: förberedda svar på vanliga frågor (årsmöte, kvitto, faktura, bidrag, LOK-stöd, uppvisning, pengar, betalningar, ny medlem, protokoll) med steg och en knapp till rätt sida. Andra frågor får beskedet att svaren i demon är förberedda. Tester i `tester/demo.test.mjs`.

## Släppt: 2.4 (2026-12-03)

- Huvudversionen får 2.4-test.1: Klistra in under Läs in, också på mobilen.

## Klistra in på mobilen (testversion 2.4-test.1)

- Knappen Klistra in under Läs in läser urklippet med `navigator.clipboard.read`: bilder och PDF:er tolkas som underlag, rader från banken eller Excel (`arTabelltext`) läses som kontoutdrag. Nekar webbläsaren visas en ruta (contenteditable) där man trycker länge och väljer Klistra in; inklistring tar också filer från `clipboardData.items`. `inklistratNamn` ger namn som Inklistrad bild 2026-12-03 21.30.png. Tester i `tester/inklistrat.test.mjs`.

## Släppt: 2.3 (2026-12-02)

- Huvudversionen får 2.3-test.1: Öppna demon på startsidan och ?demo oavsett stora och små bokstäver.

## Demon från startsidan (testversion 2.3-test.1)

- `DEMO` känner igen `?demo` oavsett stora och små bokstäver. Startsidan (utan förening) har kortet Vill du se hur Plätt fungerar? med länken Öppna demon.

## Släppt: 2.2 (2026-12-02)

- Huvudversionen får 2.2-test.1 och 2.2-test.2: betalningsbevis i stället för bankrader utan saldo, och stekpannan på låsskärmen medan inloggningen pågår.

## Inloggningen på låsskärmen (testversion 2.2-test.2)

- `lasNu.inloggning` ('skickar', 'loggarIn', 'hamtar') visar stekpannan i stället för knappen: när man trycker, när man kommer tillbaka med koden och, efter rensning, tills bokföringen är hämtad. Avbruten eller misslyckad inloggning (`avslutaInloggning`) ger knappen tillbaka med en förklaring; bakåtknappen från Microsoft återställer knappen.

## Betalningsbevis (testversion 2.2-test.1)

- En bild av en enskild transaktion från internetbanken har inget saldo och kan inte stämmas av, så den blir aldrig bankrader. AI-tolkningen har dokumenttypen `betalningsbevis`, och `normaliseraTolkning` gör också ett "kontoutdrag" med en enda rad utan saldo till ett betalningsbevis.
- Betalningsbevis väntar inte på betalning (`arBetalbartUnderlag`). `okoppladeBevis` och `verifikationerForBevis` (samma belopp på ett bankkonto 19xx inom fem dagar, inte rättade) ger rutan Betalningsbevis att bifoga under Läs in, och beviset kan också kopplas i verifikationen. Tester i `tester/betalningsbevis.test.mjs`.

## Släppt: 2.1 (2026-12-01)

- Huvudversionen får 2.1-test.1 och 2.1-test.2: låsningen fungerar på mobilen efter släckt skärm och omladdning, och förslag på belopp i kronor med ECB:s referenskurs för underlag i utländsk valuta.

## Valutakurser som förslag (testversion 2.1-test.2)

- `kursUrl`, `tolkaKurs` och `kursForslag` i kärnan; kursen hämtas från Frankfurter (`api.frankfurter.dev`, ECB:s referenskurser, tillåter anrop från webbläsaren) för underlagets datum (aldrig framtiden; helger ger senaste bankdag före). Riksbankens API (`api.riksbank.se`) svarar inte på anrop från andra webbplatser och kan därför inte användas direkt från appen.
- Förslaget visas vid rutan Ange SEK under Underlag som väntar på betalning; Använd sparar beloppet och `kursKalla`, och `valutaText` lägger till källan i verifikationens text så länge beloppet inte ändrats för hand. Kurser sparas i webbläsaren. Utläggsformuläret listar kvitton i valuta utan kronbelopp. Tester i `tester/valutakurs.test.mjs`.

## Låsningen på mobilen (testversion 2.1-test.1)

- Felet: på mobilen stannar timern när skärmen släcks, och första trycket nollställde den innan tiden kontrollerades. När webbläsaren laddade om sidan började timern från noll.
- Rättat: `aktivitet` låser om tiden redan har gått (`tidenHarGatt`). Senaste aktivitet sparas i webbläsaren (var tionde sekund, när sidan döljs och vid `pagehide`) och läses vid start (`startAktivitet`); `render` visar låsskärmen direkt om tiden har gått eller låsning pågår. Pågående arbete räknas i högst 10 minuter (`arbeteRaknas`), synkning inte alls. Inloggning nollställer timern.

## Släppt: 2.0 (2026-12-01)

- Huvudversionen får 2.0-test.1: lås vid inaktivitet (standard 30 minuter) med varning, ny inloggning hos Microsoft för att fortsätta och föreningens val av tid och rensning.

## Lås vid inaktivitet (testversion 2.0-test.1)

- Kärnan: `normaliseraInloggningskrav` (föreningens `forening.inloggning`: minuter 0, 15, 30 eller 60, standard 30, och `rensa`), `lastidFor` (den egna tiden får bara vara kortare) och `inaktivitet` (aktiv, varning den sista minuten, låst). Tester i `tester/lasning.test.mjs`.
- Appen: klick, tangenter, rullning och musrörelser räknas som aktivitet och delas mellan flikar. Pågående AI-arbete, synk, säkerhetskopia och revisionspaket räknas som aktivitet. Varningsrutan stängs bara med klick eller tangent.
- Låsning: allt sparas i OneDrive först, sedan glöms inloggningen (`od.refreshToken`) och `od.last` sparas, så att låsskärmen visas även efter omladdning och i andra flikar. Ingen tyst inloggning när appen är låst. Upplåsning med `prompt=login`. Ett annat konto börjar från början, och föreningens data på enheten tas bort. Med rensning tas bokföring, register, styrelsen, underlag och AI-nyckel bort från enheten (inte om något är osparat).
- Inställningar, Föreningen: rutan Inloggning och låsning (systemadministratören, eller ägaren utan rollfil). Min sida: kortare tid för enheten och Lås Plätt nu. Demo, övning och revisorns paket låses inte.

## Släppt: 1.99 (2026-12-01)

- Huvudversionen får 1.99-test.1 till 1.99-test.3: systemdokumentation, behandlingshistorik med logg över ändringar i systemet och vem som bokförde, säkerhetskopia på annan plats och dokumenten i årets mapp och revisionspaketet.

## Systemdokumentation och behandlingshistorik (från 1.99-test.1)

Bokföringslagen 5 kap. 11 § och BFNAR 2013:2 kapitel 9 kräver systemdokumentation och behandlingshistorik. Plätt räknas inte som ett enkelt system (punkt 9.5) när moms, fakturor eller regler för kontering används, så den fullständiga dokumentationen behövs då.

- [x] Steg 1 (1.99-test.1): logg över ändringar i systemet. `systemlage`, `systemandringar` och `uppdateraSystemlogg` jämför årets sparade läge (kontoplan, regler för bankrader och motparter, moms, Plätt-version) och loggar skillnaderna i `ar.systemlogg` med tid, e-post och version. Körs när appen visas och innan den sparar; arkivkopior och helt låsta år ändras inte. Rutan Ändringar i bokföringssystemet under År och arkiv.
- [x] Steg 2 (1.99-test.1): varje ny verifikation får `av` (e-post) och `version` utöver `registrerad`, även rättelser, momsavräkning, årets resultat och resultatdisposition. Visas i verifikationen och som signatur i SIE-exporten.
- [x] Steg 3 (1.99-test.2): `behandlingshistorik(ar)` ger verifikationerna i registreringsordning (utan registreringstid först) med systemloggen och låsningarna; `behandlingshistorikDokument` med filter (allt, poster, system). PDF via `dokumentPdf`, som visar ett dokument från kärnan (rubriker, stycken, listor, tabeller).
- [x] Steg 4 (1.99-test.2): `arEnkeltSystem` (punkt 9.5: moms, fakturor och kvitton i Plätt eller regler för kontering gör systemet icke enkelt), `arkivplan` och `systemdokumentation`: kort (om bokföringen, verifikationer och rättelser, läsbar form, behandlingshistorik, arkivplan, roller) eller fullständig (även kontoplan, sammanställning, samlingsplan och flöden, behandlingsregler). Rutan Systemdokumentation och behandlingshistorik under År och arkiv.
- [x] Steg 5 (1.99-test.3): säkerhetskopia (zip) med bokföringsfilen, och per år SIE, systemdokumentation, behandlingshistorik och underlag; nedladdning med egen knapp när den är klar. `noteraKopia` sparar tid och e-post i `store.sakerhetskopior`; `kopiaKontroll` i bokslutets kontrollista (klar när kopian är nyare än årets senaste registrering). Arkivplanen finns i systemdokumentationen (`arkivplan`).
- [x] Steg 6 (1.99-test.3): när året låses helt sparas systemdokumentationen och behandlingshistoriken som PDF i årets mapp i OneDrive (`sparaArsdokument`, ersätter tidigare versioner). Revisionspaketet har båda i mappen Rapporter. Inte provat mot en riktig OneDrive här.

## Släppt: 1.98 (2026-12-01)

- Huvudversionen får testversionerna 1.98-test.1 till 1.98-test.17: Bidrag (Bidragskollen, Ansökningar, guide, AI-utkast, sökning och återrapport), rollen medlemsansvarig med logg och Ångra, rollöversikten, Tyck till, stekpannan och rättelserna för långa texter och långa AI-svar.

## Tyck till som egen sida (testversion 1.98-test.17)

- Vyn `tyck-till` (`vyTyckTill`) ligger under Inställningar efter Om Plätt, med ikon i undermenyn (`FLIK_IKON`). Typen väljs med tre knappar med ikoner (`tycktill-typ`). Länken i sidomenyns fot är borttagen; Om Plätt och Fråga Plätt länkar till sidan.

## Föreningen i Tyck till (testversion 1.98-test.16)

- `supportMejl` tar `forening` ({ namn, orgnr }) och lägger det först bland uppgifterna; `info` ger raderna för förhandsvisningen. I Tyck till är det förvalt och kan bockas ur. Inga belopp, medlemmar eller bokföring följer med.

## Mindre lutning (testversion 1.98-test.15)

- Bara pannan lutar, 10 grader. Plätten ligger rakt och åker rakt upp och ner.

## Pannan lutar (testversion 1.98-test.14)

- `stekSvg` lutar pannan och plätten 20 grader (skaftet uppåt till höger). En knapprad med stor panna (`.row:has(> .stek-stor)`) läggs i jämnhöjd längs nederkanten, och pannan ligger tätt intill knappen.

## Pannan bredvid knappen (testversion 1.98-test.12)

- `stek` visar åter texten i knappen. `stekStor` ligger i knappraden till höger om knappen, utan synlig text. Under Bidrag direkt efter sökknappen (1.98-test.13) (dold text för skärmläsare och `title`).

## Bara pannan (testversion 1.98-test.11)

- `stek` och `stekStor` visar bara stekpannan. Texten ligger kvar dold för skärmläsare (`visually-hidden`) och som `title`.

## Tyck till (testversion 1.98-test.10)

- `supportMejl` och `enhetFran` i kärnan: ett färdigt mejl till `SUPPORTADRESS` (plattsupport@kitsor.se) med typ, text och version, sida, enhet, roll och tid, men inget om föreningen; personnummer tas bort. Formuläret under Om Plätt, länk i sidomenyns fot och i Fråga Plätt. Demon skickar inget.
- Senare, med server: ärenden i ett privat GitHub-repo och svar i appen.

## Plätt steker (testversion 1.98-test.9)

- `stek(text)` och `stekStor(text)` visar en SVG med CSS-animation (plätten vänds, ånga och os) i stället för texten "AI skriver …". Färgerna följer temat; `prefers-reduced-motion` stoppar rörelsen.

## Bidrag, steg 4: bokföringen och återrapporten (testversion 1.98-test.8)

- `kopplaVerTillBidrag` och `slappVerFranBidrag` sparar kopplingen i ansökan i styrelsens fil (verifikationerna ändras inte). `bidragsredovisning(ansokan, arMap)` ger intäkter (klass 3), kostnader (klass 4–7), kvar av bidraget och posterna. `aterrapportUppdrag` ger ett AI-utkast till återrapporten.
- Råd om bokslut: ej förbrukat bidrag bokförs som skuld (till exempel 2970 Förutbetalda intäkter).

## Bidrag, steg 3: AI (testversion 1.98-test.7)

- `bidragsutkastUppdrag(ansokan, fakta)` och `normaliseraBidragsutkast`: utkast till ansökan med det som saknas och frågor. Personnummer tas bort, och AI uppmanas att aldrig be om dem. Utkastet sparas på ansökan.
- `utlysningsUppdrag` och `normaliseraUtlysningar`: sökning på webben (Claudes verktyg `web_search`, `webbsok` i uppdraget) efter utlysningar som inte finns i katalogen; svar utan källa tas bort.
- Fråga Plätt får Bidragskollen och ansökningarna i läget, och egna exempelfrågor under Bidrag. Demon har påhittade svar.

## Bidrag, steg 2: guide, underlag och ansökningar (testversion 1.98-test.6)

- `BIDRAGSGUIDE` (steg och underlag per stöd) och `BIDRAGSUNDERLAG` (vad som finns i Plätt och vad som tas fram externt); `bidragsguide(id, har)`.
- Ansökningar i styrelsens fil (`styr.bidrag`): `nyAnsokan`, `andraAnsokan` (status planerad, skickad, beviljad, avslag, återrapporterad; frist, belopp, beslut, återrapport, ansvarig, anteckningar), `taBortAnsokan`, `ansokningsPaminnelser`. Fliken Ansökningar; Att göra påminner.

## Bidrag, steg 1: Bidragskollen (testversion 1.98-test.5)

- Ny del i menyn, Bidrag (`b-kollen`, `b-profil`), för den som får ändra styrelsens material. Flikraden på telefon har sex knappar; Inställningar heter Inställn. där.
- Kärnan: `BIDRAGSKATALOG` (Stockholms stad, RF, Region Stockholm, Arvsfonden, Fritidskortet; kontrollerad `BIDRAG_KONTROLLERAD`), `normaliseraBidragsprofil`, `bidragskoll(profil, idag)` med bedömning (passar, kanske, passar inte), uppskattat belopp i ören och nästa frist, `bidragssummering`, `bidragsfristerInom`. Tester i `tester/bidrag.test.mjs`.
- Profilen sparas i styrelsens fil (`bidragsprofil`, och ansökningar i `bidrag`), som slås ihop post för post.
- Översikten visar pengar att söka och nästa frist; Att göra påminner 30 dagar före en frist. Demon har en ifylld profil.
- Plan: steg 2 guide per stöd, underlagspaket och ansökningar; steg 3 AI-utkast, vad som saknas, bidragscoach och AI-sökning efter nya utlysningar; steg 4 koppling till bokföringen och återrapporter. Katalogen uppdateras regelbundet.

## Medlemsansvarig (testversion 1.98-test.4)

- Ny roll `medlemsansvarig`: läser bokföringen (appen öppnas från bokföringsmappen) och får ändra i medlemsregistrets mapp. `registerNiva` i kärnan ger 'full' (kassör, systemadministratör, bokförare), 'medlemmar' (medlemsansvarig), 'las' eller null. Appen släpper igenom medlemshandlingarna (`MEDLEMSHANDLINGAR`) och medlemsfälten utan skrivrätt till bokföringen, och sparar registret om `regKanSkriva()`.
- `avforTillatet`: den medlemsansvarige avför inte den som betalat i år, och bara vid utträde eller enligt stadgarnas regel. `taBortMedlem` stoppar redan borttagning av den som har betalningar.
- `loggaRegister` lägger varje ändring av medlemmar och betalare i `reg.logg` med hur raderna såg ut innan; `angraRegister` ångrar. `rensaRegisterlogg` tar bort personuppgifter om avförda efter sju dagar. Kassören ser andras ändringar på översikten (`registerandringarSedan`) och kan ångra eller markera som sedda.
- `slaIhopRegister(bas, mitt, fjarr)` slår ihop samtidiga ändringar rad för rad (medlemmar, betalare, betalningar, terminer, kvitton, logg). Versionen som senast lästes eller sparades sparas som bas i webbläsaren. Vid 412 eller när någon annan har sparat hämtas deras version, slås ihop och sparas igen. Utan bas frågar appen som förut.
- Tester i `tester/medlemsansvarig.test.mjs`.
- Kvar: inläsning av medlemmar från Idrottsarenan (behöver exportens kolumner).

## Översikt över rollerna (testversion 1.98-test.3)

- `rollOversikt()` i kärnan räknar fram en tabell ur `behorighet`, `kanFaSkrivratt`, `kanTaSkrivratt` och `revisionsBehorighet`, med kolumnerna Systemadministratör, Kassör, Styrelsen, Bokförare, Revisor och Valberedning (`ROLLKOLUMNER`). Visas under År och arkiv (efter Roller och skrivrätt) och i demon. Den egna rollen markeras.
- Året i rutan för räkenskapsår är centrerat.

## Svar i delar från Claude (testversion 1.98-test.2)

- Rättat: Anthropics bibliotek stoppar anrop utan streaming när taket för svaret är högt ("Streaming is required…"), vilket drabbade samlad granskning (taket 24 000). Claude och Claude i Microsoft Foundry anropas nu med `messages.stream(…).finalMessage()`. Kostnaden beror bara på hur mycket som faktiskt skrivs.
- Tekniska fel på engelska (`arEngelsktFel` i kärnan) visas med en svensk förklaring först och den tekniska texten inom parentes.

## Långa texter i hjälpen att läsa (testversion 1.98-test.1)

- Rättat: hela stadgar och andra långa texter gav "Svaret blev för långt". `delaText` i kärnan delar texten i delar på högst 4 000 tecken, helst vid tomma rader (paragrafer), annars vid § och numrerade punkter, radbrytningar och meningar. Varje del skickas för sig (`textstodUppdrag` med del och antal delar, högre gräns för svaret) och svaren sätts ihop i ordning. Knappen visar "del 2 av 4". Ett begripligt felmeddelande om något ändå går fel.

## Version 1.97 (släppt till alla 2026-11-30)

- Samlar testversionerna 1.97-test.1 till test.9: SIE-inläsning som arkivkopia, demo med påhittad förening, rollbyte, påhittade AI-svar och påhittad OneDrive, hjälp att läsa texter på lättläst svenska och valfritt språk, och skala och belopp i månadsdiagrammet.

## Enklare skala i månadsdiagrammet (testversion 1.97-test.7)

- `diagramSkala` ger bara baslinje, mitt och topp. Toppen är 1, 2, 4, 6, 8 eller 10 gånger en tiopotens i kronor, på eller över det största beloppet. Etiketterna (`diagramEtikett`) räknas i kronor, tusental, miljoner eller miljarder så att de har högst tre tecken, utan enhet (från 1.97-test.9).
- Raden under diagrammet visar beloppen i hela kronor.

## Skala och belopp i månadsdiagrammet (testversion 1.97-test.6)

- Översiktens diagram har vågräta linjer med belopp. `diagramSkala(max)` i kärnan ger jämna steg (1, 2 eller 5 gånger en tiopotens i hela kronor), högst fyra steg, och en topp på eller över det största beloppet. Tester i `tester/diagram.test.mjs`.
- Varje månad är en knapp: intäkter, kostnader och resultat för vald månad visas under diagrammet (senaste månaden som standard). Fungerar på telefon, där den gamla rutan vid muspekaren inte syntes.

## Hjälp att läsa texter (testversion 1.97-test.5)

- För styrelseledamöter och andra som inte har svenska som modersmål. Knappen "Förklara enkelt" (lättläst svenska) vid låsta protokoll, handlingar inför möten (läsläge), stadgar och ärenden. Under Min sida kan var och en skriva valfritt språk och får då också en knapp för det språket. Valet sparas bara på enheten.
- Kärnan: `normaliseraTextstodVal`, `textstodNyckel`, `textstodEtikett`, `textstodUppdrag` (AI-skydd, personnummer tas bort, belopp, datum och namn behålls), `normaliseraTextstod`. Tester i `tester/textstod.test.mjs`.
- Svaren märks som hjälp ("Det svenska originalet gäller") och sparas i webbläsaren (högst 40), så att samma text inte skickas igen. Demon har påhittade svar på lättläst svenska och portugisiska.
- Senare: Fråga Plätt svarar på det valda språket, och lättlästa versioner av appens egna hjälptexter.

## Påhittad OneDrive i demon (testversion 1.97-test.4)

- Synkstatusen visar OneDrive med grön bock och förklarar att allt sparas i webbläsaren. `sparaOd` gör inget i demon.
- `vyDemoOneDrive` under År och arkiv: mapparna, personerna med roller och skrivrätt, och för kassören en inbjudan som bara läggs till i demons rollfil.
- Elektronisk underskrift av protokoll fungerar som på riktigt: den inloggade rollen skriver under för sig själv.

## Påhittade AI-svar i demon (testversion 1.97-test.3)

- `demoAiSvar(uppdrag, { idag })` i kärnan ger svar efter uppdragets schema: tolkning av kvitton, Fråga Plätt (med en sida att gå till), protokollutkast, stadgar, frågor om stadgarna, granskning (ett svar per krav i listan), samlad granskning, kallelse, verksamhetsberättelse och sammanfattning av handlingar. Okända scheman får ett svar som följer schemat.
- `aiSvar` och `aiKonfigurerad` i appen använder dem i demon; inget skickas till någon AI-tjänst. Demoföreningen har stadgar (`DEMO_STADGAR`).

## Demo med rollbyte (testversion 1.97-test.2)

- Adressen `?demo` öppnar en påhittad förening (Dansföreningen Kvarnbacken). Demon är ett övningsläge med egen lagring (`demo:` i webbläsaren); den riktiga appens inställningar (OneDrive, välkomstkort, sedda nyheter) rörs inte.
- `demoForening(idag)` i kärnan bygger allt med appens egna funktioner: arkivår från en påhittad SIE-fil (`demoSie`), förra året med bokslut, i år fram till dagens datum, medlemsregister med betalningar kopplade till verifikationer, möten (protokoll som skrivs under när demon startas, ett som väntar på justeraren, nästa möte med utskickade handlingar), uppgifter, kommentarer, ärenden, kontakter, förtroendeuppdrag och en rollfil.
- Visa som: kassör, ordförande, ledamot, revisor och valberedning (`DEMO_ROLLER`). Behörigheten kommer från `behorighet` i kärnan, samma som i den riktiga appen.
- Tester i `tester/demo.test.mjs`: åren går ihop, UB blir IB, inget efter dagens datum, betalningarna pekar på verifikationer, bara påhittade adresser, och `DEMO_VYER` täcker varje vy i nyhetslistan, så att testet larmar när en ny funktion saknas i demon.

## SIE-inläsning som arkivkopia (testversion 1.97-test.1)

- Under Inställningar, År och arkiv: "Tidigare år från ett annat bokföringsprogram". En eller flera SIE-filer (typ 1–4) läses i webbläsaren och blir låsta arkivkopior (`grovkopia.kalla = 'sie'`).
- Kärnan: `sieAvkoda` (PC8/CP437, Windows-1252 eller UTF-8), `sieFalt`, `sieOre` (belopp till ören utan flyttal), `tolkaSie`, `sieArkivAr`, `arkivKalla`, `arkivKrock`. Tester i `tester/sie.test.mjs`, bland annat att export och inläsning ger samma saldon.
- Bara räkenskapsår 0 läses in. Verifikationer med flera serier numreras i datumordning med serie och nummer först i texten. #BTRANS och #RTRANS hoppas över. Kostnadsställen och projekt sparas på raden men visas inte.
- Kontroller som avvikelser: verifikationer som inte går ihop, datum utanför året, ingående balans som inte går ihop, och filens UB/RES mot ingående balans plus verifikationerna.
- SIE typ 1–3 (bara saldon) ger en verifikation för årets förändring, så att rapporterna stämmer.
- Ett år som överlappar ett vanligt räkenskapsår läses inte in. Texterna om arkivkopior säger "från Excel" eller "från SIE-fil".

## Version 1.96 (släppt till alla 2026-11-30)

- Samlar testversion 1.96-test.1: OneDrive-raden centrerad mellan årsrutan och flikarna.

## OneDrive-raden centrerad (testversion 1.96-test.1)

- På telefon flyttas statusraden (translateY i `justeraBild`) så att den står mitt mellan årsrutans underkant och flikradens överkant. Rubrikens höjd ändras inte.

## Version 1.95 (släppt till alla 2026-11-30)

- Samlar testversion 1.95-test.1: cirklarna i höjd med överkanten på årsrutan.

## Rubriken på telefon, cirklarna i höjd med årsrutan (testversion 1.95-test.1)

- Mitten av Plätts cirkel och bilden ligger i höjd med överkanten på årsrutan (`justeraBild`, `#valjAr`); utan årsruta mitten av mittendelen.

## Version 1.94 (släppt till alla 2026-11-30)

- Samlar testversionerna 1.94-test.1 till test.3: underskriftssidan i årsrapporten med namn och roller, rubriken på telefon i balans och statusraden ovanför flikarna.

## Rubriken på telefon, finjustering (testversion 1.94-test.2)

- Bilden (`#narvaro`) placeras så att dess mitt ligger i höjd med mitten av Plätts cirkel (`justeraBild`, vid ritning, närvaro och ändrad storlek).
- 1.94-test.3: Plätts cirkel flyttas (translateY) till mitten av mittendelen, från namnets överkant till statusradens underkant, och bilden följer cirkeln. Mindre luft ovanför namnet.
- Statusraden låg efter flikraden i sidomenyn och hamnade över flikarna på sidor med flikar. På telefon ordnas sidomenyn nu som rubrik, statusrad och flikar (flex med `order`), så att bara flikarna ligger kvar högst upp vid scrollning.

## Underskrifter i årsrapporten (testversion 1.94-test.1)

- Underskriftssidan får namn och roll (`styrelseUndertecknare`: ordinarie styrelse med gällande mandat, sorterad efter roll, samma person en gång; annars `tolkaUnderskriftsrader` från Årsmötet eller rollerna). En ruta per person, ort och datum från Årsmötet. Den som inte ska skriva under kryssas bort (`arsrapportBort`).
- I en liten ideell förening kräver lagen oftast inget; vanligt är att hela den ordinarie styrelsen skriver under, inte suppleanter eller revisorer.

## Version 1.93 (släppt till alla 2026-11-30)

- Samlar testversion 1.93-test.1: OneDrive-status med symbol och tryck för detaljer.

## OneDrive-status med symbol (testversion 1.93-test.1)

- Statusraden visar "OneDrive" och en symbol för läget (`synkLage`: ok, sparar, vantar, fel, lokal), utan bakgrund, under året på telefon. Tryck visar tidpunkt, mapp och Synka nu (`ritaSynkstatus`, `synkInfoOppen`). Klasserna har prefixet `sl-` för att inte krocka med appens `ok` och `fel`.

## Version 1.92 (släppt till alla 2026-11-29)

- Samlar testversionerna 1.92-test.1 till test.4: ny rubrik på telefon med grupperade år, logotypen i PDF:er mot vit bakgrund, synkstatus centrerad och PDF-visare i appen.

## PDF-visare i appen (testversion 1.92-test.4)

- Ett lager över hela skärmen (`visaPdf`) som ritar PDF:ens sidor med PDF.js 3.11.174 (laddas från jsDelivr först när den behövs, `laddaPdfJs`). Zoom 50–300 procent (`pdfZoomSteg`, `pdfSkala`), Dela, Ladda ner och Skriv ut, Esc stänger. Bilder visas direkt.
- Används för PDF:er som Plätt skapar (knappen Visa i `pdfKnappar`, protokoll, utlägg, revisionsberättelse, årsrapport, inskannat protokoll) och för inlästa underlag (`visaFil`).

## Synkstatus centrerad på telefon (testversion 1.92-test.3)

- `#synkstatus` centreras på telefon, i linje med den centrerade rubriken.

## Logotypen i PDF:er (testversion 1.92-test.2)

- En genomskinlig PNG blev en bild med SMask i PDF:en, och iPhone och Mac visade då en tunn grå kant i bildens ytterkant. Logotypen ritas nu mot vit bakgrund i en canvas och sätts in som JPEG (`forberedLogoPdf`, `logoPdfUrl`), högst 800 pixlar (`logoPdfStorlek`). En testfaktura gick från 370 kB till 19 kB.

## Rubriken på telefon (testversion 1.92-test.1)

- Telefon: rutnät med Plätts märke (bock och ordet plätt) till vänster, föreningens logotyp och namn centrerat och året under, bilden till höger. Långa namn kortas med tre punkter.
- Årsväljaren grupperar åren (`optgroup`: Räkenskapsår, Arkivkopior från Excel); arkivår heter "2025 arkiv" och får klassen `arkiv`. Ordet Räkenskapsår döljs visuellt på telefon men finns kvar för skärmläsare.

## Version 1.91 (rättelse, släppt till alla 2026-11-29)

- Fel: medlemsregistret skrevs över med ett tomt register i OneDrive. Om webbläsarens kopia av registret saknades men eTag för filen var kvar hämtades inte filen, och vid nästa sparning räknades det tomma registret som en ändring och skrevs över filen (med If-Match som stämde). Utan eTag skrevs filen dessutom utan villkor.
- Rättelse: ett tomt register i webbläsaren hämtas alltid från OneDrive; registret skrivs bara när det har lästs i sessionen eller filen saknas, och ett tomt register skrivs aldrig över en befintlig fil (`farSkrivaRegister`). Utan eTag används If-None-Match: * för registret, bokföringsfilen och rollfilen (`skrivVillkor`). Det som läses in vid start räknas inte som en ändring.
- Återställning: tidigare versioner av Medlemsregister.json finns i OneDrives versionshistorik.
- Provat i Playwright: 1.90 skriver över registret i scenariot, 1.91 gör det inte; nya medlemmar sparas som förut.

## Version 1.90 (släppt till alla 2026-11-29)

- Samlar testversionerna 1.90-test.1 och test.2: ny ordning i Styrelsen (sex flikar, årsmötet i steg, en granskning av stadgarna, utskick under kontakter), inställningar i flikar, bokslut med stegen först och en lista Att göra i översikten.

## Inställningar, Bokslut och Översikt (testversion 1.90-test.2)

- Inställningar: Föreningen (`in-forening`: uppgifter, logotyp, moms, Stockholms stad, avsändare), År och arkiv (OneDrive, roller, övning, revisionspaket, kontroller, låsning, säkerhetskopia), AI-hjälp (`in-ai`), Min sida och Om Plätt.
- Bokslut: stegen först, moms och deklaration som egna steg med hopp till korten under listan (`till-del`).
- Översikt: en lista Att göra med delarna Bokföringen och Styrelsen.

## Ny ordning i Styrelsen (testversion 1.90-test.1)

- Från en granskning av gränssnittet: Styrelsen hade tio flikar, varav bara tre och en halv syntes på telefon, och det som hör ihop låg på olika ställen.
- Sex flikar (`GRUPPER`): Möten (med Alla beslut som vy, `motesLage`, och Nytt möte bakom en knapp), Uppgifter, Årsmötet (steg i `details.am-steg`, ett öppet i taget, `amSteg`), Stadgar (en granskning mot en eller flera källor; äldre enskilda granskningar hopfällda), Förtroendeuppdrag och Kontakter och utskick.
- Gamla vyer leder rätt (`VYALIAS`): Beslut, Ärenden, Utskick och Stockholms stad. Steget Stockholms stad kan döljas (`forening.staden = false`).

## Version 1.89 (släppt till alla 2026-11-29)

- Samlar testversionerna 1.89-test.1 till test.8: mötespaket, samlad stadgegranskning med minimal och utökad nivå, revisorer jämfört med stadgarna och revisionsberättelse med elektronisk underskrift i revisorernas egen mapp, deklarationshjälp för INK3, moms för momsregistrerade föreningar (komplett) och hopfällda utbetalda utlägg.
- Revisorernas mapp skapas av systemadministratören under Förtroendeuppdrag eller Årsmötet innan revisorerna kan skriva under.

## Utbetalda utlägg hopfällda (testversion 1.89-test.8)

- Under Utlägg visas pågående utlägg (inte helt utbetalda) direkt. Utbetalda utlägg ligger i en hopfälld rad, Utbetalda utlägg (antal), sorterade efter senaste kvittodatum. Inget ändras i datan.

## Moms på fakturor och från kvitton (testversion 1.89-test.7)

- Fakturans rader får momssats (`moms`); priset är utan moms. `dokumentMoms` räknar moms per sats på summan för satsen, och `dokumentSumma` är summan med moms. Rader utan moms ger samma dokument som förut. Fakturan visar moms per sats och momsregistreringsnumret (`forening.momsnummer` i dokumentet).
- En faktura med moms blir ett underlag med `delning` (`dokumentDelning`): netto per intäktskonto (3001–3003 efter sats om raden saknar konto) och moms per momskonto. Förslaget för bankraden och Bokför utan bank använder delningen (`underlagDelning`).
- Momsbeloppet från AI-tolkningen sparas på underlaget (`moms`, bara i SEK). Ingående moms dras av bara när kassören kryssar i Dra av momsen (`momsAvdrag`).
- Därmed är momsen komplett: inställning, konton, momshjälp, fakturor, kvitton, momsrapport, avräkning och frister.

## Revisionsberättelse med elektronisk underskrift (testversion 1.89-test.6)

- Revisorerna får skrivrätt till mappen Styrelsearbete/Revision (`revisionsBehorighet`), som skapas av systemadministratören och sparas i rollfilen som `revMapp`. Mappen delas när någon får rollen revisor.
- Filen Revisionsberättelser.json (`tomRevision`, `normaliseraRevision`) har en berättelse per räkenskapsår: utkast (`sparaBerattelseUtkast`), låst med kontrollsumma och valda revisorer (`lasBerattelse`, `lasUppBerattelse` innan någon skrivit under), underskrifter (`signeraBerattelse`, `berattelseStatus`, `berattelserAttSkrivaUnder`). Ändringar görs med If-Match och görs om vid krock.
- Mallen finns både som text att skriva under i appen (`revisionsberattelseText`) och som Word för papper (`revisionsberattelseXml`), från samma innehåll (`revisionsberattelseMall`). Den undertecknade PDF:en kan sparas i ÅM-mappen av styrelsen.

## Moms i bokföringen (testversion 1.89-test.5)

- Tillval i `forening.moms` (`registrerad`, `fran`, `period`, `nummer`). Momskonton enligt BAS (`MOMSKONTOPLAN`: 2611, 2621, 2631, 2641, 2650, 3001–3003) läggs till med `sakraMomskonton`.
- Momshjälp i Ny verifikation (`momsDelning`, `momsRader`): ingående moms dras bara av när kostnaden hör till den momspliktiga verksamheten.
- Momsrapport per period (`momsperioder`, `momsrapport`): fält 05 (konto 3000–3099), 10–12 (2610–2639), 48 (2640–2649) och 49, i hela kronor (`helaKronor`). Momsavräkningar mot 2650 räknas inte (`momsavrakning`, `momsavraknadFor`). Sista dag (`momsfrist`, kontrollerat mot Skatteverket 2026-11-29): kvartal och månad den 12:e i andra månaden efter (17:e i augusti, och i januari för månad); helår efter räkenskapsårets slut enligt Skatteverkets tabell för juridiska personer utan EU-handel. Helg flyttas till måndag. Deklarerad per period i `ar.moms.lamnade`, och rad under Att göra.
- Moms på fakturor och AI-förslag med moms: klart i 1.89-test.7 (se nedan).

## Deklarationshjälp (testversion 1.89-test.4)

- Reglerna kontrollerade mot Skatteverket 2026-11-29: ideell medlemsverksamhet är alltid skattefri; för allmännyttiga föreningar är kapitalinkomster skattefria och rörelseinkomster skattefria om minst 75 procent har naturligt samband eller är hävdvunna; en allmännyttig förening med bara skattefri verksamhet lämnar första sidan och bilagan Särskild uppgift (INK3SUF, fält 4.1–4.12); sista dag efter räkenskapsårets sista månad.
- Intäkterna sorteras per rad efter konto och text (`DEKLKATEGORIER`, `deklarationsunderlag`) och kassören kan ändra typ per kategori (`ar.deklaration.typer`). Det som ska bedömas räknas försiktigt bort ur 75 procent. Svar om allmännytta i `ar.deklaration.allmannyttig`, med förslag från stadgegranskningen (`allmannyttaForslag`). Frist (`deklarationsfrist`, helg flyttas till måndag) och rad under Att göra tills `lamnad`.
- Plätt räknar inte fram skatten när något är skattepliktigt; kortet hänvisar till revisorn eller Skatteverket.

## Revisorer (testversion 1.89-test.3)

- Antalet revisorer och suppleanter läses ur stadgarna (`revisorKravIStadgar`) och jämförs med förtroendeuppdragen som gäller i dag (`revisorKontroll`), med varning för jäv när samma namn är revisor och vald till styrelsen. Kortet Revisorer under Förtroendeuppdrag och Årsmötet, och en rad under Att göra.
- Mall för revisionsberättelsen som Word (`revisionsberattelseXml`), med underskriftsrader för de valda revisorerna. Kan laddas ner även i läsläge.
- Kontrollerat mot källorna 2026-11-29: Stockholms stad kräver revisionsberättelse undertecknad av "den eller de revisorer som valts på årsmötet". RF:s stadgar (3 kap. 1 §) kräver inte medlemskap för revisor; arbetstagare hos föreningen får inte vara revisor.

## Samlad stadgegranskning (testversion 1.89-test.2)

- Granskning mot flera kravlistor i ett AI-anrop (`samladGranskningsUppdrag`, `SAMLAD_SCHEMA`). Kraven får id `lista:krav`. Svaret normaliseras (`normaliseraSamlad`): bedömning per krav, högst ett förslag per paragraf och nivå (dubbletter slås ihop och markeras som krock), bedömning per källa för varje förslag, krav som kan uppfyllas utan stadgeändring (`annatSatt`), krav om arbetssätt och krav utan bedömning.
- Två nivåer: minimal (bara där stadgarna strider mot ett krav eller kravet måste stå i stadgarna) och utökad (även rekommendationer). `samladForslag` väljer förslagen för en nivå; varje förslag har `omNiAvstar`.
- Valda förslag läggs i utkastet till nya stadgar (`samladTillUtkast`). Granskningen sparas i `stadgar[].granskningar.samlad`.

## Mötespaket (testversion 1.89-test.1)

- Handlingar inför mötet: dagordningen är mötets paragrafer, som får id (`medPunktIds`). Varje punkt kan få underlag, bilagor (`fil`, `lank`, `arende`, `stadgeutkast`, `ekonomi`) och ett beslutsförslag (`andraPunkt`, `laggTillBilaga`). Ekonomin bifogas som ögonblicksbild (`ekonomiOgonblick`). Protokollets text påverkas inte.
- Utskick med version (`skickaUtPaket`); punkter som ändrats efter utskicket syns (`andradePunkter`). Läsningar och stöd sparas per person i `paketsvar` i styrelsens fil, så att flera kan svara samtidigt utan krock (`markeraPaketLast`, `sattStod`, `paketStatus`).
- Väntar på dig och påminnelsen visar handlingar att läsa (`handlingarAttLasa`), mejl om handlingarna (`paketMejl`), kommentarer per punkt (typ `punkt`), förslag till beslut i protokollet (`forslagTillBeslut`, `beslutsText`) och AI-sammanfattning (`paketSammanfattningUppdrag`).

## Version 1.88 (släppt till alla 2026-11-28)

- Samlar testversionerna 1.88-test.1 till test.8: nyhetskortet, Kom igång, flera föreningar och bara huvudmappen, ärenden med @, momskoll, ämnesgräns och tak för AI, föreningens AI-nyckel, styrelsens funktioner i läsläge, stadgar från alla filtyper, Konto på Min sida och mejl direkt bara med riktig brevlåda (`harMicrosoftBrevlada`).
- Testversionens spärr (märkfil) och egna inställningsfil gäller bara testkanalen.

## Bara huvudmappen och flera föreningar (testversion 1.88-test.7)

- Plätt arbetar bara i föreningens huvudmapp. Sökningen efter Styrelsearbete i hela OneDrive är borttagen, liksom att slå ihop eller flytta in mappar utifrån och "Samla appens mappar". Flytta huvudmappen flyttar den som den är.
- Flera föreningar: Mina föreningar på Min sida och Byt förening i menyn. Den öppna föreningen (`aktiv-forening`) har egna nycklar i webbläsaren (`LSF`: data, OneDrive-koppling, Kom igång, kopior, avsändare) och egen IndexedDB. I inställningsfilen ligger den första föreningen överst som tidigare och fler under `foreningar[id]` (`appinstallningarFor`, `appinstallningarAndring`, `foreningarIInstallningar`), så att listan följer med till andra enheter. En ny förening får samma inloggning men ingen mapp.
- Testmappar: en vägrad mapp glöms i inställningsfilen innan något mer händer (rättar en loop i test.6), och när användaren själv väljer en vägrad mapp står det varför i stället för att sidan laddas om.

## Testmappar (testversion 1.88-test.6)

- Spärren i 1.88-test.4 litade på huvudversionens inställningsfil i appmappen, som kan saknas (appmappen följer appregistreringens namn). Testversionen kopplades därför till den riktiga mappen hos användaren.
- Nu arbetar testversionen bara i mappar med märkfilen `plätt-testmapp.txt` (`testmappBeslut`): en tom mapp märks, en mapp med bokföring utan märkfil vägras utan fråga, och huvudversionens mapp vägras alltid. Kontrollen görs vid första synken och vid start; en otillåten koppling tas bort och datan glöms i webbläsaren.
- En testkopia av riktig bokföring: kopiera mappen i OneDrive och lägg märkfilen överst i kopian.
- Översikten säger till när bokföringen bara finns i webbläsaren, med Koppla OneDrive, Spara en kopia och datum för senaste kopian.

## Föreningens gemensamma AI-nyckel (testversion 1.88-test.5)

- Systemadministratören kan lägga in en nyckel för hela föreningen. Den sparas i styrelsens fil (`installningar`, `foreningsAi`), så alla i styrelsen och revisorn kan se den; en månadsgräns hos AI-tjänsten rekommenderas. En egen nyckel går före (`aiUppgifterFor`). Nyckeln följer inte med i säkerhetskopior.

## Avgränsning

- Plätt är för ideella föreningar, inte för företag. Företagsbokföring har etablerade aktörer och kräver en servicenivå som inte går att ge när Plätt inte är huvudsysslan.
- Moms och deklaration byggs för föreningar som behöver det: Plätt räknar fram och förklarar, föreningen lämnar uppgifterna till Skatteverket själv.

## Kommande

- **Roller och uppsättning (beslut 2026-12-06; byggt i 2.7-test.3, se ovan).** Systemadministratören sköter uppsättningen, kassören bokföringen. Plätts mappar ägs av ett eget konto i föreningens Microsoft 365, `platt@…` (utan ä), som bara används i OneDrive på webben när systemet sätts upp; systemadministratören arbetar i Plätt med sitt eget konto.
  1. Bara systemadministratören gör uppsättning: koppling till OneDrive och val av mapp, flytt till ett annat konto, roller och inbjudningar, låsning och inloggning, AI-tjänsten för föreningen. Kassören sköter bokföringens egna inställningar (kontoplan, bankkonton, regler för kontering, moms, bokslut) och säkerhetskopian. Gå igenom alla ställen där ägaren av mappen eller kassören i dag kan göra uppsättning.
  2. Systemadministratören får bevara bokföringen utan att bokföra: säkerhetskopia (zip och JSON), SIE-export, revisionspaket, systemdokumentation och behandlingshistorik, ta och flytta skrivrätten, ta bort roller och personer. Inte bokföra, rätta, låsa eller låsa upp, göra bokslut eller ändra kontoplanen; behöver systemadministratören bokföra ger hen sig själv rollen kassör.
  3. En tom, delad Plätt-mapp: den som först öppnar den med skrivrätt blir systemadministratör (eftersom `platt@` aldrig loggar in i Plätt).
  4. Mappen: mappvalet förklarar att föreningen skapar en egen mapp för Plätt, förslagsvis med namnet Plätt, där Plätt lägger alla sina undermappar och sköter allt innehåll, och att föreningens andra filer ska ligga utanför den. Var mappen ligger bestämmer föreningen; ett exempel kan vara `Administration/Plätt`, men Plätt kräver ingen viss struktur. Vid flytten laddas mappen upp med det namn föreningen valt.
  5. Två systemadministratörer eller en reserv. Rollen systemadministratör kan redan ges till flera; Plätt rekommenderar två, så att föreningen kan arbeta när den ena är bortrest. Regel: har föreningen bara en systemadministratör måste en reservadministratör utses, och förslaget är ordföranden; Plätt påminner under Att göra (för systemadministratören) tills det är gjort. Med två systemadministratörer behövs ingen reserv, men den är tillåten. Motsvarande för bokföringen finns redan: kassör och bokförare.
     Reservadministratören ger inga extra rättigheter till vardags, bara en rad under Min sida. Övertagande i steg: orsak, skriva TA ÖVER, ny inloggning hos Microsoft (`prompt=login`) och väntetid: 3 dagar när reservadministratören är ordförande (ordföranden har ansvaret för föreningen och kan behöva sköta t.ex. årsmötet i tid), annars 7 dagar. Under väntetiden ser systemadministratören en röd ruta och kan avbryta eller godkänna direkt. Därefter blir reservadministratören systemadministratör och den tidigare systemadministratören vanlig medlem. Allt loggas i rollfilen.
  6. (Ersatt av punkt 8, som gäller alla filer.)
  7. Rollfilen flyttas till en egen undermapp, `Plätt/System`: systemadministratören och reservadministratören kan redigera den (de har hela Plätt-mappen), alla andra med en roll får bara läsa. Kassören behåller skrivrätt i Bokföring men inte i rollerna. Vid flytten flyttar Plätt rollfilen dit och delar mappen.
  8. Integritetskontroll av alla Plätts JSON-filer (bokföringen, rollfilen, medlemsregistret, styrelsens material, förtroendeuppdragen, revisionen, flyttkartan; inte närvarofilen eller den egna inställningsfilen i appmappen). Plätt stämplar varje fil den sparar med en kontrollsumma (SHA-256) över innehållet samt vem och när. När en fil läses kontrolleras stämpeln och jämförs med OneDrives senast ändrad av. Stämmer det inte får systemadministratörerna och reservadministratören en varning: vilken fil, när, vem enligt OneDrive, en länk till versionshistoriken och Markera som granskad (loggas). Fångar ändringar i textredigerare, OneDrive på webben eller andra program; en tekniskt kunnig person kan räkna om kontrollsumman, men syns ändå i OneDrives versionshistorik. Ett starkare skydd skulle kräva en server.
  - Utanför Plätt, en gång: dela `Administration/Plätt` från `platt@` med både systemadministratören och reservadministratören (redigera); ordföranden som andra administratör i föreningens Microsoft 365; lösenordet till `platt@` förvaras säkert hos föreningen (t.ex. förseglat kuvert hos ordföranden).
  - Begränsning: Plätt körs i webbläsaren och rollerna är en fil i mappen. Övertagandet är en synlig, loggad ordning, inte ett tekniskt lås; det verkliga skyddet är behörigheterna i Microsoft 365, och OneDrive sparar versioner av varje fil.
  - Att prova i föreningens Microsoft 365: att den som har redigeringsrätt i en delad mapp får dela undermappar vidare (kan vara avstängt i föreningens inställningar), gästinloggningen och godkännandet av Plätt.
- **Flytt till föreningens Microsoft 365 (beslut 2026-12-05; byggt i 2.7-test.2, se ovan).** Föreningen har Microsoft 365 för ideella föreningar men ingen SharePoint-webbplats eller Teams, och ska inte behöva sätta upp det.
  - Upplägg: mappen (numera `Administration/Plätt`, se Roller och uppsättning) ligger i OneDrive för Plätts eget konto i föreningen (`platt@…`, gratislicens) som ingen loggar in med till vardags. Mappen delas med kassören (eget konto i föreningen) och med två personer som behåller sina privata Microsoft-konton och bjuds in som gäster. Vid byte av kassör flyttas inget; mappen delas med den nya och slutar delas med den gamla.
  - Bygga, i testversionen:
    1. Flyttguide *Flytta bokföringen till ett annat konto*: säkerhetskopia, instruktion för att kopiera mappen, val av den nya mappen och omkoppling av alla filer (underlag, kvitton, underskrivna protokoll, årsrapporter, logotyp) efter sökväg (`odMal` m.m.), eftersom kopior får nya id:n. Rapport över det som inte hittas. Används nu (privat OneDrive → `platt@`) och finns kvar vid behov.
    2. Gästinloggning: inbjudningslänken anger föreningens katalog (tenant) så att en gäst loggar in via föreningen med sitt privata konto. Prova med en av de två innan flytten; inte verifierat att Graph-åtkomst som gäst fungerar med privata konton.
    3. Kontrollera att systemadministratören får full skriv- och delningsrätt när mappen ägs av `platt@` och är delad med hens konto (förvaltare, byggt i 2.7-test.2).
  - Föreningen gör själv, en gång: skapa `platt@` med gratislicens, tillåt delning med personer utanför föreningen, godkänn Plätt vid första inloggningen, förläng kvarhållningen av borttagna användares OneDrive (t.ex. 10 år), och ha minst två administratörer.
  - Hitta den delade mappen (beslut 2026-12-29, byggt i 2.8-test.1, se ovan). Microsoft har avvecklat `GET /me/drive/sharedWithMe` (slutar ge svar efter november 2026), som knappen Visa mappar som delats med mig använder. Den som redan är kopplad märker inget (mappen står i den egna inställningsfilen i appmappen), och Plätts inbjudningslänkar pekar ut mappen direkt. Det som går sönder är första uppsättningen, när `platt@` har delat den tomma Plätt-mappen och ingen inbjudningslänk finns än.
    1. Förstahandsval: `platt@` loggar in i Plätt en gång vid uppsättningen, under Är det här föreningens lagringskonto?. Plätt sätter upp mappen och rollerna, delar den och skickar inbjudningar till systemadministratören och reserven. Sedan loggar `platt@` ut och används inte i Plätt igen (undantag från principen att `platt@` aldrig loggar in i Plätt). Lagringskontot får ingen roll.
    2. Reserv: klistra in OneDrive-länken till den delade mappen; Plätt öppnar den via `GET /shares/{u!base64url-länk}`. Samma lösning provas först i Headspace och används sedan i Ledger, Plätt och Abroad (se projekt-nav, `monster/onedrive.md`, Hitta mappen).
    3. Reserv: genväg i OneDrive (Lägg till genväg i Mina filer); Plätt öppnar genvägen som en delad mapp.
    4. Att prova: om sökningen i OneDrive (`/me/drive/search`) tar med delade mappar i föreningens Microsoft 365, så att Plätt kan föreslå mappen Plätt.
    - Texten Inga mappar är delade med dig byts mot en hänvisning till sätten ovan. Klart innan flytten görs.
- **Ägarskap, adress och licens (beslut 2026-12-06, inget byggt).** Plätt ska inte hänga på utvecklarens privata konton, och ingen förening ska bli fast om utvecklingen slutar.
  - Ägare: en gratis GitHub-organisation för Plätt, `platt-app` (skapad 2026-12-06, repot är inte flyttat än). Den skapas från utvecklarens vanliga konto; inget andra konto behövs. Ger en adress som `platt-app.github.io` om repot döps till `<organisation>.github.io`. Testkanalen blir `…/test/` och känns igen som i dag. Senare kan en andra ägare läggas till.
  - Ingen egen domän. En domän kostar varje år, och när den inte betalas längre kan någon annan köpa den och lägga en egen sida på adressen som står i gamla inbjudningar och genvägar. En adress på github.io kostar inget och går inte ut. Vill någon senare ha en domän kan den kopplas på och betalas av den som vill ha den.
  - Appregistreringen hos Microsoft (`0c0a38fc-…`) ska inte ligga i ett privat konto som kan stängas. För den egna föreningen: i föreningens Microsoft 365. Den har ingen hemlighet som går ut och fungerar orörd i många år.
  - Byte av adress: alla nya länkar följer med (`omdirigering()`, `appLank()`). Utan egen domän byter webbplatsen värd (från `karmadonkey.github.io` till organisationens), och då försvinner det som ligger i webbläsaren: inloggning, inställningar, osynkade ändringar och filcachen. Därför görs bytet samtidigt med flytten till föreningens Microsoft 365, när alla ändå loggar in och kopplar mappen på nytt; be alla synka först. Före bytet: lägg in de nya omdirigeringsadresserna i appregistreringen och den nya värden i `STANDARD_KLIENTER`. Den gamla adressen ska skicka vidare i många år, med både `?` och `#` (inbjudningar ligger i `#inbjudan=` och `#uppdrag=`), eftersom adressen står i skickade inbjudningar och mejl, i genvägen (.url) i OneDrive-mappen och i PDF:er och revisionspaket som redan skapats. Genvägen i OneDrive kan Plätt skriva om vid nästa synk. Hemskärmsikonerna behöver läggas till på nytt.
  - Om utvecklingen slutar: appen ligger kvar och fungerar som den gör; datan ligger alltid i föreningens OneDrive och kan exporteras som SIE och säkerhetskopia. Beskedet till föreningarna blir tre val: fortsätt som vanligt (AI-hjälpen är det som troligast slutar fungera först, när modeller byts ut), ta en egen kopia i en egen GitHub-organisation med egen appregistrering (Plätt stöder redan eget Client ID), eller byt program med SIE-exporten. Organisationen kan lämnas över om någon vill ta över utvecklingen.
  - Behövs innan en andra förening börjar: en guide för att ta en egen kopia (GitHub-organisation, GitHub Pages, appregistrering), ett tydligt besked i Om Plätt och när en förening börjar (utan garanti; den som vill vara säker tar en egen kopia), och ett beslut om licens.
  - Öppen fråga, licens. Repot har ingen licens i dag; då får ingen annan lagligt kopiera och fortsätta med Plätt, även om koden är publik. Tre vägar:
    1. Öppen licens (till exempel MIT): vem som helst får använda och kopiera gratis. Enklast och tryggast för föreningarna, men det går då inte att ta betalt för själva appen. Kan inte tas tillbaka för kod som redan är släppt.
    2. Öppen kod, betald tjänst: föreningarna betalar en årsavgift för adressen, uppdateringar och hjälp, men kan alltid ta koden.
    3. Betald licens som blir öppen om utvecklingen slutar: går att ta betalt, men ingen blir fast.
    Tar utvecklaren betalt följer F-skatt och moms (eller försäljning via en förening eller ett bolag; fråga Skatteverket eller en rådgivare), och förväntningar på hjälp och rättelser, så hur ett avslut går till ska stå i villkoren. Personuppgifter är enkelt: föreningarnas data passerar aldrig utvecklaren. Beslut om licens tas innan en andra förening börjar.
- Ordning efter beslut 2026-11-29: mötespaket (1.89-test.1), samlad stadgegranskning mot flera källor, revisorer (flera revisorer i texterna, revisionsberättelse som alla revisorer skriver under, kontroll mot stadgarna, mall för att fråga en revisor), deklarationshjälp och moms i bokföringen.
- Valberedning (senare, när en förening behöver den): uppdrag som går ut, kandidater med status, valberedningens förslag till ÅM-mappen, i en egen fil som bara valberedningen läser.
- Demoversion (när det blir aktuellt att visa Plätt för andra föreningar). En påhittad förening som visar alla viktiga funktioner, till exempel på adressen `…/forening-bokforing/demo/` eller med `?demo`. Den kan ligga i repot, eftersom allt är påhittat. Idéer:
  - Bygg demon när den behövs. Låt en funktion i kärnan skapa demoföreningen med appens egna funktioner, i stället för att spara en färdig datafil. Då följer demon med när appen ändras och blir inte gammal.
  - Ett test kontrollerar att demon har innehåll för varje vy i nyhetslistan. Då märks det när en ny funktion saknas i demon.
  - Demon bygger vidare på övningsläget: data bara i webbläsaren, inget sparas i OneDrive och den kan börja om. Funktioner som kräver inloggning, som AI, delning och e-underskrift, visas med förklaring eller med påhittade svar.
  - Namn, organisationsnummer, bankkonton och Swish-nummer är påhittade och får inte likna någon riktig förening eller person.

- Moms och deklaration för föreningar, i tre steg (reglerna kontrolleras mot Skatteverket innan de byggs):
  1. Momskoll: klar i testversion 1.88-test.5 (`momskoll`, `MOMSGRANS`). Letar efter intäkter på konton 3000–3999 (utom bidrag 3980–3989) med nyckelord för sponsring, reklam, försäljning och uthyrning (försäljningskontona 3000–3099 alltid), jämför med omsättningsgränsen 120 000 kr och visar det i Att göra och under Bokslut.
  2. Moms i bokföringen: klar i testversionerna 1.89-test.5 och test.7 (momskonton, momshjälp, fakturor, kvitton, momsrapport, avräkning, frister).
  3. Deklarationshjälp: klar i testversion 1.89-test.4. Senare: arvoden med arbetsgivardeklaration och kontrolluppgifter.

## Integritet

- Koden kan vara publik. Bokföringsdata, medlemsnamn och underlag ligger bara i OneDrive.
- Medlemsregistret (namn, kategori och vilka Swish-nummer som betalar för vem) sparas i en egen fil i en egen mapp bredvid bokföringsmappen (från version 1.13). Den som får läsa bokföringen ser inga namn, och verifikationerna innehåller inga namn.
- Medlemmar avförs vid utträde eller enligt stadgarna (ingen årsavgift två verksamhetsår i följd). Då tas namn och telefonnummer bort; betalningarna finns kvar utan namn för statistiken.
- Kvitton till medlemmar: bara kvittonummer och datum sparas. Personnummer och andra uppgifter på kvittot sparas inte.
- Testerna använder bara påhittade namn och nummer.
- Analysen i fas 1 görs direkt på din dator. Filerna kopieras inte till GitHub.
- Claude-anropen går från din webbläsare med föreningens egen API-nyckel. Underlagen skickas bara när du själv läser in dem.

## Öppna frågor

- Är räkenskapsåret samma som kalenderåret?
- Är föreningen momsregistrerad? Troligen inte.
- Hur ser Swedbanks exportfil ut (kolumner, format)?
- Azure-appregistreringen: ska vi återanvända den från Ledger eller skapa en ny för föreningen?
- Har föreningen en budget som ska följas upp i verktyget?
