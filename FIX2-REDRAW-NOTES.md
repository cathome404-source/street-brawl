# FIX2-REDRAW-NOTES — Track 2: SF2-style redraw + labels + fine detail

Bounty: best-two-player-fighting-game-20261129-1200. Basis v2.1 `fbeb5b2`.
Branch: `fix2/sf2-redraw`, worktree `wt2-redraw`. JANGAN merge/submit (koordinator).
Files touched (disjoint, only these): `game/src/render.js`, `game/src/fighter.js`,
`game/src/select.js`, `game/src/results.js`. No gameplay numbers changed.

## Commits (5, one feature each)

- `6252b5b` fighter.js: `visual.muscle` per fighter (draw-only):
  BRUNO 1.3 > RUST 1.15 > MIRA 1.05 > VOLT 1.0.
- `4ece4c4` render.js: SF2 muscle/cel redraw in-fight, RUST super drama,
  name-label pill + raised, K.O. banner moved up.
- `b3b154a` render.js: HUD bust eyes.
- `fdc021c` select.js + results.js: full-body portraits (select cards,
  versus, results winner) + dark plate behind select control line.
- `fafd479` select.js + results.js: drop versus portraits (duplicates);
  results winner portrait to fixed right slot.

## 1. Sprite in-game gaya SF2 — DONE, verified visually

`drawFighter` (render.js): torso now has SF2 cel-shading — pec shadow
crescents + highlights (alpha 0.30/0.20, scaled by `muscle`), stronger pec
line, 3 ab rows + center line, deeper far-side shadow wedge; guard arm
bicep bulge scaled by `muscle` (BRUNO arm 1.3x vs VOLT 1.0x) + under-shadow
crescent; standing legs get thigh shadow line + highlight. Silhouette
unchanged in gameplay terms (widths/heights identical, only shading).
Evidence: `wt2-shots/2-fight.jpg` (VOLT torso pec/abs + bolt shading,
RUST jacket pec shadow + ab rows) and zoom `z-fight-fighter.jpg`.

## 2. Portrait FULL-BODY di layar select — DONE, verified visually

`drawCard` no longer uses the 150px bust. It now draws the fighter
full-body via `drawFighter(..., {scale: 200/height, feetY: r.y+238,
noShadow, noLabel, pose: "taunt"})` — each fighter in his/her own taunt
pose (RUST pointing, VOLT finger-up, MIRA hand-to-face, BRUNO chest
thump), on a light-top gradient + ground shadow; name/title/stats/super/
tradeoff reflowed below the portrait; card fill 0.82 -> 0.94 so stage
neon barely bleeds through. Results screen: winner full-body portrait
at fixed right slot (x 1075, feetY 540, scale 0.75, facing inward).
Evidence: `wt2-shots/1-select.jpg` — 4 full bodies head-to-toe, clearly
different from v2.1 busts at full size AND on `contact-new.jpg` (256x144);
`wt2-shots/results2.jpg` (RUST portrait right, clear of table/buttons/
KO body). Versus portraits were tried and REMOVED in `fafd479`: the arena
fighters are already drawn behind the versus screen, so portraits showed
each fighter twice — versus is back to v2.1 behaviour (verified in
`wt2-shots/versus.jpg` before removal).

## 3. Mata bust HUD — DONE, verified visually

`drawFace`: eye whites/pupils enlarged + upper lash line on every eye,
so eyes read at 62px bust. VOLT's visor no longer has 2 dark dots
(~1px): it now carries real eyes on the visor — white almond + dark
pupil per eye, same face as the select card. Evidence: zoom
`z-hud-p1.jpg` (RUST: brows, white+pupil eyes, lash line, scar, teeth)
and `z-hud-p2.jpg` (VOLT: two white eyes with pupils on the cyan visor).

## 4. Pose super RUST — DONE, verified visually

Super branch for RUST: both fists overhead (main fist r19 vs 14,
second fist r16 offset up-left), forearm thicker (50x15) + underside
shadow, punch higher (shoulderY-48) and longer reach (+26), body arches
back (lean -0.14), 4 long white motion lines behind the arm + existing
glow lines. Fists now extend above/outside the aura ring instead of
hiding inside it. Evidence: `wt2-shots/3-super.jpg` and zoom
`z-super-rust.jpg` — double fist + white streaks unmistakable vs v2.1
(single small fist inside aura).

## 5. Label tertutup/bersinggungan — DONE, verified visually

- In-fight name labels: raised (baseline feetY-H-36, was -14) + dark
  pill (`rgba(8,8,16,0.68)`, rounded) behind the text, so they stay
  readable over arms/neon.
