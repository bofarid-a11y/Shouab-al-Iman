// No network, real microphone or personal audio. SCI001_CSV is optional and never copied.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const {JSDOM,VirtualConsole}=require('jsdom'), {indexedDB}=require('fake-indexeddb'), {File}=require('buffer'), fflate=require('fflate');
const root=path.resolve(__dirname,'..'), dir=path.join(root,'modules/arena-sci-002');
const C=require(path.join(dir,'core.js'));
const eq=(x,y)=>assert.equal(x,y);
eq(C.parseCSV('a,b\r\n"a,b","line\n""two"""\r\n').rows[0].b,'line\n"two"');
assert.throws(()=>C.parseCSV('a,b\n"bad,x'));assert.throws(()=>C.parseCSV('a,b\n1'));
assert(C.norm('ثَارِيفِيثْ')===C.norm('ثاري فيث'.replace(' ','')));
assert(C.csv([{x:' =HYPERLINK("x")'}],['x']).includes("' =HYPERLINK"));
function fakeSource(){let lines=['raw_ID,raw_Language_ID,raw_Word_ID,raw_Parameter_ID,raw_Form,parameter_raw_ID,parameter_raw_Name,parameter_raw_CoreList,cldf_Local_ID,cldf_Word_ID,cldf_Parameter_ID,cldf_Segments'];for(let i=0;i<1688;i++){const id=String(i+1),word=String(9000000000000000n+BigInt(i%1533)),p='p'+(i%1310);lines.push(`${id},6,${word},${p},${i===0?'synthetic':'term'+i},${p},meaning${i},true,${id},${word},${p},ipa`);}return Buffer.from(lines.join('\n'));}
const actual=process.env.SCI001_CSV;const bytes=actual?fs.readFileSync(actual):fakeSource();
if(actual)eq(crypto.createHash('sha256').update(bytes).digest('hex'),C.SOURCE_SHA256);
const parsed=C.lexicon(bytes.toString('utf8'));eq(parsed.length,1688);eq(new Set(parsed.map(x=>x.raw_Word_ID)).size,1533);eq(new Set(parsed.map(x=>x.raw_Parameter_ID)).size,1310);
assert.throws(()=>C.lexicon(bytes.toString('utf8').replace('raw_Parameter_ID','BROKEN')));
const aid=parsed[0].raw_ID;const extras=C.arabic(`raw_ID,arabic_candidate,arabic_meaning\n${aid},كَلمة,مَاء\n`,new Set(parsed.map(r=>r.raw_ID)));eq(extras[aid].arabic_candidate,'كَلمة');assert(C.matches(parsed[0],extras[aid],null,'كلمة'));assert(C.matches(parsed[0],null,null,parsed[0].raw_Form));assert.throws(()=>C.arabic('raw_ID,arabic_candidate,arabic_meaning\nnot-a-real-id,x,y',new Set([aid])));assert.throws(()=>C.arabic(`raw_ID,arabic_candidate,arabic_meaning\n${aid},x,y\n${aid},x,y`,new Set([aid])));

const semanticDoc=(id,value)=>JSON.stringify({task_id:'synthetic',entries_by_parameter_id:{[id]:{parameter_id:id,arabic_primary:value,arabic_synonyms:['مرادف']}}});
let sem=C.semantic(semanticDoc(parsed[0].raw_Parameter_ID,'معنى'),{}).entries;
eq(C.semantic(semanticDoc(parsed[0].raw_Parameter_ID,'معنى'),sem).added,0);
assert.throws(()=>C.semantic(semanticDoc(parsed[0].raw_Parameter_ID,'تعارض'),sem));
sem=C.semantic(semanticDoc('unmatched','مجهول'),sem).entries;eq(C.coverage(parsed,{},sem).semanticUnmatched,1);
assert(C.matches(parsed[0],C.semanticExtra(parsed[0],{},sem),null,'معنى'));
if(process.env.SCI011_JSON){const b=fs.readFileSync(process.env.SCI011_JSON);eq(crypto.createHash('sha256').update(b).digest('hex'),'3073153aba6a39c2f3e1432c38e9536e3f9d218057576288f73a3cdd94dea78e');const data=C.semantic(b.toString(),{});eq(data.added,64);const cc=C.coverage(parsed,{},data.entries);eq(cc.parameterArabic,63);eq(cc.semanticUnmatched,1);eq(parsed.filter(r=>data.entries[r.raw_Parameter_ID]).length,83);console.log('SCI-011: 64 entries, 63 matched Parameter_IDs, 83 rows, 1 unmatched.');}

