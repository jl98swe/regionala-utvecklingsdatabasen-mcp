import {projectSupport} from './guidance.js';
import {registerKnowledge,registerContext,type AnalysisContext} from './knowledge.js';
import templates from '../data/templates.json' with {type:'json'};
import {check, detail, getRow, stamp, canonicalView} from './catalog.js';
export type Selection={databasvy:string;variabler:string[];period:number|null};
export const methods={
 ltu_examen:{title:'Examenskohort, rekryteringskommun och fast uppföljningsår',source:'Analys_examinerade_LTU_v17.R, metodavsnitt och mikrodataR-mönster',
 required:{hreg_examen:['P1481_LopNr_PersonNr','HsKod','KAr'],hreg_forstaar:['P1481_LopNr_PersonNr','Ffgar'],rtb:['P1481_LopNr_PersonNr','Kommun']},
 limitations:['Avser examen, inte alla registrerade eller studieavslut.','Fast målår; referensens reservsteg och fullständiga yrkesanalys ingår inte.','HREG har okänd årstillgänglighet i metadata.']},
 invandring_etablering:{title:'Invandringskohort och fast uppföljning i RTB/BAS',source:'Analys_invandring_Nederlanderna_Norrbotten_v7.R, kohort- och uppföljningsmetod',
 required:{in_utvandring_lisa:['P1481_LopNr_PersonNr','Posttyp','InvUtvManad','InvUtvLand_Grp'],fodelseland_lisa:['P1481_LopNr_PersonNr','FodelseLandNamn_Grp'],rtb:['P1481_LopNr_PersonNr','Kommun'],bas:['P1481_LopNr_PersonNr','BAS','AstKommun']},
 limitations:['Avreseland skiljs från födelseland. Saknat födelseland räknas och exkluderas.','Första invandring inom vald period; återinvandring och utvandring analyseras inte i delmallen.','Geografisk ankomst inom tre år, skatt och inkomst ingår inte i delmallen.','Tillgänglighet för migrationsvyerna är okänd i metadata.']}
};
const quote=(x:string)=>JSON.stringify(x);
const vec=(xs:string[])=>`c(${xs.map(quote).join(', ')})`;
export type TemplateResult = Record<string,unknown> & {
 can_generate?:boolean; r_code?:string; r_filename?:string; warnings?:string[];
 forhandskontroll?:{r_filename:string;r_code:string};
 verification?:{[key:string]:string}; requirements?:unknown[];
};
const intro=(id:string,title:string,registers:string[],steps:string[],notes:string[],creator?:string)=>[
 '# ===========================================================================================================',
 '#',`# ${title}`,'#','# Register som används:',...registers.map(v=>`#   - ${v}`),'#',
 '# Tillvägagångssätt:',...steps.map(v=>`#   - ${v}`),'#','# Noteringar:',...notes.map(v=>`#   - ${v}`),'#',
 `# Skript av: ${creator?.replace(/[\r\n]/g,' ').trim()||'Ej angiven – fyll i namn'}`,
 '# Version: 1.5',`# Filnamn: ${id}_v1.5.R`,`# Skapad: ${id.startsWith('kontroll_')?'2026-12-09':'2026-11-20'}`,'# Senast uppdaterad: 2026-12-09','#',
 '# ===========================================================================================================',''
].join('\n')+'\n';
const smallNotes=['Antal under 5 visas som numeriskt NA och utesluts ur redovisade totaler och andelar. Standarden kan ändras på begäran.', 'Interna individdata används bara för bearbetning i MONA. Redovisning sker med skyddade aggregat.'];
type TemplateOptions={skapare?:string;kontext?:AnalysisContext;bekrafta_metod?:boolean;dubbletter?:"stop"|"exact"};

