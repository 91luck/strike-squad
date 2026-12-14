# Astra Saga — Ascension visual pass

Cumulative source update on the Rebirth Plus base, intended for the existing GitHub/Cloudflare workflow.

## Runtime changes
- Eight heroes now use individual painted torso and weapon art, individually extracted waist garments, boots and flowing cloth, and tailored limb proportions. Existing head and remaining articulated limb parts are retained where compatible.
- Fourteen humanoid enemy rigs have custom armour contours, role-specific material patterns and varied limb proportions. Their established heads, weapons and remaining body art are retained. Non-humanoid creatures are not fully replaced.
- Eight previously absent boss pieces are now packed: Aandhi, Raakhasur, Jodasur and Maniyodha arms; Chhaya arm and head; Suryakavach mace; Vishdhar hood. The existing boss animation code already invokes these parts. The rest of the boss bodies and behavior remain from the previous build.
- Eight hero movement profiles, additional enemy weight/stride variants, character-specific slash ribbons, and a fix for reusing a rig canvas when a player changes character.
- Boss-specific background aura motifs, regional atmosphere effects, layered procedural fire/hit/ability audio and a shared noise buffer. Existing reduced-motion/quality gating is preserved.
- No new runtime dependency, no changed server-authoritative gameplay rules, protocol or hitboxes. Existing Cloudflare configuration, CI workflows and package lock remain unchanged from the Rebirth base.

## Merge
Extract the project and review/merge changes in your existing repository, then push using your existing deployment workflow. Do not overwrite your own secrets, environment files or deployment settings. A full build and device testing are your responsibility before release.

## Verification performed here
- 22/22 actual hero and enemy rigs composed in a standalone canvas preview.
- 32 atlas metadata files and 306 non-empty, in-bounds sprite regions checked.
- 23/23 static preflight and 72/72 existing asset-audit checks passed.
- Standalone rig/FX modules compiled with strict TypeScript. Full npm build, lint, CI, audio listening, boss gameplay and multiplayer/device tests not run.

`previews/Animation-Lab.html` and `previews/Live-Roster.jpg` use the updated runtime rigs. `previews/Ascension-Parts.jpg` shows the actual baked pieces, not concept art. `art3d/ascension` holds the authoring script and source artwork. The bake script is a one-time authoring step against the Rebirth base, not needed for deployment.

## Remaining limitations
This is an integrated 2D skeletal-art upgrade, not an entirely new 3D or frame-by-frame commercial game. Some existing limb, enemy, boss body, fallback sprites, environment assets and animations remain. No new campaign, combat rules or full soundtrack were authored. Full game visuals, performance and deployment must be evaluated on the deployed build.
