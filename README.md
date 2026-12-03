# Star Leap Hub

Situs komunitas share **ID pemain** & **build karakter** untuk Suikoden STAR LEAP (Bahasa Indonesia, mobile-first).

## Menjalankan

Folder ini mengandung `&` sehingga `npm run` bermasalah di Windows. Pakai peluncur:

```cmd
dev.cmd
```

atau manual:

```cmd
node "node_modules\next\dist\bin\next" dev --port 3001
```

Buka http://localhost:3001 — dev server juga bisa diakses dari HP di jaringan yang sama
(alamat Network tampil di log saat server jalan).

## Isi

- `/` beranda
- `/id` direktori ID pemain (tambah, cari, salin ID)
- `/build` grid 172 karakter (filter rarity/role, pencarian)
- `/build/[karakter]` sheet interaktif: Profil (stat), Kit, **Damage** (simulasi buff + kelemahan),
  Talenta (25 panel, klik untuk tandai), Perlengkapan (senjata + 4 slot zirah, geser grade),
  simpan build terstruktur
- `/damage` ranking potensi damage maksimal seluruh karakter (fisik/sihir/terbaik), dengan
  rentang min–maks dari varians damage
- `/buffer` data buffer: daftar mentah efek leader skill, skill Dukungan, trait, dan pasif
  talenta yang menambah stat ally (tanpa skor/tier, filter per sumber buff)
- `/banding` pembanding build buatan sendiri (level, bintang, talenta, gear, pasif, damage,
  tabel buff & pasif: buff ATK/damage manual, WEAK, total bonus, pasif aktif)

### Bintang / Limit Break

Nilai pasif mengikuti bintang yang dipilih: trait naik ke Lv 2 di ★1, Special/Ougi naik ke
Lv 2 di ★3 dan Lv 3 di ★5, serta stat dasar +10% di ★4 dan +10% lagi di ★6. Panel training
mengikuti rank yang sudah ditandai di pohon talenta. Build yang sedang disusun bisa
ditambahkan ke `/banding` untuk dibandingkan (tersimpan di localStorage perangkat).

### Varians damage

Damage ditampilkan sebagai rentang min–maks, bukan angka fixed. Skill yang variansnya tertulis
di datamine memakai rentang resmi (mis. Gamble 25–175%, Mischief 50–150%); skill lain memakai
perkiraan komunitas 95–105% dari kalkulator damage gamesimu.jp, bukan angka resmi. Tab Damage
punya tombol simulasi roll untuk melihat contoh hasil dalam rentang tersebut. Formula resmi ATK
vs DEF musuh belum dipublikasikan, jadi semua angka adalah potensi damage, bukan hasil hit
final.

## Data

- Roster: `src/data/characters.json` — dari Cargo API Gensopedia (CC BY-NC-SA 4.0)
- Datamine: `src/data/game/*.json` — hasil konversi modul Lua Gensopedia
  (kit, pohon talenta, stat, senjata, zirah, ensiklopedia) lewat `scripts/convert-lua.mjs`
- Penghubung roster ↔ id datamine: `scripts/link-roster.mjs` → `src/data/game/roster-links.json`
  (171/172 terhubung; varian "Hero: Village Chief's Son" belum ada di datamine)
- Submit ID, build, akun, dan koleksi tersimpan di **Supabase** (`supabase/schema.sql`)
- Tanpa kredensial Supabase, aplikasi otomatis memakai file lokal (`data/`)

## Deploy (Netlify)

Situs: https://starleap-hub.netlify.app

Environment yang wajib di Netlify:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Catatan Windows
Plugin `@netlify/plugin-nextjs` memakai `rename()` folder `.next` yang gagal di Windows.
Dua penyesuaian sudah dipasang:
1. `netlify.toml` build memindahkan `.next` → `publish-next` (`scripts/prepare-publish.mjs`)
2. Plugin di cache `.netlify/plugins` dipatch `scripts/patch-netlify-plugin.mjs` (rename → copy)

Jika Netlify CLI mengunduh ulang plugin versi baru, jalankan dulu:

```cmd
node scripts/patch-netlify-plugin.mjs
node node_modules\netlify-cli\bin\run.js deploy --build --prod
```

Alternatif paling stabil: hubungkan repo GitHub ke Netlify agar build berjalan di Linux.


## Kredit

Data karakter & datamine bersumber dari Gensopedia STAR LEAP (gensopedia.org),
CC BY-NC-SA 4.0. Situs komunitas tidak resmi, tidak berafiliasi dengan Konami.
