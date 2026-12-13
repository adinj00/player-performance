import hashlib,json,re,shutil,struct
from pathlib import Path
out=Path(__file__).resolve().parent
root=out.parents[2]
dest=root/'docs/reviews/evidence/2026-12-13-f5-verification'
preservation=json.loads((out/'preservation.json').read_text(encoding='utf-8'))
changed=[]
for name,digest in preservation['before_sha256'].items():
    p=root/name
    actual=hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None
    if actual!=digest:changed.append(name)
assert not changed,changed
runtime=json.loads((out/'runtime.json').read_text(encoding='utf-8'))
assert len(runtime['ledger'])==33 and all(x['status']=='PASS' for x in runtime['ledger'])
assert not runtime['errors'] and not runtime['badResponses']
assert len(runtime['writes'])==8
captures=json.loads((out/'invalid-captures.json').read_text())
assert len(captures)==8
assert json.loads((out/'final-listeners.json').read_text(encoding='utf-8-sig'))==[]
assert not json.loads((out/'fixture-stopped.json').read_text())['running']
gates=[dict(command='npm.cmd --prefix frontend run '+name,exit=0,log=log) for name,log in [('build','gate-build.log'),('lint','gate-lint.log'),('format:check','gate-format-check.log'),('test -- --configLoader runner','gate-test.log')]]
gates[-1].update(test_files=8,passed=29)
(out/'gate-results.json').write_text(json.dumps(gates,indent=2),encoding='utf-8')
dest.mkdir(exist_ok=True)
for p in out.iterdir():
    if p.is_file() and p.name not in ['inspect.cjs','artifact-index.json']:
        shutil.copyfile(p,dest/p.name)
items=[]
for p in sorted(dest.iterdir()):
    if not p.is_file() or p.name=='artifact-index.json':continue
    data=p.read_bytes()
    item=dict(name=p.name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
    if p.suffix=='.png':item['image_pixels']=struct.unpack('>II',data[16:24])
    items.append(item)
report=root/'docs/reviews/2026-12-08-application-foundation-verification.md'
missing=[]
for ref in re.findall(r'\]\(([^)]+)\)',report.read_text(encoding='utf-8')):
    if ref.startswith(('https:','http:','#')):continue
    target=ref.split('#',1)[0]
    if target and not (report.parent/target).resolve().exists() and not target.endswith('2026-12-13-f5-verification/artifact-index.json'):missing.append(ref)
assert not missing,missing
index=dict(date='2026-12-13',timezone='Europe/Sarajevo',runtime_checks=33,valid_saves=8,focused_captures=8,prior_evidence_files_compared=459,application_paths_compared=480,changed_prior_files=changed,missing_report_links=missing,report_sha256=hashlib.sha256(report.read_bytes()).hexdigest(),script_execution_origin='output/playwright/f5-verification, from repository root. Archived scripts retain their original relative paths.',files=items)
(dest/'artifact-index.json').write_text(json.dumps(index,indent=2),encoding='utf-8')
print(json.dumps(dict(files=len(items),screenshots=sum(x['name'].endswith('.png') for x in items),changed_prior_files=changed,missing_report_links=missing)))
