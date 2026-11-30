# FIX-B NOTES — Track B (arena), fix round "ALLEY KINGS"

Bounty: best-two-player-fighting-game-20261129-1200. Worktree
`wt-arena`, branch `fix/arena`, base e540482. HANYA `game/src/stage.js`
diubah (397 insertions, 43 deletions) — tidak ada file lain disentuh.
Commit: lihat `git log` di bawah.

## Yang diubah (semua di stage.js)

1. **Skyline 3 lapis lebih dalam**
   - Jendela bervariasi: ukuran 8–16 px lebar × 10–21 px tinggi (dulu
     seragam 11×15), ~25% jendela gelap, warna hangat/dingin acak.
   - Lapis tengah: 1–2 jendela menyala berisi siluet orang yang menonton.
   - Lapis jauh: lampu merah antena kini BERKEDIP (sin per gedung +
     phase acak); beberapa gedung jauh dapat tangki air di atap.
   - Lapis dekat: props atap per gedung — unit AC outdoor (kotak +
     kipas), pipa ventilasi, antena TV — plus kabel listrik melintang
     yang melengkung (sag) antar atap.
2. **Neon baru (original, warna beda)**
   - `BAR` magenta #ff5ea8 di (600,150) — tengah atas, jauh dari timer,
     banner, dan label nama.
   - `GYM` hijau #4dff88 di (220,300) — flicker TAK TERATUR (drop-out
     ~16% slot waktu). Posisi awal (66,300) ternyata tertutup pelat
     combo "7 HITS" (x 18–208, y 248–340) di shot fight — dipindah ke
     x=220 setelah verifikasi visual putaran 1.
   - Panah neon ungu #c86bff menunjuk ke bawah di (1150,424) — jauh
     dari crate (x 1188) dan label nama P2.
   - Refleksi neon di jalan ditambah untuk BAR + GYM.
3. **Props jalan**
   - Tong sampah logam (x 292) + hydrant merah (x 1010).
   - 2 poster sobek di tembok (kiri (96,470), kanan (1080,458)):
     kertas pudar + garis "teks" + sudut mengelupas.
   - Genangan: streak neon vertikal terang di tiap genangan + cincin
     cipratan hujan yang mengembang (2 per genangan, siklus waktu).
   - Uap lebih tebal (alpha 0,10 → 0,16, 3 lingkaran per puff) dari
     DUA titik: selokan (x ~420, 7 puff) + ventilasi dinding (x ~900,
     5 puff); puff berpilin menyamping saat naik.
4. **Penonton lebih variatif**
   - 4 tipe siluet: tinggi (+14), pendek (−12), topi (brim), hoodie.
   - ~28% mengacungkan tangan (lebih tinggi saat cheer); lompatan
     sorak naik 26 → 30 + jumpVar×16 (maks ~46); ~14% punya flash
     kamera (starburst putih 0,15 dtk tiap ~4 dtk, phase acak).
   - HP tetap ~30% penonton.
5. **Hujan 2 lapis + sampah beterbangan**
   - Jauh: 70 tetes tipis/lambat (alpha 0,20, lebar 1). Dekat: 45
     tetes tebal/cepat (alpha 0,42, lebar 2, panjang 18–32).
   - 3 lembar koran beterbangan di udara (y 380–540, spin cepat,
     bob naik-turun) di samping 6 kertas di jalan.
6. **TIDAK diubah (staging shot v1 aman)**
   - Posisi crate (1188/620 s52, 1204/568 s44, 18/620 s44), hitbox
     crate, timing mobil (carTimer 14, kecepatan 340 px/dtk,
     carX awal −260), angka gameplay apa pun.

## Commit

- `1cf9cea` — fix(arena): deeper skyline, new neon, street props,
  varied crowd, 2-layer rain (semua perubahan di atas).
- `15e2371` — fix(arena): move GYM neon clear of the combo plate +
  notes (GYM 66→220 + refleksi, setelah verifikasi visual).

## Harness / regresi

- `node --check game/src/stage.js` OK.
- Stage smoke harness baru `/tmp/stage-smoke.mjs` (rekreasi karena
  harness asli S3/S4/S5 — `combat-test`/`rounds-test`/`meter-test` —
  tersimpan di /tmp dan hilang saat VM restart; file-nya tidak ada
  lagi di mana pun di workspace): **21/21 lolos** — rain 2 lapis,
  steam 2 vent, kertas udara, carTimer 14, mobil lewat + wash 1,0,
  crate pecah + pickup, resetCrates, crowdCheer, determinisme.
- Harness asli 39/39 + 51/51 + 78/78 TIDAK bisa dijalankan ulang
  (skripnya hilang). Risiko dinilai minimal: diff hanya menyentuh
  `stage.js`; `combat.js`/`rounds.js`/`meter.js` dan semua angka
  gameplay tidak berubah (terverifikasi `git diff --stat` = 1 file).
  Koordinator dapat menjalankan ulang harness bila skripnya
  ditemukan/dibuat ulang.
- CDP real-time: 3 capture, **tanpa console error / exception**.

## Verifikasi visual (CDP real-time, headless shell, 1280×720 JPEG q85)

Shot perbandingan di `wt-arena/shots-compare/`:
- `2-fight-v2.jpg` (118.550 B) vs v1 `screenshots/2-fight.jpg`
  (107.823 B) — capture ?shot=fight 7,6 dtk, staging S7 utuh
  (combo 7 HITS + damage "14" + mobil lewat + beam + crate pecah +
  pickup hijau + timer 55).
- `1-select-v2.jpg` (160.021 B) vs v1 154.831 B.
- `4-ko-v2.jpg` (123.539 B) — ?shot=ko 11 dtk: banner "K.O.!" +
  VOLT terbaring + penonton melompat.

**Yang membaik vs v1 (terlihat di frame):** skyline jauh lebih padat
(jendela bervariasi ukuran/warna, bukan grid seragam); BAR + GYM +
panah neon tampil tanpa menabrak teks/HUD; poster sobek, tong
sampah, hydrant terbaca; genangan punya streak neon + cincin
cipratan; hujan lapis dekat terlihat sebagai garis lebih tebal/
panjang; uap lebih tebal di 2 titik.

**Yang masih kurang (jujur):**
- Variasi penonton (topi/hoodie/tinggi-pendek) halus di skala
  contact sheet — siluet sangat gelap (#08080f) di atas gedung
  gelap; yang paling terbaca hanya tinggi kepala + HP + tangan
  terangkat. Flash kamera bersifat sesaat (0,15 dtk / ~4 dtk) dan
  tidak tertangkap di kedua frame.
- Siluet orang di jendela (3–4 px di jendela 8–16 px) tidak bisa
  dipastikan dari still — terlalu kecil untuk diverifikasi visual.
- GYM sempat tertutup pelat combo di putaran 1 — sudah diperbaiki
  dengan pindah ke x=220, terverifikasi tampil di shot fight final.

## Catatan proses

- Recorder kit `makefun record` MENOLAK start: "does not take
  recorded transcripts: its entries upload their transcripts (a
  bundle or loose files)". Kompetisi ini memakai bundle transkrip,
  bukan live recording — tidak ada recording id untuk track ini.
  Sesi tetap dicatat di sini; bundle ditangani koordinator saat
  submit.
- Skrip CDP S3 (`/tmp/combat-test/cdp-shot.mjs`) hilang saat restart
  — dibuat ulang sebagai `/tmp/cdp-shot.mjs` (WebSocket CDP Node 22,
  headless shell cached) dan dipakai untuk semua capture di atas.
- Server `node serve.ts` (port 8080) dimatikan setelah capture.
