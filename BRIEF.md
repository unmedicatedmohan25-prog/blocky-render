# Aakhri Saans: shared brief for every builder

A 25-30 s vertical (9:16, 1080x1920, 30 fps) 3D anime sword duel made entirely in Three.js code. The user wants the BEST possible quality, fast motion, and NOTHING passing through anything else. High-end cel-shaded game look (think Genshin / Guilty Gear level ambition). Original designs only: nothing copied from Demon Slayer (no checkered haori, hanafuda earrings, forehead scar, or its named techniques).

Story: everyone in a village has a limited number of breaths, glowing on the neck. A demon steals them. Veer has 9 left and every sword strike costs one. The demon is his own older self, who refused to spend his last breath.

**Veer**: a fully grown, BUFF hero. Broad shoulders, thick neck and arms, clear chest and back mass under the cloth, narrow waist. Fair skin (toon '#fbe4d4', shade '#d3b2c8'), BIG anime eyes. Messy black hair with one white streak. Torn indigo kurta, close-fitting with short/torn tight sleeves so the arm muscles read, short rust-red scarf, dhoti (off-white/sand) gathered and tied at the calves, cloth belt, forearm wraps, bare feet. Glowing number on the side/front of the neck.
**Kaalsaans** (`kaal`): a head taller, lean and wiry, ash-grey skin, long white hair as one solid mass standing clear of the back and shoulders. Cracked black stone mask, no mouth, ONE red glowing eye, faint stolen numbers over it. THE SAME kurta/scarf/dhoti as Veer but rotten, blackened and frayed (the clue to the twist). Under the mask: Veer's face aged about 60, tired, crying.
**Arena**: broken stone bridge between two cliff temples, night, huge red moon, drifting ash, hanging brass bells, village glowing far below with tiny numbers above the houses.
Any on-screen text is Roman Hinglish or digits, never Devanagari.

## Rules
- Render ONLY in the cloud: edit `job.json`, then `node cloud.mjs "msg"` in your own checkout (commits, pushes your branch, waits about 45 s, downloads to `out/`). Never run Chrome, Blender or a renderer on this laptop. Use a 600000 ms timeout.
- Max 3 sheets per job, each sheet at most about 2200 px wide. READ every sheet with your own eyes. Iterate until it looks genuinely good (usually 5-9 rounds); batch several fixes per round.
- Create or edit only the files you own, plus your own `scenes/<you>.js` and `job.json`. Do not edit core.js, rig.js, main.js, render.mjs, cloud.mjs or stub.js; if one has a real bug, work around it and report it.
- Deterministic: same input = same picture. Frames render out of order, so no state carried between frames and no Math.random (use `rng(seed)`). Everything animated is a pure function of its arguments.
- Keep it affordable: CPU rasteriser. Characters up to about 60k triangles each, arena up to about 150k, few overlapping full-screen transparent layers. Merge static geometry.
- Finish with a commit through cloud.mjs, and reply in under 250 words: branch, exported API, what still looks weak. Be honest about flaws.

## Engine (read js/core.js, js/rig.js, scenes/rigtest.js first)
- `toon({color, shade, rim, ...MeshToonMaterial})` cel shading; `rim: 0` for floors and flat surfaces. `glow(color, k)` = HDR unlit, blooms above ~1. `mesh(geo, mat, inkPx, parent)` = mesh + shadows + ink outline. `outline(mesh, px)` also works on SkinnedMesh (after bind).
- Colours are linear HDR inside, graded in post. `post.*` per frame: exposure, bloom, sat, tint, radial, center, lines, impact/invert, flash, shake, fade, vignette, edge.
- Units are metres, Y up. A fighter faces +Z, its left is +X. Limb bones point along local -Y.
- `buildRig(kind)` returns the rig in the BIND pose (A-pose, arms 40 degrees). Bind skinned meshes there, then `setPose(pose({...}))`. `rig.d` = dimensions, `rig.d.r` = collision radii. Body and cloth MUST stay inside these radii + 2 cm wherever the capsules are, because the clipping check only knows the capsules. Loose cloth beyond that must move away from legs/arms by construction.
- `rig.sword` group: origin = middle of the grip, +Z = blade direction, -Y = cutting edge, `rig.bladeLen` = grip centre to tip. The hand bone's grip centre is local (0,-0.055*S,0), handle running along hand local Z.

