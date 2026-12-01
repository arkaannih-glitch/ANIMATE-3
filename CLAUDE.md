# touch — CLAUDE.md (standar produksi motion graphic)

Proyek aktif: **touch** ("Your phone screen works with a sausage", VO `vo/touch.mp3`, ±42.6 s).
Timeline: `scenes/touch.html` + modul `scenes/touch/`; timing `timing.json` / `timing.md`; storyboard `storyboard.md`; QA `qa.md`.
Video lama (battery) diarsipkan di `archive/battery/` (binary-nya ada di riwayat git, commit 798850f).

> **Override gaya untuk "touch" (restyle "maker desk", lihat `storyboard.md` + `ref/maker_desk_ref.*`):** bagian C
> (navy/PCB/cyan, Space Grotesk, flash putih) TIDAK dipakai di video ini. Pakai: cutting mat hijau + props meja,
> lampu kiri atas (bayangan ke kanan bawah), Inter ExtraBold + JetBrains Mono (bundle `lib/desk.css`, nama family
> `TInter`/`TMono`), teks rata kiri x 76 (maks 940), y ≥ 230; impact = bump kamera + lampu bergoyang, tanpa flash/CA.
> Elemen yang di-`display:none` tidak boleh memakai filter SVG (`url(#…)`) — hasilnya bisa basi tergantung frame
> sebelumnya (non-deterministik). Taruh gradient/pattern di `<defs>` global; filter hanya di layer yang selalu tampil.

Repo ini membuat video motion graphic edukasi TikTok **berbahasa Inggris** (semua teks on-screen dalam bahasa Inggris).
Target kualitas: setara motion designer profesional — rasa explainer Kurzgesagt / Vox / iklan Apple.
**Bukan** template Canva, bukan animasi "AI generik". Setiap scene = satu file HTML di `scenes/`,
dirender frame-per-frame oleh `render.mjs`. Aturan di bawah wajib untuk SEMUA scene.

## Format & output
- **1080×1920 (9:16), 30 fps.** Jangan ubah.
- H.264 CRF 18, yuv420p, BT.709, `+faststart`; audio AAC 192k 48 kHz. Final upload: `--lufs -14` (−14 LUFS, true peak ≤ −1 dBTP).
- Final: `node render.mjs <scene>` (motion blur `--sub 6`). Preview: `--preview` (`--sub 1`, x264 veryfast).

## Safe zone TikTok (wajib)
- **Pusat x = 540** (tengah layar), konten penting di **x 140–940, y 220–1450** (simetris terhadap 540).
  Bawah (y>1450) & kanan (x>940) ketutup UI TikTok. Pusat vertikal y = 835. Pakai `M.SAFE`
  (`cx: 540, left: 140, right: 940, w: 800`); jangan menulis koordinat x absolut — tulis relatif `SAFE.cx`.
- Elemen yang harus di tengah (hero, teks utama, gauge, kartu, CTA) center di x = 540 ±5 px; ukur dengan
  `node measure-center.mjs <scene> t1,t2,...` (pusat tiap elemen dari DOM setelah kamera).
- Lebar teks/kartu dihitung dengan **font asli**: tunggu `document.fonts.load(...)` sebelum mengukur (font webfont
  baru dimuat saat dipakai; ukuran fallback lebih lebar → teks bergeser). Tracking (letter-spacing) menambah ruang
  setelah huruf terakhir → kompensasi padding (`B.fixTracking`) supaya pusat kotak = pusat huruf.
- Sisakan margin untuk zoom kamera/punch-in: lebar konten saat zoom maksimum tetap di dalam x 140–940.
- Cek dengan `?safe` di URL scene.

---

## A. ENGINE (lib/)

| File | Isi |
|---|---|
| `lib/anim.js` | global `M`: easing cubic-bezier custom, spring fisika, bump, stagger, Perlin/wiggle, `track` keyframe, warna, `set`, `fitText`, `splitChars` |
| `lib/camera.js` | `M.Camera` (zoom/pan/rotate, breathing, punch-in, shake), parallax per layer (`data-z`) |
| `lib/background.js` | `M.createBackground` — background berlapis reusable dengan parameter mood (lihat C) |
| `lib/post.mjs` | post-processing ffmpeg: bloom, chromatic aberration (impact saja), vignette, grain |
| `lib/frames.mjs` | decode PNG + rata-rata sub-frame di linear light (motion blur), worker pool |
| `render.mjs` | render still / video, audio mix, contact sheet otomatis |
| `check-smooth.mjs` | determinisme, timing frame, frame beku/lompat, sinkronisasi audio per frame |

