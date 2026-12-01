# Storyboard — "Stop charging your phone to 100%"

VO: `vo/battery.mp3` (41.33 s) · timing: [`timing.json`](timing.json) · 1080×1920 @ 30 fps · semua aturan
[`CLAUDE.md`](CLAUDE.md) berlaku (safe zone, palet, motion blur, angka tajam, SFX berlapis, QA).

**Cara baca.** Waktu = detik di timeline video (= waktu VO). `[f123]` = nomor frame. Kata kunci yang dikutip
"seperti ini" adalah kata di VO yang menjadi titik sinkron. Waktu kata bertanda `~` adalah estimasi
(±0.1 s, lihat `timing.json`) dan dicek per kata dengan `qa-strip.mjs` sebelum render final.
**✱ = saya ubah dari ide awalmu**; alasannya ditulis di bawah tiap scene.

---

## 0. Gambaran besar

### Benang visual: baterai sebagai karakter
Baterai yang sama (dari `test.html`) ada di **setiap** scene. Ekspresinya lewat bentuk, warna, dan denyut, tanpa wajah:

| Emosi | Bentuk | Warna / isi | Ritme |
|---|---|---|---|
| Semangat / mengisi | tegak, sedikit "berjinjit" (scale-y 1.02) | kuning → merah | getaran naik, pulsa PCB mengalir |
| Stres | sisi menggembung (body melengkung keluar), bergetar | merah, outline panas | detak cepat 2× (lub-dub), EKG |
| Kepanasan | menggembung + bergelombang (heat shimmer) | merah-oranye | detak tak teratur |
| Lelah / tua | sedikit "melorot" (scale-y 0.96, miring 2°) | redup, desaturasi | kedip lemah, napas lambat |
| Sehat / tenang | proporsi normal, mantul kecil | hijau | napas lambat & dalam |
| Sadar / reflektif | berubah jadi jam pasir | putih | pasir mengalir |

### Peta retensi (perubahan visual berarti, maks ±2 s antar momen)
`0.17 slam` · `0.56 CHARGING TO` · `1.98 zap 100%` · `2.40 "100%" mendarat` · `2.95 menyelam ke dalam baterai ★` ·
`4.05 label katoda/anoda` · `5.10 "box"` · `5.55 ion muncul` · `6.89 ion mengalir` · `8.20 ion tiba` · `9.81 "100%" stempel` ·
`11.45 macro push-in` · `12.64 tarik keluar: baterai menggembung` · `14.38 detak stres` · `15.41 termometer` ·
`16.60 malam (bulan + bintang)` · `17.75 bantal jatuh` · `18.85 meredup` · `19.65 kapasitas turun` · `20.28 whip pan "2 YEARS LATER"` ·
`21.20 health bar turun` · `22.29 1% berkedip` · `22.70 jam 12:30` · `23.60 "THE SWEET SPOT?"` · `24.63 baterai berubah jadi gauge ★` ·
`25.78 "20"` · `26.39 "80"` · `27.32 gauge → toggle` · `27.60 time-lapse malam/siang` · `29.26 kartu settings` · `30.40/31.20 baris` ·
`33.20 toggle ON` · `34.40 tipografi` · `36.07 coretan` · `36.53 jam pasir` · `38.40 jam pasir → baterai` · `38.72 CTA` · `39.84 subline` · `40.60 loop`.
Jarak terpanjang tanpa perubahan besar: ±1.9 s (S2 5.55 → 6.89), dan di situ ada gerak sekunder ion yang berkilau.

### Variasi kamera & skala per scene
| Scene | Skala | Gerak kamera utama |
|---|---|---|
| S1 | medium (baterai + teks) | punch-in + shake di slam |
| S2 | **masuk ke dalam** → wide interior | dolly-in menembus dinding baterai, lalu pan horizontal mengikuti ion |
| S3 | **macro close-up** → wide | push-in pelan, **pull-out cepat**, lalu tilt pelan ke "malam" |
| S4 | medium | **whip pan horizontal** (time-jump) |
| S5 | wide | **rotate 90°** + pull-back saat gauge lahir |
| S6 | medium → close-up toggle | slide vertikal (kartu naik), **punch-in** di toggle |
| S7 | tipografi full-frame | kamera nyaris diam (kontras ritme), roll kecil saat coretan |
| S8 | medium → framing frame-0 | ease kembali ke framing awal (loop) |

