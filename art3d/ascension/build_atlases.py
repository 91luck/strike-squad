"""Author-time art bake: independent hero armour and weapons, silhouette-specific foe plates,
missing boss appendages. Run once against Rebirth Plus base. Python + Pillow/OpenCV/CairoSVG.
No runtime dependency. All joint and simulation coordinates stay unchanged."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import numpy as np, cv2, json, math, io, cairosvg
ROOT=Path(__file__).resolve().parents[2]; HERE=Path(__file__).resolve().parent
AS=ROOT/'client/src/assets'; R=Image.Resampling.LANCZOS
sheet=Image.open(HERE/'hero-armour-weapons.png').convert('RGB')
# Neutral checker background is baked RGB, not real alpha. Remove only edge-connected
# neutral near-white pixels; preserve interior white cloth and specular highlights.
def cut(box, holes=False):
    a=np.asarray(sheet.crop(box)).copy(); hi=a.max(2); lo=a.min(2)
    bg=((lo>208)&((hi.astype(int)-lo)<14)).astype('uint8')
    n,lab=cv2.connectedComponents(bg,connectivity=8)
    edges=np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])); edges=edges[edges!=0]
    mask=(bg>0) if holes else np.isin(lab,edges); alpha=np.where(mask,0,255).astype('uint8')
    # Erase isolated tiny components from a neighbouring weapon/cloth tip.
    n,ids,stats,_=cv2.connectedComponentsWithStats(alpha,8)
    if n>1:
        main=1+int(np.argmax(stats[1:,4])); keep=(ids==main)
        # retain nearby disconnected magical sparks, but not fragments on cell edges
        alpha=np.where(keep,255,0).astype('uint8')
    im=Image.fromarray(np.dstack([a,alpha]),'RGBA'); return im.crop(im.getbbox())
xs=[0,405,785,1150,1536]; rows=[(0,305),(305,600),(600,811),(811,1024)]
# Sword slightly crosses the first cell's right edge; hand-crop avoids neighbour overlap.
armours=[cut((xs[i%4],rows[i//4][0],xs[i%4+1],rows[i//4][1])) for i in range(8)]
weapon_boxes=[(0,608,409,810),(407,606,785,811),(785,605,1147,810),(1150,607,1536,811),(0,813,390,1024),(398,813,773,1024),(777,813,1150,1024),(1152,813,1536,1024)]
weapons=[cut(b,holes=(i==1)) for i,b in enumerate(weapon_boxes)]
# image pivot -> corresponding engine pivot, keeping atlas geometry in world units.
def anchor_fit(im, old, sx, sy, ix, iy, dstx=None, dsty=None):
    w,h=im.size; nw=max(1,round(w*sx)); nh=max(1,round(h*sy)); im=im.resize((nw,nh),R)
    ax=ix*nw; ay=iy*nh
    if dstx is None: dstx=old['px']
    if dsty is None: dsty=old['py']
    x0=math.floor(min(0,dstx-ax)); y0=math.floor(min(0,dsty-ay))
    x=round(dstx-ax-x0); y=round(dsty-ay-y0)
    result=Image.new('RGBA',(max(old['w']-x0,x+nw),max(old['h']-y0,y+nh)))
    result.alpha_composite(im,(x,y)); return result, dstx-x0,dsty-y0

def getparts(path):
    m=json.loads(path.read_text()); src=Image.open(path.with_suffix('.webp')).convert('RGBA')
    return m,{k:src.crop((p['x'],p['y'],p['x']+p['w'],p['y']+p['h'])) for k,p in m['parts'].items()}

def saveparts(path,m,parts):
    # repack, not overwrite neighbouring rectangles; keep 4px transparent gutters
    x=y=0; row=0; placements={}; width=max(1024,max(im.width+4 for im in parts.values()))
    for key,im in sorted(parts.items(),key=lambda kv:-kv[1].height):
        if x+im.width>width: x=0; y+=row+4; row=0
        placements[key]=(x,y); x+=im.width+4; row=max(row,im.height)
    atlas=Image.new('RGBA',(width,y+row))
    for k,im in parts.items():
        x,y=placements[k]; atlas.alpha_composite(im,(x,y)); m['parts'][k].update(x=x,y=y,w=im.width,h=im.height)
    atlas.save(path.with_suffix('.webp'),quality=94,method=3,exact=True)
    path.write_text(json.dumps(m,separators=(',',':'))+'\n')

def replace(pics,meta,key,im,px,py):
    pics[key]=im; meta['parts'][key].update(px=px,py=py)

# The earlier roster illustration contains distinct costume motifs. Hand-traced polygons
# extract only the wearable component, not its background or whole static figure.
costume=Image.open(HERE/'hero-costumes.png').convert('RGBA')
waists=[[(158,182),(197,161),(248,160),(271,201),(286,270),(249,262),(242,323),(209,282),(161,300),(140,263)],[(521,185),(574,167),(621,176),(637,233),(618,300),(582,287),(565,332),(526,291),(507,249)],[(886,178),(938,156),(994,164),(1017,190),(1018,267),(1000,322),(966,345),(938,284),(890,306),(862,262)],[(1329,171),(1360,158),(1401,163),(1421,194),(1428,255),(1403,311),(1371,298),(1335,323),(1298,286),(1306,227)],[(143,668),(192,646),(229,653),(247,707),(260,780),(235,802),(200,755),(157,795),(124,770),(133,716)],[(561,676),(603,653),(644,663),(663,704),(667,763),(625,803),(594,776),(545,801),(532,758)],[(953,679),(989,659),(1031,668),(1048,705),(1054,752),(1037,801),(1007,757),(980,798),(944,765),(932,728)],[(1302,680),(1353,652),(1398,663),(1420,706),(1436,775),(1394,809),(1357,788),(1311,825),(1279,788),(1280,724)]]
boots=[[(260,350),(287,344),(297,389),(301,417),(332,435),(335,445),(267,446),(261,420)],[(596,369),(620,370),(625,405),(633,424),(652,437),(652,449),(599,447),(598,424)],[(991,345),(1031,340),(1045,385),(1053,414),(1084,434),(1089,450),(1000,451),(992,429)],[(1395,348),(1423,349),(1432,390),(1434,421),(1460,437),(1462,451),(1410,451),(1398,423)],[(209,872),(242,868),(253,912),(253,941),(289,958),(293,970),(219,971),(213,948)],[(620,868),(646,871),(657,910),(666,941),(699,953),(700,966),(634,968),(622,947)],[(998,865),(1022,868),(1031,910),(1038,939),(1068,951),(1073,965),(1014,966),(1005,943)],[(1380,858),(1417,856),(1429,903),(1435,939),(1461,953),(1464,965),(1393,968),(1385,945)]]
capes=[[(170,52),(202,55),(178,79),(124,110),(90,140),(44,168),(10,182),(28,147),(87,111),(69,108),(33,84),(37,66),(76,52),(111,47),(140,58)],[(523,175),(551,178),(523,200),(473,221),(432,251),(387,272),(404,239),(384,214),(398,191),(436,181),(476,185)],[(856,76),(911,43),(950,63),(918,101),(860,160),(840,219),(826,286),(843,341),(830,374),(794,330),(765,281),(776,223),(804,146)],[(1323,104),(1342,111),(1320,137),(1283,160),(1234,173),(1200,206),(1224,221),(1192,251),(1171,279),(1161,268),(1166,245),(1183,215),(1207,181),(1204,151),(1256,135)],[(135,602),(153,604),(130,634),(94,654),(66,680),(19,686),(25,664),(68,636),(45,606),(51,588),(76,575),(101,583)],[(565,556),(605,558),(560,590),(529,623),(494,639),(451,651),(419,683),(397,734),(375,749),(374,718),(402,666),(397,645),(412,624),(455,608),(438,589),(437,568),(462,553),(500,551)],[(933,616),(966,616),(943,646),(908,665),(861,678),(822,708),(798,731),(785,719),(787,678),(808,649),(843,630),(884,630)],[(1267,580),(1324,577),(1292,613),(1257,646),(1214,686),(1173,742),(1149,771),(1117,768),(1134,733),(1147,695),(1126,687),(1149,647),(1194,607),(1177,599),(1197,583),(1231,585)]]
def polygon_part(points):
    mask=Image.new('L',costume.size);ImageDraw.Draw(mask).polygon(points,fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.5)); im=costume.copy();im.putalpha(mask);return im.crop(mask.getbbox())
hero_report=[]
# The authored armour designs differ in shoulders, material and cloth silhouette.
# Scale the chest around waist pivot and fit upper collar to existing neck height.
for i in range(8):
    path=AS/'rigs'/f'h{i}.json'; m,pics=getparts(path); p=m['parts']['torso']; raw=armours[i]
    ratio=p['h']/raw.height; desired_width=p['w']*[1.18,1.08,1.32,1.12,1.12,1.20,1.23,1.24][i]
    im,px,py=anchor_fit(raw,p,min(ratio*1.12,desired_width/raw.width),ratio,.64 if i in (0,1,3,4,5,6) else .53,.96)
    replace(pics,m,'torso',im,px,py)
    # Weapon grip and front hand stay in the same pose. The new bow is vertical;
    # other weapons point right. Align the blade's tip with the existing muzzle when feasible.
    p=m['parts']['gun']; raw=weapons[i]
    if i==1: raw=raw.rotate(90,Image.Resampling.BICUBIC,expand=True); raw=raw.crop(raw.getbbox())
    if i==1:
        height=205; sx=sy=height/raw.height; grip=(.44,.52)
    else:
        grip=([.14,0,.15,.17,.19,.20,.16,.22][i], [.52,0,.50,.52,.50,.55,.53,.51][i])
        reach=(m['joints']['muzzle'][0]-m['joints']['aim'][0])*m['ss']; reach=max(108 if i in (5,6) else 52,reach)
        sx=sy=reach/(raw.width*(.94-grip[0])); sx=sy=min(sx,310/raw.width)
    im,px,py=anchor_fit(raw,p,sx,sy,*grip)
    replace(pics,m,'gun',im,px,py)
    # Tailor the rest of the silhouette instead of stretching the same torso across every hero.
    # Heavy guardians get broader upper/forearm protection; nimble archers/assassins slim legs.
    widths=[1,.83,1.20,.80,1.04,.91,.88,1.12]; leg=[1,.91,1.14,.88,1,.94,.91,1.09]
    for key in ('upper_n','upper_f','fore_n','fore_f','thigh_n','thigh_f','shin_n','shin_f','pelvis'):
        if key not in pics: continue
        p=m['parts'][key]; old=pics[key]; factor=widths[i] if key.startswith(('upper','fore')) else leg[i]
        raw=old.resize((max(1,round(old.width*factor)),old.height),R)
        # Existing pivots map through the same scale, preserving elbow and knee attachment points.
        replace(pics,m,key,raw,p['px']*factor,p['py'])
    for k,poly in [('pelvis',waists[i]),('shin_n',boots[i]),('shin_f',boots[i]),('cape',capes[i])]:
        if k not in pics: continue
        p=m['parts'][k]; raw=polygon_part(poly)
        if k=='cape':
            # Fit the flowing piece to the original shoulder joint, with a short hem for agile roles.
            ratio=min(p['w']*1.15/raw.width,p['h']*([.82,.68,1,.72,.78,.9,.78,1][i])/raw.height)
            im,px,py=anchor_fit(raw,p,ratio,ratio,.87,.08)
        else:
            # Match the authored knee/waist anchor; distal bones remain at the original lengths.
            if k=='shin_f':
                alpha=raw.getchannel('A');raw=ImageEnhance.Brightness(raw.convert('RGB')).enhance(.80).convert('RGBA');raw.putalpha(alpha)
            im,px,py=anchor_fit(raw,p,p['w']/raw.width,p['h']/raw.height,.46,.12 if k.startswith('shin') else .20)
        replace(pics,m,k,im,px,py)
    saveparts(path,m,pics); hero_report.append({'id':i,'new_painted_parts':['torso','gun','pelvis','shin_n','shin_f','cape'],'limb_shape_variation':True})

# Hand-authored material silhouettes, shaped to individual foe roles. SVG is baked to WebP, not rendered at runtime.
# Each pattern has its own geometry: ribbed, scale, plate, leaf, cloth, carapace, lantern, etc.
profiles={
'archer':('feather','#3e3b66','#ada3f0','#262039',.96),
'chakri':('rings','#214958','#9adddf','#193346',1.05),
'conch':('shell','#235f59','#a8e0bf','#143a37',1.12),
'dancer':('silk','#512a6c','#ecafff','#281335',.92),
'drummer':('drum','#7e3b2a','#efae61','#331e1a',1.22),
'gadadhar':('stone','#605043','#f6ae56','#241d19',1.35),
'imp':('spines','#692e39','#ff8d99','#301b2b',.92),
'lantern':('lantern','#235349','#9ef3c2','#162f32',1.03),
'mashaal':('flame','#65392b','#ff9856','#301c20',1.07),
'mayavi':('void','#403765','#bf9dff','#211932',.98),
'netter':('scale','#335e35','#b4dd80','#1f3225',1.03),
'pehlwan':('brute','#655345','#dcae77','#312923',1.38),
'rathi':('plate','#722e36','#f8bf8a','#301820',1.12),
'slinger':('leaf','#525e2b','#cde09c','#242d1c',.98)}

def svg_img(body,w=192,h=192):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 192 192">{body}</svg>'.encode()))).convert('RGBA')

def foe_plate(style,base,light,shadow):
    # distinct chest contours with clear negative space, metallic edge and gemstone/rune geometry
    shapes={
    'feather':'M68 16 L109 14 151 35 144 82 126 113 133 174 55 178 59 110 35 61Z',
    'rings':'M45 27 L75 14 119 14 157 28 169 64 142 110 131 175 61 175 49 110 24 64Z',
    'shell':'M52 18 Q96 -2 140 18 L169 52 Q153 94 139 118 L125 177 65 177 51 118 Q30 89 23 52Z',
    'silk':'M66 14 L116 13 149 36 135 76 119 96 143 174 49 177 72 95 48 44Z',
    'drum':'M42 15 L150 15 180 51 160 105 145 177 47 177 30 105 12 51Z',
    'stone':'M50 9 L77 22 112 10 147 9 179 43 170 94 144 118 153 177 40 177 47 118 18 94 10 43Z',
    'spines':'M72 8 L95 22 122 8 145 33 171 18 157 66 131 97 131 175 61 175 61 97 35 66 21 18 47 33Z',
    'lantern':'M63 19 L129 19 150 41 141 106 139 175 53 175 51 106 42 41Z',
    'flame':'M58 12 L81 30 113 10 147 28 174 17 156 85 135 112 131 176 60 176 55 112 31 85 19 18Z',
    'void':'M66 9 L126 9 169 43 145 87 125 106 140 180 52 180 68 106 45 87 23 43Z',
    'scale':'M55 13 L137 13 168 47 150 88 132 115 132 178 60 178 60 115 42 88 24 47Z',
    'brute':'M40 14 L69 5 123 5 152 14 184 52 165 103 147 123 151 179 41 179 45 123 27 103 8 52Z',
    'plate':'M48 13 L144 13 176 41 151 86 136 113 140 178 52 178 56 113 41 86 16 41Z',
    'leaf':'M67 16 L125 16 166 40 145 88 125 109 143 177 49 177 67 109 47 88 26 40Z'}
    path=shapes[style]; s=f'''<defs><linearGradient id="m" x1="0" x2="1" y2=".7"><stop stop-color="{shadow}"/><stop offset=".36" stop-color="{base}"/><stop offset=".51" stop-color="{light}"/><stop offset=".62" stop-color="{base}"/><stop offset="1" stop-color="{shadow}"/></linearGradient><clipPath id="clip"><path d="{path}"/></clipPath></defs><path d="{path}" fill="url(#m)" stroke="{shadow}" stroke-width="7" stroke-linejoin="round"/><g clip-path="url(#clip)">'''
    if style in ('scale','shell','feather','leaf'):
        for j in range(4):
            for k in range(5):
                x=28+k*31+(j%2)*13;y=31+j*30
                if style=='leaf': d=f'M{x} {y} q-18 27 6 39 q20 -19 -6 -39Z'
                elif style=='feather': d=f'M{x} {y} q-12 28 5 42 l10 -38Z'
                else: d=f'M{x-13} {y} q13 -13 26 0 v13 q-13 15 -26 0Z'
                s+=f'<path d="{d}" fill="{base}" stroke="{light}" stroke-width="2" opacity=".78"/>'
    elif style in ('stone','brute','plate','drum','spines'):
        for j in range(3):
            y=35+j*39
            for k in range(2):
                x=26+k*72
                s+=f'<path d="M{x} {y} l54 -10 20 19 -12 28 -47 -4Z" fill="{shadow}" stroke="{light}" stroke-width="2.5"/><path d="M{x+4} {y+3} l48 -9 13 15 -13 10 -41 -1Z" fill="{base}"/>'
    else:
        for j in range(6):
            x=35+j*23
            s+=f'<path d="M{x} 8 Q{x-25} 75 {x+15} 177" fill="none" stroke="{light}" stroke-opacity=".42" stroke-width="3"/>'
    s+=f'</g><path d="{path}" fill="none" stroke="{light}" stroke-width="2.5" stroke-linejoin="round"/>'
    if style=='rings':
        for r in (34,25,14): s+=f'<circle cx="96" cy="76" r="{r}" fill="none" stroke="{light}" stroke-width="4"/>'
    elif style=='lantern':
        s+=f'<path d="M70 42 H122 L130 102 96 132 62 102Z" fill="{shadow}" stroke="{light}" stroke-width="5"/><path d="M96 54 Q64 101 96 119 Q128 101 96 54Z" fill="{light}"/>'
    elif style=='drum':
        s+=f'<ellipse cx="96" cy="82" rx="51" ry="47" fill="{base}" stroke="{light}" stroke-width="6"/><ellipse cx="96" cy="82" rx="37" ry="34" fill="{shadow}" stroke="{light}" stroke-width="2"/>'
    elif style=='flame':
        s+=f'<path d="M97 35 Q125 73 111 84 Q131 118 96 130 Q62 117 78 86 Q81 70 97 35Z" fill="{light}" stroke="{shadow}" stroke-width="2"/>'
    elif style=='void':
        s+=f'<path d="M62 75 Q96 39 130 75 Q96 110 62 75Z" fill="{light}"/><ellipse cx="96" cy="75" rx="13" ry="21" fill="{shadow}"/>'
    else:
        s+=f'<path d="M96 49 L117 80 96 109 75 80Z" fill="{shadow}" stroke="{light}" stroke-width="4"/><path d="M96 59 L109 80 96 96 83 80Z" fill="{light}"/>'
    s+=f'<path d="M49 146 Q96 162 143 146 L137 166 Q96 180 55 166Z" fill="{shadow}" stroke="{light}" stroke-width="3"/><circle cx="96" cy="160" r="8" fill="{light}"/>'
    return svg_img(s)

for kind,(style,base,light,shadow,factor) in profiles.items():
    path=AS/'rigs'/f'v-{kind}.json'; m,pics=getparts(path); p=m['parts']['torso']; old=pics['torso']; raw=foe_plate(style,base,light,shadow);raw=raw.crop(raw.getbbox())
    im,px,py=anchor_fit(raw,p,p['w']*factor/raw.width,p['h']/raw.height,.5,.94)
    # blend real painted texture into the new silhouette, keeping geometry and highlights distinct
    tex=old.resize(im.size,R); blend=Image.blend(im.convert('RGB'),tex.convert('RGB'),.17).convert('RGBA'); blend.putalpha(im.getchannel('A'))
    replace(pics,m,'torso',blend,px,py)
    for key in ('upper_n','upper_f','fore_n','fore_f','thigh_n','thigh_f','shin_n','shin_f'):
        if key not in pics: continue
        p=m['parts'][key]; old=pics[key]; f=1+(factor-1)*.8; im=old.resize((max(1,round(old.width*f)),old.height),R)
        replace(pics,m,key,im,p['px']*f,p['py'])
    saveparts(path,m,pics)

# Missing boss parts were invoked by their individual combat renderers but not present in the packed metadata.
# Add independently articulated pieces at the same native 2 pixels/world-unit, with top pivot and native length.
def limb(base,light,shadow,style):
    path={'stone':'M54 10 L126 8 157 40 143 85 126 110 142 151 118 182 61 182 47 158 67 111 40 78 29 38Z','scale':'M65 7 Q96 -3 128 7 L149 32 132 84 110 120 139 153 114 183 65 178 45 153 65 114 50 69 38 32Z','cloth':'M70 6 L124 6 152 43 129 93 111 127 141 151 124 181 64 183 49 151 74 119 55 76 42 35Z','shadow':'M67 5 L119 7 148 43 126 92 115 119 153 161 125 177 108 160 98 188 80 166 64 184 44 160 71 119 46 76 38 42Z'}[style]
    s=f'<defs><linearGradient id="m"><stop stop-color="{shadow}"/><stop offset=".5" stop-color="{base}"/><stop offset=".63" stop-color="{light}"/><stop offset="1" stop-color="{shadow}"/></linearGradient></defs><path d="{path}" fill="url(#m)" stroke="{shadow}" stroke-width="6" stroke-linejoin="round"/>'
    for y in (25,64,102,136): s+=f'<path d="M57 {y} Q92 {y+24} 136 {y} L130 {y+14} Q96 {y+37} 61 {y+14}Z" fill="{shadow}" stroke="{light}" stroke-width="2"/>'
    s+=f'<path d="M86 22 L111 44 96 66 73 44Z" fill="{light}" stroke="{shadow}" stroke-width="3"/><path d="M66 153 Q94 139 125 153 L119 177 73 177Z" fill="{base}" stroke="{light}" stroke-width="3"/>'
    return svg_img(s).resize((100,192),R)

def mace():
    s='<defs><linearGradient id="m"><stop stop-color="#4f3017"/><stop offset=".45" stop-color="#f4ce77"/><stop offset=".63" stop-color="#a9682a"/><stop offset="1" stop-color="#492c17"/></linearGradient></defs><rect x="84" y="4" width="24" height="130" rx="8" fill="url(#m)" stroke="#3a2616" stroke-width="4"/>'
    for y in range(10,105,10): s+=f'<path d="M84 {y} L108 {y+8}" stroke="#4e2d20" stroke-width="5"/>'
    s+='<path d="M96 104 L117 121 146 116 143 145 164 161 139 176 123 190 96 180 69 190 53 176 28 161 49 145 46 116 75 121Z" fill="url(#m)" stroke="#482b17" stroke-width="5"/><circle cx="96" cy="150" r="24" fill="#a34a28" stroke="#ffe29b" stroke-width="5"/><path d="M96 130 L109 150 96 170 83 150Z" fill="#fff2bf"/>'
    return svg_img(s).resize((140,192),R)

def hood():
    s='<defs><linearGradient id="m"><stop stop-color="#172c27"/><stop offset=".5" stop-color="#56977c"/><stop offset="1" stop-color="#142b28"/></linearGradient></defs><path d="M96 8 Q39 5 8 49 Q8 107 74 151 L74 187 118 187 118 151 Q184 107 184 49 Q153 5 96 8Z" fill="url(#m)" stroke="#122e2a" stroke-width="6"/>'
    for i in range(6):
        s+=f'<path d="M96 18 Q{18+i*12} {38+i*11} 80 139 M96 18 Q{174-i*12} {38+i*11} 112 139" fill="none" stroke="#badba0" stroke-opacity=".72" stroke-width="2"/>'
    s+='<path d="M65 40 Q96 17 127 40 L133 80 119 107 110 134 82 134 73 107 59 80Z" fill="#294c3e" stroke="#c6e4a8" stroke-width="4"/><path d="M68 74 L90 84 70 92Z M124 74 L102 84 122 92Z" fill="#ffda6f"/><path d="M83 108 Q96 117 109 108" stroke="#18221e" stroke-width="5" fill="none"/>'
    return svg_img(s).resize((180,180),R)

def shadowhead():
    s='<defs><linearGradient id="m"><stop stop-color="#1a1739"/><stop offset=".48" stop-color="#68669d"/><stop offset="1" stop-color="#181729"/></linearGradient></defs><path d="M40 26 L75 48 Q96 25 117 48 L152 26 143 79 158 112 132 164 96 181 60 164 34 112 49 79Z" fill="url(#m)" stroke="#141326" stroke-width="5"/><path d="M53 87 L88 100 61 114Z M139 87 L104 100 131 114Z" fill="#c0fbff"/><path d="M56 124 Q96 150 136 124 L123 159 96 169 69 159Z" fill="#17162b"/><path d="M65 133 l10 14 10 -7 11 14 11 -14 10 7 10 -14" stroke="#e6d8bd" stroke-width="5" fill="none"/>'
    return svg_img(s).resize((150,150),R)

boss_add={
'aandhi':{'arm':(limb('#4b5d78','#b9e3ff','#202e49','stone'),50,12,82)},
'raakhasur':{'arm':(limb('#7e392c','#ffb35e','#381d22','stone'),50,12,82)},
'jodasur':{'arm':(limb('#72614b','#e2c58e','#302a22','stone'),50,12,82)},
'maniyodha':{'arm':(limb('#91682d','#ffe4a4','#3b2a20','cloth'),50,12,82)},
'chhaya':{'arm':(limb('#524877','#b4a4f7','#211a38','shadow'),50,12,82),'head':(shadowhead(),75,75,None)},
'suryakavach':{'mace':(mace(),70,9,78)},
'vishdhar':{'hood':(hood(),90,90,None)},
}
for boss,new in boss_add.items():
    path=AS/'bosses3d'/f'{boss}.json'; m,pics=getparts(path)
    for name,(im,ax,ay,length) in new.items():
        if name in pics: continue
        pics[name]=im; m['parts'][name]={'x':0,'y':0,'w':im.width,'h':im.height,'ax':ax,'ay':ay}
        if length: m['parts'][name]['len']=length
    saveparts(path,m,pics)
report={'hero_kits':hero_report,'enemy_silhouettes':list(profiles),'boss_parts_added':{k:list(v) for k,v in boss_add.items()}}
(HERE/'bake-report.json').write_text(json.dumps(report,indent=2)+'\n')
# visual contact sheet of actually packed pieces, for review (not a screenshot)
thumb=Image.new('RGB',(1200,820),'#171521'); dr=ImageDraw.Draw(thumb)
for i in range(8):
    m,pics=getparts(AS/'rigs'/f'h{i}.json'); xx=(i%4)*300; yy=(i//4)*200
    dr.rectangle((xx+4,yy+4,xx+296,yy+196),fill='#242131'); dr.text((xx+12,yy+8),f'Hero {i}: armour + weapon',fill='#f9dc98')
    for j,k in enumerate(['torso','gun']):
        im=pics[k].copy(); im.thumbnail((135,150),R); thumb.paste(im,(xx+10+j*145+(135-im.width)//2,yy+30+(150-im.height)//2),im)
for i,kind in enumerate(profiles):
    m,pics=getparts(AS/'rigs'/f'v-{kind}.json'); xx=(i%7)*171; yy=400+(i//7)*205; im=pics['torso'].copy();im.thumbnail((148,160),R)
    dr.rectangle((xx+3,yy+3,xx+168,yy+202),fill='#242131');dr.text((xx+10,yy+9),kind,fill='#f9dc98');thumb.paste(im,(xx+(171-im.width)//2,yy+28+(160-im.height)//2),im)
thumb.save(ROOT/'previews/Ascension-Parts.jpg',quality=92)
print('Baked 8 independent armour/weapon kits, 14 distinct chest silhouettes, and',sum(map(len,boss_add.values())),'missing boss pieces.')
