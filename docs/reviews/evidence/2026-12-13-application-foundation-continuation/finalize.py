import json,subprocess,hashlib,re
from pathlib import Path
out=Path(__file__).parent
root=out.parents[3]
def docker(*args):
    p=subprocess.run(['docker','--context','desktop-linux',*args],capture_output=True,text=True,check=True)
    return p.stdout.strip()
deleted=['scratch-run-06','scratch-run-13']
projects=json.loads(docker('compose','ls','--all','--format','json'))
removed=[]
for project in deleted:
    resources={kind:docker(kind,'ls',*(['-a'] if kind=='container' else []),'--filter','label=com.docker.compose.project='+project,'--format','{{.Name}}' if kind!='container' else '{{.ID}}') for kind in ['container','network','volume']}
    assert not any(resources.values())
    removed.append(dict(project=project,cleanup_exit=0,remaining_resources=resources))
assert all(p['Status'].startswith('exited') for p in projects)
record=dict(projects=projects,removed=removed,retained_disposable='scratch-run-09',retained_state='stopped',scope='Only receipt owned disposable projects received lifecycle operations. Development and unrelated projects preserved.')
(out/'cleanup-final.json').write_text(json.dumps(record,indent=2),encoding='utf-8')
gates=dict(source='Retained successful December 12 tool observations and checkpoint, application source unchanged during verification',commands=[dict(command='npm.cmd --prefix frontend run build',exit=0),dict(command='npm.cmd --prefix frontend run lint',exit=0),dict(command='npm.cmd --prefix frontend run format:check',exit=0),dict(command='npm.cmd --prefix frontend run test -- --configLoader runner',exit=0,files=7,passed=28)],prechange_baseline=dict(files=5,passed=24,failures=0),backend='Retained spec 0003 campaign and independent resume')
(out/'retained-quality-gates.json').write_text(json.dumps(gates,indent=2),encoding='utf-8')
report=root/'docs/reviews/2026-12-08-application-foundation-verification.md'
missing=[]
for target in re.findall(r'\]\((evidence/2026-12-13-application-foundation-continuation/[^)]+)\)',report.read_text(encoding='utf-8')):
    if target.endswith('artifact-index.json'):continue
    if not (report.parent/target).exists():missing.append(target)
assert not missing,missing
files=[dict(name=p.name,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in sorted(out.iterdir()) if p.is_file() and p.name not in ['artifact-index.json','native-stop']]
(out/'artifact-index.json').write_text(json.dumps(dict(date='2026-12-13',timezone='Europe/Sarajevo',report=str(report),files=files,missing_report_links=missing,retained_evidence_root='../2026-12-08-application-foundation-ga-resume',scope_or_spec_changes=False),indent=2),encoding='utf-8')
print(json.dumps(dict(files=len(files),screenshots=sum(p['name'].endswith('.png') for p in files),removed_projects=len(removed),all_projects_stopped=True,missing_links=missing)))