### Mood background (`bg.draw` → `mood`, `flow`, `beat`, `rays`)
S1 bahaya (merah) → S2 aman (cyan, ruang "penjelasan") → S3 naik ke bahaya + malam → S4 bahaya redup → S5 aman (hijau/cyan) →
S6 aman → S7 netral → S8 aman → (loop) S1.

### Momen "wow"
1. **★ S1→S2: menyelam ke dalam baterai.** Kamera menembus outline baterai; outline yang membesar menjadi dinding "box" di S2 (match cut skala).
2. **★ S5: baterai berubah jadi gauge.** Baterai rebah 90°, outline-nya membuka menjadi busur gauge 0–100; zona 20–80 menyala hijau tepat di "20" dan "80".
3. (bonus) **S7: baterai terjepit jadi jam pasir**, dan di S8 kembali jadi baterai.

### Loop
Frame terakhir = frame pertama: baterai di posisi & skala S1, isi kuning ±61% sedang naik, pulsa PCB mengalir, tanpa teks.
Saat video diulang, isi lanjut naik dan "STOP" langsung menghantam. Ceritanya ikut melingkar: akhir video menunjukkan mengisi
dengan sehat, lalu awal video memotong "jangan sampai 100%". Audio: `charge_up` + `electric_rise` mulai pelan di 40.8 s,
sehingga sambungan loop tidak bolong.

---

## S1 — Hook · 0.00–3.12 · VO 0.00–2.85
> "Stop charging your phone to 100%."

**Komposisi.** Baterai (karakter) 0.7× di atas (y≈480), isi kuning 62%, angka persen **di dalam baterai** sebagai "layar"-nya (putih, tajam).
Di bawahnya STOP → CHARGING TO → 100%.

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 0.00 [f0] | — | Baterai sudah mengisi (62%, kuning), pulsa PCB mengalir ke baterai, huruf STOP mulai terbang dari kamera (blur kuat) | zoom 1.04, bernapas | `charge_up` + `electric_rise` (lanjutan loop) |
| **0.17 [f5]** | "**Stop**" | **STOP slam** (huruf mendarat ½ frame berselang), squash & settle, shake 4 frame, flash, rays, shockwave dot grid, CA | punch-in 5% | `whoosh_slam`(end) + `impact_click/body/tail` + `sub_drop` |
| 0.56 [f17] | "**charging**" | "CHARGING TO" masuk per huruf (spring + rotasi, stagger + jitter) | — | `whoosh_tiny` per huruf |
| 1.20–1.95 | "your phone to" | isi berakselerasi, baterai bergetar tegang, angka 85→99 | push-in pelan | `riser` (end 1.98) |
| **1.98 [f59]** | "**one hundred**" | isi 100%, outline panas merah, 26 percikan + busur listrik, angka "100%" merah | shake kecil | `zap` + `blip` +12 st |
| 2.05–2.40 | "per-" | angka **melompat keluar dari baterai**, menyelam di belakang teks, mendarat besar | — | `whoosh_in`(end 2.40) |
| **2.40 [f72]** | "-**cent**" | "100%" mendarat (impact kecil), mulai berdetak | punch 2% | `impact_click` + `impact_body`(−11) + `pop_big` |
| 2.85–3.12 | (jeda) | → transisi ke S2 | dolly-in mulai | `whoosh_in` panjang |

**Transisi S1→S2 (★ wow 1, 2.92–3.30):** kamera dolly-in cepat ke **badan baterai** (ease `accel`, 24 sampel motion blur);
outline baterai membesar melewati tepi frame, lalu mengunci jadi dinding rounded-rect besar = "box" di S2 (match cut skala).
Isi merah mengalir turun dan mood bergeser ke cyan selama menembus ("masuk ke ruang penjelasan").

