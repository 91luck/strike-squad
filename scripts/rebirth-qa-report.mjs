#!/usr/bin/env node
import console from 'node:console';
import { promises as fs } from 'node:fs';

const report = `# Rebirth QA Report Template

Run these in order and paste the results under each heading.

## 1. Static checks
- npm run release:preflight
- npm run verify:rebirth:assets

## 2. Type/build checks
- npm run typecheck
- npm test
- npm run build

## 3. Manual browser QA
Open:\n- previews/Animation-Lab.html\n- local dev build\n
Verify:\n- all 8 heroes render correctly\n- all 14 enemy types render correctly\n- bosses show correct portraits / parts\n- cloth/cape motion feels stable\n- power medallions and VFX render without broken alpha\n- menu, HUD, roster, and stage backdrops align correctly\n
## 4. Device QA
- desktop Chrome\n- desktop Edge / Firefox\n- Android Chrome\n- low-end / mid-range phone performance

## 5. Multiplayer / online QA
- lobby create / join\n- reconnect\n- input sync\n- boss encounter sync\n- ability VFX sync\n
## 6. Known still-manual areas
- final combat feel balancing
- boss attack timing quality
- mobile touch comfort
- live performance under load
`;
await fs.writeFile('docs/REBIRTH_QA_REPORT_TEMPLATE.md', report);
console.log('Wrote docs/REBIRTH_QA_REPORT_TEMPLATE.md');
