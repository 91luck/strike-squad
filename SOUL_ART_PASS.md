# Astra Saga: Oath of Dawn — Soul Art Pass

## Implemented
- Eight original Indian-fantasy character concept illustrations, optimized WebP crops integrated into the hero picker and main-menu illustration view. The separate Live animation tab uses the actual game skeletal renderer.
- Actual melee choreography follows elapsed snapshot phase (1–10), winds up, cuts and recovers, with two-hand weapon IK and unchanged simulation timing. Cloth responds to dash, speed and vertical movement.
- New tapered melee trails, brief existing enemy-strike accents, and ten distinct animated power-pickup signatures. Additional effects respect reduced motion and the low-detail quality tier. Existing enemy attack rules/telegraphs, hitboxes, server IDs, saves and Cloudflare settings stay unchanged.
- A portable Animation Lab built from the actual TypeScript rig and effects modules. Open `art3d/oath-art-direction/animation-lab.html` in a modern browser. Select any of the 8 heroes / 14 rigged enemies and a motion. Illustration references are deliberately separate from live rigs. Rebuild using `python tools/build_soul_lab.py` with TypeScript installed.
- Two generated art-direction reference sheets under `art3d/oath-art-direction`. The visual-target board is concept art, not a gameplay screenshot or a claim that all its depicted features exist.

## Verification
- Dependency-free release preflight: 23/23 passed.
- Strict isolated TypeScript check: rig.ts and soul-fx.ts passed with a minimal Vite glob declaration.
- TypeScript transpilation syntax diagnostics: all 5 modified/new TS files passed.
- Offline lab JavaScript syntax check passed after fixing a naming collision.
- Canvas-based runtime QA with Skia Canvas: 22/22 actual source rig atlases loaded and composed; ten power-signature draw branches executed. This is not a full browser integration test.
- Chromium standalone smoke test did not return a DOM within the bounded timeout. Full npm build, multiplayer, mobile performance and actual browser UX are NOT verified. Required project dependencies were unavailable in the working environment.

## Remaining art production (not implemented)
The new illustrations are not replacement live character meshes. Existing 8 hero and 14 enemy cut-out part atlases, boss bodies, fallback sprites, stage geometry and audio remain. The concept target requires individually authored game-ready body-part atlases with compatible pivots, silhouettes and weapon grips; attack/impact/KO/boss animation sets; matching enemy concept-to-rig production; and hands-on gameplay and mobile QA. New visual assets must be checked for coherent presentation, clear attack tells and compatibility before commercial release. The illustration poses and concept-board mechanics are artistic references, not promises of present gameplay.

No new paid runtime API or dependency. Generated concept art provenance: OpenAI image generation in this conversation. Existing license and ownership statements are unchanged; review asset terms and commercial release requirements before publishing.
