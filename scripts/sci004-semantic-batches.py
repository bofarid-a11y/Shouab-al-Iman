#!/usr/bin/env python3
"""Generate distinct pending SCI-011 semantic CSVs from two verified private inputs."""
import csv, hashlib, json, sys
from pathlib import Path

source, sci011, output = map(Path, sys.argv[1:])
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(source) == '4781cf068b089d8de85ed938bc8ce97b90e40565e800c26e0f3b5ad2788329b6'
assert sha(sci011) == '3073153aba6a39c2f3e1432c38e9536e3f9d218057576288f73a3cdd94dea78e'
with source.open(encoding='utf-8', newline='') as f: rows=list(csv.DictReader(f))
with sci011.open(encoding='utf-8') as f: existing=json.load(f)['entries_by_parameter_id']
assert len(rows)==1688 and len(existing)==64 and all(k==v['parameter_id'] for k,v in existing.items())
columns={'Parameter_ID':'raw_Parameter_ID','english_name':'parameter_raw_Name','concepticon_id':'parameter_cldf_Concepticon_ID','concepticon_gloss':'parameter_cldf_Concepticon_Gloss','semantic_category':'parameter_raw_SemanticCategory','semantic_field':'parameter_raw_SemanticField','english_description':'parameter_raw_Description','english_typical_context':'parameter_raw_TypicalContext'}
meanings={}
for r in rows:
 p={k:r[v] for k,v in columns.items()}; key=p['Parameter_ID']; assert key and key==r['parameter_raw_ID']==r['cldf_Parameter_ID'];
 if key in meanings: assert meanings[key]==p, f'conflicting source metadata {key}'
 else: meanings[key]=p
assert len(meanings)==1310
matched=set(meanings)&set(existing);assert len(matched)==63 and set(existing)-set(meanings)=={'16-65'}
for k in matched: assert meanings[k]['english_name']==existing[k]['english_name']
pending=[v for k,v in meanings.items() if k not in existing];assert len(pending)==1247 and len({r['Parameter_ID'] for r in pending})==1247
output.mkdir(parents=True,exist_ok=True);fields=list(columns)+['arabic_primary','arabic_synonyms','arabic_usage_context','polysemy_note','review_status']
for i in range(13):
 chunk=pending[i*100:(i+1)*100];assert len(chunk)==(100 if i<12 else 47)
 f=output/f'ARENA_SCI_004_SEMANTIC_BATCH_{i+1:02}.csv'
 with f.open('w',encoding='utf-8',newline='') as h:
  w=csv.DictWriter(h,fieldnames=fields,lineterminator='\n');w.writeheader()
  for r in chunk:
   # Apostrophe protects formula-like cells in spreadsheets; original remains in SCI-001.
   safe={k: ("'"+v if str(v).lstrip().startswith(('=','+','-','@')) else v) for k,v in r.items()}
   w.writerow({**safe,'review_status':'PENDING — CANDIDATE — NOT APPROVED — NOT LOCKED'})
print('PASS: 1310 distinct source IDs; 63 preexisting matches excluded; 1247 unique pending IDs in 12 × 100 + 47; all source metadata consistent')
