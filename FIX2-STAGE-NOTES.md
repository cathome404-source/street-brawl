# FIX2-STAGE-NOTES — TRACK 3: stage detail + KO clamp

Branch: `fix2/stage-koclamp` (basis `fbeb5b2`). File disentuh: `game/src/stage.js`,
`game/src/rounds.js` saja. Angka gameplay tidak berubah.

## 1. Penonton lebih terbaca di contact sheet

Perubahan (`stage.js`, commit `dd88033`):
- Torso penonton kini berwarna baju terang (palet 8 warna neon game:
  `#ffd23f #38e1ff #ff7a3c #ff5ea8 #7dff5e #f5f5f5 #c86bff #ff2e63`,
  bergilir per indeks), kepala warna kulit (3 tone), topi/hoodie ikut warna
  baju — sebelumnya semua `#08080f` di atas gedung `#0b0e22` (tak terbaca).
- Lengan terangkat: peluang 0,28 → 0,45, garis 5 → 6 px, lift 6 → 8 px
  (18 px saat cheer); 20% penonton angkat KEDUA tangan (`arm2`).
- HP menyala lebih besar: 7×10 px → 11×16 px, glow 8 → 14, peluang 0,30 → 0,45.
- Lompatan idle: tiap penonton punya `hop` 4–14 px (sebelumnya lompat hanya
  saat `cheerT`, ~0 px di still) — tinggi penonton bervariasi di frame diam.
- Posisi lebih tersebar: x `60+i*76+rand*30` → `44+i*76+rand*44`,
  tinggi `52+rand*22` → `48+rand*30`.
- Bukti: `shots/2-fight.jpg` + `shots/4-ko.jpg` — deret penonton warna-warni
  (baju kuning/hijau/oranye/pink/biru, lengan terangkat, HP menyala) terbaca
  di ukuran penuh DAN di contact sheet 256×144 (cek `/tmp/contact-wt2.png`):
  baris penonton tampil sebagai deret titik warna di sepanjang bawah frame.

## 2. Siluet orang di jendela diperbesar

Perubahan (`stage.js`, commit `dd88033`):
- Jendela berisi orang diperbesar saat dibuat: w 8–16 → 16–20 px,
  h 10–21 → 20–24 px, selalu hangat (`warm=true`).
- Siluet digambar lebih besar: kepala r `min(3,5, w*0,28)` → `min(6, w*0,3)`,
  badan `w*0,56` → `w*0,66` lebar, kontras `#14101f` di atas `#ffd76a`.
- Frekuensi naik: layer MID 70% → 90% (1 orang, 50% orang ke-2 per gedung);
  layer NEAR kini juga 60% (sebelumnya 0 — hanya MID).
- Bukti: crop zoom `2-fight.jpg` daerah x200–340 y380–480 — siluet kepala
  bulat + bahu gelap JELAS di dalam jendela kuning hangat (~x290 y430,
  kepala ~6 px). Sebelumnya 3–4 px, tak terverifikasi.

## 3. Label GYM / RAMEN — verifikasi posisi dulu, baru geser

- **GYM: klaim EVAL-v2 §1 SALAH.** Diukur dari kode: pelat combo kiri
  (`render.js drawComboCounter`) `bx=18, w=220` → berakhir x=238, y244–340.
  Neon GYM di `x=220, y=300` → huruf G (x220–236) BERADA DI BAWAH pelat
  (fill `rgba(8,8,16,0.72)`). Terbukti di crop `2-fight.jpg` v2.1: G redup
  tepat di balik tepi kanan pelat. Perbaikan (file saya = stage.js):
  GYM `x 220 → 256` (pelat berakhir 238, jeda 18 px); refleksi lantai GYM
  ikut `x 220 → 256`. Pelat combo tidak disentuh (bukan file track ini).
- **RAMEN: klaim "bersinggungan tipis" TIDAK terbukti di still.** Diukur:
  RAMEN `x=30, y=420, size 26` → glyph y407–433, berakhir x~115; poster
  sobek `(96,470,54,72)` → atas y470. Celah vertikal ~37 px, tidak bersentuhan
  (crop v2.1 mengonfirmasi). Tetap digeser sebagai margin aman:
  RAMEN `y 420 → 406` (celah jadi ~49 px; aman dari pelat combo bawah y372).
- Bukti: `shots/2-fight.jpg` + `shots/4-ko.jpg` baru — "GYM" hijau utuh di
  kanan pelat combo, "RAMEN" jauh di atas poster sobek.

## 4. KO clamp — fighter KO di tepi arena

Akar masalah: clamp-x di `fighter.js` ada di akhir `updateFighter`, tapi
state KO `return` lebih awal — fighter KO meluncur via `kbVx` (sampai
~600 px/dtk) tanpa clamp sama sekali. File track ini hanya `rounds.js`,
jadi clamp dipasang di sana:
- `clampKoLoser(f)`: jangkauan jatuh `reach = f.height + 36`; bila
  `facing=1` (tubuh rebah ke kiri) `x >= reach`, bila `facing=-1`
  `x <= 1280-reach`; plus penjaga `x` di `[24, 1256]`.
- Dipanggil di `endRound` (langsung saat KO) DAN tiap frame `updateRounds`
  selama `roundEnd` (menahan luncuran `kbVx` + dorongan gap-push).
  Hanya untuk `reason ko / double-ko` (keduanya di-clamp); `time` tidak
  disentuh. Spawn/jarak arena normal tidak berubah.
- Margin: H+24 awal ternyata kurang — spike rambut VOLT mencapai ~H+31
  (dihitung dari `drawFace`: spike ke `x=-1,07r, y=-1,6r`, diputar lean
  −1,45 rad). Bukti piksel: clamp H+24 masih memotong ujung spike
  (piksel VOLT di x=0 dan x=1279). Margin dinaikkan H+36 (commit `2bcf1bb`).
- Bukti logika (Node, modul asli, `/tmp/koclamp-test.mjs`): KO tepi kiri
  p2.x 150 → clamp 264, tepi kepala x=5; KO tepi kanan p2.x 1130 → clamp
  1016, tepi kepala x=1275. **BOTH EDGES PASS.**
- Bukti piksel (CDP real-time, copy `/tmp/edgeko` dari worktree + skrip demo
  `edgekoL/edgekoR` di copy saja — worktree tidak disentuh):
  `shots/edgeko-left.jpg` / `shots/edgeko-right.jpg` — scan piksel warna
  VOLT: kiri x=11..139, kanan x=1140..1268 (sebelum perbaikan: 0 dan 1279).
  Crop zoom: kepala + visor + spike + lengan + kaki VOLT utuh di dalam
  frame di kedua tepi.

## Verifikasi

- `node --check game/src/stage.js game/src/rounds.js` — OK.
- Harness regresi (impor di-repoint ke worktree, `/tmp/harness-wt2.mjs`):
  **201 passed, 0 failed**.
- Screenshot S7 (CDP real-time, Chromium headless, serve worktree :8091):
  `shots/2-fight.jpg` (133.743 B, `?shot=fight`, 7,6 dtk),
  `shots/4-ko.jpg` (145.934 B, `?shot=ko`, 15,0 dtk) — satu-satunya console
  error: 404 favicon (dikenal). Staging S7 utuh (combo 7 HITS, crate, mobil,
  timer jalan).
- Dampak dossier: stage.js +47/−23, rounds.js +16 → ~+1,6 KB teks,
  jauh di bawah margin 15.774 byte.
- `makefun record` TIDAK dicoba (ditolak HTTP 400 untuk bounty ini).
