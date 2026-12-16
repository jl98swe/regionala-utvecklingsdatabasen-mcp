import {mkdirSync,writeFileSync} from 'node:fs';
import {codeTemplate,type TemplateResult} from '../src/code.js';

mkdirSync('dist/r',{recursive:true});

function writeScripts(result:TemplateResult) {
 if(!result.r_code||!result.r_filename||!result.forhandskontroll)throw new Error('Analys- eller kontrollskript saknas.');
 writeFileSync(`dist/r/${result.r_filename}`,result.r_code);
 writeFileSync(`dist/r/${result.forhandskontroll.r_filename}`,result.forhandskontroll.r_code);
}

for(const id of ['ltu_examen','invandring_etablering','kombinera_register']){
 writeScripts(codeTemplate(id,[{databasvy:'rtb',variabler:['Kommun'],period:2020},{databasvy:'bas',variabler:['BAS','AstKommun'],period:2020}],{bekrafta_metod:true}));
}
writeScripts(codeTemplate('harmonisera_argangar',[
 {databasvy:'avggymn',variabler:['totalpoang'],period:2004},
 {databasvy:'avggymn',variabler:['totalpoang'],period:2005}
]));