## Module contracts (exact names; the integrator depends on them)
- `js/body_veer.js`: `attachVeerBody(rig) -> { group, update(t, vel), setNumber(n), headMount }`; `js/body_kaal.js`: `attachKaalBody(rig) -> same`. Everything from the neck down incl. hands gripping / open (`rig.pose.fist` 0..1 is optional), feet, clothes, scarf. `group` holds the skinned meshes (add to the scene, not under root). `vel` = THREE.Vector3 world velocity m/s; secondary motion = function of t, vel and the bones. Neck skin runs up to the head bone.
- `js/head_veer.js`: `buildVeerHead() -> { root, setExpr(e), setStreak(k) }` and `buildOldHead() -> { root, setExpr(e) }`. `e = { brow:-1..1, eye:0..1.3 (open), mouth:'closed'|'grit'|'open'|'smile', gaze:[x,y], glow:0..1, tears:0..1 }`.
- `js/head_kaal.js`: `buildMask() -> { root, setCrack(0..1), setShatter(0..1), setEye(0..2), update(t) }` (shatter flies the two halves and shards forward and outward, away from the face) and `buildKaalHair() -> { root, update(t, vel) }` (goes over the old head).
- HEAD SPACE for all head parts: origin = head bone, +Z = face forward. Chin y about 0.0, crown y about 0.235 (hair may reach 0.30), eye line y about 0.105, face front z about 0.10, half-width about 0.08, back of skull z about -0.095. The mask sits outside the face with inner surface at least 8 mm off it (outer z up to 0.135).
- `js/arena.js`: `buildArena() -> { group, update(t, s), groundY(x, z) }`. Deck top at y = 0, bridge runs along X from -14 to 14, z within +-2.6, broken parapets. Fighters duel along X near the origin. `s = { broken:0..1 (a chasm opens at x 1..3.5 and slabs fall), stones:0..1 (6-8 slabs hang as a rising stair from (1.5,0.5,0) up to (5,5,0)), dark:0..1, village:'numbers'|'infinity' }`; also export `stonePos(i, s)`.
- `js/fx_elements.js`: `waterSlash(o)`, `lightningArc(o)`, `fireDragon(o)`; `js/fx_hits.js`: `slashArc(o)`, `sparks(o)`, `shockwave(o)`, `dashTrail(o)`, `smoke(o)`, `ash(o)`. Each returns `{ group, update(k, t) }` where k = 0..1 over the effect's life, nothing visible at k<=0 or k>=1.
- `js/sword.js`: `buildSword(kind) -> { root, setElement(name|null, amount) }`, root fits the rig.sword socket. Veer: slightly curved steel talwar with disc pommel. Kaal: the same talwar, broken into pieces rejoined by black smoke. Element: 'water' blue, 'lightning' white-violet, 'fire' orange.
- `js/hud.js`: `drawHud(g, w, h, { n, k, infinity, x, y, size, color }) ` 2D canvas overlay for the breath countdown (k = pop animation 0..1), brush-ink style, inside the safe area (top 12% and bottom 20% stay empty).
- `js/fight.js`: `FIGHT = { fps, frames, shots:[...] }` and `stateAt(frame) -> { veer:pose, kaal:pose, velV, velK, cam:{pos,look,fov,roll}, post:{}, fx:[{type, opts, k}], arena:{}, breath, exprV, exprK, mask:{crack,shatter,eye}, element, elementAmt, shot, label, clash:boolean }`.