export function codeTemplate(id:string, selections:Selection[]=[], options:TemplateOptions={}):TemplateResult {
 const result=buildTemplate(id,selections,options);
 if(!result.r_code)return {...result,pipe_notice:projectSupport.script_style.pipe_notice};
 const filename=`${id}_v1.5.R`;
 const controlId=`kontroll_${id}`;
 const control=intro(controlId,'Kontrollera ett MONA-uttag före analys',[],
  ['Spara båda skripten tillsammans.','Läs samma urval och perioder från analysfilen och prova frågorna utan individrader.'],
  ['Kontrollskriptet läser mallens inställningar, paket och funktionsdefinitioner. Det anropar bara kontrolläget.'],options.skapare)+`# ---- Inställningar ----

# Ange en fullständig sökväg för att välja analysfil direkt.
analysfil <- NA_character_
visa_tekniska_fel <- FALSE  # TRUE visar originalfelet lokalt i MONA.

# ---- Hitta analysfilen ----

if (is.na(analysfil)) {
  kandidater <- c(
    unlist(lapply(rev(sys.frames()), function(ram) ram$ofile), use.names = FALSE),
    sub("^--file=", "", grep("^--file=", commandArgs(), value = TRUE))
  )
  kandidatfiler <- file.path(dirname(kandidater), ${quote(filename)})
  kandidatfiler <- kandidatfiler[file.exists(kandidatfiler) & !dir.exists(kandidatfiler)]
  if (length(kandidatfiler)) {
    analysfil <- kandidatfiler[[1L]]
  } else if (interactive() && requireNamespace("rstudioapi", quietly = TRUE) &&
             rstudioapi::isAvailable()) {
    mapp <- rstudioapi::selectDirectory(caption = "Välj mappen med analysfilen")
    if (length(mapp) && nzchar(mapp)) analysfil <- file.path(mapp, ${quote(filename)})
  }
}
if (is.na(analysfil) || !file.exists(analysfil) || dir.exists(analysfil)) {
  stop("Hittar inte ${filename}. Ange filens fullständiga sökväg i analysfil.", call. = FALSE)
}

# ---- Förhandskontroll ----

analysmiljo <- new.env()
installningar <- c("uttag", "urval_examen", "urval_invandring", "kontrollera_nycklar")
for (uttryck in parse(analysfil, encoding = "UTF-8")) {
  if (!is.call(uttryck)) next
  if (identical(uttryck[[1L]], quote(library))) {
    eval(uttryck, envir = analysmiljo)
  } else if (identical(uttryck[[1L]], quote(\`<-\`)) && is.symbol(uttryck[[2L]])) {
    varde <- uttryck[[3L]]
    ar_funktion <- is.call(varde) && identical(varde[[1L]], quote(\`function\`))
    if (ar_funktion || as.character(uttryck[[2L]]) %in% installningar) {
      eval(uttryck, envir = analysmiljo)
    }
  }
}
analysmiljo$analys(endast_forhandskontroll = TRUE, visa_tekniska_fel = visa_tekniska_fel)
`;
 return {...result,pipe_notice:projectSupport.script_style.pipe_notice,r_filename:filename,
  forhandskontroll:{r_filename:`${controlId}_v1.5.R`,r_code:control}};
}