✱ **Diubah dari ide awal (pakai test.html, durasi 2.85 s):** semua elemen test.html tetap dipakai, tapi **diatur ulang ke VO**.
Di test.html STOP baru menghantam di 1.43 s, padahal kata "Stop" diucapkan di 0.10 s. Aturan kata-kunci-harus-sinkron menang:
slam dipindah ke f5, "CHARGING TO" ke kata "charging", 100% ke "one hundred". Baterai dimulai di 62% (bukan 3%) dan
angkanya ada di dalam baterai sejak awal, karena 2.85 s tidak cukup untuk mengisi dari nol dan supaya frame 0 cocok dengan
frame terakhir (loop). EKG dikeluarkan dari S1 (tidak cukup waktu) dan dipakai lagi di S3 sebagai motif "stres".

---

## S2 — Di dalam baterai · 3.12–9.54 · VO 3.38–9.26
> "Your battery is basically a box full of lithium ions. Charging pushes them from one side to the other."

**Komposisi.** Interior baterai full-frame: dinding rounded (x 110–910, y 300–1400), dibelah **separator** putus-putus vertikal.
Kiri = **katoda** (kisi heksagon line-art tebal), kanan = **anoda** (lapisan grafit: batang rounded horizontal bertumpuk).
Terminal "+" di kiri atas, "−" di kanan atas (kecil, label).

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 3.12–3.40 | — | interior "mendarat" dari dolly-in, kisi katoda & lapisan anoda menggambar diri (draw-on, stagger dari tengah) | settle (spring) | `impact_click` lembut + `whoosh_out` |
| 3.38–4.05 | "Your battery" | separator turun dari atas seperti pisau (wipe), membelah ruang jadi dua | — | `tick` |
| ~4.05 | "is basically" | label **CATHODE** (kiri, cyan) & **ANODE** (kanan) wipe masuk | drift | `blip` ×2 (vary) |
| ~5.10 [f153] | "a **box**" | outline dinding menyala & tergambar ulang (garis cahaya berlari mengelilingi box) | punch 1.5% | `pop` |
| ~5.55 [f167] | "**lithium ions**" | ±40 ion (titik cyan bersinar dengan "+" kecil) **pop** di situs kisi katoda, stagger acak; label LITHIUM IONS | — | `blip` beruntun (vary 0.8, pan sesuai posisi) |
| 6.00–6.89 | "ions." | ion berkilau & bergoyang (Perlin) di tempat → kesan "hidup" | — | `hum` tipis |
| **6.89 [f207]** | "**Charging** pushes them" | panah arus listrik menyapu; ion **mengalir kiri → kanan** menembus pori separator, jalur melengkung, trail motion blur | **pan kanan** mengikuti arus | `whoosh_tiny` cluster + `charge_up` pendek |
| ~8.20 [f246] | "from **one side** to the other" | ion terakhir tiba, "klik" masuk di antara lapisan grafit (lapisan sedikit memuai) | settle di sisi anoda | `tick` per ion (vary) |
| 9.26–9.54 | (jeda) | anoda hampir penuh, ion masih berdatangan → menyiapkan S3 | push-in pelan ke anoda | — |

**Transisi S2→S3:** tanpa cut, kamera terus push-in ke anoda (S3 dimulai sebagai close-up yang sama).

✱ **Ditambah:** cara masuk (dolly ke dalam baterai = wow 1), label CATHODE/ANODE, separator yang "membelah" sebagai aksi
(kamu minta baterai dibelah), dan sorot "box" tepat di kata "box". Mood di-reset ke aman/cyan supaya S3 punya ruang untuk
naik ke bahaya. Arah ion kiri → kanan sesuai idemu; secara fisika saat charging Li⁺ memang bergerak dari katoda ke anoda.

---

