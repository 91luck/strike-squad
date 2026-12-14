# Astra Saga — Mythic Art Release

This is the complete source project based on the previous Soul Art Pass. The new art is in the **actual gameplay asset paths**, not just in the menu illustrations.

## Changes
- Eight distinct live hero face cutouts, manually masked from the generated concept roster, re-anchored to the original neck joints. New inset armour/cape engraving. Existing body, weapon and limb silhouettes are retained to preserve combat alignment. They are not newly modeled full bodies; the original concept's weapons/costumes are not replicated one-to-one.
- Fourteen remastered enemy rigs: newly authored vector armour, masks, cloth, hands, greaves and articulated limb art, seven related mask/helmet families, character-specific materials and retained weapon silhouettes. Native atlas density is tripled, with a bounded per-actor composition buffer. Skeletons, grip/muzzle anchors and gameplay coordinates are unchanged. The weapons are reused/upscaled, not newly sculpted.
- Ten existing boss atlases surface-remastered (contrast, saturation, clipped material engraving); boss poses, multipart attacks and hitboxes remain the original implementation. No new 3D meshes or independent boss attack animation sets have been produced.
- Eight distinct melee motion profiles; previous weapon trails, ten animated elemental pickup signatures, cape response and original elemental cast/impact effects retained. No game rules, save IDs, network protocol or hosting changes.
- Source generator `tools/build_mythic_rigs.py`, baseline atlases and original generated concept in `art3d/mythic-production/` for reproducibility; `python tools/validate_mythic_rigs.py` checks asset bounds and anchor compatibility. Generator dependencies: Pillow and CairoSVG (build-time only).
- `art3d/oath-art-direction/animation-lab.html` is standalone/offline and runs the actual revised skeletal renderer and power signatures. `art3d/mythic-production/live-roster.jpg` is a canvas-composed roster (not a gameplay screenshot). The earlier promotional illustration remains an aspirational art target.

## Validation performed
- Dependency-free release preflight: 23/23 passed.
- Isolated strict TypeScript compilation of rig.ts and soul-fx.ts (including noUncheckedIndexedAccess): passed during lab generation.
- Standalone lab JavaScript syntax: passed.
- Canvas runtime using Skia Canvas: 22/22 rigs loaded and composed; ten power-signature draw branches exercised; actual roster rendered to JPEG.
- Asset validation: 32/32 atlases; 298 parts in bounds, including two pre-existing transparent boss placeholders preserved (saptashir arm, vriksha crown); no newly empty parts; original skeletons, weapon anchors and boss anchors preserved. Hero head pivots intentionally adjusted to fit new artwork.

## Release gate (NOT completed)
Project npm dependencies were unavailable in the offline environment (ws package missing from cache). Full `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, multiplayer end-to-end checks, low-end phone FPS/memory, complete gameplay and portal QA remain unverified. This is an integrated art release candidate, not a claim of AAA/commercial readiness. No new audio score, all-new live hero full-body meshes, all-new boss models or boss motion capture were created. No paid runtime API or added npm dependency. Existing ownership/licence and Cloudflare files retained; commercial asset terms should be reviewed before release.

Run on a machine with Node >=20 and registry access:

```
npm ci
npm run release:preflight
npm run typecheck
npm test
npm run build
npm run dev
```
