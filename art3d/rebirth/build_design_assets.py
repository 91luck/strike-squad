"""Create runtime face masks, story portraits, painted scenery and pickup medallions from the original art boards."""
import json, pathlib, math
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps
root=pathlib.Path(__file__).resolve().parents[2]; source=root/'art3d/rebirth'; assets=root/'client/src/assets'; out=assets/'rebirth'; out.mkdir(exist_ok=True)
R=Image.Resampling.LANCZOS
board=Image.open(source/'enemy-design.png').convert('RGBA')
# Each mask is traced in the source board coordinates, with feathered antialiasing.
shapes={
'brute':[(85,127),(85,116),(96,103),(94,119),(108,126),(115,116),(124,114),(131,104),(143,115),(150,116),(166,123),(176,116),(171,100),(182,112),(184,126),(175,136),(157,139),(148,150),(142,165),(125,165),(114,150),(106,139),(94,138)],
'cultist':[(330,143),(336,124),(343,114),(350,110),(357,118),(363,140),(370,151),(357,160),(342,157)],
'serpent':[(547,126),(546,117),(551,110),(563,107),(579,106),(594,115),(598,122),(593,130),(582,130),(576,141),(585,157),(571,162),(554,151),(548,139)],
'ash':[(790,143),(796,131),(802,129),(811,135),(816,144),(814,155),(807,167),(796,162)],
'hound':[(1056,152),(1063,146),(1071,146),(1081,153),(1092,154),(1104,161),(1119,169),(1125,183),(1117,193),(1106,194),(1103,186),(1094,185),(1086,177),(1075,177),(1062,166)],
'automaton':[(1242,124),(1252,111),(1265,101),(1270,97),(1277,110),(1288,119),(1290,139),(1283,146),(1261,147),(1245,139)],
'void':[(1468,149),(1477,136),(1485,135),(1493,141),(1499,154),(1494,164),(1480,164)],
'swamp':[(83,317),(99,315),(110,311),(126,318),(146,317),(160,325),(175,334),(178,348),(170,354),(156,351),(143,352),(130,345),(119,346),(109,337),(95,337)],
'raider':[(329,314),(340,304),(353,300),(367,305),(375,313),(372,325),(362,333),(350,333),(343,326)],
'priest':[(581,311),(583,293),(590,305),(598,293),(604,305),(612,297),(611,315),(606,327),(600,335),(591,329),(585,321)],
'stone':[(787,320),(801,306),(813,309),(820,303),(831,310),(841,308),(850,325),(840,337),(821,342),(805,335)],
'shadow':[(979,327),(991,314),(1006,311),(1017,315),(1027,320),(1040,320),(1049,331),(1041,342),(1027,344),(1016,355),(998,354),(984,342)],
'drone':[(1258,320),(1270,311),(1281,321),(1297,327),(1305,339),(1304,359),(1290,373),(1274,374),(1260,364),(1252,349)],
'frost':[(1460,319),(1473,305),(1487,298),(1500,298),(1515,306),(1524,318),(1515,330),(1504,342),(1488,340),(1478,331)]}
# Source masks correspond to actual game roles; no simulation enemy type changes.
map_={'archer':'void','chakri':'drone','conch':'serpent','dancer':'cultist','drummer':'stone','gadadhar':'brute','imp':'hound','lantern':'priest','mashaal':'ash','mayavi':'shadow','netter':'swamp','pehlwan':'frost','rathi':'raider','slinger':'automaton'}
def trace(poly):
    minx,miny=min(x for x,y in poly),min(y for x,y in poly); maxx,maxy=max(x for x,y in poly)+1,max(y for x,y in poly)+1
    crop=board.crop((minx,miny,maxx,maxy)); mask=Image.new('L',crop.size); ImageDraw.Draw(mask).polygon([(x-minx,y-miny) for x,y in poly],fill=255); mask=mask.filter(ImageFilter.GaussianBlur(.45));crop.putalpha(mask);return crop

