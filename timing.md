# timing — touch (VO `vo/touch.mp3`, 42.606 s → video 42.600 s = 1278 frames @ 30 fps)

Diukur ulang. Kalimat: `ffmpeg silencedetect noise=-35dB d=0.35` (jeda pendek d=0.15). Kata: onset fonem pertama,
dibaca dari spektrogram `tools/vo_spec.py` (grid 0.1 s) + kandidat onset energi `tools/vo_onsets.py`.
Model ASR/forced-alignment tidak bisa dipasang di environment ini, jadi waktu kata = pembacaan manual spektrogram (±1–2 frame);
yang bertanda *est* hanya dari envelope energi. Data mesin: `timing.json` (dibaca langsung oleh scene).

## Kalimat

| id | teks | perkiraan user | terukur | selisih | frame |
|---|---|---|---|---|---|
| S1 | Your phone screen works with a sausage. | 0.00–2.12 | 0.03–2.14 | 0.02 s | 1–64 |
| S2 | But not with gloves. | 2.56–3.80 | 2.56–3.81 | 0.01 s | 77–114 |
| S3 | When the iPhone launched in Korea, sausage sales actually went up. | 4.31–7.76 | 4.31–7.76 | 0.00 s | 129–233 |
| S4 | People were using them to text in the cold. | 8.36–10.33 | 8.36–10.34 | 0.01 s | 251–310 |
| S5 | Here's why. | 10.85–11.30 | 10.82–11.34 | 0.04 s | 325–340 |
| S6a | Your screen doesn't feel pressure. | 11.84–13.60 | 11.84–13.64 | 0.04 s | 355–409 |
| S6b | It feels electricity. | 14.02–15.32 | 14.02–15.32 | 0.00 s | 421–460 |
| S7 | Under the glass is a grid of tiny electric fields. | 15.74–18.61 | 15.74–18.62 | 0.01 s | 472–559 |
| S8 | Your finger is salty and full of water, so it conducts, and pulls a little charge right where you tap. | 19.08–24.56 | 19.08–24.56 | 0.00 s | 572–737 |
| S9a | That's also why rain makes your phone go crazy. | 25.16–27.77 | 25.16–27.78 | 0.01 s | 755–833 |
| S9b | Every drop looks like a finger. | 28.17–29.68 | 28.17–29.72 | 0.04 s | 845–892 |
| S10a | Gloves block it. | 30.20–31.14 | 30.19–31.14 | 0.01 s | 906–934 |
| S10b | A plastic pen does nothing. | 31.61–33.16 | 31.61–33.21 | 0.05 s | 948–996 |
| S11a | The first finger touchscreen? | 33.71–35.04 | 33.71–35.05 | 0.02 s | 1011–1052 |
| S11b | Built in 1965, for air traffic control. | 35.52–38.27 | 35.52–38.32 | 0.05 s | 1066–1150 |
| S12 | Sixty years later, it still can't tell your finger from a sausage. | 38.77–42.37 | 38.77–42.39 | 0.02 s | 1163–1272 |

Kesimpulan: semua batas kalimat dari user cocok dengan ukuran (selisih ≤ 0.05 s, rata-rata 0.02 s) — dipakai nilai terukur.
Jeda di dalam kalimat: S3 5.89–6.06 (setelah *Korea*), S8 21.13–21.30 dan 22.25–22.40, S11b 37.02–37.21 (setelah *1965*).

## Onset kata kunci

| scene | kata | onset (s) | frame | catatan |
|---|---|---|---|---|
| S1 | sausage | 1.50 | 45 | s-fricative 1.50, stressed vowel 1.585 |
| S2 | gloves | 3.30 | 99 |  |
| S3 | iPhone | 4.78 | 143 |  |
| S3 | Korea | 5.47 | 164 |  |
| S3 | sausage | 6.10 | 183 | /s/ 6.10, vowel 6.18 |
| S3 | sales | 6.63 | 199 |  |
| S3 | went up | 7.36 | 221 |  |
| S4 | using | 8.77 | 263 | est |
| S4 | text | 9.51 | 285 | est |
| S4 | cold | 10.03 | 301 | est |
| S5 | why | 11.07 | 332 |  |
| S6a | pressure | 12.89 | 387 |  |
| S6b | feels | 14.23 | 427 |  |
| S6b | electricity | 14.47 | 434 |  |
| S7 | glass | 16.10 | 483 |  |
| S7 | grid | 16.76 | 503 |  |
| S7 | electric | 17.70 | 531 |  |
| S7 | fields | 18.20 | 546 |  |
| S8 | finger | 19.27 | 578 |  |
| S8 | salty | 20.02 | 601 |  |
| S8 | water | 20.72 | 622 |  |
| S8 | conducts | 21.70 | 651 |  |
| S8 | pulls | 22.80 | 684 |  |
| S8 | charge | 23.33 | 700 |  |
| S8 | tap | 24.36 | 731 |  |
| S9a | rain | 25.82 | 775 |  |
| S9a | crazy | 27.30 | 819 | est |
| S9b | drop | 28.62 | 859 |  |
| S9b | finger | 29.41 | 882 |  |
| S10a | gloves | 30.20 | 906 |  |
| S10a | block | 30.75 | 922 |  |
| S10b | plastic | 31.72 | 952 |  |
| S10b | pen | 32.14 | 964 |  |
| S10b | nothing | 32.71 | 981 |  |
| S11a | first | 33.80 | 1014 |  |
| S11a | touchscreen | 34.50 | 1035 |  |
| S11b | 1965 | 35.92 | 1078 | /n/ of nine; vowel 35.97 |
| S11b | air | 37.39 | 1122 |  |
| S11b | traffic | 37.57 | 1127 |  |
| S12 | sixty | 38.76 | 1163 |  |
| S12 | can't | 40.52 | 1216 |  |
| S12 | finger | 41.20 | 1236 |  |
| S12 | sausage | 41.70 | 1251 | /s/ 41.70, vowel 41.89 |
