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
  function norm(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g,'').toLocaleLowerCase().replace(/\s+/g,' ').trim();}
  function matches(row, extra, review, query){const q=norm(query); if(!q)return true;const vals=[row.raw_ID,row.raw_Word_ID,row.raw_Parameter_ID,row.raw_Form,row.parameter_raw_Name,row.cldf_Segments,extra?.arabic_candidate,extra?.arabic_meaning,review?.spelling,review?.meaning];return q.split(' ').every(part=>vals.some(v=>norm(v).includes(part)));}
  function counts(rows, reviews, recordings){let reviewed=0,corrected=0,recorded=0;for(const r of rows){const a=reviews[r.raw_ID];if(a?.decision)reviewed++;if(a&&(a.spelling?.trim()||a.meaning?.trim()||a.dialect||a.dialectNote?.trim()))corrected++;if(recordings[r.raw_ID])recorded++;}return {total:rows.length,reviewed,corrected,recorded,remaining:rows.length-reviewed};}
  function csv(rows, fields){const escape=v=>{v=String(v??'');if(/^[\s\u0000-\u001f]*[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};return '\uFEFF'+[fields.map(escape).join(','),...rows.map(r=>fields.map(k=>escape(r[k])).join(','))].join('\r\n')+'\r\n';}
  return {SOURCE_SHA256,parseCSV,lexicon,arabic,norm,matches,counts,csv};
});
