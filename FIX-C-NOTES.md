# FIX-C NOTES — Track C: efek + frame K.O. + shot 4 real
Branch: `fix/effects-ko` (dari e540482). Executor: subagent Track C, 30 Nov 2026.
Tugas: FIX-SPEC.md Track C (1–5). JANGAN submit — prereview ke parent/koordinator.

## Recorder: TIDAK BERLAKU untuk bounty ini
`node cli/makefun.mjs record --competition best-two-player-fighting-game-20261129-1200`
ditolak server: **HTTP 400 — "does not take recorded transcripts: its entries
upload their transcripts (a bundle or loose files)"**. Kompetisi ini pakai bundle,
bukan recorded transcripts, jadi tidak ada recording untuk di-seal. Sesi ini
tercatat sebagai transcript subagent biasa; koordinator yang membundel saat submit.
(`record-arena.log` / `record-char.log` track lain juga kosong — alasan sama.)

## Yang diubah (hanya 4 file — merge bersih)
- `game/src/effects.js`
- `game/src/rounds.js`
- `game/src/shots.js`
- `game/src/main.js` (wiring minimal — lihat bawah)

### Commit 1 — 4ee0691 (effects.js + rounds.js)
**effects.js**
- Burst radial 2 lapis: inti putih-kuning membesar + cincin oranye tebal + cincin
  kuning tipis di luar + 14/9 garis percikan + bintang 6-arah di tengah.
  Life 0.28 → 0.38 dtk.
- Spark bintang 6-arah (dulu 4-arah), ukuran 16 → 20, +7 percikan garis.
- Debu 2 ukuran: puff kecil padat + billow besar samar (40% besar).
- Afterimage: life 0.28 → 0.5 dtk, cap 8 → 12 (jejak dash/serangan berat
  lebih panjang, terbaca di frame diam).
- Callout: font 64 → 70px, sweep 68 → 76px; **"PARRY!" selalu emas**
  (override di showCallout, apa pun warna yang dikirim caller).
- `spawnParryBurst()` baru: burst emas (inti + cincin + bintang emas).
- Aura super lebih kaya: lidah api/listrik 2 warna (7 luar warna fighter +
  5 dalam warna kedua terang) + 12 ember naik (deterministik dari jam) +
  glow pool 3 lapis di lantai bawah fighter. Label "MAX" di HUD TIDAK
  disentuh — itu milik Track A (render.js).
- `drawKoResultStrip()` baru: strip hasil ringkas di bawah banner K.O.
  (pemenang + skor + grade + skor angka + mini-stat head-to-head).
**rounds.js** (hanya timing/hold — logika round/timer/skor tidak berubah)
- `ROUND_END_FINAL_SECONDS = 4.5`: round yang MEMUTUSKAN match menahan
  banner + pose KO 4.5 dtk (game-time), bukan 2.2 dtk. Round lain tetap 2.2 dtk.
  Field baru `r.roundEndSeconds`; banner life ikut hold yang sama.

### Commit 2 — 32a84b9 (main.js + shots.js)
**main.js — wiring minimal (5 titik, semua terdokumentasi di kode)**
1. `demoScripts["shot-ko"]` ditulis ulang (lihat bawah).
2. resolveHit dibungkus: `kind === "parry"` → `fx.spawnParryBurst()` di dada
   defender (combat.js hanya tahu spark biru; burst emas ditambah di sini).
3. `trySuper()`: `fx.addAfterimage(attacker)` + damage number super 56 → 64px.
4. Staging shot-ko (hanya saat `?shot=ko` + roundEnd KO): `stage.cheerT`
   ditahan ≥1.2 + `excitement = 1` + debu KO di-respawn tiap 0.35 dtk di atas
   loser — preseden S7 (mobil dipaksa ke frame). Tidak berpengaruh ke play normal.
5. `render()`: `drawKoStripIfNeeded()` — strip hanya saat KO yang memutuskan
   match (grade dihitung via `computeGrade`, sudah diimpor sebelumnya).
**shots.js** — komentar `?shot=ko` diperbarui (momen KO + hold 4.5 dtk);
preset tetap `{ p1Wins: 1, round: 2 }`.

**Autopilot ?shot=ko baru (back-and-forth, round 2, P1 unggul 1-0):**
P2 counter (jab masuk startup kick P1) → P2 jab + kick bersih → P1 jab bersih
→ P1 block (tekan 0.15 dtk sebelum hit) → P1 parry → P1 counter (jab masuk
startup kick P2) → P2 parry → P2 block → P2 super LIGHTNING FLURRY (25) →
P1 super WRECKING BALL (25) → finishing kick KO, 2-0. KO di fight t≈8.2.

## Hasil harness (rebuilt — file S3/S4/S5 asli hilang bersama /tmp)
`harness-fx/harness.mjs` (di luar repo, impor modul worktree langsung):
**154/154 LULUS** — combat (jab 8/kick 14/chip 1/counter 12/parry stun 0.5/KO/
whiff/kombo/hitstop/slow-mo), rounds (intro→fight, timer, KO hold 2.2 non-final
vs 4.5 final, TIME UP menang/seri, DOUBLE K.O., best-of-3 2-1, rematch,
meter antar-round), meter (gain semua sumber, 4 super + damage benar, whiff
simpan meter, super KO, taunt, crate+pickup), efek baru (burst 2 lapis, parry
emas, debu 2 ukuran, afterimage 0.5 dtk/cap 12, aura + strip tanpa throw),
dan koreografi shot-ko (semua kolom > 0 kedua sisi — lihat bawah).
Angka gameplay TIDAK berubah (damage, frame data, meter gain, timer).

