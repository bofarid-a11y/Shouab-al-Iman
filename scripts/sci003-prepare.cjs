// Private, deterministic work queues; no translations are generated or approved.
// Usage: node scripts/sci003-prepare.cjs SOURCE.csv SCI011.json OUTPUT_DIRECTORY
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const C=require('../modules/arena-sci-002/core.js');
const [source,semantic,out]=process.argv.slice(2);if(!source||!semantic||!out)throw Error('source CSV, SCI011 JSON and output directory required');
const buf=fs.readFileSync(source);if(crypto.createHash('sha256').update(buf).digest('hex')!==C.SOURCE_SHA256)throw Error('SCI-001 hash mismatch');
const rows=C.lexicon(buf.toString('utf8')), sci=fs.readFileSync(semantic);if(crypto.createHash('sha256').update(sci).digest('hex')!=='3073153aba6a39c2f3e1432c38e9536e3f9d218057576288f73a3cdd94dea78e')throw Error('SCI-011 hash mismatch');
const dict=C.semantic(sci.toString('utf8'),{}).entries;
for(const r of rows){const v=dict[r.raw_Parameter_ID];if(v?.english_name && v.english_name!==r.parameter_raw_Name)throw Error('English mismatch');}
fs.mkdirSync(out,{recursive:true});let counts=[];
for(let i=0;i<13;i++){let records=rows.slice(i*130,(i+1)*130).map(r=>({raw_ID:r.raw_ID,Word_ID:r.raw_Word_ID,Parameter_ID:r.raw_Parameter_ID,raw_Form:r.raw_Form,english_meaning:r.parameter_raw_Name,cldf_Segments:r.cldf_Segments,arabic_meaning_candidate:dict[r.raw_Parameter_ID]?.arabic_primary||null,arabic_spelling_candidate:null,status:'CANDIDATE — NOT APPROVED — NOT LOCKED'}));const n=records.filter(r=>r.arabic_meaning_candidate).length;counts.push({batch:i+1,records:records.length,with_semantic_candidate:n,pending:records.length-n});const doc={schema:'ARENA-SCI-003/work-queue-v1',note:'Private work queue derived from SCI-001 and SCI-011. This is not a completed or reviewed batch.',source_sha256:C.SOURCE_SHA256,sci011_sha256:'3073153aba6a39c2f3e1432c38e9536e3f9d218057576288f73a3cdd94dea78e',batch:i+1,records};fs.writeFileSync(path.join(out,`SCI003_WORK_QUEUE_${String(i+1).padStart(2,'0')}.json`),JSON.stringify(doc,null,2)+'\n');}
fs.writeFileSync(path.join(out,'SUMMARY.json'),JSON.stringify({status:'CANDIDATE — NOT APPROVED — NOT LOCKED',total_rows:rows.length,total_parameters:1310,matched_parameters:63,matched_rows:83,unmatched_sci011_parameter_ids:['16-65'],pending_parameters:1247,batches:counts},null,2)+'\n');console.log(JSON.stringify(counts));
