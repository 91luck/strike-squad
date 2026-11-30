"""Boss rigs: cut a Gemini parts sheet (art3d/ai/rig/<boss>-parts.*) into pieces, find their joints, add them to the
boss atlas as rig_* parts with a `rig` block (client/src/game/boss3d.ts draws it). Run from the repo root:
  python3 art3d/rig_build.py [boss ...]
Labels per sheet: python3 art3d/rig_label.py <boss> <sheet> (writes lab-<boss>.png with numbered boxes)."""
import json, numpy as np
from PIL import Image
from scipy import ndimage
from rig_label import key
U='art3d/ai/rig/'
B='client/src/assets/bosses3d/'
# roles: label numbers in each Gemini sheet. legB may reuse legF. hip: share of torso height (from top) where the legs join;
# sh: share where the shoulders are; sw: shoulder half-spread as share of torso width.
CFG={
 'saptashir':dict(src='saptashir-parts.jpg',pivots={'armF':(693,57)},head=3,torso=2,armF=1,armB=4,legF=6,legB=7,cloak=5,hip=0.42,sh=0.12,sw=0.28),
 'jodasur':dict(src='jodasur-parts.png',head=1,torso=5,armF=3,armB=4,legF=10,legB=10,shield=11,tail=12,hip=0.92,sh=0.2,sw=0.3,tailEnd='L'),
 'suryakavach':dict(src='suryakavach-parts.png',head=1,torso=6,armF=2,armB=3,legF=8,legB=9,shield=10,hip=0.95,sh=0.15,sw=0.3),
 'maniyodha':dict(src='maniyodha-parts.png',dark=60,head=2,torso=6,armF=5,armB=5,legF=10,legB=10,sword=12,hip=0.95,sh=0.15,sw=0.32),
 'raakhasur':dict(erase=[(778,175,846,255)],src='raakhasur-parts.png',head=1,torso=2,armF=3,armB=4,legF=7,legB=7,hip=0.82,sh=0.1,sw=0.3),
 'vishdhar':dict(src='vishdhar-parts.png',head=1,torso=5,armF=4,armB=2,legF=6,legB=7,hip=0.55,sh=0.07,sw=0.3,legsBehind=True),
 'aandhi':dict(src='aandhi-parts.png',torso=2,headInTorso=True,armF=4,armB=3,legF=7,legB=7,cloak=6,hip=0.8,sh=0.2,sw=0.32),
 'darpan':dict(src='darpan-parts.png',part='frame',head=1,torso=4,armF=3,armB=5,legF=10,legB=9,hip=0.9,sh=0.12,sw=0.33),
 'chhaya':dict(neck=(450,100),src='chhaya-parts.png',head=1,torso=2,armF=3,armB=6,legF=11,legB=11,hip=0.72,sh=0.15,sw=0.25),
 'vriksha':dict(src='vriksha-parts.png',head=1,torso=4,armF=3,armB=2,legF=5,legB=6,tail=8,hip=0.88,sh=0.12,sw=0.33,tailEnd='R'),
}
def piece(im,alpha,lab,l):
    sl=ndimage.find_objects(lab)[l-1]
    y0,y1,x0,x1=max(0,sl[0].start-3),sl[0].stop+3,max(0,sl[1].start-3),sl[1].stop+3
    m=ndimage.binary_dilation(lab[y0:y1,x0:x1]==l,iterations=2)
    a=alpha[y0:y1,x0:x1]*m
    rgb=im[y0:y1,x0:x1].copy(); R,G,Bc=rgb[...,0],rgb[...,1],rgb[...,2]; rgb[...,1]=np.minimum(G,np.maximum(R,Bc)+8)
    return np.dstack([rgb,a*255]).astype(np.uint8)
def top_centroid(a,frac=0.1):
    m=a[...,3]>128; ys=np.where(m.any(1))[0]; t=ys.min(); h=ys.max()-t
    band=m[t:t+max(3,int(h*frac))]; yy,xx=np.nonzero(band); return float(xx.mean()), float(t+yy.mean())
