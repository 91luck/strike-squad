# ASTRA SAGA — Rebirth Testing Guide

This package adds dependency-light verification so the project can be checked even before a full npm install succeeds.

## Quick verification commands

```bash
node scripts/release-preflight.mjs
node scripts/rebirth-asset-audit.mjs
node scripts/rebirth-qa-report.mjs
```

## Full local verification commands

```bash
npm ci
npm run verify:rebirth
npm run typecheck
npm test
npm run build
```

## What the new asset audit checks
- required preview files exist
- 8 hero rigs exist
- 14 enemy rigs exist
- hero / enemy atlas image files parse correctly
- rig JSON structure is internally consistent
- art3d AI configs reference valid parts
- visual bible boards exist and are readable

## What still requires your manual testing
- feel of hit impact and combat readability
- touch control comfort on Android
- real performance on your target devices
- multiplayer stability on actual network conditions
- overall commercial-grade wow factor