### Motion blur
- Tiap frame = rata-rata N sub-frame dalam jendela shutter **180°** (`--shutter 0.5`), dihitung di linear light.
- Final `--sub 6`, preview `--sub 1`. Elemen diam tetap tajam (sub-frame identik).
- Momen super cepat (slam, whip) **wajib** dideklarasikan supaya blur halus, bukan "strobo":
  `SCENE.motionBlur = [{ from, to, sub: 24, shutter: 0.75 }]`.
- **Angka TIDAK BOLEH kena motion blur dan TIDAK BOLEH pakai digit roll/odometer.** Angka = count-up biasa
  (teks langsung ganti, tajam) dan harus terbaca di **setiap** frame. Caranya: taruh angka di layer
  sendiri (`#hud`), hitung state-nya dengan `const ft = M.frameT(t)` (waktu tengah frame dari renderer)
  dan terapkan kamera layer itu dengan `cam.at(ft)` juga. Semua sub-frame identik → rata-rata tetap tajam,
  dan urutan tumpuk (z-order) dengan elemen lain tetap benar.

### Library animasi
- Easing: **hanya** kurva rumah di `M.ease` — `snap`, `snappyOut`, `smoothInOut`, `gentle`, `accel`,
  `slam` (masuk ke impact), `exit`, `anticipate` (mundur dulu), `overshoot`. Kurva baru: `M.bezier(x1,y1,x2,y2)`.
- Spring: `M.spring(t, { stiffness, damping, mass, velocity })` (analitik, deterministik).
  Preset `M.springs.snappy | pop | bouncy | gentle | slam`. `M.bump(t)` = impuls naik-turun (squash, recoil, beat).
- Stagger: `M.stagger(n, { start, each, from: 'start'|'end'|'center'|'edges', jitter })` — jitter default
  25% supaya ritme tidak mekanis.
- Organik: `M.wiggle(t, { freq, amp, octaves, seed })`, `M.perlin`, `M.perlin2`.
- Keyframe: `M.track(t, [[t0, v0], [t1, v1, ease], ...])`.

### Kamera virtual
- `const cam = new M.Camera({ impacts: SCENE.impacts })`, lalu tiap frame
  `const c = cam.at(t, { zoom, x, y, rot })` → `bg.draw(t, c)` + `M.applyCamera(c, [layers])`.
- Parallax: layer DOM punya `data-z` (0 = jauh tak bergerak, 1 = konten, >1 = foreground FX).
  Background: base 0, blob 0.25, grid 0.5, partikel 0.8.
- Impact `{ at, shake: px, shakeFrames: 4, punch: 0.05 }` → shake bergantian per frame + punch-in spring.

### Post-processing (lib/post.mjs, setelah frame jadi)
- Bloom halus warna terang, vignette halus, grain luma yang berubah tiap frame.
- **Chromatic aberration hanya di impact** dengan `strength ≥ 0.5`, beberapa frame, max ~4 px.
- Jangan tambahkan efek di HTML yang menduplikasi post (vignette/grain di canvas = dobel).

### Kontrak scene (determinisme)
```html
<link rel="stylesheet" href="../lib/brand.css">
<script src="../lib/anim.js"></script>
<script src="../lib/camera.js"></script>
<script src="../lib/background.js"></script>
<div id="stage">
  <div id="world" class="layer" data-z="1"> ... </div>
  <div id="fx" class="layer" data-z="1.15"> ... </div>
</div>
<script>
  const T = { impact: 43 / M.FPS, ... };          // SATU sumber timing untuk visual + SFX
  window.SCENE = { duration, impacts: [...], sfx: [...], motionBlur: [...] };
  const cam = new M.Camera({ impacts: SCENE.impacts });
  const bg = M.createBackground({ impacts: SCENE.impacts });
  window.sceneReady = document.fonts.ready.then(() => { /* fitText, splitChars, ukur */ });
  window.renderAt = (t) => {
    const ft = M.frameT(t);                          // waktu frame: untuk elemen yang wajib tajam (angka)
    const c = cam.at(t, {...});
    bg.draw(t, c, { mood, flow, beat, rays, raysAt }); // state background dihitung dari t
    M.applyCamera(c, layers); M.applyCamera(cam.at(ft, {...}), [hudLayer]); ...
  };
</script>
```
- `renderAt(t)` **murni**: hanya bergantung `t`; set semua properti yang dianimasikan tiap panggilan.
- Dilarang: `Date`, `performance.now`, `Math.random` (pakai `M.hash/rand/perlin`), `requestAnimationFrame`,
  `setTimeout`, CSS `animation`/`transition`, `will-change`, video/GIF autoplay.