function buildTemplate(id:string, selections:Selection[], options:TemplateOptions):TemplateResult {
 if(id==='harmonisera_argangar')return harmonizeTemplate(selections,options);
 if(id==='projektstod')return {...stamp,user_notice:projectSupport.small_counts.user_notice,project_support:projectSupport};
 if(id==='lista')return {...stamp,user_notice:projectSupport.small_counts.user_notice,project_support:projectSupport,templates:[{id:'harmonisera_argangar',title:'Dokumenterade namnbyten per år till gemensamma analysnamn'},{id:'kombinera_register',title:'Metadataförkontrollerad extraktion och säker koppling'},...Object.entries(methods).map(([id,m])=>({id,...m}))]};
 if(id in methods){
  const m=methods[id as keyof typeof methods];
  const requirements=Object.entries(m.required).flatMap(([v,names])=>names!.map(n=>detail(getRow(v,n))));
  const contexts=Object.entries(m.required).map(([v,names])=>registerContext(v,names!,selections.filter(s=>s.databasvy===v&&s.period!==null).map(s=>s.period!),options.kontext));
  const registerNotes=contextComments(contexts);
  const methodSelection=id==='invandring_etablering'?{method:'första_invandring_inom_vald_period',requires_confirmation:true,confirmed:options.bekrafta_metod===true,alternatives:['behåll samtliga händelser','räkna händelser per person','välj en sakligt prioriterad hel rad']}:null;
  if(methodSelection&&!methodSelection.confirmed)return {...stamp,project_support:projectSupport,register_context:contexts,can_generate:false,method_selection:methodSelection,reason:'Invandringsmallen väljer första invandring inom vald period. Bekräfta detta metodval uttryckligen eller välj en annan analysenhet; ingen generell dubblettregel har valts.'};
  return {...stamp,register_context:contexts,method_selection:methodSelection,user_notice:projectSupport.small_counts.user_notice,project_support:projectSupport,id,...m,verification:{metadata_names:'verified',r_syntax:'covered_by_R_CI',mona_execution:'not_run',note:'Metodstöd och namn är kontrollerade mot metadata; databasberoende beteende verifieras i användarens miljö.'},requirements,
   warnings:[...m.limitations,...registerNotes],r_code:intro(id,m.title,Object.keys(m.required),[m.title,'Kontrollera dubbletter och koppla register utan att multiplicera personer.','Redovisa skyddade kontrollantal.'],[...m.limitations,...smallNotes,...registerNotes],options.skapare)+methodCode(templates[id as keyof typeof templates].replace('dubbletter = "stop"',`dubbletter = "${options.dubbletter??'stop'}"`))};
 }
 if(id!=='kombinera_register')throw new Error('Okänd kodmall. Välj lista, projektstod, harmonisera_argangar, kombinera_register, ltu_examen eller invandring_etablering.');
 if(!selections.length)throw new Error('Ange minst ett register med variabler och uttrycklig period (NULL endast för dokumenterat icke årsindelad vy).');
 const key='P1481_LopNr_PersonNr';
 const contexts=selections.map(s=>registerContext(canonicalView(s.databasvy),s.variabler,s.period===null?[]:[s.period],options.kontext));
 const checks=selections.flatMap(s=>[...new Set([key,...s.variabler])].map(v=>check(s.databasvy,v,s.period===null?[]:[s.period],options.kontext)));
 const blocked=checks.filter(c=>c.kontroller.some(p=>['unavailable','partial','granularity_mismatch'].includes(p.status)));
 for (const s of selections) {
  for (const v of [...new Set([key,...s.variabler])]) {
   const c=check(s.databasvy,v);
   if (c.tillganglighet.status==='known' && (s.period===null || (c.tillganglighet.granularity==='month' && s.period<10000))) blocked.push(c);
  }
 }
 if(blocked.length)return {...stamp,register_context:contexts,user_notice:projectSupport.small_counts.user_notice,project_support:projectSupport,id,can_generate:false,reason:'År/månad saknas, är ofullständigt eller har fel granularitet. Årsindelad vy kräver år; månadsindelad vy kräver YYYYMM.',checks,blocked};
 // Metadata alone cannot prove that blank-year views are non-periodic.
 const warnings=contextComments(contexts).concat(checks.filter(c=>c.tillganglighet.status!=='known').map(c=>`${c.databasvy}.${c.variabel}: okänd tillgänglighet; verifiera i MONA.`));
 for(const s of selections)if(s.period===null)warnings.push(`${s.databasvy}: NULL-period är användarens uttryckliga val och bevisas inte av tomt årsfält.`);
 const requirements=selections.map(s=>{
  const view=getRow(s.databasvy,key).databasvy;
  const names=[...new Set([key,...s.variabler])].map(v=>getRow(view,v).variabel);
  return request(view,s.period,names);
 });
 const code=selections.map((_,i)=>`  register_${i+1} <- do.call(hamta, c(list(con = con), uttag[[${i+1}L]]))\n  register_${i+1} <- unik(register_${i+1}, ${quote(key)}, policy = "${options.dubbletter??'stop'}")`).join('\n');
 const joins=selections.slice(1).map((_,i)=>`  resultat <- left_join(resultat, register_${i+2}, by = ${quote(key)}, relationship = "one-to-one", suffix = c("", "_register_${i+2}"))`).join('\n');
 return {...stamp,register_context:contexts,user_notice:projectSupport.small_counts.user_notice,project_support:projectSupport,id,can_generate:true,checks,warnings,verification:{metadata_names:'verified',availability:checks.some(c=>c.tillganglighet.status!=='known')?'requires_runtime_verification':'verified',mona_execution:'not_run'},
  method:'En rad per person krävs i varje uttag. Ingen rad tas bort som standard. Exakt identiska rader får tas bort endast med uttryckligt val dubbletter=exact. Övriga konflikter kräver metodval. Första registret bestämmer populationen; left_join behåller alla dess personer. Många-till-många kräver annan analysenhet och egen mall.',
  r_code:intro(id,'Hämta och kombinera valda register med en rad per person',selections.map(s=>s.databasvy),['Hämta verifierade variabler för valda perioder.','Kontrollera den valda nyckeln; tillämpa endast uttryckligt vald dubblettregel.','Behåll första registrets population och redovisa skyddade kontrollantal.'],[...smallNotes,...contextComments(contexts)],options.skapare)+`${withSettings(requirements)}\n\n# ---- Kombinera register ----\n\nanalys <- function(endast_forhandskontroll = FALSE, visa_tekniska_fel = FALSE) {\n  con <- anslut_mona(endast_forhandskontroll)\n  on.exit(DBI::dbDisconnect(con), add = TRUE)\n  kontrollera_uttag(con, uttag, rapportera = endast_forhandskontroll,\n    visa_tekniska_fel = visa_tekniska_fel,\n    nyckel = if (endast_forhandskontroll && kontrollera_nycklar) ${quote(key)} else NULL)\n  if (endast_forhandskontroll) return(invisible(TRUE))\n${code}\n  resultat <- register_1\n${joins}\n  stopifnot(nrow(resultat) == nrow(register_1))\n  kontroll <- tibble(kontroll = c("antal_population", "antal_resultat"), antal = c(nrow(register_1), nrow(resultat))) %>%\n    skydda_antal(total_grupper = "kontroll")\n\n  list(internt = resultat, kontroll = kontroll)\n}\n\n# ---- Kör analysen ----\n\n# Kör i MONA efter granskning: resultat <- analys()\n`};
}


