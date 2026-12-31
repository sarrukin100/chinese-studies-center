import json,pathlib,sys
root=pathlib.Path(__file__).resolve().parents[1];db={};errors=[]
names={'about': 'เกี่ยวกับศูนย์', 'team': 'บุคลากร', 'research': 'งานวิจัย', 'publications': 'ผลงานเผยแพร่', 'knowledge': 'บทความ', 'datasets': 'คลังข้อมูล', 'news': 'ข่าวและกิจกรรม', 'downloads': 'ดาวน์โหลด', 'contact': 'ติดต่อเรา'}
reverse={v:k for k,v in names.items()}
for f in (root/'ฐานข้อมูล').glob('*.json'):
 try:
  rows=json.loads(f.read_text());assert isinstance(rows,list);ids=set()
  for r in rows:
   assert isinstance(r,dict) and r.get('title'), 'missing title'
   if r.get('id'):
    assert r['id'] not in ids,'duplicate ID '+r['id'];ids.add(r['id'])
   elif reverse[f.stem] in ('team','research','knowledge','publications'):raise ValueError('missing ID')
  db[reverse[f.stem]]=ids
 except Exception as e:errors.append(f'{f.name}: {e}')
for k,field in [('knowledge','authors'),('research','researchers')]:
 try:
  for r in json.loads((root/'ฐานข้อมูล'/(names[k]+'.json')).read_text()):
   for a in r.get(field,[]):
    pid=a if isinstance(a,str) and a.startswith('PER') else a.get('person_id') if isinstance(a,dict) else None
    if pid and pid not in db.get('team',set()):errors.append(f'{k}: unknown person {pid}')
   if k=='knowledge' and r.get('publication_id') and r['publication_id'] not in db.get('publications',set()):errors.append('unknown publication '+r['publication_id'])
 except Exception as e:errors.append(str(e))
print('\n'.join(errors) if errors else 'Validation passed');sys.exit(bool(errors))