- Jangan bulatkan `t` sendiri. Efek "stepped" yang disengaja (kilatan listrik) pakai `Math.round(t * FPS)`.
- Impact diletakkan **tepat di batas frame** (`n / FPS`) supaya thud, shake, flash, dan CA jatuh di frame yang sama.
- Ukur elemen SVG dengan `getBoundingClientRect()` (SVG tidak punya `offsetWidth`).
- Ukur lebar teks dengan `M.textWidth(el)` (Range), bukan `scrollWidth` (tidak pernah < lebar kotak).

---

## B. PRINSIP GERAK (wajib)
- **Tidak ada gerak linear.** Termasuk drift ambient: kecepatan dimodulasi `wiggle`.
- **Tidak ada elemen yang muncul cuma fade-in.** Opacity selalu dibarengi gerak (scale/posisi/rotasi/draw-on).
- **Anticipation** sebelum gerak besar (squash, mundur, kamera pull-back), **overshoot + settle** sesudahnya (spring).
- **Teks label tidak boleh goyang per huruf** kecuali memang disengaja (judul kinetik). Label = satu blok
  yang tenang: masuk/keluar dengan wipe atau slide sebagai satu kesatuan, lalu diam rapi.
- **Overlapping action**: huruf/garis/bagian ikon tidak pernah bergerak bersamaan persis
  (stagger + jitter, landing beda ½ frame, bagian yang lag seperti cap baterai).
- **Secondary motion**: setelah elemen utama berhenti tetap ada detail hidup (wiggle kecil, denyut, partikel, EKG).
- **Kontras ritme** cepat–lambat–cepat. Wajib ada **hold** ±4–8 frame (hanya gerak sekunder) sebelum aksi besar berikutnya.
  Gerak besar (slam, shake, flash) **hanya** di momen penting — maksimal 1–2 per 3 detik.
- **Elemen yang diam / hold selalu TEGAK (0°).** Kemiringan hanya boleh sesaat selama gerak/transisi (masuk, jatuh,
  squash, flip) lalu kembali ke 0°. Tidak ada "miring idle" (wiggle rotasi, roll kamera yang ditahan, stempel/ikon
  yang diparkir miring): karena teks & background lurus, itu terbaca sebagai salah posisi. Keadaan karakter
  (lemah, sakit) diekspresikan lewat redup, kedip, isi, squash — bukan kemiringan.
- **Kamera selalu bernapas** (zoom 1–2%), **punch-in saat impact**. Roll kamera hanya sesaat (impact/transisi).
- **Transisi** = match cut / morph / wipe yang dimotivasi gerakan. **Dilarang cross-fade.**
  (Contoh di test: counter baterai → menjadi headline "100%".)

## C. DESAIN VISUAL
- **Background = komponen reusable** `M.createBackground({ impacts, traceTarget })` — jangan bikin ulang per
  scene. Tiap frame: `bg.draw(t, cam, { mood, flow, beat, rays, raysAt })`:
  - `mood` 0 = aman (navy/cyan/ungu) → 1 = bahaya (merah tua/magenta); geser pelan mengikuti cerita.
  - `flow` pulsa cahaya mengalir di jalur PCB menuju `traceTarget` (mis. saat mengisi daya).
  - `beat` envelope detak: blob merah + jalur PCB menyala sinkron (hanya terasa di mood bahaya).
  - `rays` light rays halus di belakang headline (`raysAt`), muncul saat impact lalu memudar pelan.
  Lapisan: gradasi, blob cahaya, jalur sirkuit PCB (garis lurus + belokan 45° + titik solder), dot grid,
  partikel percikan listrik (lebih rapat di setengah bawah), glow bawah, flash + shockwave per impact.
