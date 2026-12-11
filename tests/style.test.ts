import {test} from 'node:test';
import assert from 'node:assert/strict';
import {codeTemplate} from '../src/code.js';
import {projectSupport} from '../src/guidance.js';

test('all generated scripts have human intros, percent pipes and safe default count handling',()=>{
 for(const id of ['ltu_examen','invandring_etablering','kombinera_register']){
  const r=codeTemplate(id,[{databasvy:'rtb',variabler:['Kommun'],period:2020}],{bekrafta_metod:true});
  assert.ok(r.r_code);
  for(const section of ['Register som används:','Tillvägagångssätt:','Noteringar:','Skript av: Ej angiven','Version: 1.5','Skapad:','Senast uppdaterad:'])assert.ok(r.r_code.includes(section),section);
  assert.ok(r.r_code.indexOf('Register som används:')<r.r_code.indexOf('library('));
  assert.match(r.r_code,/%>%/);assert.doesNotMatch(r.r_code,/\|>|metadata_sha256|Metadata SHA|Ej körd i MONA|dir.create|Sys.getenv\("RUD_UTDATA"\)|region_norrbotten\/joe/);
  assert.match(r.r_code,/utdata_mappnamn <- "utdata"/);
  assert.match(r.pipe_notice as string,/%>%.* behöver du be om det uttryckligen/);
  assert.equal(r.forhandskontroll?.r_filename,`kontroll_${id}_v1.5.R`);
  assert.match(r.forhandskontroll?.r_code ?? "",/analys\(endast_forhandskontroll = TRUE, visa_tekniska_fel = visa_tekniska_fel\)/);
  assert.match(r.r_code,/kontrollera_uttag\(con, (uttag|krav),/);
  assert.match(r.r_code,/collect\(dplyr::filter\(tab, 1L == 0L\)\)/);
  assert.match(r.r_code,/sma_tal_metod <- "under_5"/);
  assert.match(r.r_code,/random_0_till_3 <- function/);
  assert.match(r.r_code,/skydda_antal\(total_grupper = "kontroll"\)/);
  for(const line of r.r_code.split('\n').filter(l=>l.trimStart().startsWith('# ----'))){
   const offset=r.r_code.indexOf(line);
   if(offset>0)assert.match(r.r_code.slice(0,offset),/\n\s*\n$/);
  }
 }
 const named=codeTemplate('ltu_examen',[],{skapare:'Exempelperson\n# annat'}).r_code!;
 assert.match(named,/# Skript av: Exempelperson # annat/);
 assert.equal(projectSupport.small_counts.blocks_generation,false);
 assert.match(projectSupport.small_counts.user_notice,/under 5.*numeriskt NA/);
 assert.ok('metadata_sha256' in codeTemplate('ltu_examen'));
});

test('MONA guidance documents coordinate axes, ambiguous ID duplicates and dbplyr-first SQL policy',()=>{
 const txt=[...projectSupport.analysis_rules,...projectSupport.rules].join(' ');
 assert.match(txt,/Ruta100swX är nordlig koordinat/);
 assert.match(txt,/Ruta100swY östlig koordinat/);
 assert.match(txt,/sydvästra hörn/);
 assert.match(txt,/EPSG:3006/);
 assert.match(txt,/återanvända personnummer/);
 assert.match(txt,/orsaken är inte fastställd/);
 assert.match(txt,/mikrodataR \+ dplyr\/dbplyr/);
 assert.match(txt,/dbGetQuery/);
 assert.match(txt,/dbplyr::sql/);
});
