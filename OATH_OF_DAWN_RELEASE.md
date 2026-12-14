# Astra Saga: Oath of Dawn — integrated visual and replay pass

This source package is an upgrade of the supplied STRIKE SQUAD character-modelling project, not a replacement prototype. It retains the original game, existing 10 saga stages, original boss/hero rig atlases, server-authoritative simulation, Cloudflare Worker configuration, player IDs, save keys, mission IDs, controls, and multiplayer protocol. Existing original game content and third-party licence notices remain in place.

## Changes implemented

- Player-facing title: **Astra Saga: Oath of Dawn**. Obsidian and antiqued gold visual identity, custom emblem and regenerated PWA icons.
- Eight original warrior names: Arivaan (Ember Vanguard), Vyomira (Skyborne Huntress), Dharvakh (Mountain Sentinel), Nishkaya (Veilblade), Tejorik (Storm Artificer), Neeraksh (Mist Wanderer), Harinaya (Forest Songblade), Vajrath (Oathkeeper). Their numeric IDs, abilities and stats are unchanged. No direct epic or deity likeness is newly introduced.
- New menu and hero selection styling, larger animated hero showcase, geometric seal and lighting, accessible compact hero selectors on small/short screens.
- Ten distinct 768×432 WebP realm illustrations, composed from the project's existing parallax scenery with new original elemental emblems. These are actual stage-selection card backgrounds, not external concept mockups. Rebuild using `python tools/build_oath_art.py` with Pillow.
- New independent cape movement in the skeletal renderer; super-ready ground seal for high-quality mode; neither changes hitboxes, simulation or combat timing.
- Permanent Realm Mastery: five cosmetic seals per realm (win, 3 stars, Hard clear, zero personal KOs, S-or-better rank), best winning personal score, and five title tiers. Progress accumulates across wins, persists using the existing platform storage abstraction, and has no combat buffs, purchases, currency or expiry. Daily trials and abandoned runs do not award seals. Prior clears are not retroactively credited because per-run conditions are unavailable in old saves.
- New results section, stage-card seal counts and profile title. Existing daily, weekly, XP, story, boss counter and trophy loops are retained. No new paid APIs/assets or runtime dependencies.
- Existing hero-name E2E assertions updated. New mastery unit test file added.

## Validation in this environment

- Static release preflight: **23/23 passed**.
- Strict TypeScript check of new standalone modules `mastery.ts` and `realm-seal.ts`: passed.
- TypeScript syntax/transpile validation: 9/9 changed TS files passed (not full project semantic typecheck).
- Dependency-free Node mastery smoke test: 13 assertions passed (award, persistence, idempotence, loss/invalid stage, corrupted storage, final title).
- HTML IDs: no duplicates and no missing literal `$()` references in main.ts.
- All ten generated WebP files decoded and verified at 768×432.
- **Not validated:** full `npm ci` (offline cache lacked ws and project dependencies), full TypeScript workspace build, Vitest suite, Playwright end-to-end, actual browser gameplay, FPS on physical Android, online multiplayer, Cloudflare deployment, CrazyGames QA. This package is a source release candidate, not a commercially certified final build. No new 3D meshes, enemy AI, levels, soundtrack or full asset-library replacement were authored in this pass. The existing 3D/cutout source assets are preserved.

## Run locally and publish only after gates pass

Use a Node.js version compatible with the dependency lockfile and package engine requirements.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run release:preflight
npm run dev
```

Open localhost:5173. Test the menu in landscape and portrait, heroes, all ten stage cards, mastery awarding and persistence, solo gameplay, two-browser multiplayer, audio, touch controls and the reduced-motion setting. After validation, use the existing Cloudflare route:

```bash
npx wrangler login
npm run deploy:cloudflare
```

Do not deploy until the build and browser tests pass. Follow `docs/PRODUCTION_READINESS.md` and `docs/CRAZYGAMES.md` for store/portal QA. The original proprietary licence and copyright notice for Lokesh Mahadule remain unchanged; verify third-party asset and dependency licence obligations before distributing.
