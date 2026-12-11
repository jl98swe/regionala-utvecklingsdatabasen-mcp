# Registerkunskap och metodstöd

Kunskapen ligger i data/register-knowledge.json och används av src/knowledge.ts.
Den ändrar inte data/metadata.json, nyckelfilerna eller individdata. De sju
befintliga verktygen används; ingen ny anslutning behövs.

## Lägg till en registeranmärkning

1. Kontrollera vy och berörda variabler mot beställningens senaste metadata.
2. Kontrollera definitioner och historik i SCB:s Mikrometadata. Om tjänsten
   inte kan läsas används SCB:s officiella dokumentation med angiven källa.
3. Ange ett stabilt id, vyer, variabler, budskap, analyskonsekvens, källa,
   sida, dokumentationens omfattning och granskningsdatum.
4. Ange om åren gäller registerårgång eller händelseår. Blanda inte dessa.
   För uppföljningsår behövs en uttrycklig koppling till källans årsbegrepp.
5. Markera separat om SCB-källan är verifierad och om tillämpningen på just
   beställningen är verifierad. En LISA-definition bevisar inte att en vy i
   en annan produkt har samma historik, även om variabelnamnet är identiskt.
6. Lägg till tester vid brytpunkten, före/efter den, över den, utan år och
   med fel/okänt årsbegrepp. Kontrollera att andra variabler inte får en
   ogrundad varning och att tillgängligheten aldrig skrivs om.

Anmärkningar följer med via register_context i sökning, registerstruktur,
tillgänglighetskontroll och tillämpliga kodmallar. Korta bakgrundsuppgifter
finns kvar även när ett precist tidsvillkor inte kan utvärderas. När åren
berör begränsningen markeras den tydligare; vid okänt årsbegrepp krävs
förtydligande innan AI:n drar en årsspecifik slutsats. Skriptinledningen får
relevanta anmärkningar med källor. Inga rader eller personer filtreras bort.

De första anmärkningarna avser två separata tidsfrågor och migrationstabellens
händelsekaraktär. Tillämpningen på beställningen är markerad som osäker.
De innehåller ingen generell historisk startgräns 1968.

## Lägg till en variabelkoppling

Ange begrepp, gemensamt analysnamn och exakt källvariabel för varje
årsintervall. Kontrollera varje variabel och nyckel mot metadata. Dokumentera
om definition, enhet och kodning är jämförbara och vem som styrker detta.
Namnlikhet, borttagna diakritiska tecken eller samma kodlista är inte bevis.

Årsplanen verifieras på nytt vid varje generering. Luckor, överlapp eller
saknade år blockerar just harmoniseringsmallen. Ingen alternativ variabel
väljs genom gissning. Den första namnkopplingen gäller avggymn. Metadata verifierar originalnamn
och årsintervall, men inte att definition, enhet och kodning är jämförbara.
Varje sådan kontroll har en separat status. Den genererade koden stoppar
före uttagen tills jämförbarheten har kontrollerats och markerats i skriptet.
Konvertering till numerik sker i uttaget före vidare beräkningar. Tomma
värden hanteras, men särskilda bortfallskoder måste verifieras uttryckligen.
Uttagsår bevaras och identifierare konverteras inte till tal.

## Generella metodregler

Projektstödet omfattar alla register. Det skiljer årskullar och fasta
referenstidpunkter från månadsövergångar, terminers registreringar och
händelseförlopp. Luckor och ofullständig uppföljning måste hanteras.

Analysenheten bestäms före koppling: person, person/år, person/termin,
person/månad eller händelse. Användaren väljer hur flera giltiga händelser
ska behandlas. Den generella mallen förutsätter en rad per person och
stoppar när dess krav inte är uppfyllt; den ersätter inte en händelseanalys.
Koden får anpassas för annan analysenhet efter uttryckligt metodval.

För antal bosatta med en egenskap används relevant befolkning vid vald
tidpunkt som population. En registrerad händelse är inte ett generellt
krav på att räknas som utrikes född. Första observerade händelse får inte
utan dokumenterad täckning tolkas som första händelse i livet.

## Geografiska koordinater i P1481

För `gdb_ind` har MONA-kontroller och fungerande kartskript visat att `Ruta100swX`
är **nordlig** koordinat och `Ruta100swY` **östlig** koordinat, trots vanlig
GIS-konvention där X är östlig och Y nordlig. Koordinaterna används i SWEREF 99 TM
(EPSG:3006). De betecknar **100-metersrutans sydvästra hörn**, inte centrum.
En ruta går 100 meter österut från `Ruta100swY` och 100 meter norrut från
`Ruta100swX`. När geometri byggs i `sf` anges därför östlig koordinat först:

```r
# Ett hörn från gdb_ind; originalnamnen behålls.
# st_point tar (öst, nord), även om SCB-variabeln X anger nord.
horn <- sf::st_point(c(Ruta100swY, Ruta100swX))
# Rutans mittpunkt, om den behövs: c(Ruta100swY + 50, Ruta100swX + 50)
```

Detta är verifierad arbetsmetod i P1481 (MONA-kontroller 2026-12-11), inte en
utfästelse om andra SCB-produkter. Kontrollera ogiltiga värden, matchning mot
förväntad geografi och den valda analysens geografiska referenstidpunkt.
Om `DeSO_2025` redan finns för önskade år i aktuell metadata ska den undersökas
innan en mer komplicerad omräkning med rutor föreslås; hårdkoda inte årstäckning.

## Dubbletter och personidentiteter

Bestäm analysenhet och förväntad kopplingsrelation före `join`. Ett mindre antal
upprepade `P1481_LopNr_PersonNr` har observerats i MONA. **Orsaken är inte
verifierad.** Återanvändning av personnummer kan inte likställas med att ett
pseudonymiserat löpnummer faktiskt representerar olika personer i P1481.
Dokumentera dubbletternas antal och om värden är identiska, motstridiga inom
samma år eller hör till olika tidpunkter. Ta inte slumpmässigt första raden;
prioritera hela rader enligt en uttrycklig regel, eller avbryt vid osäkerhet.
Kontrollera radantal, unika analysnycklar och oförändrad populationsstorlek
före och efter koppling.

## R-kod för MONA: undvik handskriven SQL som standard

Använd `uppkoppling_db()` och `hamta_korrekt_vynamn()` tillsammans med `tbl()`.
Låt `dplyr`/`dbplyr` översätta filtreringar, kopplingar och aggregeringar till
SQL Server och använd `collect()` först efter att data har begränsats till ett
rimligt uttag. Använd inte `DBI::dbGetQuery()` eller `dbplyr::sql()` för sådant
som kan uttryckas i `dplyr`/`dbplyr`. Undantag kan vara motiverade av specifika
SQL Server-funktioner och ska då förklaras, testas och begränsas till det
nödvändiga. SQL Servers modulooperator `%` fungerar inte med `float`.