def replace_part(atlas,p,crop,anchor='bottom'):
    x,y,w,h=(int(p[a]) for a in 'xywh'); canvas=Image.new('RGBA',(w,h)); c=ImageOps.contain(crop,(w,h),R); off=(max(0,min(w-c.width,round(p.get('px',p.get('ax',w/2))-c.width*.5))),h-c.height if anchor=='bottom' else (h-c.height)//2);canvas.alpha_composite(c,off);atlas.paste(canvas,(x,y));
for k,v in map_.items():
    f=assets/'rigs'/f'v-{k}.webp'; m=json.loads(f.with_suffix('.json').read_text()); a=Image.open(f).convert('RGBA'); replace_part(a,m['parts']['head'],trace(shapes[v]));a.save(f,quality=94,method=3)
# Each new boss comms portrait appears via bossFace() in comms.ts. Body/attack geometries remain untouched.
boss_boxes={'vriksha':(910,510,1015,670),'chhaya':(1440,530,1575,690),'aandhi':(669,520,789,650),'vishdhar':(370,510,489,633),'darpan':(1182,519,1283,656),'raakhasur':(113,523,224,645),'maniyodha':(1237,101,1294,163),'suryakavach':(1481,536,1567,652),'jodasur':(90,110,180,176),'saptashir':(1411,515,1610,690)}
for k,box in boss_boxes.items():
    f=assets/'bosses3d'/f'{k}.webp'; m=json.loads(f.with_suffix('.json').read_text()); a=Image.open(f).convert('RGBA'); crop=ImageOps.fit(board.crop(box),(128,128),R); p=m['parts']['face']; replace_part(a,p,crop,anchor='center');a.save(f,quality=92,method=3)
world=Image.open(source/'world-design.png').convert('RGB'); realm=Image.open(source/'realm-design.png').convert('RGB')
# Existing campaign remains 10 stages. New painted far-scene art, matching each stage's palette and subject.
# Small source panels are intentionally used only as distant scenery, not presented as native HD textures.
scenes=[(realm,(1030,645,1237,810),'ember'),(world,(298,216,548,349),'water'),(world,(298,415,548,541),'storm'),(realm,(825,645,1024,809),'cavern'),(world,(16,218,280,350),'light'),(world,(16,611,280,738),'lava'),(world,(297,611,548,740),'sand'),(realm,(610,650,815,808),'light'),(realm,(1246,645,1448,806),'storm'),(realm,(1454,645,1645,810),'lava')]
for i,(im,box,palette) in enumerate(scenes,1):
    c=ImageOps.fit(im.crop(box),(960,540),R); c=ImageEnhance.Color(c).enhance(.84); c=ImageEnhance.Contrast(c).enhance(.9)
    if i==1: c=Image.blend(c,Image.new('RGB',c.size,(133,62,30)),.22)
    c=c.filter(ImageFilter.UnsharpMask(1,70,2)); c.save(out/f'realm-{i:02}.webp',quality=88,method=4)
    # Also replace the campaign menu artwork with the new matching realm visuals.
    c.resize((768,432),R).save(assets/'oath'/f'realm-{i:02}.webp',quality=88,method=4)
# Ten rune medallions: original art is cropped only around the icon, not the printed label.
icons={'agni':(566,218,651,299),'vayu':(667,218,752,299),'jal':(763,218,848,299),'naga':(763,362,848,443),'shyen':(858,218,941,299),'vidyut':(957,218,1042,299),'singularity':(566,363,651,444),'chakram':(667,363,752,444),'tej':(667,363,752,444),'maya':(957,363,1042,444)}
for k,box in icons.items():
    c=ImageOps.fit(world.crop(box),(128,128),R).convert('RGBA'); mask=Image.new('L',c.size);ImageDraw.Draw(mask).ellipse((4,4,124,124),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(1.5));c.putalpha(mask);c.save(out/f'power-{k}.webp',quality=91,method=3)
print('14 enemy masks, 10 story boss portraits, 10 realm paintings, 10 power medallions')
# Repair two transparent regions inherited from the base release. Their existing pivots are kept.
warrior=Image.open(source/'warrior-parts.png').convert('RGBA')
f=assets/'bosses3d/saptashir.webp'; a=Image.open(f).convert('RGBA'); p=json.loads(f.with_suffix('.json').read_text())['parts']['arm']; arm=Image.new('RGBA',(p['w'],p['h']));
upper=warrior.crop((102,314,276,525)).rotate(20,Image.Resampling.BICUBIC,expand=True); lower=warrior.crop((874,315,1031,535)).rotate(-20,Image.Resampling.BICUBIC,expand=True)
for im,pos,size in [(upper,(0,0),(50,73)),(lower,(4,62),(43,68))]:
    im=im.crop(im.getchannel('A').getbbox()).resize(size,R);arm.alpha_composite(im,pos)
a.paste(arm,(p['x'],p['y']));a.save(f,quality=94,method=3)
# A painted canopy: branches and many foliage clumps, coloured to the living ember tree. No opaque rectangle.
import random
r=random.Random(431); f=assets/'bosses3d/vriksha.webp'; a=Image.open(f).convert('RGBA');p=json.loads(f.with_suffix('.json').read_text())['parts']['crown']; W,H=p['w'],p['h']; canopy=Image.new('RGBA',(W,H));d=ImageDraw.Draw(canopy)
clusters=[(135,275,86),(225,228,104),(355,155,105),(465,135,117),(575,175,123),(710,218,90),(795,290,61),(390,276,95),(530,269,90)]
for cx,cy,rad in clusters:
    d.line([(564,440),(int((cx+564)*.5),int((cy+440)*.5)),(cx,cy)],fill=(69,33,19,255),width=12)
for cx,cy,rad in clusters:
    for n in range(220):
        ang=r.random()*math.tau; rr=math.sqrt(r.random())*rad; x=cx+math.cos(ang)*rr; y=cy+math.sin(ang)*rr*.68; leaf=r.uniform(6,19)
        top=1-(y-cy+rad*.68)/(rad*1.36); g=int(max(18,min(152,36+top*75+r.randrange(0,32)))); red=int(max(38,min(236,g+40+r.randrange(-20,40)))); col=(red,g,max(12,g//3),255); d.ellipse((x-leaf,y-leaf*.7,x+leaf,y+leaf*.7),fill=col)
    for n in range(28):
        x=cx+r.uniform(-rad*.8,rad*.8); y=cy+r.uniform(-rad*.48,rad*.48);d.line((x,y,x+r.uniform(4,13),y-r.uniform(2,8)),fill=(245,157,55,180),width=2)
canopy=canopy.filter(ImageFilter.GaussianBlur(.35));a.paste(canopy,(p['x'],p['y']));a.save(f,quality=94,method=3)
print('Repaired inherited blank Saptashir arm and Vriksha crown')