## S3 — Tekanan & panas · 9.54–20.28 · VO 9.81–20.08
> "But at 100%, they're packed in so tight that the battery is under constant stress. Add heat, like charging overnight under your pillow, and it wears out even faster."

Scene terpanjang (10.7 s), jadi dibagi 3 babak dengan skala berbeda supaya tidak terasa satu slide.

**Babak A — macro (9.54–12.64)**
| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 9.81 | "But at" | ion terus berdesakan masuk anoda | push-in | `blip` makin rapat |
| ~10.30 [f309] | "**100%**" | angka "100%" (tajam, merah) mendarat seperti stempel di atas anoda; mood mulai ke bahaya | punch 2% | `impact_click` + `pop_big` |
| ~11.45 [f344] | "**packed** in so tight" | **macro close-up** (2.2×): ion saling dorong (jitter frekuensi tinggi), lapisan grafit melengkung keluar, garis tekanan pendek memancar | push-in agresif | `beat` lembut mulai, `hum` naik |
| ~12.30 | "**tight**" | squeeze terakhir: semua ion squash bersamaan → lalu diam tegang | micro-shake 2 frame | `impact_body` pelan |

**Babak B — wide (12.64–15.41)**
| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| **12.64 [f379]** | "that the **battery**" | **pull-out cepat** keluar dari baterai (kebalikan wow 1): baterai utuh terlihat **menggembung**, merah, detak cepat | pull-out (24 sampel) | `whoosh_out` |
| 13.0–14.38 | "is under constant" | EKG muncul di bawah baterai (callback S1), detak lub-dub dipercepat; blob merah background berdenyut | bernapas cepat | `beat` ×n |
| ~14.38 [f431] | "**stress**" | spike EKG besar + baterai menggembung maksimum (squash & stretch) | punch 2% | `beat` keras + `zap_small` |

**Babak C — panas & malam (15.41–20.28)**
| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| **15.41 [f462]** | "**Add heat**" | termometer line-art meluncur masuk di kanan baterai, merkuri naik (spring); heat shimmer di background | tilt kecil | `whoosh_in` + `electric_rise` pendek |
| ~16.60 [f498] | "like charging **overnight**" | **malam**: blob meredup ke biru gelap, bulan sabit naik di kiri atas, sebagian dot grid berkedip jadi bintang | tilt pelan ke atas | `hum` gelap, `tick` lembut |
| ~17.75 [f533] | "under your **pillow**" | **bantal** (bentuk empuk, stroke tebal) jatuh menimpa baterai → squash besar, bantal & baterai memantul; gelombang panas naik dari sela | shake kecil | `impact_body` empuk (lowpass) + `whoosh_tiny` |
| 18.41 | "and it" | bantal tergelincir keluar frame | — | `whoosh_out` |
| ~18.85 [f566] | "**wears** out" | baterai **meredup** (desaturasi) + bar **CAPACITY** muncul | — | `zap_small` lemah |
| ~19.17 | "**out**" | baterai **meredup** (desaturasi), isi turun | — | `zap_small` lemah |
| ~19.65 [f590] | "even **faster**" | garis "MAX" kapasitas di dalam baterai jatuh 100 → 85 (angka tajam) | — | `blip` turun (pitch −5) |

**Transisi S3→S4:** jeda 20.08–20.48 → **whip pan horizontal** (seluruh frame streak blur ke kiri, 24 sampel).

✱ **Diubah/ditambah:** (1) macro push-in lalu pull-out cepat, supaya 10 s tidak terasa satu slide dan skala close-up ↔ wide bergantian;
(2) EKG/detak kembali sebagai motif "stres", nyambung ke S1; (3) "overnight" dibuat jadi pergantian ke malam (bulan + bintang dari
dot grid), bukan ikon bulan saja; bantal benar-benar **jatuh menimpa** baterai (squash, lucu, mudah diingat);
(4) "faster" ditandai dengan garis kapasitas MAX yang turun, sebagai jembatan ke health bar di S4.

---

