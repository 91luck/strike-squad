#!/usr/bin/env python3
"""Build a portable, offline visual QA lab from the actual game rig and effects modules."""
import base64,json,pathlib,re,subprocess,tempfile,sys
root=pathlib.Path(__file__).resolve().parents[1]
assets=root/'client/src/assets'
def data(path):return 'data:image/webp;base64,'+base64.b64encode(path.read_bytes()).decode()
with tempfile.TemporaryDirectory() as tmp:
    p=pathlib.Path(tmp); (p/'vite.d.ts').write_text('interface ImportMeta { glob<T>(pattern:string, options?:Record<string,unknown>):Record<string,T>; }')
    subprocess.run(['tsc','--strict','--noUncheckedIndexedAccess','--target','es2022','--module','esnext','--moduleResolution','bundler','--lib','es2022,dom','--skipLibCheck','--outDir',tmp,str(p/'vite.d.ts'),str(root/'client/src/game/soul-fx.ts'),str(root/'client/src/game/rig.ts')],check=True)
    fx=(p/'soul-fx.js').read_text();rig=(p/'rig.js').read_text();rig=re.sub(r'^import .*?;\s*','',rig, count=1,flags=re.M)
    metas={f'../assets/rigs/{f.name}':json.loads(f.read_text()) for f in sorted((assets/'rigs').glob('*.json'))}
    urls={f'../assets/rigs/{f.name}':data(f) for f in sorted((assets/'rigs').glob('*.webp'))}
    rig=re.sub(r'const metas = import\.meta\.glob\(.*?\);',lambda _: 'const metas = '+json.dumps(metas)+';',rig,count=1,flags=re.S)
    rig=re.sub(r'const urls = import\.meta\.glob\(.*?\);',lambda _: 'const urls = '+json.dumps(urls)+';',rig,count=1,flags=re.S)
    assert 'import.meta.glob' not in rig
    art=[data(assets/'oath/heroes'/f'hero-{i}.webp') for i in range(8)]
    keys=[f.stem for f in sorted((assets/'rigs').glob('*.json'))]
    script='(function(){\n'+re.sub(r'\bexport\s+','',fx)+'\n'+re.sub(r'\bexport\s+','',rig)+'\n'+f'const art={json.dumps(art)};const keys={json.dumps(keys)};\n'+'''
const names=['Arivaan','Vyomira','Dharvakh','Nishkaya','Tejorik','Neeraksh','Harinaya','Vajrath'];
const colors=['#ef5146','#5ad9ea','#e4a761','#bb78ff','#6eabff','#81cce9','#b2db58','#ffd775'];
const powers=['agni','jal','vayu','singularity','naga','shyen','chakram','vidyut','tej','maya'];
const pc=['#ff9d50','#7edcff','#a7ef92','#bf8eff','#52dfaa','#ffc18a','#fff198','#80aaff','#ffdf87','#e5a1ff'];
const c=document.querySelector('canvas'), g=c.getContext('2d'), select=document.querySelector('#character'), poseSelect=document.querySelector('#pose'), status=document.querySelector('#status'), preview=document.querySelector('#preview');
for(const key of keys){let op=document.createElement('option');op.value=key;op.textContent=key.startsWith('h')?names[Number(key.slice(1))]:key.slice(2).replace(/^./,a=>a.toUpperCase())+' • enemy';select.append(op);}
select.value='h0';const rigDraw=new RigDraw();const sample=new RigDraw();let previous='',last=0;const tested=new Set();const pause=document.querySelector('#pause');let paused=false;pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';};
function label(text,x,y){g.fillStyle='#e5cda4';g.font='13px system-ui';g.textAlign='center';g.fillText(text,x,y);}
function tick(t){if(paused){requestAnimationFrame(tick);return;} const key=select.value, id=Number(key.slice(1)), color=key.startsWith('h')?colors[id]:'#f68f74';
if(key!==previous){preview.src=key.startsWith('h')?art[id]:'';preview.hidden=!key.startsWith('h');previous=key;last=t;}
const cycle=(t-last)%5400;const mode=poseSelect.value==='auto'?(cycle<1300?'idle':cycle<2400?'run':cycle<3250?'dash':cycle<4250?'attack':'jump'):poseSelect.value;
const phase=((t-last)%700)/700;const ml=mode==='attack'&&phase<.36?Math.max(1,Math.round(phase/.36*10)):0;
g.clearRect(0,0,c.width,c.height);const grad=g.createRadialGradient(460,224,8,460,224,260);grad.addColorStop(0,color+'40');grad.addColorStop(1,'#12101800');g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
g.strokeStyle='#765838';g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();g.arc(460,200,100+i*12,0,Math.PI*2);g.stroke();}g.fillStyle='#09070c';g.beginPath();g.ellipse(460,367,70,10,0,0,Math.PI*2);g.fill();
const input={id:'lab-'+key,key,x: t*.12,vx:mode==='run'?180:mode==='dash'?300:0,vy:mode==='jump'?-150:0,ground:mode!=='jump',crouch:false,slide:false,dash:mode==='dash',melee:ml,airJumps:1,aimX:1,aimY:0,hurt:false,down:false,nowMs:t};
const rf=rigDraw.draw(input);if(rf){g.save();g.translate(460,365);g.scale(5,5);blitRig(g,rf,0,0,1);if(ml)drawStrikeRibbon(g,0,-22,1,ml/10,color);g.restore();}
label(mode.toUpperCase()+' • actual cut-out skeletal rig',460,397);
for(let i=0;i<powers.length;i++){const x=56+i*89.7,y=473;g.fillStyle='#25202c';g.beginPath();g.arc(x,y,15,0,Math.PI*2);g.fill();g.fillStyle=pc[i];g.beginPath();g.arc(x,y,9,0,Math.PI*2);g.fill();drawPowerSignature(g,powers[i],x,y,pc[i],pc[i],t);label(powers[i].toUpperCase(),x,511);}
// Exercise all actual source rigs and all power branches, not merely image existence.
for(const k of keys){if(tested.has(k))continue;const r=sample.draw({...input,id:'qa-'+k,key:k});if(r&&Number.isFinite(r.muzzleX)&&r.img.width>0){tested.add(k);sample.drop('qa-'+k);}}
status.textContent=`Rig QA: ${tested.size}/${keys.length} loaded and composed • 10 animated power signatures`;document.body.dataset.rigs=String(tested.size);document.body.dataset.powers='10';requestAnimationFrame(tick);}
requestAnimationFrame(tick);
})();'''
html='''<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Astra Saga • Animation Lab</title><style>body{background:#131019;color:#f5dfb7;font:15px system-ui;margin:0;padding:18px}main{max-width:1200px;margin:auto}h1{font:700 32px Georgia;margin:0;color:#f5d794}p{color:#baae9e}select,button{background:#29212e;color:#f5dfb7;border:1px solid #997341;padding:10px;border-radius:6px;font:inherit}section{display:flex;gap:16px;align-items:center;flex-wrap:wrap}canvas{width:min(100%,920px);height:auto;border:1px solid #775d40;border-radius:10px;background:#17131d}#preview{width:240px;max-width:100%;border-radius:8px;border:1px solid #775d40}#status{color:#e8c58d}small{color:#bcb0a2}</style></head><body><main><h1>ASTRA SAGA · Animation Lab</h1><p>Actual source rig and power effects • offline art QA, not a full game build</p><section><label>Character <select id="character"></select></label><label>Motion <select id="pose"><option value="auto">Auto cycle</option><option value="idle">Idle</option><option value="run">Run</option><option value="dash">Dash</option><option value="attack">Melee</option><option value="jump">Jump</option></select></label><button id="pause">Pause</button></section><p id="status">Loading rig atlases…</p><section><canvas width="920" height="540"></canvas><img id="preview" alt="Illustration reference, not the actual game model"></section><p><small>Illustration is a visual target; the live rig uses revised articulated atlases; the reference shows the aspirational full-body art. No damage, timing or multiplayer changes.</small></p></main><script>'''+script+'</script></body></html>'
output=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'art3d/oath-art-direction/animation-lab.html';output.write_text(html);print(output,output.stat().st_size)
