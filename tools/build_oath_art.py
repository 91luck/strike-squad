"""Reproducible realm key art from the project's own rendered environment and original elemental symbols.
Requires Pillow. Does not modify original atlases or animation metadata."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
import json, math, random
ROOT=Path(__file__).resolve().parents[1]
A=ROOT/'client/src/assets'; O=A/'oath'; O.mkdir(exist_ok=True)
REALMS=[('vana','vriksha','#ef9c44','#352437'),('sagar','chhaya','#70d9dd','#142849'),('shikhar','aandhi','#d2e8ed','#263e5f'),('naglok','vishdhar','#a5d66e','#152e31'),('maya','darpan','#ed8ddd','#3a214e'),('bhasm','raakhasur','#ff7149','#372030'),('ranbhoomi','maniyodha','#e6b56b','#3e2c35'),('chakra','suryakavach','#ffd77a','#4c3441'),('dwand','jodasur','#eea1b0','#39233c'),('mahayuddh','saptashir','#ffc16a','#2f233a')]
W,H=768,432
meta=json.loads((A/'backdrops/backdrops.json').read_text())
def rgb(c): return tuple(bytes.fromhex(c.lstrip('#')))
def mix(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def seal(d,cx,cy,r,col):
 for k in (.75,.89,1):
  a=r*k; d.ellipse((cx-a,cy-a,cx+a,cy+a),outline=col,width=1)
 for n in range(12):
  t=n*math.tau/12; pts=[(cx+math.cos(t+q)*r*k,cy+math.sin(t+q)*r*k) for k,q in [(.76,0),(.89,-.065),(1.05,0),(.89,.065)]];d.polygon(pts,outline=col)
for i,(zone,boss,accent,night) in enumerate(REALMS,1):
 c=rgb(accent); b=rgb(night); rng=random.Random(76+i)
 im=Image.new('RGBA',(W,H)); pix=im.load(); sx,sy=W*.68,H*.30
 for y in range(H):
  for x in range(W):
   r=math.hypot((x-sx)/1.25,y-sy); light=max(0,1-r/(H*.83))**1.7
   tone=mix(mix(b,(8,12,22),y/H*.66),c,light*.66)
   pix[x,y]=(*tone,255)
 d=ImageDraw.Draw(im,'RGBA');d.ellipse((sx-61,sy-61,sx+61,sy+61),fill=(*mix(c,(255,246,216),.55),190)); seal(d,sx,sy,79,(*c,135))
 for l in ['far','far2','mid']:
  k=f'{zone}-{l}'; layer=Image.open(A/'backdrops'/f'{k}.webp').convert('RGBA'); top=meta[k]['top']; new_h=round((576-top)*H/576);layer=layer.resize((W,new_h),Image.Resampling.LANCZOS)
  im.alpha_composite(layer,(0,round(top*H/576)))
 # The stage seal is symbolic, not a misleading crop of a multi-part boss model.
 cx,cy=int(W*.71),int(H*.45); r=99
 fog=Image.new('RGBA',(W,H)); fd=ImageDraw.Draw(fog); fd.ellipse((cx-r*1.5,cy-r*1.5,cx+r*1.5,cy+r*1.5),fill=(*c,125)); im.alpha_composite(fog.filter(ImageFilter.GaussianBlur(40)))
 # An original elemental insignia: each shape is drawn from independent geometry.
 glyph=Image.new('RGBA',(W,H));g=ImageDraw.Draw(glyph,'RGBA'); gold=mix(c,(255,244,210),.65)
 g.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(*b,208),outline=(*gold,215),width=2)
 seal(g,cx,cy,r-5,(*gold,205));g.ellipse((cx-65,cy-65,cx+65,cy+65),outline=(*c,135),width=1)
 def line(points,width=5):g.line([(cx+x,cy+y) for x,y in points],fill=(*gold,255),width=width,joint='curve')
 def poly(points):g.polygon([(cx+x,cy+y) for x,y in points],fill=(*c,220),outline=(*gold,255),width=3)
 if i==1: poly([(0,-55),(15,-22),(36,-38),(44,-3),(36,28),(12,49),(-18,46),(-42,22),(-42,-3),(-26,-26),(-16,-8)]);poly([(0,-2),(19,23),(8,36),(-10,36),(-18,23)])
 elif i==2:
  for dy in [-26,0,26]:line([(-46,dy),(-28,dy-12),(-9,dy-12),(9,dy),(28,dy+12),(46,dy+12)],6)
 elif i==3:
  for dy in [-30,0,30]:line([(-48,dy),(20,dy),(40,dy-10),(33,dy-21),(18,dy-18)],5)
 elif i==4:
  line([(-30,44),(-10,29),(25,30),(39,8),(25,-8),(-25,-8),(-39,-23),(-25,-43),(7,-43),(18,-30)],9);poly([(8,-32),(26,-49),(43,-29),(25,-12)])
 elif i==5: poly([(0,-52),(46,0),(0,52),(-46,0)]);line([(-46,0),(46,0)]);line([(0,-52),(0,52)])
 elif i==6:poly([(9,-57),(-34,3),(-5,3),(-22,56),(35,-10),(5,-10)])
 elif i==7:line([(-48,-32),(0,14),(48,-32)],8);line([(-39,12),(0,49),(39,12)],6)
 elif i==8:
  g.ellipse((cx-47,cy-47,cx+47,cy+47),outline=(*gold,255),width=7)
  for t in range(8):
   a=t*math.tau/8;line([(math.cos(a)*18,math.sin(a)*18),(math.cos(a)*49,math.sin(a)*49)],4)
  g.ellipse((cx-13,cy-13,cx+13,cy+13),fill=(*gold,255))
 elif i==9:
  poly([(0,-50),(12,-14),(46,0),(12,14),(0,50),(-12,14),(-46,0),(-12,-14)])
  g.ellipse((cx-18,cy-18,cx+18,cy+18),outline=(255,247,224,255),width=3)
 else:
  for t in range(7):
   a=t*math.tau/7;line([(math.cos(a)*14,math.sin(a)*14),(math.cos(a)*48,math.sin(a)*48)],6)
  g.ellipse((cx-20,cy-20,cx+20,cy+20),fill=(*gold,255))
 im.alpha_composite(glyph.filter(ImageFilter.GaussianBlur(6)));im.alpha_composite(glyph)
 # Film-style edge fade and embers with consistent, bounded contrast.
 veil=Image.new('RGBA',(W,H));vd=ImageDraw.Draw(veil)
 for y in range(H):
  a=round(180*max(0,(y/H-.60)/.4)**1.2);vd.line((0,y,W,y),fill=(9,9,17,a))
 for x in range(W):
  a=round(140*max(0,1-x/(W*.48))**1.5);vd.line((x,0,x,H),fill=(8,10,18,a))
 im.alpha_composite(veil);dd=ImageDraw.Draw(im,'RGBA')
 for _ in range(65):
  x=rng.randrange(W);y=rng.randrange(H);r=rng.choice([1,1,1,2]);dd.ellipse((x,y,x+r,y+r),fill=(*c,rng.randrange(35,160)))
 for x,y,dx,dy in [(12,12,1,1),(W-12,12,-1,1),(12,H-12,1,-1),(W-12,H-12,-1,-1)]:
  dd.line([(x,y+dy*32),(x,y),(x+dx*32,y)],fill=(*c,150),width=2)
 im.convert('RGB').save(O/f'realm-{i:02}.webp',quality=84,method=6)
# New game emblem, original eight-point geometric dawn / blade device, not a copied religious symbol.
for name,size,maskable in [('icon-192.png',192,False),('icon-512.png',512,False),('icon-maskable-512.png',512,True)]:
 z=1024;im=Image.new('RGB',(z,z),'#17131b');d=ImageDraw.Draw(im);cx=cy=z/2;r=z*(.30 if maskable else .38)
 for a in range(int(r*1.25),0,-1):
  t=a/(r*1.25);d.ellipse((cx-a,cy-a,cx+a,cy+a),fill=mix((74,43,36),(23,19,27),t))
 seal(d,cx,cy,r,(201,147,76));d.polygon([(cx,cy-r*.72),(cx+r*.18,cy-r*.16),(cx+r*.62,cy),(cx+r*.18,cy+r*.16),(cx,cy+r*.72),(cx-r*.18,cy+r*.16),(cx-r*.62,cy),(cx-r*.18,cy-r*.16)],fill='#e7b96a',outline='#fff2cb',width=5);d.polygon([(cx,cy-r*.45),(cx+r*.095,cy),(cx,cy+r*.45),(cx-r*.095,cy)],fill='#582f32');im.resize((size,size),Image.Resampling.LANCZOS).save(ROOT/'client/public'/name)
print('Generated',len(REALMS),'realm artworks and three icons')
