#!/usr/bin/env python3
"""Validate art-only compatibility and image bounds without npm or a browser."""
from pathlib import Path
from PIL import Image
import json,math
r=Path(__file__).resolve().parents[1];orig=r/'art3d/mythic-production/original';a=r/'client/src/assets';total=parts=empty=0
for f in sorted(orig.glob('*/*.json')):
 old=json.loads(f.read_text());current=a/f.parent.name/f.name;m=json.loads(current.read_text());im=Image.open(current.with_suffix('.webp')).convert('RGBA');im.load()
 assert set(old['parts'])==set(m['parts']),f
 assert old.get('joints')==m.get('joints'),f
 assert old.get('recoil')==m.get('recoil'),f
 for n,p in m['parts'].items():
  o=old['parts'][n];x,y,w,h=[p[k] for k in ('x','y','w','h')];assert x>=0 and y>=0 and w>0 and h>0 and x+w<=im.width and y+h<=im.height,(f,n)
  visible=bool(im.crop((x,y,x+w,y+h)).getchannel('A').getbbox())
  if not visible:
   oldim=Image.open(f.with_suffix('.webp')).convert('RGBA'); ox,oy,ow,oh=[o[k] for k in ('x','y','w','h')]
   assert not oldim.crop((ox,oy,ox+ow,oy+oh)).getchannel('A').getbbox(),(f,n,'new empty part')
   empty+=1
  if f.parent.name=='rigs':
   assert p['joint']==o['joint'],(f,n)
   if n!='head' or f.stem.startswith('v-'):
    for k in ('px','py'):assert math.isclose(p[k]/m['ss'],o[k]/old['ss'],abs_tol=1e-6),(f,n,k)
  else:
   for k in ('ax','ay','len'):assert p.get(k)==o.get(k),(f,n,k)
  parts+=1
 total+=1
assert total==32,total
print(f'{total}/32 atlas compatibility checks passed; {parts} parts in bounds ({empty} pre-existing transparent placeholders preserved); joint, weapon and boss anchors preserved (hero neck art re-anchored).')
