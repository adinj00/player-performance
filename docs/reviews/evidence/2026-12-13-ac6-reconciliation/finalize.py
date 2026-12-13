import hashlib,json,re,struct,subprocess,sys
from pathlib import Path
out=Path(__file__).parent
root=out.parents[3]
sys.path.insert(0,str(root/'scripts'))
from postgres import OwnedRun
receipt=Path('TEMP_ROOT/scratch-run-10/receipt.json')
owned=OwnedRun(receipt)
objects=owned.verify(record=False)
assert not objects['container']['State']['Running']
target=json.loads((receipt.parent/'target.json').read_text())
assert target['SystemIdentifier']=='cluster-12' and target['DatabaseOid']==16385
projects=json.loads(owned.docker('compose','ls','--all','--format','json'))
assert all(not p['Name'].startswith('player-performance-pgtest-') or p['Name']==owned.data['project'] for p in projects)
ports=json.loads((out/'final-listeners.json').read_text(encoding='utf-8-sig'))
assert ports==[]
preservation=json.loads((out/'source-preservation.json').read_text())
assert preservation['changed']==[] and preservation['errors']==[]
current=[]
for name,expected in preservation['before_sha256'].items():
 p=root/name
 actual=hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None
 if actual!=expected:current.append(name)
assert not current,current
final=dict(date='2026-12-13',timezone='Europe/Sarajevo',retained_target=target,retained_fixture_stopped=True,projects=projects,verification_listeners=ports,application_files_compared=preservation['files'],application_source_changes=current,historical_reconstructions=0,domain_record_saves=0,scope_boxes_ticked=False,spec_status_changed=False,commit_push_hosted_ci=False)
(out/'final-state.json').write_text(json.dumps(final,indent=2),encoding='utf-8')
review=dict(model='gpt-6.2-astra',kind='Independent read only policy cross check requested by the engineer',findings=['Explicitly preserve F5 field association failures under AC-5 and AC-10 when evaluating AC-6 visual states.','Use actual claimed viewport evidence, not native zoom dimensions as a 390 by 844 substitute.'],resolution='Both clarified in the spec and report; 16 missing current viewport captures recorded.',followup='No unresolved issues from the two prior findings.',runtime_verdict=False)
(out/'independent-policy-crosscheck.json').write_text(json.dumps(review,indent=2),encoding='utf-8')
docs=[root/'docs/specs/0004-application-design-system-refinement.md',root/'docs/reviews/2026-12-08-application-foundation-verification.md',root/'docs/reviews/2026-12-08-application-foundation-resolution.md']
missing=[]
for doc in docs:
 for ref in re.findall(r'\]\(([^)]+)\)',doc.read_text(encoding='utf-8')):
  if ref.startswith(('https:','http:','#')):continue
  path=ref.split('#',1)[0]
  if path and not (doc.parent/path).resolve().exists() and not path.endswith('/2026-12-13-ac6-reconciliation/artifact-index.json'):
   missing.append(dict(file=str(doc.relative_to(root)),target=ref))
assert not missing,missing
items=[]
for p in sorted(out.iterdir()):
 if not p.is_file() or p.name=='artifact-index.json':continue
 data=p.read_bytes();item=dict(name=p.name,bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
 if p.suffix=='.png':item['image_pixels']=struct.unpack('>II',data[16:24])
 items.append(item)
(out/'artifact-index.json').write_text(json.dumps(dict(date='2026-12-13',files=items,documents=[dict(path=str(p.relative_to(root)),sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in docs],missing_links=missing),indent=2),encoding='utf-8')
print(json.dumps(dict(files=len(items),screenshots=sum(x['name'].endswith('.png') for x in items),missing_links=missing,application_source_changes=current,retained_fixture_stopped=True,port=target['Port'])))
