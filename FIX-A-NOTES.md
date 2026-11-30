# FIX TRACK A — Karakter + HUD (wt-char, branch fix/characters)

Bounty: best-two-player-fighting-game-20261129-1200. Basis: e540482.
Target: poles semua detail karakter + HUD (FIX-SPEC Track A + D).
JANGAN SUBMIT — prereview ke parent dulu.

## Yang diubah

### game/src/fighter.js
- Tambah blok `visual` per fighter (ART ONLY, angka gameplay TIDAK berubah):
  RUST shoulder 1.06 / torso 1.06 / legBulk 1.06 / hunch 0;
  VOLT 0.82 / 0.84 / 0.84 / hunch 0.02 (ramping/tinggi);
  MIRA 0.90 / 0.90 / 0.90 / 0;
  BRUNO 1.18 / 1.16 / 1.16 / hunch 0.14 (terbesar + bungkuk).
- Tidak ada perubahan pada moves/damage/frame data/updateFighter.

### game/src/render.js (rewrite besar)
- `drawFace()` BARU — satu pelukis wajah dipakai kepala in-fight DAN bust
  (kartu select + HUD), jadi wajah selalu karakter yang sama:
  - RUST: alis tebal miring, gigi menggeram, bekas luka + jahitan di pipi,
    bandana merah + simpul + ekor.
  - VOLT: visor cyan menyala + rambut spike ujung cyan.
  - MIRA: masker setengah wajah ungu + eyeliner wing tajam + ekor kuda.
  - BRUNO: plontos berkilau + keringat, alis lebat, janggut penuh + kumis.
  - Mood: KO = mata X, hit = mata merem + mulut terbuka, taunt/super = tatapan.
- `drawFighter()`: siluet dari `visual` (bahu/torso/kaki/bungkuk);
  shading otot (pec/abs, sisi gelap + highlight depan, highlight bisep);
  pakaian per fighter (RUST jaket terbuka + rantai emas, VOLT hoodie +
  saku + tali + petir, MIRA rompi + strap hijau + sash, BRUNO singlet +
  emblem); knee pad (VOLT/BRUNO), stripe sol sepatu, buckle per fighter.
- Animasi: idle napas 2 fase (dada sin(t), guard sin(t+1.3)); jalan 2 fase
  (ayun + angkat kaki); jab/kick windup vs active vs recovery dipertajam
  (fist ditarik / ekstensi penuh / droop + twist torso); hit = kepala
  terlempar + lengan terlempar; block = lengan silang (tetap); KO = mata X
  + lengan tergeletak; taunt khas per fighter (RUST beckon, VOLT finger
  wag, MIRA hair flip, BRUNO chest thump); super khas per fighter
  (RUST overhead double-fist slam, VOLT dash crouch, MIRA spinning high
  kick, BRUNO ground-pound crouch).
- `drawFighterGhost()`: siluet per fighter (lebar bahu + ukuran kepala).
- `drawFighterBust()`: wajah baru + outfit bahu per fighter + rim light.
- HUD: health bar border 2 lapis (emas + hitam) + chip ghost lebih tegas
  + kilau bergerak saat chip > fill + tick tiap 10%; super meter border
  segmen tegas + gloss + label "MAX" + sapuan kilau bergerak + glow frame
  warna super per fighter; combo 54px + "ON FIRE" + 3 api saat >=5;
  timer frame 2 lapis + merah berdenyut saat <10 dtk; round pip lebih
  besar (r9) + glow + ring; footer tidak berubah (tanpa "P pause").
- `drawRoundBanner()` disalin utuh dari v1 (bukan milik track ini).

### game/src/select.js, game/src/results.js
- TIDAK diubah — bust baru mengalir otomatis via drawFighterBust;
  tabel/grade results tidak disentuh.

## Commit
- 37c79e9 fix(char): distinct faces, muscled bodies, silhouettes, richer HUD
- ae09088 fix(char): restore armSwing dropped in rewrite; un-overlap ON FIRE flames
- HEAD ae09088, branch fix/characters, base e540482.

## Harness
- CATATAN: script harness asli S3/S4/S5 (39/39 + 51/51 + 78/78) hilang
  bersama /tmp (wiped). Dibangun ulang /tmp/char-shots/regress.mjs:
  39 asersi mencakup angka gameplay yang sama (combat: jab 8/kick 14/
  chip 1/counter 12/parry window/KO/startup; rounds: intro->fight/KO pip/
  TIME UP HP terbanyak/best-of-3 2 menang; meter: gain hit/block/parry/
  taunt +0.25, 4 super + damage, whiff tidak habiskan meter).
- Hasil: **39 passed, 0 failed** (baseline pre-change juga 39/39).
  `node --check` semua game/src/*.js OK.
- Angka gameplay tidak berubah (damage/frame data/timer/meter gain sama).

## Verifikasi visual (CDP real-time, chrome-headless-shell, 1280x720)
- Script: /tmp/char-shots/cdp-shot.mjs (+ cdp-url.mjs untuk contact sheet).
  Chrome /opt/meta-chromium/chrome TIDAK bisa start di VM ini
  ("Hatch WebGL domain policy is required"); yang jalan adalah
  playwright chrome-headless-shell.
- Shot perbandingan (worktree, BUKAN repo utama):
  - shots-v2/1-select.jpg — 4 bust baru: bandana+scar RUST, visor+spike
    VOLT, masker+eyeliner+ponytail MIRA, janggut+plontos BRUNO — semua
    terbaca di ukuran kartu.
  - shots-v2/2-fight.jpg — RUST vs VOLT: wajah + jaket/rantai + hoodie/
    petir terbaca; health bar border emas + tick; combo "7 HITS" 54px +
    "ON FIRE" + api (overlap api-teks diperbaiki, kini bersih).
  - shots-v2/3-super.jpg — RUST WRECKING BALL mid-air, damage "25".
  - shots-v2/4-ko.jpg — results: RUST WINS, GRADE A SCORE 247 (sama
    seperti v1 — gameplay tak berubah), VOLT terbaring KO.
  - shots-v2/0-contact.jpg — contact sheet: baris idle keempat fighter
    (VOLT jelas paling ramping, BRUNO paling besar + bungkuk, siluet
    beda tanpa warna) + pose jab/hit/taunt/KO.
- Semua shot: 0 console error/exception (sempat 1 ReferenceError
  `armSwing` hilang saat rewrite — tertangkap CDP, diperbaiki, commit
  ae09088, re-shoot 0 error).

## Yang masih kurang (jujur)
- Mata di ukuran bust kecil (62px HUD) masih berupa titik menyala —
  detail alis/mulut baru terbaca di kartu select (150px), bukan di HUD.
- Pose super RUST di shot 3 tertangkap mid-lompat; kedua tinju overhead
  kurang menonjol karena badan sedang airborne + aura menutupi lengan.
- MIRA taunt (hair flip) di contact sheet terbaca tapi kecil; ponytail
  hanya jelas dari belakang.
- BRUNO KO di contact sheet terpotong tepi kanan (artefak posisi sheet,
  bukan game — di shot ko asli VOLT yang KO dan tampil penuh).

## Catatan proses
- Recorder kit TIDAK bisa start untuk bounty ini: `makefun record`
  menolak HTTP 400 — "does not take recorded transcripts: its entries
  upload their transcripts (a bundle or loose files)". Jadi tidak ada
  recorded session; kerja dicatat via commit + file ini. (Lihat
  /tmp/record-char.log.)
- File yang disentuh HANYA: game/src/render.js, game/src/fighter.js.
  select.js/results.js dan semua file lain tidak disentuh.