## Verifikasi visual (CDP real-time, playwright chromium-1255, 1280x720 JPEG q85)
Server: `node serve.ts` di wt-fx (:8080). Satu-satunya console error di semua
capture adalah 404 favicon — bukan error game. Perbandingan v1 vs v2:
- **Shot 4 (KO) — v2 `shots-c/ko-15000.jpg` vs v1 `screenshots/4-ko.jpg`:**
  v1 = results murni, kolom VOLT semua 0. v2 = banner **"K.O.!"** besar +
  "RUST WINS THE ROUND" + VOLT terbaring + debu + strip
  "★ RUST WINS 2 — 0 · GRADE B · SCORE 177" + "DMG 60 — 48 · HITS 4 — 8 ·
  PARRY 1 — 1 · SUPER 1 — 1". Jendela banner: ~13–17 dtk wall (difoto 13/15/17 dtk,
  semua masih banner); results muncul ~19 dtk. **Capture yang direkomendasikan
  koordinator: `?shot=ko` pada 15.000 ms.**
- **Tabel results v2 (`shots-c/ko-19000.jpg`) — SEMUA kolom berisi kedua sisi:**
  DMG 60/48, MAX COMBO x1/x3, HITS 4/8, BLOCKS 1/1, PARRIES 1/1, COUNTERS 1/1,
  SUPERS 1/1, ROUNDS 2/0; GRADE B SCORE 177 (cocok hitungan tangan
  60+10+40+15+52). Persis sama dengan prediksi harness.
- **Parry emas:** `shots-c/ko-parry-5500.jpg` — callout "PARRY!" sapuan EMAS +
  "PUNISH WINDOW". `shots-c/ko-parry-6500.jpg` — "COUNTER!" + damage "12" kuning.
- **Shot 3 (super) — v2 `shots-c/super-3500.jpg` vs v1 `screenshots/3-super.jpg`:**
  aura v2 lebih kaya (lidah api 2 warna + glow lantai oranye + cincin), damage
  "25" lebih besar (64px), flash tetap kecil (arena/hujan/penonton terbaca).
- **Shot 2 (fight) — v2 `shots-c/fight-7600.jpg` vs v1 `screenshots/2-fight.jpg`:**
  staging S7 UTUH (combo 7 HITS + damage "14" + mobil lewat + headlight +
  pickup + debris, timer 55, meter P1 0.54). Burst tidak terlihat di frame ini
  di v1 maupun v2 — kick terakhir mendarat ~0.5 dtk game-time sebelum capture
  (burst life 0.38 dtk); tidak dikejar karena mengubah timing staging S7
  berisiko lebih besar daripada manfaatnya.
- `main.ts` 2x byte-identik: OK (`diff -r /tmp/out-c1 /tmp/out-c2` kosong).

## Yang masih kurang / batasan (jujur)
1. **Damage number** (ukuran + outline tebal + warna oranye super): render-nya
   di `combat.js` (`drawDamageNumbers`, ukuran 34/44) — DI LUAR file Track C,
   jadi TIDAK diubah. Yang berhasil: damage number super 56 → 64px (main.js)
   + warna sudah beda (putih normal / kuning counter di combat.js). Bila
   koordinator mau, satu edit kecil di `combat.js` (strokeText + 34→40/44→52)
   menyelesaikan ini tanpa konflik (tidak ada track lain yang menyentuh combat.js).
2. **Spark block biru vs parry emas:** parry kini emas penuh (callout emas +
   burst emas di atas spark biru combat.js); block tetap biru saja. Beda terbaca.
3. Label nama "RUST" sedikit tertutup sapuan banner K.O. — sudah ada sejak S4,
   diterima sebagai minor.
4. Shot 2 efek tidak lebih padat dari v1 di frame diam (alasan di atas); shot 3
   dan 4 yang membawa peningkatan visual track ini.
5. Winner pose = idle (pose menang khusus milik Track A di render.js).

## File bukti
- `shots-c/ko-15000.jpg` — shot 4 v2 (banner K.O.! + strip), capture rekomendasi
- `shots-c/ko-19000.jpg` — results v2, semua kolom berisi
- `shots-c/ko-parry-5500.jpg` / `ko-parry-6500.jpg` — PARRY! emas / COUNTER!
- `shots-c/super-3500.jpg` — super v2 (aura kaya)
- `shots-c/fight-7600.jpg` — fight v2 (staging S7 utuh)
- `shots-c/ko-13000.jpg`, `ko-17000.jpg` — jendela banner KO
- `shots-c/super-5000.jpg` — super pasca-momen
- `../harness-fx/harness.mjs` + `../harness-fx/shoot.mjs` — harness + CDP shooter
