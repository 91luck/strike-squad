# Rebirth QA Report Template

Run these in order and paste the results under each heading.

## 1. Static checks
- npm run release:preflight
- npm run verify:rebirth:assets

## 2. Type/build checks
- npm run typecheck
- npm test
- npm run build

## 3. Manual browser QA
Open:
- previews/Animation-Lab.html
- local dev build

Verify:
- all 8 heroes render correctly
- all 14 enemy types render correctly
- bosses show correct portraits / parts
- cloth/cape motion feels stable
- power medallions and VFX render without broken alpha
- menu, HUD, roster, and stage backdrops align correctly

## 4. Device QA
- desktop Chrome
- desktop Edge / Firefox
- Android Chrome
- low-end / mid-range phone performance

## 5. Multiplayer / online QA
- lobby create / join
- reconnect
- input sync
- boss encounter sync
- ability VFX sync

## 6. Known still-manual areas
- final combat feel balancing
- boss attack timing quality
- mobile touch comfort
- live performance under load
