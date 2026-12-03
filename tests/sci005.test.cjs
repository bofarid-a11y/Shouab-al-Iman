const assert=require('node:assert/strict');
const C=require('../modules/arena-sci-002/core.js'), Q=require('../modules/arena-sci-002/quality.js');
assert.throws(()=>C.strictJSON('{"x":1,"\\u0078":2}'),/duplicate/);
assert.throws(()=>C.semantic('{"entries_by_parameter_id":{"p":{"parameter_id":"p","arabic_primary":"hello"}}}',{}));
assert.throws(()=>C.semanticCSV('Parameter_ID,arabic_primary\np,اختبار\np,اختبار',{}));
const audio=new Float32Array(16000);audio.fill(0.5,8000);audio[15999]=1;
const result=Q.measure([audio],16000);assert.equal(result.duration,1);assert.equal(result.silentPercent,50);assert.equal(result.peak,1);assert(result.clippedPercent>0);assert(result.rms>.35&&result.rms<.36);assert.match(Q.describe(result),/ليس مقياس/);
assert.throws(()=>Q.measure([new Float32Array(0)],16000));assert.throws(()=>Q.measure([new Float32Array([NaN])],16000));
console.log('PASS: duplicate keys, semantic integrity, waveform measurements and limitations (synthetic signals).');
