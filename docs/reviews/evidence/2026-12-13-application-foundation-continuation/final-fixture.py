import sys,json
from pathlib import Path
root=Path(__file__).resolve().parents[4]
sys.path.insert(0,str(root/'scripts'))
from postgres import OwnedRun
out=Path(__file__).parent
receipt=Path('TEMP_ROOT/scratch-run-10/receipt.json')
owned=OwnedRun(receipt)
objects=owned.verify(record=False)
data=dict(target=json.loads((receipt.parent/'target.json').read_text()),resources={k:o.get('Id',o.get('Name')) for k,o in objects.items()},
 query='SELECT (SELECT count(*) FROM "__EFMigrationsHistory") AS migrations, (SELECT count(*) FROM staff_users) AS staff;',
 result=owned.check('SELECT (SELECT count(*) FROM "__EFMigrationsHistory") AS migrations, (SELECT count(*) FROM staff_users) AS staff;'))
(out/'final-fixture.json').write_text(json.dumps(data,indent=2),encoding='utf-8')
print(json.dumps(dict(project=owned.data['project'],result=data['result'])))