function request(view:string,period:number|null,names:string[]) {
 return `list(vy = ${quote(view)}, period = ${period??'NULL'}, variabler = ${vec(names)})`;
}

function withSettings(requirements:string[], extra = '') {
 const settings=`${extra}uttag <- list(\n  ${requirements.join(',\n  ')}\n)`;
 return templates.common.replace('# ---- Paket ----',`${settings}\n\n# ---- Paket ----`);
}

function methodCode(template:string) {
 const runSection='# ---- Kör analysen ----';
 const [analysis,run]=template.split(runSection);
 const urval=analysis.indexOf('\nanalys <-');
 return analysis.slice(0,urval)+'\n'+templates.common+'\n'+analysis.slice(urval)+'\n'+runSection+run;
}


type RegisterContext=ReturnType<typeof registerContext>;
function contextComments(contexts:RegisterContext[]):string[]{
 return [...new Map(contexts.flatMap(c=>c.notes.map(n=>[n.id,`${n.title}: ${n.message} Analyskonsekvens: ${n.consequence} ${n.scope_note} Källa: ${n.source.title}, s. ${n.source_pages.join(', ')}; ${n.source.url}`] as const))).values()];
}

function harmonizeTemplate(selections:Selection[],options:{skapare?:string;kontext?:AnalysisContext}):TemplateResult{
 if(!selections.length)throw new Error('Ange vy, variabel/begrepp och uttryckligt år för varje uttag.');
 const plan=selections.flatMap(s=>s.variabler.map(name=>{
  const canonical=canonicalView(s.databasvy);
  const mapping=registerKnowledge.harmonizations.find(h=>h.view===canonical&&(h.concept===name||h.variants.some(v=>v.variable===name)));
  if(s.period===null||s.period>9999)return {view:canonical,requested:name,year:s.period,error:'Harmoniseringsmallen kräver ett registerår (YYYY).'};
  if(!mapping)return {view:canonical,requested:name,year:s.period,error:'Ingen dokumenterad namnkoppling finns. Liknande stavning bevisar inte samma innehåll.'};
  const variants=mapping.variants.filter(v=>s.period!>=v.from&&s.period!<=v.to);
  if(variants.length!==1)return {view:canonical,requested:name,year:s.period,error:'Ingen entydig variabelversion för året.'};
  const source=variants[0].variable;
  const availability=check(canonical,source,[s.period],options.kontext);
  const key=check(canonical,'P1481_LopNr_PersonNr',[s.period],options.kontext);
  return {view:canonical,requested:name,year:s.period,source_variable:source,analysis_name:mapping.analysis_name,mapping,availability,key};
 }));
 const contexts=selections.map(s=>registerContext(canonicalView(s.databasvy),[],s.period===null?[]:[s.period],options.kontext));
 const blocked=plan.filter(p=>'error' in p||p.availability?.kontroller.some(c=>c.status!=='available')||p.key?.kontroller.some(c=>c.status!=='available'));
 if(blocked.length)return {...stamp,project_support:projectSupport,register_context:contexts,can_generate:false,plan,blocked,reason:'Harmonisering kräver dokumenterad namnkoppling och verifierade variabler för varje år.'};
 const accepted=plan as {view:string;year:number;source_variable:string;analysis_name:string;mapping:typeof registerKnowledge.harmonizations[number]}[];
 const keys=accepted.map(p=>`${p.view}\0${p.year}\0${p.analysis_name}`);
 if(new Set(keys).size!==keys.length)throw new Error('Samma begrepp och år förekommer flera gånger; slå ihop urvalet.');
 const warnings=[...new Set(accepted.map(p=>p.mapping.comparability)),...contextComments(contexts)];
 const requirements=accepted.map(p=>request(p.view,p.year,['P1481_LopNr_PersonNr',p.source_variable]));
 const blocks=accepted.map((p,i)=>`  uttag_${i+1} <- do.call(hamta, c(list(con = con), uttag[[${i+1}L]])) %>%\n    harmonisera_uttag(uttag[[${i+1}L]]$variabler[[2L]], ${quote(p.analysis_name)}, uttag[[${i+1}L]]$period, bortfallskoder)`);
 // Multiple concepts in the same year are separate long tables; never join implicitly.
 const outputs=accepted.map((p,i)=>`    uttag_${i+1} %>% mutate(begrepp = ${quote(p.analysis_name)})`);
 return {...stamp,project_support:projectSupport,user_notice:projectSupport.small_counts.user_notice,register_context:contexts,id:'harmonisera_argangar',can_generate:true,plan,warnings,
  verification:{metadata_names:'verified',availability:'verified',semantic_equivalence:'not_verified',mona_execution:'not_run'},
  r_code:intro('harmonisera_argangar','Hämta variabelversioner per år och samla dem under gemensamma analysnamn',[...new Set(accepted.map(p=>p.view))],['Hämta rätt källvariabel enligt den dokumenterade årsplanen.','Byt till gemensamt namn och konvertera före vidare beräkning.','Behåll uttagsår och begrepp; välj analysenhet före eventuell registerkoppling.'],[...warnings,...smallNotes],options.skapare)+withSettings(requirements)+`\n\n# ---- Harmoniserade årsuttag ----\n\n# Sätt TRUE först efter kontroll av definition, enhet och kodning.\njamforbarhet_kontrollerad <- FALSE\n\n# Ange bara verifierade bortfallskoder. Inga koder gissas.\nbortfallskoder <- character()\n\nanalys <- function(endast_forhandskontroll = FALSE, visa_tekniska_fel = FALSE) {\n  con <- anslut_mona(endast_forhandskontroll)\n  on.exit(DBI::dbDisconnect(con), add = TRUE)\n  kontrollera_uttag(con, uttag, rapportera = endast_forhandskontroll, visa_tekniska_fel = visa_tekniska_fel)\n  if (endast_forhandskontroll) return(invisible(TRUE))\n  if (!isTRUE(jamforbarhet_kontrollerad)) stop("Kontrollera definition, enhet och kodning innan variabelversioner förs samman.")\n\n${blocks.join('\n\n')}\n\n  bind_rows(\n${outputs.join(',\n')}\n  )\n}\n\n# ---- Kör analysen ----\n\n# resultat <- analys()\n`};
}
