const fs = require('fs');
const path = require('path');
const assert = require('assert');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname,'..');
for(const name of ['index.html','ar.html']) {
  const doc=new JSDOM(fs.readFileSync(path.join(root,name),'utf8')).window.document;
  const links=[...doc.querySelectorAll('a.tarifit-access')];
  assert.equal(links.length,1,`${name}: precies één ingang`);
  assert.equal(links[0].getAttribute('href'),'modules/arena-voice-002-r01/');
  assert.equal(links[0].textContent.trim(),'Tarifit — ثَارِيفِيثْ (experimenteel)');
  const picker=doc.querySelector('#lessonPicker form');
  assert.equal(picker.getAttribute('action'),'lesson.html');
  assert.deepEqual([...picker.elements.lang.options].map(x=>x.value).sort(),['AR','NL']);
}
const route=new JSDOM(fs.readFileSync(path.join(root,'rif-lab-test.html'),'utf8')).window.document;
assert.equal(route.querySelector('meta[http-equiv="refresh"]').getAttribute('content'),'0; url=modules/arena-voice-002-r01/');
assert.equal(route.querySelector('a').getAttribute('href'),'modules/arena-voice-002-r01/');
const lab=new JSDOM(fs.readFileSync(path.join(root,'modules/arena-voice-002-r01/index.html'),'utf8')).window.document;
assert(lab.querySelector('#localFiles[type="file"][multiple]'));
assert(lab.querySelector('.lab-brand img'));
assert(lab.querySelector('meta[http-equiv="Content-Security-Policy"]').content.includes("connect-src 'none'"));
assert(!fs.readdirSync(path.join(root,'modules/arena-voice-002-r01')).some(x=>/\.(wav|mp3)$/i.test(x)));
console.log('OK: beide toegangspagina’s, doorverwijzing, lokale bestandskeuze en onderwijskeuzes gecontroleerd.');
