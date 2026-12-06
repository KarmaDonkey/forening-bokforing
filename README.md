# Föreningsbokföring (Plätt)

Plätt gör bokföring och styrelsearbete lätt för små ideella föreningar: läs in fakturor, kvitton och kontoutdrag, få kontering föreslagen, stäm av mot banken, gör bokslut och ta fram underlag till årsmötet. Medlemsregister och styrelsens arbete (möten, protokoll, beslut och uppgifter) finns i samma app.

Verktyget är en webbapp i en enda HTML-fil (`index.html`) utan byggsteg. All bokföringsdata och alla underlag sparas i föreningens egen OneDrive, aldrig i det här repot.

- Huvudversionen: https://karmadonkey.github.io/forening-bokforing/
- Testversionen: https://karmadonkey.github.io/forening-bokforing/test/
- Demo med en påhittad förening: https://karmadonkey.github.io/forening-bokforing/?demo

## Status

Huvudversionen är 2.6 (släppt 2026-12-05). Testversionen är 2.7-test, med roller och uppsättning och flytt till föreningens Microsoft 365. Se fliken "Om appen" för vad som är nytt i varje version, och [docs/PROJEKTPLAN.md](docs/PROJEKTPLAN.md) för helheten.

Det som fungerar:
- **OneDrive:** inloggning med privat Microsoft-konto eller med föreningens jobb- eller skolkonto (Microsoft 365). Allt ligger i föreningens huvudmapp, med `Bokföring`, `Medlemsregister` och `Styrelsearbete`. Samma data kan användas på flera enheter, med krockkontroll. Flera föreningar kan öppnas från samma inloggning.
- **Roller:** systemadministratör, kassör, bokförare, revisor, medlemsansvarig, styrelsens roller och valberedning. Rollerna ger behörighet i OneDrive. Bara en person i taget har skrivrätt till bokföringen.
- **Läs in underlag:** PDF-fakturor, kvitton och kontoutdrag. AI tolkar och föreslår konto, och appen lär sig konton per motpart och banktext.
- **Bank:** CSV eller inklistrade rader, flera bankkonton, automatisk koppling till underlag och bankavstämning månad för månad.
- **Bokföringen:** verifikationer, rättelser, låsning, kontoplan, huvudbok, grundbok, saldobalans, resultat- och balansräkning, årsskifte, kontroller, utländsk valuta, moms (tillval) och export och import av SIE 4.
- **Fakturor, kvitton och utlägg** i föreningens stil, som PDF. Skickade fakturor och utlägg kopplas till betalningarna.
- **Bokslut och årsmöte:** checklista, årets resultat, resultatdisposition, nytt år, årsrapport med underskrifter, revisionsberättelse och handlingar till årsmötet. Deklarationshjälp för ideella föreningar.
- **Revisorn:** läser en delad mapp eller ett revisionspaket (zip), utan medlemsregistret.
- **Medlemsregister:** medlemmar, betalare, avgifter per termin och statistik.
- **Styrelsen:** möten, protokoll med elektronisk underskrift eller på papper, beslut, uppgifter, ärenden, kommentarer och utskick, förtroendeuppdrag, stadgar med granskning, årsmötet och Stockholms stad.
- **Bidrag:** Bidragskollen med frister, ansökningar och återrapporter.
- **Systemdokumentation och behandlingshistorik** enligt BFNAR 2013:2.
- **Säkerhet:** låsning efter inaktivitet, säkerhetskopior och övningsläge (`?ovning`).

## Använda

Appen behöver öppnas från en webbadress (t.ex. GitHub Pages) för att kunna logga in med Microsoft. Utan OneDrive fungerar den också som en lokal fil; då sparas allt i webbläsaren.

För OneDrive behövs en appregistrering i Microsoft Entra (Azure) med plattformen *Single-page application* och appens adress som omdirigeringsadress (för testversionen även `…/forening-bokforing/test/`). Ska föreningen logga in med Microsoft 365 behöver registreringen tillåta både privata konton och jobb- eller skolkonton. På karmadonkey.github.io används en färdig registrering; andra adresser anger sitt eget Client ID under *Inställningar → OneDrive*.

## AI

Tolkningen av PDF:er och bilder och hjälpen med protokoll, verksamhetsberättelse, stadgar och bidrag görs av en AI-tjänst direkt från webbläsaren. Claude är förvalt; OpenAI, Azure OpenAI och Claude i Microsoft Foundry går också att välja. Det kräver en API-nyckel, antingen en egen eller föreningens gemensamma. Nyckeln sparas bara i webbläsaren och underlagen skickas till tjänsten när de läses in. AI-hjälpen kan stängas av för hela föreningen; kontoutdrag som CSV och inlärda förslag fungerar utan AI.

## Testversion och huvudversion

Alla ändringar görs först i `test/index.html` (testversionen). `index.html` i roten är huvudversionen och ändras bara när en version släpps till alla. Se [CLAUDE.md](CLAUDE.md).

## Utveckla

All logik ligger i `<script id="karna">` och har inga beroenden till sidan. Testerna i `tester/` läser in just det skriptet ur `test/index.html`:

```
npm test
```

Kräver Node 22 eller senare. Inga paket behöver installeras.

Belopp är alltid heltal i ören. Positivt belopp är debet och negativt är kredit.
