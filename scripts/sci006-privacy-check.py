#!/usr/bin/env python3
"""Conservative publication guard. Not a proof of absence, rights or isolation."""
import argparse, hashlib, pathlib, re, subprocess, sys
p=argparse.ArgumentParser(); p.add_argument('--ref',default='HEAD'); args=p.parse_args()
def git(*x):return subprocess.check_output(['git',*x])
ref=args.ref
entries=git('ls-tree','-rz','--full-tree',ref).split(b'\0')
errors=[]; count=0
baseline_audio = {}
for line in pathlib.Path(__file__).with_name('sci006-baseline-audio.sha256').read_text().splitlines():
 digest,name=line.split('  ',1); baseline_audio[name]=digest
private_hashes={
 '4781cf068b089d8de85ed938bc8ce97b90e40565e800c26e0f3b5ad2788329b6',
 '3073153aba6a39c2f3e1432c38e9536e3f9d218057576288f73a3cdd94dea78e',
 'd93dc2e5fcbb4284e6114dfdf8359584369a65f13ae9f24d49d65d729f62c8cc',
 '6dc762315d902f0d30ff804aaf53338a57bc543f309214c1063ccfc2462d0078',
 '3ab3a5b8c8ffbcb1a1f95ccdd8041c4a658d4032117df9a05199882b3afb20c2',
 '8aaac12a95554497db5843f0947e4d20e2a139b6b84cec99decd620935968a31',
 '4498e66cbde8c9d6f76798c9fd3cd6ff8354519da96ca0349e0ad69b17b3874c',
 '4cd2c000d0d108a6cb0a3dbcc97a0aba447d1d7a093dff6f005187d63bbc3126',
}
for entry in entries:
 if not entry:continue
 meta,path=entry.split(b'\t',1); mode,typ,oid=meta.split(); name=path.decode('utf-8'); count+=1
 if mode in (b'120000',b'160000') or typ!=b'blob':errors.append(f'{name}: symlink/submodule not allowed');continue
 if re.search(r'(^|/)(\.cache|google_drive|audio|node_modules)(/|$)',name,re.I) or re.search(r'(private|held.out|test.corpus|recording[s]?|translation[s]?_candidate)',name,re.I) or re.search(r'\.(csv|json|wav|m4a|flac|ogg|opus|zip|xlsx|sqlite|db)$',name,re.I): errors.append(f'{name}: forbidden path/type');continue
 data=git('cat-file','blob',oid.decode()); digest=hashlib.sha256(data).hexdigest()
 if digest in private_hashes: errors.append(f'{name}: exact private input');continue
 if name.lower().endswith('.mp3') and baseline_audio.get(name)!=digest: errors.append(f'{name}: unexpected or modified audio');continue
 if not name.lower().endswith('.mp3') and data.startswith((b'ID3',b'RIFF',b'fLaC',b'OggS',b'PK\x03\x04',b'SQLite format 3\x00')): errors.append(f'{name}: unexpected file signature');continue
 first=data[:1000].lstrip(b'\xef\xbb\xbf').splitlines()[0:1]
 if first and b',' in first[0] and ((b'SLOT_ID' in first[0] and b'SPLIT_ROLE' in first[0]) or (b'raw_ID' in first[0] and b'raw_Parameter_ID' in first[0]) or (b'Parameter_ID' in first[0] and b'arabic_primary' in first[0])): errors.append(f'{name}: private-data-like header')
if errors:
 print('\n'.join(errors),file=sys.stderr);sys.exit(1)
print(f'PASS privacy preflight ref {ref}: {count} blobs; heuristic, not proof of absence.')
