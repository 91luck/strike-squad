#!/usr/bin/env node
import console from 'node:console';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const checks = [];
const pass = (name, detail='') => checks.push({ok:true,name,detail});
const fail = (name, detail='') => checks.push({ok:false,name,detail});

async function exists(p){ try { await fs.access(p); return true; } catch { return false; } }
async function readJson(p){ return JSON.parse(await fs.readFile(p,'utf8')); }
async function listFiles(dir, exts){
  const out=[];
  async function walk(d){
    for (const ent of await fs.readdir(d,{withFileTypes:true})){
      const p=path.join(d,ent.name);
      if(ent.isDirectory()) await walk(p); else if(!exts || exts.includes(path.extname(ent.name).toLowerCase())) out.push(p);
    }
  }
  await walk(dir); return out.sort();
}
function be32(buf, off){ return buf.readUInt32BE(off); }
function le16(buf, off){ return buf.readUInt16LE(off); }
function le24(buf, off){ return buf[off] | (buf[off+1]<<8) | (buf[off+2]<<16); }
function getImageSize(buf, ext){
  if(ext === '.png') return {w:be32(buf,16), h:be32(buf,20)};
  if(ext === '.jpg' || ext === '.jpeg'){
    let i=2;
    while(i < buf.length-9){
      if(buf[i] !== 0xFF){ i++; continue; }
      const marker = buf[i+1];
      const len = buf.readUInt16BE(i+2);
      if([0xC0,0xC1,0xC2,0xC3,0xC5,0xC6,0xC7,0xC9,0xCA,0xCB,0xCD,0xCE,0xCF].includes(marker)){
        return {h: buf.readUInt16BE(i+5), w: buf.readUInt16BE(i+7)};
      }
      i += 2 + len;
    }
  }
  if(ext === '.webp'){
    const chunk = buf.toString('ascii',12,16);
    if(chunk === 'VP8X') return {w: 1 + le24(buf,24), h: 1 + le24(buf,27)};
    if(chunk === 'VP8 '){
      const start = 20;
      for(let i=start;i<Math.min(buf.length-10,start+100);i++){
        if(buf[i]===0x9d && buf[i+1]===0x01 && buf[i+2]===0x2a){
          return {w: le16(buf,i+3) & 0x3fff, h: le16(buf,i+5) & 0x3fff};
        }
      }
    }
    if(chunk === 'VP8L'){
      const b0=buf[21], b1=buf[22], b2=buf[23], b3=buf[24];
      return {w: 1 + (((b1 & 0x3f) << 8) | b0), h: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0)>>6))};
    }
  }
  return null;
}

async function checkImageFile(p, minW=1, minH=1){
  const buf = await fs.readFile(p);
  const ext = path.extname(p).toLowerCase();
  const size = getImageSize(buf, ext);
  if(!size) return fail(`Image parse: ${p}`, 'Unsupported or unreadable image header');
  if(size.w >= minW && size.h >= minH) pass(`Image size: ${p}`, `${size.w}x${size.h}`);
  else fail(`Image size: ${p}`, `Too small (${size.w}x${size.h})`);
}