def bottom_centroid(a,frac=0.1):
    m=a[...,3]>128; ys=np.where(m.any(1))[0]; b=ys.max(); h=b-ys.min()
    band=m[b-max(3,int(h*frac)):b+1]; yy,xx=np.nonzero(band); return float(xx.mean()), float(b-max(3,int(h*frac))+yy.mean())
def end_centroid(a,side,frac=0.06):
    m=a[...,3]>128; xs=np.where(m.any(0))[0]; w=xs.max()-xs.min(); k=max(3,int(w*frac))
    sl=slice(xs.min(),xs.min()+k) if side=='L' else slice(xs.max()-k,xs.max()+1)
    yy,xx=np.nonzero(m[:,sl]); return float(xx.mean()+sl.start), float(yy.mean())
def build(boss,c):
    im,alpha,lab,n=key(U+c['src'])
    # bits of a piece that should not be there (a second forearm on a one-arm piece, say)
    for (ex0,ey0,ex1,ey1) in c.get('erase',[]): alpha[ey0:ey1,ex0:ex1]=0
    P={r:piece(im,alpha,lab,c[r]) for r in ['head','torso','armF','armB','legF','legB','cloak','shield','tail','sword'] if r in c}
    piv={}
    for r,a in P.items():
        if r=='head': piv[r]=bottom_centroid(a,0.12)
        elif r in('armF','armB','legF','legB'): piv[r]=top_centroid(a,0.1)
        elif r=='cloak': piv[r]=top_centroid(a,0.06)
        elif r=='tail': piv[r]=end_centroid(a,c.get('tailEnd','L'))
        elif r=='sword': piv[r]=end_centroid(a,'L',0.12)
        elif r=='shield': h,w=a.shape[:2]; piv[r]=(w/2,h/2)
    for r,(px,py) in c.get('pivots',{}).items():
        sl=ndimage.find_objects(lab)[c[r]-1]; piv[r]=(px-max(0,sl[1].start-3), py-max(0,sl[0].start-3))
    T=P['torso']; m=T[...,3]>128; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]
    tt,tb,tl,tr=ys.min(),ys.max(),xs.min(),xs.max(); th=tb-tt; tw=tr-tl; cx=(tl+tr)/2
    hip=(cx, tt+th*c['hip']); piv['torso']=hip
    neck=top_centroid(T,0.06)
    if 'neck' in c:
        sl=ndimage.find_objects(lab)[c['torso']-1]; neck=(c['neck'][0]-max(0,sl[1].start-3), c['neck'][1]-max(0,sl[0].start-3))
    J={}
    if 'head' in P: J['head']=(neck[0],neck[1]+th*0.02)
    J['armF']=(cx+tw*c['sw'], tt+th*c['sh']); J['armB']=(cx-tw*c['sw'], tt+th*c['sh'])
    # a torso drawn with an empty black arm socket: the back arm goes there, in front of the torso, to cover it
    dark=m&(T[...,:3].max(2)<c.get('dark',35)); socket=False
    if dark.sum()>m.sum()*0.01:
        lab2,n2=ndimage.label(dark); sz=ndimage.sum(dark,lab2,range(1,n2+1)); k=int(np.argmax(sz))+1
        yy,xx=np.nonzero(lab2==k); J['armB']=(float(xx.mean()),float(yy.min()+(yy.max()-yy.min())*0.15)); socket=True
        # paint the hole in the armour's own darkest tone, so nothing black shows round the arm
        ring=ndimage.binary_dilation(lab2==k,iterations=6)&m&~dark
        T[lab2==k,:3]=np.median(T[ring][:,:3],axis=0).astype(np.uint8)*0.8
    legLenF=P['legF'].shape[0]-piv['legF'][1]; legLenB=P['legB'].shape[0]-piv['legB'][1]
    ground=hip[1]+legLenF*0.97
    J['legF']=(cx+tw*0.12, ground-legLenF*0.97); J['legB']=(cx-tw*0.12, ground-legLenB*0.97)
    if 'cloak' in P: J['cloak']=(cx, tt+th*0.1)
    if 'tail' in P: J['tail']=(cx-tw*0.2 if c.get('tailEnd','L')=='L' else cx-tw*0.2, hip[1]-th*0.05)
    # weapons ride the hands: front arm's hand for a sword, back arm's for a shield (offsets in that arm's frame)
    handF=bottom_centroid(P['armF'],0.1); handB=bottom_centroid(P['armB'],0.1)
    if 'shield' in P: J['shield']=('armB',handB[0]-piv['armB'][0],handB[1]-piv['armB'][1])
    if 'sword' in P: J['sword']=('armF',handF[0]-piv['armF'][0],handF[1]-piv['armF'][1])
    # figure height (head top or torso top down to the ground) → scale to the old body's height
    headTop = (J['head'][1]-(piv['head'][1]-np.where(P['head'][...,3].max(1)>128)[0].min())) if 'head' in P else tt
    figH=ground-headTop
    d=json.load(open(B+boss+'.json')); at=Image.open(B+boss+'.webp').convert('RGBA')
    body=d['parts'][c.get('part','body')]
    old=np.asarray(at.crop((body['x'],body['y'],body['x']+body['w'],body['y']+body['h'])))
    oldTop=np.where(old[...,3].max(1)>128)[0].min(); targetH=body['ay']-oldTop
    S=targetH*c.get('k',1.0)/figH
    imgs={}; pv={}
    for r,a in P.items():
        img=Image.fromarray(a,'RGBA'); img=img.resize((max(1,round(img.width*S)),max(1,round(img.height*S))),Image.LANCZOS)
        imgs['rig_'+r]=img; pv['rig_'+r]=(piv[r][0]*S,piv[r][1]*S)
    keep={k:v for k,v in d['parts'].items() if not k.startswith('rig_')}
    for k,v in keep.items(): imgs[k]=at.crop((v['x'],v['y'],v['x']+v['w'],v['y']+v['h']))
    x=y=rowh=0; W=1600; pos={}
    for k,img in imgs.items():
        if x+img.width>W: x=0; y+=rowh+2; rowh=0
        pos[k]=(x,y); x+=img.width+2; rowh=max(rowh,img.height)
    atlas=Image.new('RGBA',(W,y+rowh)); meta={}
    for k,img in imgs.items():
        atlas.alpha_composite(img,pos[k])
        if k in pv: meta[k]={'x':pos[k][0],'y':pos[k][1],'w':img.width,'h':img.height,'ax':round(pv[k][0],2),'ay':round(pv[k][1],2)}
        else: v=dict(keep[k]); v['x'],v['y']=pos[k]; meta[k]=v
    rel=lambda p:[round((p[0]-hip[0])*S,2),round((p[1]-hip[1])*S,2)]
    joints={}
    for r,p in J.items():
        joints['rig_'+r]= {'on':'rig_'+p[0],'at':[round(p[1]*S,2),round(p[2]*S,2)]} if isinstance(p[0],str) else {'at':rel(p)}
    order=['cloak','tail','legB','armB','torso','legF','head','armF','sword','shield']
    if socket: order=['cloak','tail','legB','torso','armB','legF','head','armF','sword','shield']
    if c.get('legsBehind'): order=['cloak','tail','legB','legF','armB','torso','head','armF','sword','shield']
    if c.get('headInTorso'): pass
    d['parts']=meta
    d['rig']={'ground':round((ground-hip[1])*S,2),'joints':joints,'order':['rig_'+o for o in order if o in P]}
    atlas.save(B+boss+'.webp',quality=92,method=6)
    json.dump(d,open(B+boss+'.json','w'),separators=(',',':'))
    print(boss,'S',round(S,3),'atlas',atlas.size,'targetH',targetH)
import sys
for b in (sys.argv[1:] or CFG):
    build(b,CFG[b])