- K.O. banner: `drawRoundBanner` center 290 -> 228 (sweep now ends
  ~294). Shot 4: "RUST" pill at ~(575,330) fully clear of sweep and of
  "RUST WINS THE ROUND" (was half-covered). Evidence `4-ko.jpg`:
  strip still reads "RUST WINS 2-0 · GRADE B · SCORE 177", DMG 60-48,
  identical numbers to v2.1.
- Shot 3: "VOLT" pill at ~(795,355) clear of RUST's super fists
  (fists end ~x770). Evidence `3-super.jpg` + `z-super-rust.jpg`.
- NOT done here (other track's files, per task): "GYM"/"RAMEN" in
  stage.js, crowd, window silhouettes — untouched.

## 6. Artefak "A" shot 1 — DONE, verified visually

`drawSelect`: dark plate (`rgba(8,8,16,0.78)`, measured width +28px)
behind the control line before the text is drawn, covering the
deterministic background star at (352,104). Evidence `1-select.jpg`:
line reads "P1: A / D to pick · F to lock in ..." clean, no "A" glyph.
Star itself untouched (stage.js determinism preserved).

## Yang diambil dari referensi (gaya) vs yang original

Referensi: `refs/sf2-full-body-portraits.jpg` (poster Super Street
Fighter II). YANG DIAMBIL HANYA GAYA: anatomi berotot terdefinisi
(dada/abs/lengan/paha sebagai bentuk), cel-shading dengan bayangan
bentuk besar yang menentukan volume + highlight terbatas, siluet kuat
yang berbeda per karakter, pose percaya diri/agresif, kostum dengan
shading sendiri (sabuk, sarung tangan, boots, aksesori). YANG ORIGINAL
(100% milik kita, tidak dicopy): keempat fighter RUST/VOLT/MIRA/BRUNO —
nama, wajah, kostum (jaket merah + bandana RUST, hoodie petir + visor
VOLT, rompi/sash + masker MIRA, singlet + janggut BRUNO), pose taunt
masing-masing, dan semua kode gambar prosedural di canvas. Tidak ada
karakter, nama, atau aset Capcom yang digambar ulang atau dipakai.

## Verification

- `node --check` all 4 touched files: OK.
- Harness (repointed to worktree, `/tmp/harness-wt2.mjs`):
  `node harness` -> **201 passed, 0 failed** (same as v2.1 baseline).
- Screenshots: CDP real-time (Playwright headless Chromium), served
  from worktree on :8081, `?shot=select` 3.0s / `?shot=fight` 7.6s /
  `?shot=super` 3.5s / `?shot=ko` 15.0s + `?shot=ko` 20.5s (results)
  + keyboard-driven versus capture. Only console error: 404 favicon
  (known). Evidence in `../wt2-shots/` (sha256):
  - 1-select.jpg `49931b0e...` (161,703 B)
  - 2-fight.jpg `f694c3bd...`
  - 3-super.jpg `11b7ca43...`
  - 4-ko.jpg `03dd1dc0...`
  - versus.jpg, results2.jpg, contact-new.jpg, contact-v21.jpg,
    z-super-rust.jpg, z-hud-p1.jpg, z-hud-p2.jpg
- CAUTION (honest): the first shot batch was INVALID — the shoot script
  silently pointed at :8091, a sibling agent's server serving old code
  (a sibling had overwritten the shared `/tmp/shoot-wt2.mjs` /
  `/tmp/serve-wt2.mjs` filenames; /tmp is shared between parallel
  tracks). Caught via pixel measurement: banner sweep still ended ~355
  although code said 228. All 4 shots were re-taken from :8081 after
  verifying `curl :8081/src/render.js` contains `rustSuper` and
  `translate(width / 2, 228)` (md5 served == disk). Only the re-taken
  shots are cited above as evidence.
- Byte budget: 4 touched files 63,991 -> 68,345 bytes (**+4,354**);
  dossier v2.1 margin was 15,774, leaving ~11,420 for tracks 1+3.
- Screenshots in `wt2-redraw/screenshots/` NOT updated (coordinator
  re-stages after merge); evidence shots live in `../wt2-shots/`.

## Known minor / not fixed

- Stage bleed: a faint "R" glyph still shows at the top edge of the
  MIRA card (stage text behind the card corner); much fainter after
  the 0.94 card fill, pre-existing in v2.1.
- Muscle definition reads clearly at zoom but is still subtle at
  full-frame distance on the dark pants (thigh lines); torso/arms
  carry the SF2 read at contact-sheet size.
- Crowd / window silhouettes / GYM / RAMEN: track 3 (stage.js), not
  touched here by design.
