# Coach's voice: the measurement (P555, 31 December 2026)

**Pass line, written before the unseen voices were run:** on speakers never used for a threshold, at most 5% of the stretches of other people are marked "coach", overall and in each of the three lengths. No better than chance after two tries: left out.

**Result: met.** 0.8% overall; 0.8, 1.0 and 0.6% in the three lengths. One try was enough. Robot-measured on a computer; no phone, no coach.

- **Voices.** Setting: 67 adults (40 real, LibriSpeech dev-clean; 27 computer voices). Unseen: 67 others (40 from test-clean; 27 computer voices). LibriSpeech CC BY 4.0, English. Kokoro 82M Apache-2.0, Hindi and English, with other sentences for each set. A Hindi set of real voices (openslr.org/103) was left out: its licence is not clear.
- **Hall.** Rooms and noises of openslr.org/28 (Apache-2.0), others in each set. Near or far, quiet or with loud noise and four people talking. Everything went through AAC at 32 kbps, as in the recorder.
- **Model.** CAM++ of 3D-Speaker, Apache-2.0 by its maker's card, file and hash in `listener/modules/coach-voice/android/.../core/Model.kt`; engine sherpa-onnx 1.13.8, the version in the app.
- **Order.** Pass line: commit 8e8b02581. Thresholds (`rule.json`): 76c79d468, from the setting voices alone. After that the unseen voices were run once; a first start stopped before any score, because one speaker had no long recording in another chapter.

Unseen voices, in %. Every stretch is compared with every coach of the same kind (real with real, computer with computer).

| | coach stretches | marked coach % | unsure % | other % | others stretches | marked coach % | unsure % | other % |
|---|---|---|---|---|---|---|---|---|
| All | 1580 |  86.6 |  10.8 |   2.6 | 53560 |   0.8 |  53.5 |  45.7 |
| 3 to 5 s | 508 |  82.1 |  14.6 |   3.3 | 17368 |   0.8 |  43.7 |  55.5 |
| 5 to 10 s | 640 |  88.1 |   9.5 |   2.3 | 20800 |   1.0 |  61.9 |  37.1 |
| over 10 s | 432 |  89.6 |   8.3 |   2.1 | 15392 |   0.6 |  53.1 |  46.3 |
| computer | 620 |  79.8 |  13.9 |   6.3 | 16120 |   1.2 |  45.9 |  52.8 |
| real | 960 |  90.9 |   8.9 |   0.2 | 37440 |   0.6 |  56.7 |  42.7 |
| far, loud | 395 |  52.7 |  37.2 |  10.1 | 13390 |   0.4 |  53.0 |  46.6 |
| far, quiet | 395 |  97.7 |   2.0 |   0.3 | 13390 |   0.9 |  52.3 |  46.8 |
| near, loud | 395 |  95.9 |   4.1 |   0.0 | 13390 |   0.9 |  54.5 |  44.6 |
| near, quiet | 395 | 100.0 |   0.0 |   0.0 | 13390 |   1.0 |  54.2 |  44.8 |
| en | 1256 |  88.1 |  10.1 |   1.8 | 45136 |   0.7 |  55.1 |  44.2 |
| hi | 324 |  80.9 |  13.6 |   5.6 | 8424 |   1.2 |  44.9 |  53.9 |
| others of the same sex only | 1580 |  86.6 |  10.8 |   2.6 | 26092 |   1.5 |  61.9 |  36.6 |
Coaches with more than 5% of the others marked as them: 0 of 67, the worst 4%
Shown as the coach's but somebody else's: without marks 40%, with marks 0.6%
Equal error 7.3% (50% is chance)

"Shown as the coach's but somebody else's" is a sum: 6 of 10 stretches are taken to be the coach's.

**Weak spot:** a coach far away in a loud hall is known in half of the stretches only, and one in ten is called somebody else. So a mark is a hint, never a reason to leave something out.

**NOT MEASURED:** children's voices; real Hindi voices; a real hall, phone or coach; two people in one stretch; whether the marks help a summary.

Again: get the files named in `embed.py` and `voices.py`, then `voices.py`, `embed.py tune`, `score.py fix`, `embed.py unseen`, `score.py show`. No sound or model goes into Git.