const wait=async(fn,label)=>{for(let i=0;i<150;i++){if(fn())return;await new Promise(r=>setTimeout(r,20));}throw Error('Timeout: '+label);};
(async()=>{
 let micCalls=0, stopped=0, downloads=[], sequence=0, audioObjects=new Map();
 function makeDom(){const html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace(/<script[^>]*><\/script>/g,'');const vc=new VirtualConsole(), errors=[];vc.on('jsdomError',e=>errors.push(e.message));
  const dom=new JSDOM(html,{url:'https://lab.test/modules/arena-sci-002/',runScripts:'dangerously',virtualConsole:vc});const w=dom.window;
  w.indexedDB=indexedDB;w.TextDecoder=TextDecoder;w.TextEncoder=class{encode(s){return new w.Uint8Array(new TextEncoder().encode(s));}};w.Blob=Blob;w.FileReader=class{readAsArrayBuffer(file){file.arrayBuffer().then(v=>{this.result=v;this.onload();},err=>{this.error=err;this.onerror();});}};
  Object.defineProperty(w,'crypto',{value:{subtle:{digest:async(_algorithm,input)=>actual?crypto.webcrypto.subtle.digest('SHA-256',input):Buffer.from(C.SOURCE_SHA256,'hex')}}});Object.defineProperty(w,'isSecureContext',{value:true});
  w.HTMLMediaElement.prototype.pause=function(){};w.HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,blob:audioObjects.get(this.href)});};w.URL.createObjectURL=blob=>{const id='blob:https://lab.test/'+ ++sequence;audioObjects.set(id,blob);return id;};w.URL.revokeObjectURL=id=>audioObjects.delete(id);w.confirm=()=>true;
  Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:async()=>{micCalls++;return {getTracks:()=>[{stop:()=>stopped++}]};}}});
  w.MediaRecorder=class {static isTypeSupported(type){return type==='audio/mp4';}constructor(stream,options){this.mimeType=options.mimeType;this.state='inactive';}start(){this.state='recording';}stop(){this.state='inactive';this.ondataavailable({data:new Blob(['synthetic-audio'],{type:this.mimeType})});this.onstop();}};
  w.eval(fs.readFileSync(path.join(dir,'vendor/fflate.js'),'utf8'));w.eval(fs.readFileSync(path.join(dir,'core.js'),'utf8'));w.eval(fs.readFileSync(path.join(dir,'app.js'),'utf8'));
  const $=id=>w.document.getElementById(id);async function select(id,file){Object.defineProperty($(id),'files',{configurable:true,value:[file]});$(id).dispatchEvent(new w.Event('change',{bubbles:true}));}
  return {dom,w,$,errors,select};}
 let t=makeDom();await wait(()=>!t.$('source-file').disabled,'database');
 await t.select('source-file',new File([bytes],'source.csv',{type:'text/csv'}));await wait(()=>t.$('total').textContent==='1688','source import');eq(t.$('reviewed').textContent,'0');
 // Import two cumulative synthetic semantic batches; reject a conflicting update.
 const param=parsed[1].raw_Parameter_ID, param2=parsed[2].raw_Parameter_ID;
 await t.select('arabic-file',new File([semanticDoc(param,'اختبار')],'first.json'));await wait(()=>t.$('arabic-status').textContent.includes('1'),'semantic first');
 await t.select('arabic-file',new File([semanticDoc(param2,'ثان')],'second.json'));await wait(()=>t.$('coverage').textContent.includes('2 من 1310'),'semantic second');
 await t.select('arabic-file',new File([semanticDoc(param,'تعارض')],'bad.json'));await wait(()=>t.$('arabic-status').textContent.includes('لم يُستورد'),'reject conflict');
 // Import legacy row-specific CSV.
 await t.select('arabic-file',new File([`raw_ID,arabic_candidate,arabic_meaning\n${aid},كَلمة,مَاء\n`],'arabic.csv'));await wait(()=>t.$('arabic-status').textContent.includes('1'),'arabic import');
 t.$('search').value='كلمة';t.$('search').dispatchEvent(new t.w.Event('input'));eq(t.w.document.querySelectorAll('.result').length,1);t.w.document.querySelector('.result').click();eq(t.$('entry-id').textContent,aid);eq(t.$('arabic-candidate').textContent,'كَلمة');
 t.w.document.querySelector('input[name=decision][value=incorrect]').checked=true;t.$('correction-spelling').value='=test';t.$('dialect').checked=true;t.$('review-form').dispatchEvent(new t.w.Event('submit',{bubbles:true,cancelable:true}));await wait(()=>t.$('reviewed').textContent==='1','review save');eq(t.$('corrected').textContent,'1');eq(t.$('remaining').textContent,'1687');assert(t.$('arabic-candidate').textContent.includes('=test'));
 t.$('record-start').click();eq(micCalls,0);assert(t.$('record-status').textContent.includes('الموافقة'));t.$('consent').checked=true;t.$('record-start').click();await wait(()=>micCalls===1&&!t.$('record-stop').disabled,'microphone');t.$('record-stop').click();await wait(()=>t.$('recorded').textContent==='1','record saved');assert(stopped>0);eq(t.$('take-select').value,'2');t.$('take-select').value='1';t.$('take-select').dispatchEvent(new t.w.Event('change'));assert(!t.$('playback').hidden);assert(!t.$('consent').checked);
 for(let take=2;take<=3;take++){t.$('take-select').value=String(take);t.$('take-select').dispatchEvent(new t.w.Event('change'));t.$('consent').checked=true;t.$('record-start').click();await wait(()=>!t.$('record-stop').disabled,'start take');t.$('record-stop').click();await wait(()=>t.$('coverage').textContent.includes(`المحاولات: ${take}`),'save take');}
 assert(t.$('coverage').textContent.includes('مداخل بثلاث محاولات: 1'));t.$('entry-next').click();eq(t.$('entry-id').textContent,parsed[1].raw_ID);t.$('entry-prev').click();eq(t.$('entry-id').textContent,aid);
 if(process.env.SCI011_JSON){await t.select('arabic-file',new File([fs.readFileSync(process.env.SCI011_JSON)],'sci011.json'));await wait(()=>t.$('coverage').textContent.includes('65 من 1310'),'actual SCI-011 UI import');assert(t.$('semantic-detail').textContent!=='—');}
 t.$('export-json').click();t.$('export-csv').click();await wait(()=>downloads.length>=2,'review export');let json=JSON.parse(await downloads.find(x=>x.name.endsWith('reviews.json')).blob.text());eq(json.reviews[0].raw_ID,aid);eq(json.reviews[0].word_ID,parsed[0].raw_Word_ID);eq(json.reviews[0].parameter_ID,parsed[0].raw_Parameter_ID);eq(json.reviews[0].spelling,'=test');assert((await downloads.find(x=>x.name.endsWith('reviews.csv')).blob.text()).includes("'=test"));
 t.$('export-audio').click();await wait(()=>downloads.some(x=>x.name.endsWith('.zip')),'audio zip');const zip=fflate.unzipSync(new Uint8Array(await downloads.find(x=>x.name.endsWith('.zip')).blob.arrayBuffer()));const manifest=JSON.parse(new TextDecoder().decode(zip['manifest.json']));eq(manifest.recordings.length,3);eq(manifest.recordings[0].take,1);eq(manifest.recordings[0].raw_ID,aid);eq(manifest.recordings[0].word_ID,parsed[0].raw_Word_ID);eq(new TextDecoder().decode(zip[manifest.recordings[0].file]),'synthetic-audio');eq(manifest.training_use,'not permitted');assert.deepEqual(t.errors,[]);
 if(actual){await t.select('source-file',new File([Buffer.from('bad')],'wrong.csv'));await wait(()=>t.$('source-status').textContent.includes('تعذر'),'reject wrong hash');eq(t.$('total').textContent,'1688');}
 t.dom.window.close();t=makeDom();await wait(()=>!t.$('source-file').disabled,'reopen db');await wait(()=>t.$('total').textContent==='1688','restore persisted source');eq(t.$('reviewed').textContent,'1');eq(t.$('recorded').textContent,'1');assert(t.$('coverage').textContent.includes('المحاولات: 3'));assert(t.$('coverage').textContent.includes((process.env.SCI011_JSON?'65':'2')+' من 1310'));t.$('search').value=aid;t.$('search').dispatchEvent(new t.w.Event('input'));const b=[...t.w.document.querySelectorAll('.result')].find(x=>x.textContent.includes(aid));assert(b);b.click();eq(t.$('correction-spelling').value,'=test');assert(!t.$('playback').hidden);for(let take=1;take<=3;take++){t.$('take-select').value=String(take);t.$('take-select').dispatchEvent(new t.w.Event('change'));t.$('record-delete').click();await wait(()=>t.$('coverage').textContent.includes(`المحاولات: ${3-take}`),'delete take');}await wait(()=>t.$('recorded').textContent==='0','record deletion');t.$('delete-review').click();await wait(()=>t.$('reviewed').textContent==='0','review deletion');assert.deepEqual(t.errors,[]);t.dom.window.close();
 console.log(`PASS: ${actual?'actual SCI-001':'synthetic'} 1688-row parsing/counts, search, consent, simulated microphone, IDB persistence/deletion, CSV/JSON and ZIP exports. No real iPhone/microphone test.`);
})().catch(e=>{console.error(e);process.exit(1)});
