import json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(root/'scripts'))
from postgres import OwnedRun
receipt=Path('TEMP_ROOT/scratch-run-10/receipt.json')
owned=OwnedRun(receipt)
objects=owned.verify(record=False)
target=json.loads((receipt.parent/'target.json').read_text())
assert target['SystemIdentifier']=='cluster-12' and target['DatabaseOid']==16385
query='SELECT (SELECT count(*) FROM "__EFMigrationsHistory") AS migrations, (SELECT count(*) FROM staff_users) AS staff;'
data=dict(target=target,resources={k:o.get('Id',o.get('Name')) for k,o in objects.items()},running=objects['container']['State']['Running'])
if data['running']:data.update(query=query,result=owned.check(query))
(Path(__file__).parent/('fixture-running.json' if data['running'] else 'fixture-stopped.json')).write_text(json.dumps(data,indent=2),encoding='utf-8')
print(json.dumps(dict(project=owned.data['project'],running=data['running'],port=target['Port'],result=data.get('result'))))
