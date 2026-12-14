# ASTRA SAGA — Rebirth visual integration

## Start here
This is a source release, not an already-built executable. It replaces live sprite artwork rather than simply bundling concept images. Open `previews/Animation-Lab.html` in Chrome for an offline, interactive demonstration of the same runtime rig code and new background/power art. The lab is not a playable campaign or a gameplay screenshot.

## Actual runtime changes
- 22 articulated hero/enemy atlases re-authored from a newly generated transparent painted kit: 230 replaced part regions, including cloth, upper/lower arms, waist, torso, thigh and boot artwork. Existing joint metadata/weapon anchors remain unchanged. The lead hero received a new head and sword; other heroes retain existing unique heads and compatible weapons. The shared armour kit has colour/proportion variants rather than 8 fully independent character model families.
- 14 enemy face/mask regions replaced using traced original concept art. They retain their existing combat roles, skeletal topology and weapon art.
- 10 boss dialogue portrait regions replaced. The old boss bodies and attack choreography are NOT completely rebuilt. Repaired two inherited empty regions: Saptashir's arm and Vriksha's canopy.
- New 10 painted campaign far backgrounds integrated into the actual 2D renderer and stage-selection tiles. The source panels are relatively small concept crops, upscaled for distant scenery; not native 960x540 illustrations. Existing foreground and collision layers are preserved. New installations default to 2D painted scenery; existing 3D setting remains available and is respected for existing users.
- 10 medallion images drawn underneath the original power symbols. Existing semantic icons, damage, timing and telegraphs remain unchanged. A few medallion illustrations share motifs; they are ornamental backing artwork.
- Cloth-band motion added during character movement; existing blend/IK and melee choreography retained.
- Live animated model is the default menu preview, with illustration available as an alternative. Indigo-gold UI/HUD palette and focus states.
- No new paid API, runtime library or required service. Source authoring scripts use Pillow and NumPy only when regenerating artwork. Existing ownership and third-party license notices are included; review rights and tool terms before distribution.

## What remains unchanged
Simulation, multiplayer protocol, level IDs, saves, original ownership notices, Cloudflare configuration and deployment commands are preserved. Some old art remains as compatible weapon/head art, legacy-mode assets, procedural fallbacks, and boss body/attack art. This is not a total scratch-built replacement of every asset and is not an independently certified commercial/AAA release. No new audio or addictive mechanics were introduced.

## Verification performed in this workspace
- 32 atlas JSON files and atlas dimensions matched the input release; all 298 part regions were in bounds and nonempty after repairs.
- 22/22 rigs composed using actual runtime rig code in a Canvas-compatible renderer; 132 combinations across idle, run, dash, jump, attack and hurt passed finite-output checks. These are rendering checks, not animation-quality or physical-device performance certification.
- 10/10 realm images and 10/10 medallions loaded and drew using the actual new runtime art module.
- Strict TypeScript check passed for the self-contained rig, soul FX and Rebirth art modules (with a local Vite import-meta declaration). Modified integration files passed TypeScript transpile/syntax diagnostics.
- Static release preflight: 23/23 passed.
- Full npm dependency installation unavailable: offline cache lacked ws@8.23.0 (ENOTCACHED). Full monorepo typecheck, npm build, end-to-end gameplay, portal approval, browser compatibility and multiplayer/device performance remain unverified.

## Local development and deployment (with network/dependencies)
From this folder, run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm run dev`. Test the first stage, every hero, power and boss, mobile touch controls, reduced motion, 3D toggle, reconnect, and Cloudflare deployment before publishing. For existing Cloudflare settings follow the original README and use `npm run deploy:cloudflare` only after successful local validation.

The original concept boards are reference artwork, not additional implemented game features. The actual integration is in `client/src/assets/rigs`, `client/src/assets/bosses3d`, `client/src/assets/rebirth`, `client/src/game/rebirth-art.ts`, `client/src/game/rig.ts`, `client/src/game/renderer.ts` and `client/src/game/power-fx.ts`.