## S4 — 2 tahun kemudian · 20.28–23.34 · VO 20.48–23.10
> "That's why your two-year-old phone is dead by lunch."

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 20.28–20.55 | (jeda) | whip pan berhenti: baterai yang sama, **lebih tua** (melorot, redup); label **2 YEARS LATER** slide masuk sebagai satu blok | whip settle | `whoosh_slam` + `tick` cepat ("waktu berputar") |
| 20.48 | "That's why" | label diam rapi di atas | — | — |
| ~21.20 [f636] | "your **two-year-old** phone" | bar **BATTERY HEALTH** di bawah baterai turun 100% → 71% (angka count-down tajam) | push-in pelan | `blip` turun bertahap |
| ~22.29 [f669] | "is **dead**" | isi baterai terkuras ke **1%**, merah, berkedip | punch 2% | `zap_small` lemah + bip baterai lemah |
| ~22.70 [f681] | "by **lunch**" | jam digital **12:30** (generik, tabular, tajam) pop di samping baterai; baterai kedip 1% ×2 | — | `pop` + `tick` |

**Transisi S4→S5 (23.10–23.57):** kedip terakhir 1% → baterai menegakkan badan (anticipation) dan isi **di-reset** ke putih kosong;
"THE SWEET SPOT?" masuk.

✱ **Diubah:** "2 YEARS LATER" muncul di whip pan (time-jump), lalu kata "two-year-old" disinkronkan dengan health bar yang
turun. Itu informasi baru di detik yang tepat, bukan mengulang teks yang sedang diucapkan. Semua angka tajam.

---

## S5 — The sweet spot · 23.34–27.32 · VO 23.57–27.13 (★ wow 2)
> "The sweet spot? Keep it somewhere between 20 and 80 percent."

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| ~23.60 | "The **sweet spot**?" | "THE SWEET SPOT" + tanda tanya kuning yang memantul terpisah (overlap); mood mulai ke aman | — | `pop` + `blip` naik |
| **24.63 [f739]** | "**Keep it**" | **baterai rebah 90°**, outline-nya membuka/melengkung menjadi **busur gauge 0–100**; tick 0…100 tergambar mengelilingi busur (stagger); judul naik & mengecil | **rotate −90° + pull-back** | `whoosh_in` + `riser` pendek |
| 25.35 | "somewhere between" | jarum gauge masuk, berayun mencari posisi | — | `tick` |
| **~25.78 [f773]** | "**20**" | angka **20** pop di posisi 20% busur + penanda | punch 1.5% | `pop_big` (vary) |
| **~26.39 [f792]** | "**80**" | angka **80** pop; **zona 20–80 menyapu hijau** (draw-on dari 20 ke 80), jarum menetap di tengah zona dengan overshoot; mood aman penuh (hijau/cyan) | — | `pop_big` + `charge_up` naik singkat (lega) |
| 26.65–27.32 | "percent" | zona hijau berdenyut tenang (napas) | bernapas | `hum` lembut |

**Transisi S5→S6 (27.13–27.52):** gauge **melurus kembali menjadi baterai** (kebalikan wow 2; diubah saat implementasi, lihat catatan revisi di bawah).

✱ **Diubah:** gauge **lahir dari baterai** (rebah + outline membuka), bukan muncul sendiri. Karakternya tidak hilang dan ini
momen wow kedua. Tanda tanya dipisah dari teks supaya bisa memantul (secondary motion).

---

