// Simulated DOM tests: no actual iOS audio playback or downloads are asserted.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const {webcrypto} = require('crypto');
const {JSDOM, VirtualConsole} = require('jsdom');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root,'modules/arena-voice-002-r01/index.html'),'utf8');
const sources = path.join(root,'.cache/voice-test/source-audio');
const files = fs.readdirSync(sources).filter(n=>n.endsWith('.wav')).map(name=>{
 const buf=fs.readFileSync(path.join(sources,name));
 return {name,size:buf.length,arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)};
});
const errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
const urls=[];const dom = new JSDOM(html,{url:'https://test.invalid/',runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
 Object.defineProperty(w,'isSecureContext',{value:true});Object.defineProperty(w,'crypto',{value:webcrypto});
 w.URL.createObjectURL=x=>{urls.push(x);return `blob:https://test.invalid/${urls.length}`}; w.URL.revokeObjectURL=()=>{};
 w.scrollTo=()=>{}; w.confirm=()=>true; w.HTMLAnchorElement.prototype.click=function(){};
}});
const w=dom.window,d=w.document,$=id=>d.getElementById(id);
async function select(values){Object.defineProperty($('localFiles'),'files',{configurable:true,value:values});$('localFiles').dispatchEvent(new w.Event('change'));for(let i=0;i<50 && $('filesStatus').textContent.includes('جارٍ');i++)await new Promise(r=>setTimeout(r,5));}
(async()=>{
 assert.equal(files.length,8);assert($('begin').disabled);
 await select(files.slice(0,7));assert($('begin').disabled);
 const bad=files.map((f,i)=>i?f:{...f,arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer});
 await select(bad);assert($('begin').disabled);
 await select(files);assert(!$('begin').disabled);assert.equal(urls.length,8);
 $('begin').click();assert(!$('workspace').classList.contains('hide'));
 for(let i=0;i<4;i++){
  const audio=[...d.querySelectorAll('audio')];assert.equal(audio.length,2);assert(audio.every(x=>x.src.startsWith('blob:')));
  assert($('reveal').disabled);audio.forEach(a=>a.dispatchEvent(new w.Event('ended')));assert(!$('reveal').disabled);$('reveal').click();assert(d.querySelector('.target').textContent.trim());
  $('preference').value='A';d.querySelector('input[name="accuracy"][value="3"]').checked=true;$('saveItem').click();
  if(i<3)$('next').click();
 }
 assert.equal(Object.keys(JSON.parse(w.localStorage.getItem('mf_rif_voice002_r01_ar_ratings')).ratings).length,4);
 $('exportJson').click();$('exportCsv').click();$('exportKey').click();assert.equal(urls.length,11);
 $('prev').click();assert.equal($('preference').value,'A');
 assert(!html.includes('audio/arabic_'));assert(html.includes("connect-src 'none'"));
 assert.deepEqual(errors,[]);dom.window.close();console.log('OK: bestandscontrole, vier proefitems, onthullen, opslaan, navigatie en exportknoppen gesimuleerd.');
})().catch(e=>{console.error(e);process.exitCode=1});