- **Lapisan harus TERLIHAT di layar HP** dengan kecerahan normal (navy polos = gagal), tapi tetap kalah
  terang dari teks. Tes wajib: perkecil frame ke 25% + blur — teks utama harus tetap yang pertama terlihat.
- Setengah bawah tidak boleh kosong melompong: glow + partikel tipis; area y > 1450 tetap tanpa elemen penting.
- **Komposisi**: pusat massa konten di sekitar **y ≈ 850–900** (bukan menumpuk di atas); elemen utama dibuat besar
  sampai mengisi safe zone (y 220–1450). 40% bawah layar tidak boleh sering kosong.
- **Tidak boleh ada frame kosong** (hanya background), termasuk di transisi: whip pan / wipe harus membawa elemen
  keluar dan elemen berikutnya masuk di frame yang sama (dengan motion blur). Dicek otomatis oleh `check-smooth` (content check).
- **Tokoh utama** (objek hero, mis. baterai) **tidak boleh menciut jadi ikon kecil**. Minimal ~60% ukuran
  awalnya, tetap hidup (denyut, percikan) dan tetap jadi pusat perhatian kedua setelah headline.
- **Satu informasi = satu elemen**: jangan munculkan angka/teks yang sama dobel. Pindahkan elemen yang sama
  dengan morph/match cut (contoh: counter di bawah baterai → masuk ke baterai → terbang jadi "100%" besar).
- **Ilustrasi**: flat 2D dengan sedikit kedalaman (inner highlight tipis, inner shadow / garis gelap tipis),
  **stroke tebal konsisten** dalam satu scene (16–18 px pada skala 1×), sudut rounded.
  Bentuk khas (proporsi, detail kecil seperti tick level, bolt dua-tone), bukan ikon generik.
- **Typography** Space Grotesk dari `@fontsource/space-grotesk` (jangan download manual / CDN):
  headline `.t-hero`/`.t-head` (700, tracking rapat −0.02…−0.035em), label `.t-label` (500, uppercase, tracking 0.24em),
  angka `.t-num` (tabular). Kata kunci di-highlight warna aksen. Teks harus terbaca di HP dalam 1 detik
  (headline ≥ 110 px). **Tinggi huruf minimum 34 px untuk SEMUA teks**
  (label, angka kecil, kartu UI, jam) ≈ font-size ≥ 48–50 px Space Grotesk; label yang tidak penting dihapus, bukan dikecilkan. Drop-shadow keras tipis gelap (`0 8–12px 0`) untuk bobot, bukan glow.
- **Warna** (hanya palet ini): navy `#0B0F1A` + putih `#F5F7FA` dominan; kuning `#FFD60A` = penekanan;
  merah `#FF4D4D` = **hanya** bahaya; cyan `#3DDCFF` & hijau `#3DDC84` = info/aman.
  **Maksimal 3 warna aksen dalam satu layar.**
- **JANGAN**: gradient norak/neon/rainbow, glow berlebihan, glassmorphism, ikon emoji, clip-art, stok 3D,
  teks yang semua masuk dengan efek sama, elemen yang mengambang tanpa alasan.

## D. SOUND DESIGN (sfx/, Python + numpy, tidak ada download)
- `python3 sfx/synth.py` → library `sfx/*.wav` (deterministik). `sfx/mix.py` di-panggil otomatis oleh render.
- Cue ditulis di `SCENE.sfx`: `{ name, at | end, gain, pitch, vary, pan, dur, fade }` — memakai konstanta `T` yang
  sama dengan visual. `end` untuk riser/whoosh yang harus *berakhir* tepat di impact.
- **Layering impact**: `impact_click` (transien) + `impact_body` (thud) + `impact_tail` (reverb pendek) + `sub_drop`.
- **Whoosh sesuai arah**: `whoosh_in` (pitch naik, masuk), `whoosh_out` (turun, keluar), `whoosh_tiny` per huruf,
  `whoosh_slam` diakhiri tepat di impact. Pan mengikuti posisi elemen.
- **Riser** sebelum momen besar, **sub-bass drop** saat impact.
- **Detik pertama harus sudah menarik** secara audio: momen pembuka (mis. charging) dibangun berlapis
  (`electric_rise` + `charge_up` + `riser`) dengan rata-rata ±setara rata-rata klip, tapi puncaknya tetap
  di bawah impact utama. Cek dengan `volumedetect` per segmen (`-t`, `-ss`).
