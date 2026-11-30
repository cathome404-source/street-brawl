# FIX3 Track B — Tinju super + torso/lengan (fix3/fist-torso)

Basis: v3 HEAD `62457f6` (repo cathome404-source/street-brawl).
Worktree: `wt3-fist`, branch `fix3/fist-torso`.
`makefun record` TIDAK dicoba (ditolak HTTP 400 untuk bounty ini, sesuai spec).

## Yang diubah (HANYA `game/src/render.js`, wilayah lengan/tinju)

1. Helper lokal `fist(x, y, r, a)` — digambar di dalam `drawFighter`,
   tepat sebelum blok jab/super. Tinju digambar dalam ruang lokal
   ter-rotasi (buku jari menghadap arah pukulan, `punchAng + 1.57`):
   - badan elips (bukan lingkaran) + **3 tonjolan buku jari** di tepi
     atas (radius 0.40–0.45r, menonjol ~10 px pada r=19),
   - **garis pemisah jari** (2 garis gelap antar buku jari),
   - **outline gelap** gaya cel (rgba(60,20,10,0.45), lw 2) mengikuti
     siluet badan + buku jari,
   - **cel-shadow bawah** (elips gelap 0.28) + **highlight atas**
     (`pal.light`),
   - **ibu jari** (elips kecil di sisi bawah-kanan),
   - **garis sarung tinju** (`pal.extra`, melintang di sisi pergelangan).
2. Kedua tinju pose super RUST memakai helper ini:
   - tinju utama (`fistR` 19 saat super, 14 saat jab — jab ikut
     membaik lewat jalur kode yang sama, tanpa biaya byte tambahan),
   - tinju belakang super (r=16, `reach-30, punchY-18`).
   Blok `arc` lingkaran polos + busur `pal.extra` lama dihapus.
3. Torso/lengan (dalam budget): **crescent cel-shadow gelap**
   (rgba(0,0,0,0.25), elips 13×6) di bawah deltoid depan
   (`shW*0.44, shoulderY+24`) — bahasa shading yang sama dengan
   crescent torso v3. Tidak ada gambar ulang torso.
4. TIDAK disentuh: blok kaki (~baris 344–470, track A), file lain,
   angka gameplay, staging shot, HUD, arena.

## Byte

- `game/src/render.js`: 45.579 → 46.344 byte = **net +765 byte**
  (batas track +4.000; margin dossier v3 8.300 → sisa ~7.535).
- Tidak ada file baru di `game/`.

## Verifikasi

- `node --check game/src/render.js`: OK.
- Harness (repointed ke worktree, `/tmp/harness-wt3fist.mjs`):
  **207 passed, 0 failed**.
- Screenshot dari server worktree sendiri port **8092**
  (shoot `harness-v2/shoot.mjs` repointed; satu 404 favicon di tiap
  shot, sama seperti baseline — bukan error game):
  - `shots-fist/shot-super.jpg` — `?shot=super`, 3,5 dtk.
  - `shots-fist/shot-fight.jpg` — `?shot=fight`, 7,6 dtk.
  - `shots-fist/shot-super-16.jpg` — `?shot=super`, 1,6 dtk
    (tinju super pada ekstensi penuh, sebelum angka damage muncul).
  - `shots-fist/cmp-fist-v3.png` vs `cmp-fist-v4-final.png` —
    perbandingan sebelum/sesudah, crop sama (x 560–820, y 300–500,
    3x). Baseline v3 diambil dari server port 8093 (repo `62457f6`).

## Yang terlihat di zoom tinju super

- Pada 1,6 dtk (ekstensi penuh): tinju utama RUST terbaca sebagai
  tinju — tepi atas bergelombang 3 buku jari dengan outline tegas,
  garis sarung merah melintang, shadow bawah + highlight atas.
  Jelas berbeda dari lingkaran krem polos v3 (bandingkan
  `cmp-fist-v3.png` vs `cmp-fist-v4-final.png`).
- Tinju belakang super ikut berbentuk (buku jari + outline), tapi
  sebagian tertutup tinju utama — wajar, itu tinju sekunder.

## Kekurangan jujur yang tersisa

- Pada timing kanonik shot 3 (3,5 dtk) angka damage "25" menutupi
  tinju utama — tinju baru paling terbaca di 1,6 dtk. Ini staging
  shot (tidak boleh diubah per spec §0), bukan cacat gambar.
- Garis pemisah antar buku jari tipis di skala game (2 px) — siluet
  bergelombang yang paling membawa keterbacaan, bukan garisnya.
- Ibu jari hanya tonjolan kecil di sisi tinju; dari sudut ini tidak
  sejelas buku jari.
- Tinju super MIRA/BRUNO dan tinju guard masih lingkaran polos
  (di luar wilayah track ini).
