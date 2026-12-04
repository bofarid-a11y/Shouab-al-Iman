/* Pure data helpers shared by the interface and tests. No network or source mutation. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.LexicalCore = factory(); })(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const SOURCE_SHA256 = '4781cf068b089d8de85ed938bc8ce97b90e40565e800c26e0f3b5ad2788329b6';
  const required = ['raw_ID','raw_Language_ID','raw_Word_ID','raw_Parameter_ID','raw_Form','parameter_raw_ID','parameter_raw_Name','parameter_raw_CoreList','cldf_Local_ID','cldf_Word_ID','cldf_Parameter_ID','cldf_Segments'];
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, ''); const rows=[]; let row=[], cell='', quoted=false, closed=false;
    for(let i=0;i<text.length;i++) {const c=text[i];
      if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
      if(c==='"'){if(cell || closed) throw Error('CSV quote'); quoted=true;}
      else if(c===','){row.push(cell);cell='';closed=false;}
      else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';closed=false;}
      else {if(closed)throw Error('CSV after quote');cell+=c;}
    }
    if(quoted)throw Error('CSV unclosed quote');if(cell||row.length||closed){row.push(cell);rows.push(row);}
    if(!rows.length)throw Error('CSV empty'); const headers=rows.shift(); if(new Set(headers).size!==headers.length)throw Error('CSV duplicate header');
    return {headers, rows: rows.filter(r=>!(r.length===1 && r[0]==='')).map(r=>{if(r.length!==headers.length)throw Error('CSV column mismatch');return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));})};
  }
  function lexicon(text) {
    const data=parseCSV(text); if(required.some(k=>!data.headers.includes(k)))throw Error('missing source columns');
    if(data.rows.length!==1688)throw Error('source row count');const ids=new Set(), words=new Set(), meanings=new Set();
    for(const r of data.rows){if(!/^\d+$/.test(r.raw_ID)||!/^\d+$/.test(r.raw_Word_ID)||r.raw_Language_ID!=='6'||!r.raw_Parameter_ID||!r.raw_Form||!r.parameter_raw_Name||ids.has(r.raw_ID)||r.raw_Parameter_ID!==r.parameter_raw_ID||r.raw_ID!==r.cldf_Local_ID||r.raw_Word_ID!==r.cldf_Word_ID||r.raw_Parameter_ID!==r.cldf_Parameter_ID)throw Error('invalid source row');ids.add(r.raw_ID);words.add(r.raw_Word_ID);meanings.add(r.raw_Parameter_ID);}
    if(words.size!==1533||meanings.size!==1310)throw Error('source distinct counts');return data.rows;
  }
  function arabic(text, sourceIds) {
    const {headers,rows}=parseCSV(text);for(const h of ['raw_ID','arabic_candidate','arabic_meaning'])if(!headers.includes(h))throw Error('missing arabic columns');
    const map={};for(const r of rows){if(!sourceIds.has(r.raw_ID)||Object.prototype.hasOwnProperty.call(map,r.raw_ID))throw Error('unknown or duplicate raw_ID');if(r.arabic_candidate.length>500||r.arabic_meaning.length>500)throw Error('arabic field too long');map[r.raw_ID]={arabic_candidate:r.arabic_candidate,arabic_meaning:r.arabic_meaning};}return map;
  }
  // Reject duplicate JSON object members, including escaped duplicate names.
  function strictJSON(text){let i=0,depth=0;const ws=()=>{while(/\s/.test(text[i]||'')&&i<text.length)i++;};function str(){const start=i;if(text[i++]!=='"')throw Error('JSON string');while(i<text.length){const c=text[i++];if(c==='\\'){if(i>=text.length)throw Error('JSON escape');i++;}else if(c==='"')return JSON.parse(text.slice(start,i));}throw Error('JSON string');}function val(){ws();if(++depth>80)throw Error('JSON depth');const c=text[i];if(c==='{'){i++;ws();const keys=new Set();if(text[i]!=='}')while(true){ws();const k=str();if(keys.has(k))throw Error('duplicate JSON key');keys.add(k);ws();if(text[i++]!==':')throw Error('JSON colon');val();ws();if(text[i]!==',')break;i++;}if(text[i++]!=='}')throw Error('JSON object');}else if(c==='['){i++;ws();if(text[i]!==']')while(true){val();ws();if(text[i]!==',')break;i++;}if(text[i++]!==']')throw Error('JSON array');}else if(c==='"')str();else{const m=text.slice(i).match(/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/);if(!m)throw Error('JSON value');i+=m[0].length;}depth--;};val();ws();if(i!==text.length)throw Error('JSON trailing');return JSON.parse(text);}
  function plausibleArabic(s){return typeof s==='string' && /[\u0621-\u063a\u0641-\u064a\u066e-\u06d3\u06fa-\u06fc\u0750-\u077f\u08a0-\u08c9]/u.test(s);}
  // SCI-011 keyed by Parameter_ID; reject malformed batches and conflicts before saving.
  function semantic(text, previous) {
    const doc=strictJSON(text), entries=doc.entries_by_parameter_id;
    if(!entries || Array.isArray(entries) || typeof entries!=='object')throw Error('missing entries_by_parameter_id');
    const merged={...previous}; let added=0;
    for(const [id,e] of Object.entries(entries)) {
      if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(id) || !e || e.parameter_id!==id || !plausibleArabic(e.arabic_primary) || e.arabic_primary.length>2000 || (e.arabic_synonyms!==undefined && (!Array.isArray(e.arabic_synonyms)||e.arabic_synonyms.some(x=>typeof x!=='string'||x.length>500))) || ['english_name','usage_context','polysemy_note'].some(k=>e[k]!==undefined && (typeof e[k]!=='string'||e[k].length>2000)))throw Error('invalid semantic entry');
      const val={parameter_id:id,arabic_primary:e.arabic_primary,arabic_synonyms:e.arabic_synonyms||[],english_name:e.english_name||'',usage_context:e.usage_context||'',polysemy_note:e.polysemy_note||'', provenance:String(doc.task_id||doc.schema||'unknown').slice(0,500)};
      if(merged[id] && JSON.stringify(merged[id])!==JSON.stringify(val))throw Error('conflicting Parameter_ID '+id);
      if(!merged[id])added++; merged[id]=val;
    }
    return {entries:merged,added};
  }
  function semanticCSV(text,previous){const {headers,rows}=parseCSV(text);if(!headers.includes('Parameter_ID')||!headers.includes('arabic_primary'))throw Error('semantic CSV columns');const seen=new Set(),entries={};for(const r of rows){if(seen.has(r.Parameter_ID)||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(r.Parameter_ID))throw Error('duplicate or invalid parameter');seen.add(r.Parameter_ID);if(!r.arabic_primary.trim())continue;entries[r.Parameter_ID]={parameter_id:r.Parameter_ID,english_name:r.english_name||'',arabic_primary:r.arabic_primary,arabic_synonyms:(r.arabic_synonyms||'').split(';').map(x=>x.trim()).filter(Boolean),usage_context:r.arabic_usage_context||'',polysemy_note:r.polysemy_note||''};}if(!Object.keys(entries).length)throw Error('no translated entries');return semantic(JSON.stringify({task_id:'SCI-004 semantic CSV',entries_by_parameter_id:entries}),previous);}
  function semanticExtra(row, raw, entries){const s=entries[row.raw_Parameter_ID];return {...(raw[row.raw_ID]||{}),arabic_meaning:(raw[row.raw_ID]?.arabic_meaning || s?.arabic_primary || ''),semantic:s};}
  function coverage(rows, recordings, semanticEntries){
    const words=new Set(rows.map(r=>r.raw_Word_ID)), params=new Set(rows.map(r=>r.raw_Parameter_ID));
    const matched=new Set([...params].filter(id=>semanticEntries[id]));
    const segs=r=>String(r.cldf_Segments||'').trim().split(/\s+/).filter(Boolean);
    const units=new Set(rows.flatMap(segs)),covered=new Set(rows.filter(r=>(recordings[r.raw_ID]||[]).some(Boolean)).flatMap(segs));
    const recordedWords=new Set(rows.filter(r=>(recordings[r.raw_ID]||[]).some(Boolean)).map(r=>r.raw_Word_ID));
    return {wordTotal:words.size,wordRecorded:recordedWords.size,parameterTotal:params.size,parameterArabic:matched.size,semanticUnmatched:Object.keys(semanticEntries).filter(id=>!params.has(id)).length,unitTotal:units.size,unitRecorded:covered.size,takes:rows.reduce((n,r)=>n+(recordings[r.raw_ID]||[]).filter(Boolean).length,0), complete:rows.filter(r=>(recordings[r.raw_ID]||[]).filter(Boolean).length===3).length};
  }
  function norm(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,'').toLocaleLowerCase().replace(/\s+/g,' ').trim();}
  function matches(row, extra, review, query){const q=norm(query); if(!q)return true;const vals=[row.raw_ID,row.raw_Word_ID,row.raw_Parameter_ID,row.raw_Form,row.parameter_raw_Name,row.cldf_Segments,extra?.arabic_candidate,extra?.arabic_meaning,extra?.semantic?.arabic_synonyms?.join(' '),extra?.semantic?.usage_context,review?.spelling,review?.meaning];return q.split(' ').every(part=>vals.some(v=>norm(v).includes(part)));}
  function counts(rows, reviews, recordings){let reviewed=0,corrected=0,recorded=0;for(const r of rows){const a=reviews[r.raw_ID];if(a?.decision)reviewed++;if(a&&(a.spelling?.trim()||a.meaning?.trim()||a.dialect||a.dialectNote?.trim()))corrected++;if(Array.isArray(recordings[r.raw_ID])?recordings[r.raw_ID].some(Boolean):recordings[r.raw_ID])recorded++;}return {total:rows.length,reviewed,corrected,recorded,remaining:rows.length-reviewed};}
  function csv(rows, fields){const escape=v=>{v=String(v??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};return '\uFEFF'+[fields.map(escape).join(','),...rows.map(r=>fields.map(k=>escape(r[k])).join(','))].join('\r\n')+'\r\n';}
  return {SOURCE_SHA256,parseCSV,lexicon,arabic,strictJSON,plausibleArabic,semantic,semanticCSV,semanticExtra,coverage,norm,matches,counts,csv};
});
