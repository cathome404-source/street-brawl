# FIX2-IMPACT-NOTES — TRACK 1 (impact di frame diam)

Bounty: best-two-player-fighting-game-20261129-1200. Basis v2.1 `fbeb5b2`.
Branch: `fix2/impact` (worktree `wt2-impact`). JANGAN merge/submit dari sini.

## Ringkasan

Cover `?shot=fight` kini membekukan momen impact: burst radial + damage
number besar + sapuan warna merah + callout COUNTER! tertangkap di frame
yang sama dengan crate pecah + mobil lewat. Timing gameplay normal TIDAK
berubah (semua perpanjangan life hanya aktif saat `?shot=` via `fx.shotHold`;
default burst tetap 0,38 dtk). Angka damage TIDAK berubah (kick 14,
counter x1.5 = 21 — angka 21 itu 14 x 1.5, bukan angka baru).

## Item 1 — Burst tertangkap di frame diam

- `effects.js`: `spawnImpactBurst` life 0,38 -> 1,4 dtk bila `fx.shotHold`
  (mode shot saja); star spark 0,24 -> 0,9 dtk. `spawnParryBurst` 0,34 ->
  1,2 dtk bila shotHold. Default (non-shot) tidak berubah.
- `main.js`: `fx.shotHold = true` saat `?shot=`; `shotFreeze` — begitu
  `shotName === "fight"` dan `demoT >= 5.1` dan ada burst aktif, `update()`
  hanya menjalankan `updateStage` lalu return: fighter/burst/damage number
  membeku, tapi stage tetap hidup (mobil terus jalan, hujan turun). Jadi
  jendela capture lebar, bukan hitungan milidetik.
- `main.js` staging: langkah baru di `shot-fight` t=4.42
  `startAttackSafe(p2, "kick")` — kick VOLT (startup 8f) masih startup saat
  kick RUST (startup 11f, dari t=4.3) mendarat ~t=4.49, jadi kick terakhir
  adalah HEAVY COUNTER (damage 21, callout COUNTER! + sweep merah).
  Crate + mobil tidak digeser (crate pecah dari kick yang sama, mobil
  aktif t=4.55 seperti v2.1).
- `combat.js`: bila `fx.shotHold`, tiap hit yang connect menghapus damage
  number + burst lama (`damageNumbers.length = 0; fx.bursts.length = 0`)
  supaya frame beku hanya berisi momen terakhir (sebelum ini angka "8"
  jab lama + cincin burst lama ikut membeku di frame).
- Bukti: `shots-impact/fight3-7600.jpg` — cincin oranye + garis radial +
  inti bintang putih di kanan (crop `shots-impact/crop-burst.jpg`);
  frame identik di `fight3-9000.jpg` (jendela capture >= 1,4 dtk).

## Item 2 — Sapuan warna layar-penuh saat counter berat / parry

- `effects.js`: `fx.triggerSweep(color, seconds)` baru + field `fx.sweep`;
  digambar di awal `drawEffects`: tint layar-penuh alpha 0,16 + bar atas/
  bawah (70px, gradasi, alpha 0,32). Fighter/HUD/teks tetap terbaca
  (transparan, pusat layar bersih).
- `combat.js`: heavy counter -> `triggerSweep("#ff2e63", shotHold ? 1.2 : 0.7)`;
  parry -> `triggerSweep("#ffd23f", shotHold ? 1.2 : 0.7)` (emas).
- Bukti: fight3-7600 — wash merah di seluruh frame + bar merah atas/bawah;
  `shots-impact/ko-parry-6000.jpg` (`?shot=ko`, 6.000 ms) — "PARRY!" +
  "PUNISH WINDOW" + burst emas + wash emas.

## Item 3 — Damage number lebih besar + kontras

- `combat.js`: normal 40 -> **48px**, heavy 52 -> **62px** (super tetap
  64px, di `main.js`, tidak diubah); outline `strokeText` 5px rgba(0,0,0,
  0.85) -> **8px rgba(0,0,0,0.95)**, digambar SEBELUM fill (fill tidak
  lagi tertutup stroke); `shadowBlur` 14 -> 16; chip 26 -> 30px.
  Counter tetap kuning `#ffd23f` (fill) + glow oranye; normal putih.
  Angka damage tidak berubah. Life number di shotHold 1,2 dtk
  (normal 0,9 dtk) supaya masih penuh saat freeze.
- Bukti: crop-burst — "21" kuning 62px, outline hitam tebal, terbaca
  jelas di atas jaket merah RUST; di contact sheet 256x144
  (`shots-impact/contact.jpg`) "21" + burst tetap terbaca.

## Item 4 — Staging cover + S7 tetap hijau

- Capture rekomendasi (koordinator, saat re-stage final):
  `?shot=fight`, wait **7.600 ms** (terverifikasi identik sampai 9.000 ms
  karena freeze; mobil bergerak di antara keduanya, impact tetap sama).
- S7 di fight3-7600: combo "7 HITS" + "ON FIRE" ✓, damage "21" ✓,
  mobil lewat + headlight beam di tengah arena ✓, crate pecah + debris +
  pickup "+" hijau di kanan bawah ✓, timer 55, ROUND 1, meter P1 ~0,54,
  footer P1/P2 lengkap ✓.
- Tidak regresi: `?shot=super` 3.500 ms ("WRECKING BALL", "25", aura —
  sama seperti v2.1) dan `?shot=select` 3.000 ms (4 kartu utuh; artefak
  "Â" di baris kontrol sudah ada sejak v1 — jatah Track 2, bukan track ini).

## Verifikasi

- `node --check` effects.js, combat.js, main.js: OK.
- Harness: salinan repoint ke worktree + asersi ukuran diperbarui
  (48/62px) + 6 asersi baru (shotHold burst 1.4, shotHold parry 1.2,
  burst normal tetap 0.38, sweep merah heavy-counter, sweep emas parry,
  sweep hilang setelah life habis):
  `node /tmp/harness-impact/harness.mjs` -> **207 passed, 0 failed**
  (201 asli + 6 baru). Salinan harness terpatch:
  `harness-v2/harness-impact.mjs` — koordinator harap pakai asersi ini
  saat merge (harness-v2/harness.mjs bersama masih berisi 40/52px).
  Tiga asersi lama yang merah sebelum di-update hanya soal ukuran baru
  (bukan regresi gameplay); angka gameplay (damage/frame data/meter)
  tidak ada yang berubah — harness menguncinya dan tetap hijau.
- Dossier: total sumber (game/src + main.ts + index.html) 147.998 ->
  **149.683 byte (+1.685)**; teks dossier v2.1 148.066 -> ~149.751,
  masih **~14.089 di bawah cap 163.840**.
- File disentuh (hanya ini): `game/src/effects.js`, `game/src/combat.js`,
  `game/src/main.js`. `shots.js` tidak perlu diubah.

## Commit (branch fix2/impact)

- `b013538` effects.js: shotHold burst life + sweep
- `e3dd072` combat.js: damage number 48/62px + sweep trigger
- `2ceaf76` main.js: shotHold flag + freeze + counter staging
- `da948b4` sweep lebih kuat + dmgnum life shotHold 1,2 dtk
- `583ff54` combat.js: clear stale number/burst tiap hit (shotHold)
- (NOTES ini, commit berikut)

## Yang TIDAK dikerjakan (di luar track)

- Redraw SF2 / label / penonton / jendela / mata bust / pose super / "Å"
  (Track 2), KO clamp (Track 3), GitHub About/LICENSE (sudah beres v2.1).
