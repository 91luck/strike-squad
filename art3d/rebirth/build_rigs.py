"""Painted modular art adapter. Preserves all simulation joints and sprite anchor rectangles.
Use on the Mythic Art Edition base; Pillow and numpy required for authoring only."""
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import numpy as np, json, pathlib, math
root=pathlib.Path(__file__).resolve().parents[2]
rigs=root/'client/src/assets/rigs'
source=Image.open(pathlib.Path(__file__).with_name('warrior-parts.png')).convert('RGBA')
R=Image.Resampling.LANCZOS
boxes={'head':(19,5,330,313),'torso':(440,3,706,303),'pelvis':(750,8,1063,311),'cape':(1102,0,1516,304),'upper_n':(102,314,276,525),'upper_f':(471,314,643,526),'fore_n':(874,315,1031,535),'fore_f':(1248,315,1379,535),'thigh_n':(96,535,275,787),'thigh_f':(465,535,637,787),'shin_n':(863,545,999,779),'shin_f':(1234,544,1406,778),'sword':(8,829,475,1007),'bow':(486,815,892,988),'shield':(948,783,1175,1017),'knife':(1220,851,1528,960)}
parts={k:source.crop(v) for k,v in boxes.items()}
# Compensate for the angle of the painted source limbs, as the engine binds vertical limb art to bones.
for k,angle in {'upper_n':20,'upper_f':-21,'fore_n':-20,'fore_f':-13,'thigh_n':17,'thigh_f':-17,'cape':42}.items():
    parts[k]=parts[k].rotate(angle,Image.Resampling.BICUBIC,expand=True)
for k,im in parts.items():
    a=im.getchannel('A'); bbox=a.point(lambda x: 255 if x>25 else 0).getbbox(); parts[k]=im.crop(bbox)

def tint(im, hue, enemy=False, metal=0):
    a=np.asarray(im).copy(); rgb=Image.fromarray(a[:,:,:3]); hsv=np.asarray(rgb.convert('HSV')).copy(); h,s,v=hsv.transpose(2,0,1); h0=h.copy().astype(float)
    # Change fabric crimson only, preserving highlights, gold, skin, and texture.
    red=((h0<15)|(h0>237))&(s>98)
    h[red]=hue; s[red]=np.clip(s[red].astype(float)*(.82 if enemy else .95),0,255).astype(np.uint8)
    if enemy:
        # Cursed armours have colder dark bronze/steel plates, not the heroes' polished gold.
        gold=(h0>=15)&(h0<47)&(s>60); h[gold]=metal; s[gold]=np.clip(s[gold].astype(float)*.46,0,255).astype(np.uint8); v[gold]=np.clip(v[gold].astype(float)*.81,0,255).astype(np.uint8)
        v[red]=np.clip(v[red].astype(float)*.65,0,255).astype(np.uint8)
        pale=(s<80)&(v>90); v[pale]=np.clip(v[pale].astype(float)*.79,0,255).astype(np.uint8)
    result=Image.fromarray(hsv,'HSV').convert('RGB').convert('RGBA'); result.putalpha(im.getchannel('A')); return result

def fit(im,w,h,kind,px,py,variant):
    # Keep original rig anchor and dimensions. Use controlled, proportional fitting for head, weapon; limbs
    # deliberately fit their authored bone lengths. All transparent margins are kept inside the source rectangle.
    if kind in ('head','sword','shield','bow','knife'):
        ratio=min(w/im.width,h/im.height); nw=max(1,round(im.width*ratio)); nh=max(1,round(im.height*ratio)); canvas=Image.new('RGBA',(w,h));
        xx=max(0,min(w-nw,round(px-nw*.50))) if kind=='head' else (w-nw)//2
        yy=h-nh if kind=='head' else (h-nh)//2
        canvas.alpha_composite(im.resize((nw,nh),R),(xx,yy));return canvas
    # preserve body proportions with controlled padding; small differences in silhouettes are per-hero
    width=max(1,round(w*variant)); width=min(w,width)
    res=Image.new('RGBA',(w,h)); res.alpha_composite(im.resize((width,h),R),(round((w-width)/2),0));return res

heroes=[0,128,76,198,18,144,92,35]
foes={'archer':(193,165),'chakri':(142,155),'conch':(118,103),'dancer':(198,190),'drummer':(4,12),'gadadhar':(8,15),'imp':(239,236),'lantern':(103,115),'mashaal':(16,15),'mayavi':(190,195),'netter':(77,95),'pehlwan':(20,18),'rathi':(0,5),'slinger':(43,45)}
# Keep separate heads for established seven heroes and enemy face silhouettes; use new head for the lead.
# New painted cloth and armour replace the old torso and limbs for all 22 articulated actors.
report=[]
for path in sorted(rigs.glob('*.json')):
    key=path.stem; m=json.loads(path.read_text()); old=Image.open(path.with_suffix('.webp')).convert('RGBA'); new=Image.new('RGBA',old.size)
    hero=key.startswith('h'); idx=int(key[1:]) if hero else 0
    hue,metal=(heroes[idx],0) if hero else foes[key[2:]]
    body_width=([1,.85,1,.83,.94,.9,.82,1][idx] if hero else (1 if key in ['v-pehlwan','v-gadadhar','v-drummmer'] else .95))
    replaced=[]
    for kind,p in m['parts'].items():
        x,y,w,h=[int(p[a]) for a in 'xywh']; orig=old.crop((x,y,x+w,y+h)); image=orig
        name=kind if kind in parts and kind not in ('head','knife') else None
        if kind=='head' and key=='h0':name='head'
        if kind=='gun' and key=='h0':name='sword'
        if kind=='knife' and hero:name='knife'
        if name:
            raw=tint(parts[name],hue,not hero,metal)
            # Guards use heavy layered thigh and shoulder protection; agile characters use narrower pieces.
            width=body_width if kind in ['torso','upper_n','upper_f','pelvis','thigh_n','thigh_f'] else 1
            image=fit(raw,w,h,name,p['px'],p['py'],width)
            replaced.append(kind)
        new.alpha_composite(image,(x,y))
    new.save(path.with_suffix('.webp'),quality=94,method=3)
    report.append({'rig':key,'replaced':replaced,'retained':sorted(set(m['parts'])-set(replaced))})
(root/'art3d/rebirth/rig-replacement.json').write_text(json.dumps(report,indent=2)+'\n')
print('Rigs:',len(report),'new parts:',sum(len(r['replaced']) for r in report))
