#!/usr/bin/env python3
"""Produce game-ready articulated mythic enemy atlases and revised hero faces.
Source atlas pivots, joint lengths, weapon anchors and server keys are preserved.
Requires Pillow and CairoSVG; runtime needs neither. Run from any directory.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import io,json,math,shutil
import cairosvg
ROOT=Path(__file__).resolve().parents[1]; A=ROOT/'client/src/assets'; REF=ROOT/'art3d/mythic-production'; REF.mkdir(exist_ok=True)
# Each faction has a deliberately distinct material, trim, glow and head silhouette.
DESIGNS={
 'archer':('#324f43','#c3a666','#b5ffd5','crest'), 'chakri':('#274a70','#a7c5d3','#8be7ff','disc'),
 'conch':('#24565b','#dbc9a2','#a4fff2','shell'), 'dancer':('#492a69','#c598bc','#f8a8ff','veil'),
 'drummer':('#773d28','#d9a95a','#ffcf87','horn'), 'gadadhar':('#4a414f','#c3a47d','#f9b7ff','horn'),
 'imp':('#692c2c','#c77b55','#ffb06d','imp'), 'lantern':('#28595a','#d4c39b','#bafbea','lantern'),
 'mashaal':('#64392b','#daa15c','#ff9f5d','flame'), 'mayavi':('#352453','#b09acb','#d6aaff','veil'),
 'netter':('#36573c','#b4bb71','#b6f38e','crest'), 'pehlwan':('#774b34','#d3a66b','#ffdb9e','horn'),
 'rathi':('#7c343c','#e3bb78','#ff9a9a','crest'), 'slinger':('#60562d','#c9c18a','#e9ff9b','shell')}
HERO_COLORS=['#eaa654','#6fd4d8','#e6a968','#b48bee','#7caeff','#a7dafa','#a7d575','#f4d57b']
# Hand-authored head masks on the 1536x1024 original concept roster. Polygon isolates actual hair, face and neck.
HEADS=[([(175,34),(187,18),(207,10),(233,9),(254,20),(268,36),(258,48),(254,66),(246,75),(248,88),(224,88),(210,78),(195,67),(178,55)],(231,83)),
 ([(489,34),(504,36),(506,13),(525,24),(544,45),(552,31),(578,28),(594,37),(601,52),(596,68),(590,82),(591,94),(570,99),(555,85),(536,90),(532,70),(515,64),(500,52)],(574,93)),
 ([(907,37),(920,25),(926,12),(947,9),(959,22),(984,31),(994,48),(1000,62),(990,78),(978,88),(979,99),(953,102),(936,83),(925,60)],(965,96)),
 ([(1290,39),(1303,18),(1326,14),(1346,23),(1372,25),(1392,39),(1397,57),(1390,76),(1381,88),(1388,99),(1360,104),(1348,85),(1332,73),(1309,70),(1291,53)],(1372,99)),
 ([(139,538),(145,521),(164,512),(186,514),(207,510),(221,521),(223,542),(218,559),(207,576),(208,588),(186,589),(170,575),(151,570),(138,556)],(197,582)),
 ([(536,550),(549,534),(560,520),(566,508),(586,510),(602,520),(622,520),(635,535),(633,553),(627,571),(616,581),(623,592),(595,594),(581,580),(561,576),(544,562)],(609,588)),
 ([(910,551),(922,534),(937,528),(943,517),(961,513),(982,518),(998,529),(1010,544),(1014,561),(1006,575),(998,590),(1000,600),(977,604),(964,586),(949,578),(929,579),(918,566)],(989,596)),
 ([(1285,548),(1300,534),(1308,519),(1322,509),(1342,516),(1358,520),(1371,535),(1377,551),(1370,567),(1360,578),(1365,592),(1338,595),(1327,580),(1309,572),(1291,565)],(1351,588))]

def svgpart(name,w,h,palette,style):
 base,trim,glow=palette; n=name.split('_')[0]; dark='#171520'; shapes=[]
 def path(d,fill='url(#steel)',stroke=dark,sw=2.4): return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'
 def oval(x,y,rx,ry,fill,stroke=dark,sw=2):return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
 def line(d,col=trim,sw=2):return path(d,'none',col,sw)
 def gem(x,y,r):return path(f'M{x} {y-r} L{x+r*.72} {y} {x} {y+r} {x-r*.72} {y} Z','url(#gem)',trim,1.8)
 if n=='head':
  shapes+=[path('M24 38 Q25 12 50 9 Q79 9 86 34 L80 64 67 84 43 85 28 65Z','url(#steel)')]
  if style in ('horn','imp'):
   shapes += [path('M28 40 Q8 22 9 5 Q20 23 42 26Z','url(#gold)'),path('M70 29 Q92 22 95 4 Q99 30 82 45Z','url(#gold)')]
  elif style in ('crest','flame'):
   shapes += [path('M36 29 Q37 6 55 2 L68 30 84 43 59 28Z','url(#gold)'),path('M47 28 Q55 13 60 9 L62 30Z',glow,trim,1)]
  elif style=='disc':shapes += [oval(48,27,34,22,'none',trim,4),path('M29 34 L45 9 67 13 84 39Z','url(#gold)')]
  elif style=='shell':shapes += [path('M20 36 Q7 7 32 3 Q49 3 46 25 Q70 -1 86 18 L88 45Z','url(#gold)'),line('M27 14 Q42 9 40 28 M65 18 Q77 8 84 30',base,3)]
  elif style=='lantern':shapes += [path('M30 35 L35 13 70 13 79 39Z','url(#gold)'),oval(54,26,10,12,'url(#gem)',trim,2)]
  else:shapes += [path('M14 55 Q12 4 46 4 Q80 1 91 45 L77 76 68 35 36 30 24 79Z','url(#cloth)')]
  shapes += [path('M32 43 Q54 33 79 43 L76 55 62 60 47 54 32 58Z','#131520',trim,2),path('M43 45 L57 47 50 51Z',glow,glow,1),path('M63 47 L76 44 69 51Z',glow,glow,1),path('M56 56 L73 62 62 69 48 65Z','url(#gold)'),path('M33 65 L50 76 68 72 77 59 74 79 60 91 44 87Z','url(#steel)'),gem(55,34,6)]
 elif n=='torso':
  shapes += [path('M8 17 L31 5 49 14 70 4 92 18 96 37 83 55 74 89 54 97 28 91 16 59 4 38Z','url(#cloth)'),path('M7 22 L30 11 48 26 69 11 91 22 85 47 66 61 52 53 37 61 17 48Z','url(#steel)'),path('M17 25 L31 18 48 34 67 18 83 25 76 39 65 47 51 42 36 49 24 40Z','url(#gold)'),path('M29 57 L49 63 71 54 73 74 54 86 29 78Z','url(#steel)'),line('M29 65 L49 73 70 64 M32 77 L51 84 69 76'),gem(50,43,15)]
  if style in ('horn','imp'):shapes += [path('M5 33 L1 8 19 18 25 34Z','url(#gold)'),path('M81 34 L93 16 99 6 96 34Z','url(#gold)')]
  elif style in ('veil','crest'):shapes += [path('M13 15 L24 4 35 18 24 35Z','url(#gold)'),path('M70 16 L83 3 94 20 83 35Z','url(#gold)')]
  else:shapes += [oval(15,32,11,14,'url(#gold)'),oval(85,32,11,14,'url(#gold)')]
 elif n=='pelvis':
  shapes += [path('M12 10 L88 10 89 36 77 49 83 85 57 72 50 97 36 72 15 87 22 46 9 33Z','url(#cloth)'),path('M8 15 L48 22 92 14 92 38 48 44 8 38Z','url(#gold)'),gem(50,29,14),line('M26 47 L30 70 42 82 M75 47 L70 67 58 81')]
 elif n=='upper':
  shapes += [path('M23 20 L75 20 84 49 65 93 34 96 20 56Z','url(#cloth)'),path('M10 31 Q8 5 43 3 Q78 1 94 30 L76 52 49 64 19 53Z','url(#steel)'),path('M12 30 L46 12 89 30 76 42 46 37 24 47Z','url(#gold)'),gem(49,35,12),line('M29 67 L47 76 68 62')]
 elif n=='fore':
  shapes += [path('M20 5 L72 4 83 39 71 66 84 82 68 97 33 95 19 79 24 60 11 29Z','url(#cloth)'),path('M12 13 L52 9 82 18 68 65 43 75 25 59Z','url(#steel)'),path('M16 17 L52 13 77 23 67 31 27 27Z','url(#gold)'),gem(48,45,12),line('M30 58 L43 65 65 56'),path('M29 78 L60 75 75 84 61 95 31 95Z','url(#gold)')]
 elif n=='thigh':
  shapes += [path('M20 5 L80 6 92 30 70 91 32 96 11 40Z','url(#cloth)'),path('M15 12 L48 7 82 17 74 51 48 67 22 52Z','url(#steel)'),path('M24 20 L48 15 73 25 48 46Z','url(#gold)'),line('M30 74 L49 81 67 70')]
 elif n=='shin':
  shapes += [path('M14 6 L72 6 79 25 60 68 82 77 97 92 91 99 19 99 10 84 20 53Z','url(#cloth)'),path('M12 9 L43 2 75 10 69 36 56 67 32 74 21 60Z','url(#steel)'),path('M13 12 L44 5 73 12 64 25 43 31 21 24Z','url(#gold)'),gem(43,43,12),path('M17 81 L39 72 63 80 92 86 97 94 22 96Z','url(#gold)')]
 else:return None
 # fine etched ornament and hard rim light: distinct from flat palette swaps
 if style in ('disc','lantern','shell'): shapes += [line('M46 17 L50 14 54 17',glow,1)] if n=='torso' else []
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 100 100" preserveAspectRatio="none"><defs>
 <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{trim}"/><stop offset=".19" stop-color="{base}"/><stop offset=".54" stop-color="{dark}"/><stop offset=".82" stop-color="{base}"/><stop offset="1" stop-color="{trim}"/></linearGradient>
 <linearGradient id="gold" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff1c4"/><stop offset=".28" stop-color="{trim}"/><stop offset=".62" stop-color="#493143"/><stop offset="1" stop-color="{trim}"/></linearGradient>
 <linearGradient id="cloth" x1="0" y1="0" x2="1" y2=".65"><stop stop-color="{base}"/><stop offset=".45" stop-color="#181725"/><stop offset=".72" stop-color="{base}"/><stop offset="1" stop-color="#171420"/></linearGradient>
 <radialGradient id="gem"><stop stop-color="#fff9e1"/><stop offset=".35" stop-color="{glow}"/><stop offset="1" stop-color="{base}"/></radialGradient></defs>{''.join(shapes)}</svg>'''
 return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).convert('RGBA')

def pack(parts, meta, out, width=1024):
 x=y=row=0; positions={}
 for k,im in sorted(parts.items(),key=lambda z:-z[1].height):
  if x+im.width>width:x=0;y+=row+3;row=0
  positions[k]=(x,y);x+=im.width+3;row=max(row,im.height)
 canvas=Image.new('RGBA',(width,y+row));
 for k,im in parts.items():
  x,y=positions[k];canvas.alpha_composite(im,(x,y));meta['parts'][k].update(x=x,y=y,w=im.width,h=im.height)
 canvas.save(out.with_suffix('.webp'),lossless=True,method=0);out.with_suffix('.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')

def source(folder,key):
 orig=REF/'original'/folder;orig.mkdir(parents=True,exist_ok=True)
 for suffix in ('.webp','.json'):
  dst=orig/(key+suffix)
  if not dst.exists():shutil.copy2(A/folder/(key+suffix),dst)
 return Image.open(orig/(key+'.webp')).convert('RGBA'),json.loads((orig/(key+'.json')).read_text())

def crops(im,meta):return {k:im.crop((p['x'],p['y'],p['x']+p['w'],p['y']+p['h'])) for k,p in meta['parts'].items()}

def trim_part(im,color,kind):
 # Inset engraving only: alpha and part boundaries remain unchanged.
 if min(im.size)<24:return im
 w,h=im.size; mask=im.getchannel('A'); inset=mask.filter(ImageFilter.MinFilter(5)); layer=Image.new('RGBA',im.size); d=ImageDraw.Draw(layer); c=tuple(int(color[i:i+2],16) for i in (1,3,5));
 if kind=='cape':
  for j in range(3):
   yy=int(h*(.48+j*.14)); xx=int(w*(.50-j*.08));r=max(4,int(w*.09));d.polygon([(xx,yy-r),(xx+r,yy),(xx,yy+r),(xx-r,yy)],outline=(*c,145),width=max(1,w//85));d.line([(xx-r*2,yy),(xx-r,yy),(xx,yy+r),(xx+r,yy),(xx+r*2,yy)],fill=(*c,105),width=max(1,w//100))
 else:
  x=w//2;y=int(h*.47);r=max(3,int(min(w,h)*.105));d.polygon([(x,y-r),(x+r,y),(x,y+r),(x-r,y)],outline=(*c,210),width=max(1,r//4));d.line([(x-r*2,y),(x-r,y),(x,y+r),(x+r,y),(x+r*2,y)],fill=(*c,120),width=max(1,r//5))
 from PIL import ImageChops
 layer.putalpha(ImageChops.multiply(layer.getchannel('A'),inset));return Image.alpha_composite(im,layer)

for key,(*palette,style) in DESIGNS.items():
 if __import__("os").environ.get("SKIP_ENEMIES"):continue
 k='v-'+key;im,m=source('rigs',k);parts=crops(im,m);scale=3
 for name,old in parts.copy().items():
  p=m['parts'][name];w,h=old.width*scale,old.height*scale
  new=svgpart(name,w,h,palette,style)
  if new is None:new=old.resize((w,h),Image.Resampling.LANCZOS);new=trim_part(new,palette[1],name)
  if name.endswith('_f'):alpha=new.getchannel('A');new=ImageEnhance.Brightness(new).enhance(.78);new.putalpha(alpha)
  parts[name]=new;p['px']*=scale;p['py']*=scale
 m['ss']*=scale;pack(parts,m,A/'rigs'/k)
# Original concept image is kept in reference source for repeatable head extraction.
concept=Image.open(REF/'hero-roster.png').convert('RGBA')
for i,(poly,anchor) in enumerate(HEADS):
 key=f'h{i}';im,m=source('rigs',key);parts=crops(im,m);p=m['parts']['head'];mask=Image.new('L',concept.size);ImageDraw.Draw(mask).polygon(poly,fill=255); mask=mask.filter(ImageFilter.GaussianBlur(.55));bbox=mask.getbbox(); face=concept.crop(bbox);face.putalpha(mask.crop(bbox)); factor=(p['h']*.99)/face.height;face=face.resize((round(face.width*factor),round(face.height*factor)),Image.Resampling.LANCZOS);p['px']=(anchor[0]-bbox[0])*factor;p['py']=(anchor[1]-bbox[1])*factor;parts['head']=face
 for n in ('cape','torso','pelvis','upper_n','fore_n','shin_n'):
  if n in parts:parts[n]=trim_part(parts[n],HERO_COLORS[i],n)
 pack(parts,m,A/'rigs'/key)
# Boss bodies retain their original hand/face alignment; surface art gets a restrained remaster.
BOSS={'aandhi':'#9dd7ff','chhaya':'#a584f0','darpan':'#8cffff','jodasur':'#ff805f','maniyodha':'#d9ceae','raakhasur':'#ffac74','saptashir':'#b9dc91','suryakavach':'#ffd589','vishdhar':'#d1a0ff','vriksha':'#c7e994'}
for k,col in BOSS.items():
 im,m=source('bosses3d',k);parts=crops(im,m)
 for n,old in parts.copy().items():
  a=old.getchannel('A');enh=ImageEnhance.Contrast(old.convert('RGB')).enhance(1.13);enh=ImageEnhance.Color(enh).enhance(1.08).convert('RGBA');enh.putalpha(a)
  if n in ('body','arm','mace','hood','crown','frame','head'):enh=trim_part(enh,col,n)
  parts[n]=enh
 pack(parts,m,A/'bosses3d'/k)
print('8 hero atlases, 14 enemy atlases, 10 boss surface remasters produced')
