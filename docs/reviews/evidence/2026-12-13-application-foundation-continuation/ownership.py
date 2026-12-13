import sys, json, tempfile, hashlib, re
from pathlib import Path
root=Path('REPO_ROOT')
sys.path.insert(0,str(root/'scripts'))
from postgres import OwnedRun
out=Path(__file__).parent
rows=[]
for receipt in sorted(Path(tempfile.gettempdir()).glob('player-performance-pgtest-*/receipt.json')):
    owned=OwnedRun(receipt)
    objects=owned.verify(record=False)
    rows.append(dict(project=owned.data['project'],receipt=str(receipt),verified=True,
        resources={kind:obj.get('Id',obj.get('Name')) for kind,obj in objects.items()},
        running=objects.get('container',{}).get('State',{}).get('Running'),
        volumeCreated=objects.get('volume',{}).get('CreatedAt'),
        target=json.loads((receipt.parent/'target.json').read_text()) if (receipt.parent/'target.json').exists() else None))
(out/'docker-ownership.json').write_text(json.dumps(rows,indent=2))
base=json.loads((root/'docs/reviews/evidence/2026-11-30-application-foundation-debug/preservation.json').read_text())
same=[]; whitespace=[]; changed=[]
for name,h in base.items():
    data=(root/name).read_bytes()
    if hashlib.sha256(data).hexdigest()==h: same.append(name)
    elif hashlib.sha256(re.sub(rb'(namespace [^\r\n]+;\r?\n)\r?\n',rb'\1',data,count=1)).hexdigest()==h: whitespace.append(name)
    else: changed.append(name)
(out/'retention-validation.json').write_text(json.dumps(dict(compared=len(base),identical=len(same),namespace_blank_only=whitespace,other_changes=changed),indent=2))
print(json.dumps(dict(owned_projects=[r['project'] for r in rows],compared=len(base),identical=len(same),whitespace=len(whitespace),other_changes=changed)))
