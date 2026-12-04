#!/usr/bin/env python3
"""Create an allowlisted, private-test-only code bundle from a checked commit.
No deployment. Test landing page is a separate generated artifact, not site main.
"""
import pathlib, subprocess, sys, zipfile
if len(sys.argv)!=3:sys.exit('usage: python3 scripts/sci006-package.py COMMIT OUTPUT.zip')
ref,out=sys.argv[1:];subprocess.run([sys.executable,'scripts/sci006-privacy-check.py','--ref',ref],check=True)
allowed=pathlib.Path('scripts/sci006-deploy-allowlist.txt').read_text().splitlines()
if len(allowed)!=len(set(allowed)) or not allowed:sys.exit('invalid allowlist')
# Refuse output within the list or executable path names; always read blob bytes from Git, not workspace.
with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as z:
 for name in allowed:
  if name.startswith('/') or '..' in pathlib.PurePosixPath(name).parts or not (name.startswith(('modules/arena-sci-002/','modules/arena-voice-002-r01/','assets/'))):sys.exit('invalid allowlist path')
  data=subprocess.check_output(['git','show',ref+':'+name]);z.writestr(name,data)
 z.writestr('index.html','<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>اختبار خاص</title><h1>مختبر مرشح — اختبار خاص فقط</h1><a href="modules/arena-sci-002/">المختبر</a> · <a href="modules/arena-voice-002-r01/">الاستماع</a></html>')
print('Prepared allowlisted code-only artifact; NOT DEPLOYED.')
