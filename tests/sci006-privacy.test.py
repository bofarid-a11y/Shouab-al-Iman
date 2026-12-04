#!/usr/bin/env python3
"""Negative tests against disposable git repositories, no private inputs."""
import os,pathlib,subprocess,tempfile
root=pathlib.Path(__file__).resolve().parents[1];checker=root/'scripts/sci006-privacy-check.py'
def run(*a,cwd,ok=True):
 r=subprocess.run(a,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 assert (r.returncode==0)==ok,(a,r.stdout,r.stderr);return r
with tempfile.TemporaryDirectory() as d:
 run('git','init','-q',cwd=d);run('git','config','user.name','test',cwd=d);run('git','config','user.email','test@example.invalid',cwd=d)
 def commit():run('git','add','-f','--all',cwd=d);run('git','commit','-qm','fixture',cwd=d)
 pathlib.Path(d,'safe.js').write_text('const synthetic = 1;\n');commit();run('python3',str(checker),cwd=d)
 for name,content in [('copy.csv','x,y\n1,2\n'),('hidden.js','raw_ID,raw_Parameter_ID,raw_Form\n1,p,x\n'),('fake.png','RIFF1234WAVE'),('fake.mp3','synthetic audio'),('private.json','{}'),('voice.png','ID3 synthetic audio')]:
  p=pathlib.Path(d,name);p.write_text(content);commit();run('python3',str(checker),cwd=d,ok=False);p.unlink();commit();run('python3',str(checker),cwd=d)
print('PASS privacy preflight: forced CSV, disguised data, disguised audio and unapproved MP3 rejected.')
