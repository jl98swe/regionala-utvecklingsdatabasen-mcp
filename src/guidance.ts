import {registerKnowledge,timeMethods} from './knowledge.js';
import api from '../data/mikrodataR-api.json' with {type:'json'};
export const mikrodataRVersion = '0.1.5';
export const projectSupport = {
 version:'1.6',
 source_priority:['Beställningens aktuella metadata: exakta vyer, variabler och variabelns egna år/månader.','Tillhandahållen dokumentation för mikrodataR 0.1.5: funktioner och argument.','SCB Mikrometadata: definitioner och innehåll.','Befintliga MONA-skript: struktur, metod och tidigare beslut.','Tidigare chattar/minne: endast bakgrund.'],
 definitions_url:'https://mikrometadata.scb.se/',
 usage_scope:'Använd denna MCP före förslag på R-kod för MONA och Regionala utvecklingsdatabasen, även korta kontrollskript, felsökning, basprel/BAS preliminär månadsstatistik och frågor om hur månader skrivs ut. Användaren behöver inte nämna MCP. Begäran att inte spara något gäller filskrivning och export; metadata ska fortfarande kontrolleras.',
 troubleshooting:{
  unknown_return_format:[
   'Rd anger inte alltid returformat. Börja då med class(objekt), str(objekt) och vid behov names(objekt) i MONA. Härled inte format från funktionsnamnet.',
   'Vid data.frame/tibble: verifiera kolumnen som innehåller vynamn och filtrera rader med den kolumnen. Vid lista: verifiera vilket element som innehåller namnen. Vid character-vektor: filtrera samma vektor som genomsöks.',
   'Använd inte unlist() som generell rättning: det kan blanda vynamn, år och andra kolumner. En logisk indexvektor måste avse samma objekt och dimension som filtreras. Kontrollera längd och NA; NA/NULL i ett felsvar bevisar inte att registret saknas.',
   'Om struktur saknas: ge ett kort diagnostiskt steg och invänta utskriften innan kod som beror på formatet skrivs. Gissa inte kolumnnamn eller välj första kolumnen godtyckligt.'
  ],
  monthly_values:[
   'Sök basprel i sok_variabler, använd exakt logiskt vynamn från svaret och hämta variablerna med hamta_registerstruktur. Förkontrollera varje vald variabel och period med kontrollera_tillganglighet.',
   'Skilj metadatafältets perioder (YYYYMM), argumentet till hamta_korrekt_vynamn() och de faktiska lagrade tidsvärdena. Metadata bevisar inte hur månader skrivs ut i MONA eller hur mikrodataR tolkar månadsargument.',
   'Kontrollera mikrodataR-signaturerna. Om periodargumentets månadsbeteende är odokumenterat: kontrollera installerad hjälp eller funktion i MONA innan månadsberoende tbl() skapas; anta inte att YYYYMM accepteras.',
   'Undersök en verifierad tidsvariabel med ett begränsat uttag av distinkta originalvärden i MONA. Om ingen tidsvariabel finns i metadata: säg det och undersök den dokumenterade vy-/periodhanteringen; hitta inte på Manad eller ArManad.',
   'Bevara character-värden och inledande nollor vid formatkontroll. Konvertera först i ett separat beräkningsflöde om numerisk sortering eller beräkning behövs. Skilj observationer från antaganden.',
   'När inget ska sparas: visa kod i chatten och resultat i konsolen. Skapa inga kataloger, exportfiler eller databasobjekt i kontrollskriptet.'
  ]
 },
 small_counts:{
  default_method:'under_5',threshold:5,marker:'NA',blocks_generation:false,
  user_notice:'Som standard visas antal under 5 som numeriskt NA och räknas inte med i redovisade totaler eller andelarnas nämnare. Totalen kan därför vara lägre än det faktiska antalet. Du kan be om en annan gräns eller metod.',
  alternative:'slump_0_3: 1 blir 0 med sannolikhet 2/3 och 3 med 1/3; 2 blir 0 med 1/3 och 3 med 2/3. Övriga antal och NA behålls. Bädda in hela random_0_till_3-funktionen; förutsätt inte att användaren har den.',
  rules:[
  'För dokumenterade värdemängder: använd sok_vardemangder och hamta_vardemangd. Ange databasvy för beställningens granskade registerkopplingar; kontrollera source_groups och coverage. Olösta namn, gruppering och okända beställningsår får inte fyllas i genom gissning. Välj rätt register, variant och registerversion; anta inte att ett kolumnnamn har samma betydelse överallt. Verktygen visar källans definitioner, inte observerade värden i MONA. Saknad träff betyder ännu inte hämtad uppgift.',
   'Generera skript direkt med under_5 som standard. Kräv inte val av sekretessmetod eller separat godkännande för att skapa koden. Användaren kan uttryckligen be om en ändring.',
   'Regeln gäller aggregerade antal, inte alla numeriska värden, årtal, nycklar eller individdata i den interna bearbetningen. Med gränsen 5 döljs även nollor enligt regeln antal < 5; NA är fortsatt okänd uppgift.',
   'Bygg redovisade totaler och andelar av samma kvarvarande antalsceller, inte av den ursprungliga totalen. Räkna med na.rm = TRUE och använd numeriskt NA för dolda andelar. Helt dolda grupper får NA i total och andel. Om originalunderlaget är ofullständigt hålls total och andel okända.',
   'Skydda även kontrolltabeller och konsolutskrifter. Exportera inte råa antal, förberäknade andelar eller andra hjälpkolumner som kan återge de dolda talen. Behåll rådata enbart internt i MONA.',
   'För medelvärden och andra mått används gruppens underliggande antal för döljning. Ta inte bort rader före analysen; skydda först redovisningen. Överlappande grupper eller flera tabeller kan fortfarande möjliggöra härledning; hävda inte att denna standard ensam garanterar röjandeskydd.',
   'Slumpmetoden är ett uttryckligt alternativ, aldrig standard. Slumpa färdiga antalsceller en gång och återanvänd samma resultat för tabeller, totaler och andelar. Informera om att enskilda utfall och totaler kan avvika; väntevärdet för ettor och tvåor bevaras.'
  ]
 },
 script_style:{
  pipe:'%>%',
  header_sections:['Beskrivning och syfte','Register som används','Tillvägagångssätt','Noteringar','Skript av','Version','Skapad','Senast uppdaterad'],
  pipe_notice:'Jag använder %>% som standard. Om du vill ha |> behöver du be om det uttryckligen.',
  output_directory_default:'utdata',
  rules:[
  'För dokumenterade värdemängder: använd sok_vardemangder och hamta_vardemangd. Ange databasvy för beställningens granskade registerkopplingar; kontrollera source_groups och coverage. Olösta namn, gruppering och okända beställningsår får inte fyllas i genom gissning. Välj rätt register, variant och registerversion; anta inte att ett kolumnnamn har samma betydelse överallt. Verktygen visar källans definitioner, inte observerade värden i MONA. Saknad träff betyder ännu inte hämtad uppgift.',
   'Följ mallens utförliga intro med konkret syfte, register, tillvägagångssätt och relevanta noteringar, sedan skapare, version och datum. Detta gäller även korta felsökningsskript. Om skapare är okänd: skriv Ej angiven – fyll i namn och leverera koden ändå; tillskriv inte användaren eller MCP:n författarskap.',
   'Inled med den mänskliga beskrivningen. Metadata-SHA hör hemma i verktygssvarets metadata_sha256, inte som en kryptisk första kodrad. Lägg inte in Ej körd i MONA i skriptets intro. Behåll verifieringsstatus saklig i verktygssvaret och beskriv bara relevanta begränsningar för användaren.',
   'Använd %>% som standard. Vid leverans av R-kod ska pipe_notice uttryckligen framgå i det användaren läser. Byt till |> endast på uttrycklig begäran. Skriv ett pipe-steg per rad.',
   'Markera avsnitt med # ---- Text ----. Bevara redan tydliga avsnittsrubriker i befintliga skript. Kommentera väsentliga metodval och fallgropar, inte varje självklar rad.',
   'Samla ändringsbara värden högst upp. Döp inställningen efter sin roll, till exempel lan <- "25" i stället för norrbotten <- "25", och använd samma inställning i filtret. Bevara länskoden som text. Använd NA_character_ för alla län. Filtrera på verifierad rtb.Lan när bostadslän definierar populationen. Behåll kompatibilitet med NULL i befintliga skript som använder det.',
   'När export efterfrågas, ange utdata_mappnamn <- "utdata" bland inställningarna. Spara under skriptets mapp eller uttryckligt vald basmapp med file.path(). Fastställ körd fils plats eller använd en explicit sökväg. Ändra inte arbetsmapp globalt och gissa inte utifrån den aktiva editorfliken. Skapa undermappen först vid export. Vid Excel-export beskriv källa, period, urval, mått och småtal i bladet Info. Vid konsoluttag ska inga kataloger eller filer skapas.',
   'Behåll filter, kolumnval, kompatibla kopplingar och aggregering i databasen så långt det går. Hämta stora data med collect() först när det behövs. Motivera lokala steg och hämta bara de variabler som steget behöver.'
  ]
 },
 preflight:[
  'Kontrollera valda vyer, variabler, nycklar och alla perioder mot beställningen före R-kod. Visa verifieringsstatus och okända perioder uttryckligen, även när en körning i MONA återstår.',
  'Leverera ett versionssatt förhandskontrollskript före stora uttag. Använd samma urval och perioder som huvudskriptet. Prova anslutning, fysisk vy, erforderliga kolumner och relevanta SQL-frågor utan att hämta individrader. Håll huvudskriptets stopp före stora hämtningar även när det körs separat.',
  'Vid behov lägg till riktade aggregerade kontroller av unikhet, matchning, radantal och bortfall. Redovisa skyddade resultat i ett block märkt ==== KONTROLLRESULTAT ==== och håll kontrollen skild från efterkontrollen av färdig utdata. En aggregerad SQL-fråga kan ändå behöva läsa många rader.',
  'Vid IM002, kontrollera installerade drivrutiner med odbc::odbcListDrivers() och argumentet driver i uppkoppling_db(). Dokumentationen för mikrodataR 0.1.5 anger ODBC Driver 18 for SQL Server som standard. Välj ett installerat alternativ bara efter kontroll i den aktuella miljön.',
  'Vid SQL Server-problem med dbplyr: kontrollera renderad SQL för BIT-flaggor i uttryck och använd verifierade heltalsflaggor (0/1) när det behövs. Ändra inte nycklarnas ursprungliga kodformat.'
 ],
 register_knowledge:{version:registerKnowledge.version,sources:registerKnowledge.sources,available_notes:registerKnowledge.notes.map(n=>({id:n.id,title:n.title,views:n.views})),time_methods:timeMethods},
 analysis_rules:[
  'Generella regler gäller alla register: verifiera variabelnamn, definition, enhet, kodning och referenstid före jämförelser. Sök efter namnversioner över alla analysår; liknande stavning är bara en kandidat, aldrig bevis på jämförbarhet.',
  'Använd harmonisera_argangar för dokumenterade namnkopplingar. Hämta rätt originalvariabel för varje år, ange ett gemensamt analysnamn och behåll uttagsår. Redovisa om jämförbarheten grundas på användaruppgift eller SCB-dokumentation. Hantera saknade år, överlapp och innehållsbrott uttryckligen; fyll inte automatiskt luckor med noll.',
  'Läs register_context i sökning, registerstruktur, tillgänglighetskontroll och kodmallar. Förklara relevanta anmärkningar för användaren och skriv metodkonsekvensen i skriptet. Ange kontext.ar_begrepp: registerar, handelsear eller uppfoljningsar; okant kräver förklaring innan en årsspecifik slutsats dras.',
  'Skilj registerårgång, händelseår på raden, historisk täckning och referenstidpunkt. En brytpunkt kan beröra år före och efter den; att välja bara händelseår 1998 utvärderar inte en ändring i registerårgång 1998. Applicerbarhet på beställningen kan vara okänd även när SCB-källan är verifierad.',
  'Välj tidsupplösning och metod efter analysfrågan: årskull vid fast tidpunkt, månadsövergång med definierad första arbetsmånad/varaktighet eller registrering per termin. Blanda inte upplösningar utan en dokumenterad regel. Hantera luckor, censurering och ofullständig uppföljning.',
  'Välj analysenhet före dubbletthantering: person, person/år, person/termin, person/månad eller händelse. Upprepat löpnummer är inte i sig en felaktig dubblett. Kontrollera radantal före/efter koppling och ange förväntad kardinalitet. Ett fåtal upprepade P1481-löpnummer kan förekomma; orsaken är inte fastställd. Förväxla inte utan belägg dessa med återanvända personnummer. Kontrollera om samma nyckel har motstridiga samtidiga värden eller olika årgångar; behåll sammanhörande värden från samma rad och redovisa osäkra identitetskopplingar.',
  'Användaren väljer om flera giltiga händelser ska behållas, räknas ihop eller prioriteras. Ingen ny generell prioritering införs. Standardmallen stoppar vid upprepade nycklar; dubbletter=exact är ett uttryckligt val som bara tar bort helt identiska rader. En prioritering ska behålla en sammanhängande hel rad och ange hur lika prioritet hanteras.',
  'Invandringsmallens första händelse inom vald period är en avgränsad metod, inte livets första invandring. Den kräver uttrycklig bekräftelse. För ett bestånd av bosatta med en egenskap används befolkningen vid vald tidpunkt som bas; förekomst av en registrerad händelse ska inte vara ett obefogat inklusionskrav.',
  'Fortsätt att konvertera character före beräkning, numerisk sortering och numerisk filtrering i samma flöde. Bevara nycklar och nollutfyllnad. Hantera dokumenterade bortfall, inklusive eventuella okända tidsvärden; gissa inte koder från andra variabler. Bearbeta text i UTF-8 med riktad iconv och kontroll av ändrade värden.',
  'I gdb_ind enligt verifierade P1481-karttester: Ruta100swX är nordlig koordinat och Ruta100swY östlig koordinat, i SWEREF 99 TM (EPSG:3006). Värdena anger 100-metersrutans sydvästra hörn: geometrins östliga utbredning är Ruta100swY till Ruta100swY + 100 och nordliga utbredning Ruta100swX till Ruta100swX + 100. Vid sf-geometri används östlig koordinat först (GIS X), nordlig därefter (GIS Y). Behåll MONA:s variabelnamn; anta inte att de följer GIS-konventionen. Kontrollera alltid giltiga koordinater och geometrisk träffbild.',
  'MONA-kod: använd mikrodataR, dplyr och dbplyr som standard för urval, kopplingar, aggregering och SQL Server-frågor via tbl(). Låt dbplyr översätta uttrycken till SQL och collect() först efter lämpligt urval/aggregering. Skriv inte handskriven SQL, dbGetQuery() eller dbplyr::sql() när samma uppgift kan uttryckas i dessa paket. Dokumentera ett motiverat undantag när databasfunktionalitet kräver SQL; anta inte att SQL Servers modulooperator fungerar på float.',
  'Registeranmärkningar är information, inte nya urvalsfilter. De ändrar aldrig metadata-tillgänglighet och gör inte okänd täckning känd. Dokumentera källa, sida, datum, källtillämpning och osäkerhet. Ändra aldrig populationen automatiskt på grund av en anmärkning.'
 ],
 rules:[
  'För dokumenterade värdemängder: använd sok_vardemangder och hamta_vardemangd. Ange databasvy för beställningens granskade registerkopplingar; kontrollera source_groups och coverage. Olösta namn, gruppering och okända beställningsår får inte fyllas i genom gissning. Välj rätt register, variant och registerversion; anta inte att ett kolumnnamn har samma betydelse överallt. Verktygen visar källans definitioner, inte observerade värden i MONA. Saknad träff betyder ännu inte hämtad uppgift.',
  'Före klartextkoppling: använd kontrollera_klartextkoppling med datans kolumnnamn och sok_nycklar för rubrikstruktur. Använd hamta_nyckel för kodvärden, benämningar och grupperingar. Rubriker styr matchning, inte filnamn. Registret beskriver möjliga kolumner; det simulerar inte fjoin_klartext exakt. Bevara originalnycklar och flagga dubbletter, överlapp och osäkra kodformat. Nyckelregistret bevisar inte variabelns tillgänglighet eller giltighetsår.',
  'Använd endast verifierade logiska vynamn och variabelnamn. Redovisa saknade namn och sök alternativ som faktiskt finns. Kontrollera varje variabel för samtliga analysår, även före och efter kohortåret.',
  'Tomt år betyder okänd tillgänglighet. Vyns år och alla_ar/forsta_ar/senaste_ar bevisar inte en enskild variabels tillgänglighet.',
  'Metadata är granskningsunderlag, aldrig ett körningsberoende för R-koden. Bädda in verifierade krav och metadata-SHA.',
  'Använd mikrodataR när funktionen täcker behovet: uppkoppling_db, hamta_korrekt_vynamn före tbl, årsfunktioner vid dynamiska år, hamta_vylista/hamta_variabler/sok_variabler vid utforskning, fjoin_klartext vid klartextkoppling. Se dokumenterade signaturer. Om installerat paket avviker: kontrollera args() och packageVersion("mikrodataR") innan ändring.',
  'Standard för MONA är mikrodataR + dplyr/dbplyr, inte manuellt skriven SQL. Utför filter, joins och aggregering i databasen med tbl() och hämta först resultat som behöver finnas i R. Handskriven SQL (inklusive dbGetQuery och dbplyr::sql) kräver ett förklarat undantag när motsvarande dplyr/dbplyr inte räcker.',
  'Vid okänt returformat från mikrodataR: kontrollera class(), str() och names() före filtrering eller indexering. Gissa inte kolumnnamn. Använd inte unlist() som generell rättning eller index från ett omformat objekt på originalobjektet. Följ troubleshooting i projektstödet.',
  'Vid månadsfrågor: skilj metadatafältets YYYYMM från faktiska tidsvärden och hjälpfunktionernas periodargument. Verifiera varje del; gissa inte månadsvariabel eller odokumenterat månadsbeteende. När inget ska sparas, visa endast kod och konsolresultat utan filskrivning.',
  'Alla MONA-variabler är character. Konvertera mått och tidsfält uttryckligen till numeriskt i samma dataflöde FÖRE berörd sortering, filtrering, beräkning och aggregering. Hantera tomma värden och dokumenterade bortfallskoder; gissa inte koder.',
  'Använd iconv(x, from = "", to = "UTF-8", sub = "byte") när text ska bearbetas. Konvertera inte alla kolumner rutinmässigt. Bevara identifierare/kopplingsnycklar och original vid felsökning. Kontrollera att normalisering inte slår samman olika grupper; åäö ska bevaras.',
  'Samla dubblettregler i namngiven funktion. Ange nyckel, analysenhet, vilken hel rad som behålls och hur prioriteringen ändras. Identiska rader kan tas bort efter uttryckligt val; motstridiga dubbletter stoppar standardmallen. Ingen godtycklig första rad eller kolumnvis sammansättning. Pseudonymiserade P1481-löpnummer kan upprepas utan att orsaken är känd; hävda inte att det automatiskt beror på återanvända personnummer.',
  'Vid ändring: bevara struktur, relevanta kommentarer, inställningar och metodbeslut; gör minsta ändring. Leverera hela skriptet som separat version och behåll föregående. Filnamn v1.0/v1.1/v2.0 och intro med version, skapare, skapandedatum och uppdateringsdatum. Höj från senaste befintliga version; mindre rättning decimal, ändrat syfte/metod/struktur huvudversion. Om skapare är okänd: använd tydlig platshållare och leverera skriptet ändå, hitta inte på.',
  'Skilj registrerade studenter, avklarade poäng, studieavslut och examen. ltu_examen gäller endast examen och kan inte ersätta LTU-uppföljning av registrerade. Invandringsmallen är också en avgränsad delmall; välj metod uttryckligen.',
  'Följ script_style och small_counts i projektstödet: utförligt intro, tydliga avsnitt, %>% som pipe och under_5 som standard utan att blockera generering.',
  'Redovisa antaganden, möjliga motargument, okända definitioner och kontrollbehov. Skilj metadata-/syntaxkontroll från faktisk MONA-körning. Servern kan aldrig ansluta till MONA eller köra R/SQL.'
 ],
 mikrodataR_version:mikrodataRVersion,
 mikrodataR_package:{
  description:'Samlar R-funktioner för arbete i SCB:s mikrodatabaser.',
  depends:'R (>= 4.1.0)',
  encoding:'UTF-8',
  license:'MIT + file LICENSE',
  needs_compilation:false,
  source:'Paketbeskrivningen för mikrodataR 0.1.5'
 },
 mikrodataR:api,
 documentation_caveats:['Rd beskriver inte alla returformat eller månads-/NULL-beteenden. Anta inte dessa utan kontroll i MONA.','fjoin_klartext kräver tab. Kontrollera kodlistors betydelse inför koppling. Signaturer med platshållare beskriver paketets standardvärden. Utelämna argumentet för att använda standardvärdet.'],
 template_version:'1.5',mona_execution:'not_run'
};
export const serverInstructions = projectSupport.preflight.join(' ')+' '+projectSupport.script_style.pipe_notice+' '+projectSupport.analysis_rules.join(' ')+' '+projectSupport.small_counts.user_notice+' '+projectSupport.script_style.rules.join(' ')+' '+projectSupport.small_counts.rules.join(' ')+' '+projectSupport.usage_scope+' Använd projektstödet i hamta_kodmall(mall="projektstod") innan R-kod skapas eller ändras. '+projectSupport.rules.join(' ')+ ' Källprioritering: metadata, mikrodataR-dokumentation, https://mikrometadata.scb.se/, befintliga skript, tidigare chattar. Ange metadata_sha256 med kod. Alla användare delar samma metadata; användarens privata filer ändrar inte servern.';