async function main(){
  const previewFiles = ['previews/Animation-Lab.html','previews/Animation-Lab-Preview.png','previews/Live-Roster.jpg'];
  for (const p of previewFiles) {
    if ((await exists(p))) {
      pass(`Preview exists: ${p}`);
    } else {
      fail(`Preview exists: ${p}`, 'Missing');
    }
  }

  const heroJson = await listFiles('client/src/assets/rigs',['.json']);
  const heroRigJson = heroJson.filter(p=>/\/h\d+\.json$/.test(p.replace(/\\/g,'/')));
  const villainRigJson = heroJson.filter(p=>/\/v-[^/]+\.json$/.test(p.replace(/\\/g,'/')));
  const heroRigImages = await listFiles('client/src/assets/rigs',['.webp']);
  const heroImages = heroRigImages.filter(p=>/\/h\d+\.webp$/.test(p.replace(/\\/g,'/')));
  const villainImages = heroRigImages.filter(p=>/\/v-[^/]+\.webp$/.test(p.replace(/\\/g,'/')));
  if (heroRigJson.length === 8) {
    pass('Hero rig count', String(heroRigJson.length));
  } else {
    fail('Hero rig count', `Expected 8, got ${heroRigJson.length}`);
  }
  if (villainRigJson.length === 14) {
    pass('Villain rig count', String(villainRigJson.length));
  } else {
    fail('Villain rig count', `Expected 14, got ${villainRigJson.length}`);
  }
  if (heroImages.length === 8) {
    pass('Hero atlas count', String(heroImages.length));
  } else {
    fail('Hero atlas count', `Expected 8, got ${heroImages.length}`);
  }
  if (villainImages.length === 14) {
    pass('Villain atlas count', String(villainImages.length));
  } else {
    fail('Villain atlas count', `Expected 14, got ${villainImages.length}`);
  }

  for (const img of [...heroImages, ...villainImages]) await checkImageFile(img, 64, 64);

  for (const p of [...heroRigJson, ...villainRigJson]){
    try {
      const data = await readJson(p);
      const joints = new Set(Object.keys(data.joints || {}));
      const parts = Object.values(data.parts || {});
      if(!data.ss || !parts.length) { fail(`Rig structure: ${p}`, 'Missing ss or parts'); continue; }
      let localErrors = 0;
      for(const part of parts){
        if(!(part.w > 0 && part.h > 0)) { localErrors++; continue; }
        if(!joints.has(part.joint)) { localErrors++; continue; }
      }
      if (localErrors === 0) {
        pass(`Rig structure: ${p}`, `${parts.length} parts`);
      } else {
        fail(`Rig structure: ${p}`, `${localErrors} invalid parts`);
      }
    } catch(err){ fail(`Rig structure: ${p}`, String(err)); }
  }

  const aiJsons = await listFiles('art3d/ai',['.json']);
  for (const p of aiJsons){
    try {
      const data = await readJson(p);
      const base = path.basename(p);
      if(base === 'bosses.json' || base === 'foes.json'){
        const entries = Object.entries(data);
        if(!entries.length) { fail(`AI config: ${p}`, 'No entries'); continue; }
        let bad = 0;
        for(const [,v] of entries){
          if(!Array.isArray(v.box) || v.box.length !== 4) { bad++; continue; }
          if(v.sheet){
            const sheetPath = `art3d/ai/${v.sheet}`;
            if(!(await exists(sheetPath))) bad++;
          }
        }
        if (bad===0) {
          pass(`AI config: ${p}`, `${entries.length} entries`);
        } else {
          fail(`AI config: ${p}`, `${bad} invalid entries`);
        }
      } else {
        const pieceNames = new Set(Object.keys(data.pieces || {}));
        const jointNames = new Set(Object.keys(data.joints || {}));
        let bad = 0;
        for(const [name, part] of Object.entries(data.parts || {})){
          const pcs = Array.isArray(part.piece) ? part.piece : [part.piece];
          for (const pc of pcs) if(!pieceNames.has(pc)) bad++;
          if(!jointNames.has(part.joint) && name !== 'gun') bad++;
        }
        if (bad===0) {
          pass(`AI hero config: ${p}`, `${Object.keys(data.parts||{}).length} parts`);
        } else {
          fail(`AI hero config: ${p}`, `${bad} broken references`);
        }
      }
    } catch(err){ fail(`AI config: ${p}`, String(err)); }
  }

  const artPngs = await listFiles('art3d/ai',['.png','.jpg','.jpeg']);
  for (const p of artPngs) await checkImageFile(p, 128, 128);
  for (const p of ['_commercial_visual_bible/chakravant_the_eternal_hero_roster.png','_commercial_visual_bible/agnivāra_enemy_and_boss_design_board.png','_commercial_visual_bible/astra_saga_visual_bible_board.png']) {
    if ((await exists(p))) {
      await checkImageFile(p, 512, 512);
    } else {
      fail(`Visual bible asset: ${p}`, 'Missing');
    }
  }

  console.log('\nASTRA SAGA — Rebirth asset audit');
  for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.detail ? ` — ${c.detail}`:''}`);
  const failed = checks.filter(c=>!c.ok).length;
  console.log(`\n${checks.length - failed}/${checks.length} checks passed.`);
  if(failed){
    console.error('Asset audit failed. Review the listed items.');
    process.exitCode = 1;
  } else {
    console.log('Asset audit passed. Proceed to full manual gameplay and device QA.');
  }
}

main().catch(err=>{ console.error(err); process.exit(1); });