- **UI**: `tick`, `pop`, `pop_big`, `blip` — selalu pakai `vary` (0.3–0.8 st) supaya tidak robotik.
- **Tematik**: `charge_up`, `zap`, `zap_small`, `hum`, `beat`.
- **Level**: tanpa VO, bus SFX dinormalisasi ke **puncak −12 dBFS**. Dengan VO (`scenes/<nama>.wav|mp3|m4a`)
  SFX di-level **relatif ke VO**: rata-rata SFX **10–14 dB di bawah VO**, impact/transisi boleh sampai **~8 dB di bawah VO**
  (leveller 400 ms + plafon hit 100 ms di `sfx/mix.py`); limiter → output akhir ≤ −1 dBFS, tidak ada clipping.
  Ukur, jangan tebak: `python3 sfx/measure.py out/.work/<nama>.mix.wav out/.work/<nama>.vo.wav timing.json`
  (residu SFX = mix − VO, dilaporkan per scene).
- Suara baru: tambahkan fungsi di `synth.py`, cek spektrogram (`showspectrumpic`) — hindari nada berdenging di tail.

## Video panjang dengan VO (pelajaran dari `battery`)
- Satu timeline kontinu per video (`scenes/<video>.html` + modul per scene) supaya karakter, kamera, dan background
  nyambung; scene pemilik waktu `t` memberi kamera/background/karakter, scene lain hanya menggambar elemennya.
- Waktu VO di `timing.json`; waktu kata yang dipakai untuk sinkron **wajib dicek per frame** dengan `qa-strip.mjs`
  (estimasi bisa meleset ±6 frame).
- Transisi audio di cut: whoosh berhenti ±1 frame sebelum cut, lalu transien "tiba" (klik + body), bukan click di puncak whoosh.
- Momen gerak sangat cepat (dive, whip, slam) dideklarasikan di `SCENE.motionBlur`; check-smooth menganggapnya disengaja.
- Klaim visual harus faktual (contoh: baterai aus = redup + kapasitas turun, bukan retak/gembung dramatis).

## E. QA WAJIB sebelum render final
1. `node render.mjs <scene> --still t1,t2,t3,t4,t5 --sub 6 --sheet` → 5 still + contact sheet. Pilih titik:
   pembuka, momen sebelum impact, frame impact, hold, akhir.
2. Nilai dengan checklist ini; perbaiki dulu kalau ada yang gagal:
   - [ ] Ada elemen yang diam total > 0.5 detik? (harus tidak)
   - [ ] Ada gerak linear atau fade biasa? (harus tidak)
   - [ ] Ada elemen yang miring saat diam/hold? (harus tidak, semua 0°)
   - [ ] Teks terbaca jelas di ukuran layar HP?
   - [ ] Komposisi seimbang, tidak ada area kosong yang terasa "lupa diisi"?
   - [ ] Kelihatan seperti template/AI generik? Kalau ya, apa penyebabnya, lalu ubah.
   - [ ] SFX sinkron dengan gerakan (cek per frame)?
   - [ ] check-smooth lolos, tidak ada frame dobel, tidak ada frame kosong?
   - [ ] Pusat konten ±y 850–900, 40% bawah terisi, semua huruf ≥ 34 px?
   - [ ] Pusat horizontal elemen utama x = 540 ±10 px, konten penting di x 140–940 (`measure-center.mjs`)?
   - [ ] SFX 10–14 dB di bawah VO (hit ~8 dB) menurut `sfx/measure.py`?
   - [ ] Angka tajam & terbaca di setiap frame (tanpa motion blur / digit roll)?
   - [ ] Background terlihat di HP, tapi teks tetap menang di tes 25% + blur?
3. Render final `node render.mjs <scene>`, lalu **lihat `out/<scene>_sheet.png`** (contact sheet dari video asli —
   bug bisa muncul di video yang tidak terlihat di still).
4. `node check-smooth.mjs out/<scene>.mp4 --scene <scene>` harus `RESULT: SMOOTH` (termasuk audio onset di tiap impact).
5. Strip sinkronisasi frame+waveform untuk momen impact (lihat README) dan tulis penilaian di `QA.md`.
