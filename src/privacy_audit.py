"""Audit public artifacts and commit identities without printing matched sensitive values."""
from pathlib import Path
import re, subprocess, json

ROOT=Path(__file__).resolve().parent.parent
SKIP_DIRS={'.git','node_modules','.venv','__pycache__'}
SKIP_NAMES={'qa-results.json','qa-exported-scenario.json'}
RULES={
 'absolute home-directory path':re.compile(r'[A-Za-z]:[\\/](?:Users|Documents and Settings)[\\/]|/(?:home|Users)/[^/\s]+/',re.I),
 'local file URL':re.compile(r'\bfile:'+('/'*3),re.I),
 'conversation identifier':re.compile(r'\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b',re.I),
 'private-key material':re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
 'access token':re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{30,}|sk-[A-Za-z0-9_-]{25,})\b'),
 'email address':re.compile(r'\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b',re.I)
}
parts=list(ROOT.parts)
if 'Users' in parts:
 account=parts[parts.index('Users')+1]
 if len(account)>2:RULES['local account identifier']=re.compile(r'\b'+re.escape(account)+r'\b',re.I)
findings=[];scanned=0
for path in ROOT.rglob('*'):
 if not path.is_file() or any(x in SKIP_DIRS for x in path.relative_to(ROOT).parts):continue
 if path.name in SKIP_NAMES or path.name.startswith('qa-'):continue
 if path.suffix.lower() in {'.pdf','.zip','.mp4','.png','.jpg','.jpeg'}:
  findings.append({'file':path.relative_to(ROOT).as_posix(),'issue':'unexpected binary publication file'});continue
 try:text=path.read_text(encoding='utf-8')
 except UnicodeDecodeError:
  findings.append({'file':path.relative_to(ROOT).as_posix(),'issue':'unexpected non-text file'});continue
 scanned+=1
 for line_no,line in enumerate(text.splitlines(),1):
  for name,rule in RULES.items():
   matches=list(rule.finditer(line))
   if name=='email address':matches=[m for m in matches if m.group().lower()!='noreply'+'@users.noreply.github.com']
   if matches:findings.append({'file':path.relative_to(ROOT).as_posix(),'line':line_no,'issue':name})

git=subprocess.run(['git','log','--all','--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce'],cwd=ROOT,text=True,capture_output=True)
commits=0
if git.returncode==0:
 for line in git.stdout.splitlines():
  values=line.split('\x1f');commits+=1
  if len(values)!=5 or values[1]!='Report Maintainers' or values[3]!='Report Maintainers' or values[2]!='noreply@users.noreply.github.com' or values[4]!='noreply@users.noreply.github.com':
   findings.append({'commit':values[0][:12],'issue':'non-generic author or committer identity'})
summary={'passed':not findings,'text_files_scanned':scanned,'commits_checked':commits,'findings':findings}
print(json.dumps(summary,indent=2))
if findings:raise SystemExit(1)