## S6 — Biar HP yang jaga · 27.32–34.16 · VO 27.52–33.97
> "And you don't have to babysit it. Most phones now have a charge limit or optimized charging. Check your battery settings."

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 27.52–29.26 | "And you don't have to **babysit** it." | **time-lapse**: baterai (hijau) di tengah, background berputar malam → siang → malam (bulan & matahari line-art lewat di busur, callback S3), isi naik lalu **berhenti di 80** (garis batas) setiap kali | pan pelan | `whoosh_tiny` per siklus + `tick` saat berhenti di 80 |
| **29.26 [f878]** | "**Most phones** now have" | **kartu settings generik** (rounded, gelap, bukan tiruan iOS/Android) slide naik dari bawah; baterai mengecil (0.6×) dan duduk di header kartu | slide vertikal | `whoosh_in` |
| ~30.40 [f912] | "a **charge limit**" | baris 1 **Charge limit · 80%** highlight (sapuan cyan) | — | `blip` |
| ~31.20 [f936] | "or **optimized charging**" | baris 2 **Optimized charging** highlight | — | `blip` (+3 st) |
| 32.81 [f984] | "**Check** your battery settings" | **punch-in** ke toggle baris 1 | punch-in 1.25× | `whoosh_tiny` |
| ~33.20 [f996] | "battery **settings**" | **toggle ON**: knob meluncur dengan overshoot, track jadi hijau, kilat kecil; baterai di header berdenyut lega | micro-bounce | `tick` + `pop` |

**Transisi S6→S7 (33.97–34.35):** knob toggle membesar menjadi lingkaran putih yang **wipe** memenuhi frame → panggung tipografi S7.

✱ **Diubah:** "babysit" dibuat visual (time-lapse siang-malam dengan isi otomatis berhenti di 80), supaya 1.7 s pertama tidak cuma
teks. Toggle ditaruh tepat di "settings" (~33.2) dengan punch-in sebelumnya di "Check". Kartu dibuat generik: tanpa ikon atau
tata letak iOS/Android.

---

## S7 — Bukan membunuh, tapi menua · 34.16–38.39 · VO 34.35–38.14
> "You're not killing your phone. You're just aging it faster than you need to."

Kontras ritme: kamera hampir diam, tipografi yang bekerja.

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 34.40 | "You're" | "YOU'RE NOT" (putih, sedang) masuk per kata | diam | `whoosh_tiny` |
| ~35.00 [f1050] | "**killing** your phone" | "**KILLING**" (merah, besar) slam ringan, "YOUR PHONE" di bawah | punch 1.5% | `impact_click` + `impact_body`(−12) |
| 35.5–36.07 | (napas) | hold: hanya gerak sekunder | — | — |
| **36.07 [f1082]** | "You're **just**" | garis **coretan** kuning menyayat "KILLING" (draw-on cepat); kata itu rontok jatuh (gravitasi + rotasi) | roll 1° | `whoosh_slam` + `zap_small` |
| **~36.53 [f1096]** | "**aging** it" | "**AGING**" (kuning) naik ke tempat yang kosong; di kanan, **baterai muncul lalu terjepit di tengah menjadi jam pasir** | — | `pop_big` |
| ~36.95 [f1109] | "**faster**" | pasir mengalir deras, jam pasir berputar 180° cepat; kata "FASTER" stretch | — | `whoosh_in` + `tick` cepat |
| 37.5–38.14 | "than you need to" | pasir melambat, settle | — | — |

**Transisi S7→S8 (38.14–38.63):** jam pasir berbalik sekali lagi dan **membuka kembali menjadi baterai** (hijau, sehat); teks wipe keluar ke atas.

✱ **Diubah:** coretan dibuat sebagai aksi fisik (KILLING rontok, AGING naik), sinkron di "just" lalu "aging". Ikon jam pasir
**bukan ikon baru**, tapi baterai yang terjepit (karakter tetap sama).

---

## S8 — CTA + loop · 38.39–41.33 · VO 38.63–41.33
> "Follow for more stuff nobody explained to you."

