# FIX3-LEGS-NOTES — Track A (kaki), fix round 3

Bounty: best-two-player-fighting-game-20261129-1200 ($100). Basis: v3 HEAD 62457f6.
Branch: `fix3/legs`, worktree `wt3-legs`. Selesai 30 Nov 2026 ~11:45 WIB (batas 14:30).
Poster SF2 (`refs/sf2-full-body-portraits.jpg`) dilihat sebelum coding: paha quad
berotot, betis ber-bulge, cel-shadow tegas, boot ber-shading. `makefun record` TIDAK
dicoba (ditolak HTTP 400 untuk bounty ini, per FIX-SPEC-3 §5).

## Net byte

| File | Sebelum | Sesudah | Net |
|---|---|---|---|
| game/src/render.js | 45.579 | 46.527 | +948 |
| game/src/fighter.js | 7.204 | 7.205 | +1 |
| **Total track** | | | **+949** (batas +4.000) |

Tidak ada file baru di game/. Tidak ada warna baru — hanya palet `pal` yang sudah ada
+ overlay putih/hitam alpha (gaya cel-shadow v3).

## Yang diubah

`game/src/render.js` — HANYA blok kaki di `drawFighter` (baris ~392–465 v3).
Satu helper lokal `leg(cx, lf, rt)` menggambar satu kaki lengkap dan dipakai di SEMUA
pose (idle/walk/jump/kick/KO/taunt/super + portrait select + results), jadi satu
perbaikan mencakup semua pose:
- Paha: elips utama + tonjolan quad depan (elips kedua, menonjol ke depan) +
  highlight quad + cel-shadow dalam/belakang (crescent gelap).
- Lutut: bayangan gelap kecil di bawah lutut (transisi, bukan garis).
- Betis: bulge gastrocnemius (elips kedua) + highlight betis + ankle mengecil
  (rect sempit) — kaki tidak lagi tabung lurus; celah paha–sepatu v3 ikut tertutup.
- Boot: `roundRect` + highlight atas + strip sol warna `pal.accent`; lebar per
  fighter (BRUNO 36 / normal 32 / MIRA 26 ramping).
- Kaki tendang (kick startup/active, super MIRA): elips paha horizontal + cel-shadow
  + boot roundRect ber-shading (sebelumnya `fillRect` datar).
- Detail lutut VOLT/BRUNO (cyan `#0ea5c9` / abu `#3a3f46`, bawaan v3) dipindah dari
  paha atas ke lutut sebagai bantalan lutut datar — di posisi v3 ia terbaca seperti
  dua titik menyala di paha.
- Perbedaan per fighter lewat `legBulk`/`muscle` yang sudah ada: BRUNO paling tebal,
  RUST kekar sedang, MIRA ramping + boot ramping, VOLT paling atletis.

`game/src/fighter.js` — HANYA param kaki (`visual.legBulk`): RUST 1.06→1.10,
MIRA 0.9→0.92, BRUNO 1.16→1.22; VOLT tetap 0.84. Visual saja (hurtbox pakai
`width`, tidak berubah). Tidak ada angka gameplay yang disentuh.

TIDAK disentuh: tinju super (~690–730), torso/lengan, stage/HUD/rounds/combat/
effects, staging shot. File lain di render.js tidak berubah.

## Verifikasi

- `node --check game/src/render.js` OK; `node --check game/src/fighter.js` OK.
- Harness repointed ke worktree (`/tmp/harness-wt3-legs.mjs`): **207 passed, 0 failed**.
- Screenshot dari server worktree sendiri port **8093** (bukan :8080/:8091/:8092):
  md5 `src/render.js` yang disajikan == md5 disk, mengandung "FIX3 legs".
  `?shot=select` (3,0 dtk), `?shot=fight` (7,6 dtk), `?shot=ko` (15,0 dtk).
  Satu 404 console per shot = favicon (tidak ada favicon di game).
  - CATATAN: batch shot pertama sempat terambil dari server :8091 milik proses lain
    (port sudah terpakai sebelum server saya start; md5 render.js yang disajikan
    berbeda dari disk). Batch itu DIBUANG; semua bukti di bawah adalah batch kedua
    dari :8093 yang md5-nya terverifikasi sama dengan disk. Server :8093 sudah
    dimatikan setelah capture.

## Bukti (work dir, tidak di-commit ke repo)

- `wt3-legs/shots-legs/1-select.jpg` — keempat fighter full-body, kaki baru.
- `wt3-legs/shots-legs/2-fight.jpg` — VOLT vs RUST in-fight.
- `wt3-legs/shots-legs/4-ko.jpg` — K.O.! + strip hasil, staging sama seperti v3.
- `wt3-legs/shots-legs/zoom-select-rust.jpg` — RUST: highlight quad, bayangan
  bawah lutut, bulge betis, ankle mengecil, boot strip kuning.
- `wt3-legs/shots-legs/zoom-select-volt.jpg` — VOLT: paling ramping, bantalan
  lutut cyan kini di lutut (bukan di paha), boot strip kuning.
- `wt3-legs/shots-legs/zoom-select-mira.jpg` — MIRA: ramping, boot ramping strip
  hijau (`pal.accent`).
- `wt3-legs/shots-legs/zoom-select-bruno.jpg` — BRUNO: paha paling tebal, betis
  paling besar, boot paling besar strip kuning.
- `wt3-legs/shots-legs/zoom-fight-volt.jpg` — VOLT in-fight, definisi kaki sama.

## Kekurangan jujur yang tersisa

- Siluet kaki masih relatif lurus: definisi otot terbaca lewat shading (highlight
  quad/betis + cel-shadow + ankle mengecil), bukan lewat perubahan besar bentuk
  luar. Tonjolan quad menonjol ~2–3 px dari tepi paha — terlihat di zoom, samar
  di ukuran layar penuh.
- Highlight quad masih berupa oval pucat di atas celana gelap; di zoom BRUNO/RUST
  ia bisa terbaca sebagai bercak terang, bukan volume otot yang terpahat.
- Pose KO: fighter KO sebagian tertutup strip hasil / keluar frame di shot KO,
  jadi kaki pose KO tidak bisa dinilai penuh dari shot itu (kaki KO memakai helper
  yang sama, jadi kodenya identik — hanya bukti visualnya yang terbatas).
- Tinju super RUST masih blobby — itu Track B, bukan track ini.
