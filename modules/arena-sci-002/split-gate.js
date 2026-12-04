// SCI-006-R01: no trusted, complete isolated-set mapping is available.
// Do not infer clearance from IDs, user-supplied split labels, or checksums.
// Unlocking requires separately reviewed code, mapping and authorization.
(function(root){
 'use strict';
 const gate=Object.freeze({
  allowed:()=>false,
  require:()=>{throw new Error('SCI006_GATE_CLOSED');}
 });
 if(typeof module==='object'&&module.exports)module.exports=gate;
 else Object.defineProperty(root,'Sci006SplitGate',{value:gate,writable:false,configurable:false});
})(typeof globalThis!=='undefined'?globalThis:this);