| Waktu | VO | Visual | Kamera | SFX |
|---|---|---|---|---|
| 38.39–38.70 | (jeda) | jam pasir → baterai (morph), hijau, mantul lega | — | `pop` |
| **38.72 [f1162]** | "**Follow** for more" | **FOLLOW FOR MORE** (putih, "MORE" kuning) besar di bawah baterai besar, pop dengan overshoot (tanpa pil handle) | punch 1.5% | `pop_big` + `whoosh_in` |
| ~39.84 [f1195] | "stuff **nobody** explained to you" | tagline 2 baris "STUFF NOBODY / EXPLAINED TO YOU" (50 px) wipe masuk | — | `blip` |
| 40.60–41.33 | (akhir) | **loop**: CTA wipe keluar ke atas; baterai meluncur ke posisi & skala S1 (y≈540, 0.8×); isi naik ke **61% kuning**, pulsa PCB mengalir, kamera ease ke framing frame 0 | ease ke zoom 1.04 | `charge_up` + `electric_rise` masuk pelan (berlanjut ke 0.00) |

✱ **Diubah:** loop dibuat persis: frame terakhir = frame pertama (posisi, skala, isi 61→62%, pulsa PCB, framing kamera) dan
audionya menyambung. Penonton yang menonton ulang langsung kena "STOP" lagi.

---

## Ringkasan perubahan dari ide awal (✱)
1. **S1 diatur ulang ke VO**: STOP di kata "Stop" (0.17 s, bukan 1.43 s), baterai mulai 62% dengan angka di dalamnya; EKG pindah ke S3.
2. **Wow 1** = menyelam ke dalam baterai di transisi S1→S2; S2 memakai separator yang "membelah" + label katoda/anoda + sorot "box".
3. **S3** dibagi 3 babak skala (macro → wide → malam) dengan pull-out cepat, callback detak/EKG, malam dari dot grid, bantal jatuh, garis kapasitas.
4. **S4** time-jump lewat whip pan; health bar sinkron dengan "two-year-old".
5. **Wow 2** = gauge lahir dari baterai yang rebah (S5).
6. **S6** "babysit" jadi time-lapse yang berhenti di 80; gauge melurus kembali jadi baterai.
7. **S7** jam pasir = baterai yang terjepit; KILLING rontok, AGING naik.
8. **S8** loop persis ke frame 0, termasuk audio.

## Catatan produksi (setelah storyboard disetujui)
- Implementasi sebagai **satu timeline** `scenes/battery.html` (modul per scene). Baterai, kamera, dan background harus kontinu
  lintas scene, dan itu tidak mungkin kalau tiap scene file terpisah lalu disambung.
- Engine perlu sedikit tambahan: VO dari `timing.json` (`vo/battery.mp3`, bukan nama scene), render per rentang (`--from/--to`)
  untuk QA per scene, dan background mode malam/bintang.
- Render final ±1240 frame × 6 sub-frame (+24 di momen cepat): perkiraan ±15 menit di mesin ini.
- ~~Username untuk S8~~ — tidak dipakai lagi (pill handle dihapus).

---

## Revisi setelah persetujuan (implementasi `scenes/battery.html`)
- **Sains:** saat charging ion lithium bergerak dari **katoda** (kiri, `CATHODE +`, kisi heksagon) ke **anoda** (kanan,
  `ANODE −`, lapisan grafit). Label dan arah gerak sudah dicek di render.
- **S3 tanpa efek retak:** "wears out" = baterai **meredup** + bar **CAPACITY** menyusut 100% → 85%. Gembung dibuat tipis
  (maks ±3.4% lebar, metafora stres), jangan dramatis.
- **S5→S6:** zona gauge tidak jadi track toggle. Gauge **melurus kembali jadi baterai**, karena karakternya dibutuhkan lagi di
  time-lapse "babysit". Toggle tetap ada di kartu settings.
- **S6:** label `AUTO-LIMIT · 80%` di bawah time-lapse; baris kartu masuk berurutan, baterai di header bereaksi di tiap baris,
  kamera dolly pelan (perbaikan dari putaran kritik diri: bagian ini sempat ±3.5 detik terasa seperti slide).
- **CTA:** "FOLLOW / FOR MORE" + tagline "STUFF NOBODY / EXPLAINED TO YOU" (pill handle dihapus atas permintaan).
- **Waktu kata** yang dipakai untuk sinkron sudah dicek per frame (strip frame + waveform); `box` dan `20` dikoreksi di `timing.json`.
