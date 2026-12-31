# Class listener: facts, reuse (31 Dec 2026, read by an agent; UNVERIFIED means what it says)

Paths: VL = admin/voice-lab, S = supabase/functions. MEASURED = testing/voice-lab/hear-MEASURED.md. "Probe" = I ran the repo's own code in Node on this server (not on a phone); scripts are in (scratch, gone)

## Main points
1. **Shruti does not use onnxruntime.** It runs on the Cactus "needle" C engine, compiled to WASM for the lab. The maker publishes native libraries with nearly the same C calls. Use those, not WASM.
2. **The lab hides names on our server, not on the phone** (S/voice-lab/feedback/run.ts:17). ORDER wants them hidden before text leaves. The code is shared pure TS, so it can run on the phone, but the server's `feedback` request takes raw words plus the names list (contract.ts:135). A new request shape is needed.
3. **Shruti writes no full stops** (shruti.ts:23). The name and summary logic cuts sentences at stops, or else at up to 460 letters (S/_shared/review/material.ts:15). Pass one line per pause.
4. **Everything is sized for 3 minutes:** LAB.seconds 180, words 6,000 letters, names 30 (contract.ts:18-22). An hour needs windowing.

## Reuse map
I bundled the modules marked * together and compiled them with the repo's hermesc (Hermes 1.0.0, React Native 0.88.1). No errors, and 128 run-time-built regexes also compiled. Behaviour and speed on Hermes: UNVERIFIED.

**Pure, use as is**
| Module | Note |
|---|---|
| hear/score.ts*, names.ts*, same.ts* | wrong %, names right, differences, `unheard`, live clock. `align` is a full n×m table: pieces up to 3 min only |
| doubt/doubts.ts* | `mark`, `groups`, `howWell`. Probe with 6,000 words: 6.2 s, process at 1.6 GB. Must be windowed |
| hear/needle.ts* | `talking()` (live cutting) and `hearAll` are pure. `openNeedle` is tied to the WASM heap: replace with a native object having `hear/feed/stop` |
| hear/conformer.ts* | `piecesOf`, mel features and CTC decoding are pure. Needs a native ORT session, and TextDecoder (Hermes: UNVERIFIED) |
| hear/serve.ts | message protocol, no DOM |
| feedback/rules.ts* | probe: 0.4 s for 600 words, **18 s for 6,000** |
| feedback/prompts.ts*, sent.ts* | prompt versions, "see what was sent" |
| review/letters.ts*, corrections.ts* | Hindi to English letters; undo sheet |
| runs.ts* | CSV and grouping pure. `emptyDevice` takes storage by injection |
| session.ts*, ask.ts* | dependencies injected. `Keep` is synchronous (SecureStore adapter). Uses AbortSignal.timeout (session.ts:19) and FormData (ask.ts): UNVERIFIED on RN |
| record/quality.ts*, resample.ts*, wav.ts | pure |
| S/_shared/voice-lab/{contract,check}.ts*, S/voice-lab/prompt.ts*, S/_shared/review/{names,material,doer,safe}.ts* | hiding, sentence check, prompt |

**Tied to the browser**
| Module | Replace |
|---|---|
| hear/phone.ts | Worker and Cache Storage become a native module on its own thread. Keep the queue/load/turn logic |
| hear/worker.ts | drop |
| hear/model.ts | crypto.subtle, Cache/Response and streaming fetch become native download to file, resume and native SHA-256. Keep the rule "check the hash before every use" |
| hear/shruti.ts, indic.ts | keep option texts and `transcript()`; inject new `PhoneParts` |
| hear/browser.ts | Web Speech becomes Android SpeechRecognizer |
| hear/cloud.ts | logic reusable; the Blob from bytes (last lines of `run`) likely needs a file URI |
| store.ts | IndexedDB becomes files plus SQLite. Keep rules: 2 s rows, no orphan rows |
| record/{microphone,tap,take,lab,file,cut,tab}.ts | getUserMedia, AudioWorklet, wake lock become a native foreground recorder |
| review/player.ts, dom.ts, review/tab.ts; doubt/tab.ts; feedback/{tab,editor,result}.ts; ui.ts, results.ts, main.ts, inputs.ts | DOM: rewrite screens. The DROPS and WITHHELD wording is reusable |
| review/desk.ts, engines.ts; feedback/providers.ts | no DOM of their own; they need a `Lab` object |

## Shruti exactly
- **Model:** `https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072/shruti.cact`, 29,546,527 bytes, sha256 `b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065` (shruti.ts:7).
- **Lab engine:** needle.wasm, 929,785 bytes, sha256 `a6f87da3…13d2` (shruti.ts:9), plus needle.js, 62,082 bytes. One thread (CONTRACT section 11).
- **Licence:** Apache-2.0; keep NOTICE (public/admin/voice/needle/NOTICE.txt).
- **Architecture:** 55M parameters, 8 encoder + 8 decoder layers, 4-bit weights, 5-beam search, 30 s windows, 80 ms frames ([model page](https://huggingface.co/udgamlabs/Shruti), [README](https://github.com/udgamlabs/shruti)). Feature extraction happens inside the engine; we only pass 16 kHz mono Float32. Exact mel settings: UNVERIFIED.
- **Whole recording:** given at once, no cutting by us (needle.ts:37).
- **Live:** passes of at least 1 s; stretch closed at a pause after 5 s, at the latest after 15 s (needle.ts:40-51).
- **Words:** start, end and probability from the engine; still-open live words are marked `estimated`.
- **Languages:** Hindi, English, mixed. No stops or capitals. Names go in as keywords, one per line.
- **Measured by us, computer voices, server CPU (MEASURED):**
  - Wrong words, quiet: English 30/174, Hindi 4/80, mixed 32/88. Noisy: 19/92, 14/72, 30/51.
  - With names as keywords, English quiet drops to 20/174.
  - Speed 0.16 s per second of sound (31 s for 180 s); 68 to 98 MiB; live about 1 s behind.
  - **Invents words when nobody speaks: 20 in 2 of 3 rooms, more with keywords.** Can drop a whole sentence after a pause (1 of 48).
- **Maker's phone figures** (Galaxy F62, Android 13, 2 threads): 60 s in 9.5 s, peak 80 MB. By that rate an hour is about 9.5 min of work (my sum; heat unknown).
- **Maker's limits** ([limits.md](https://raw.githubusercontent.com/udgamlabs/shruti/main/onnx/docs/limits.md)): far-away or speaker-played sound "throws it"; rare names misspelt; sometimes stuck repeating (117 of 9,536 clips).

**Native route (best fit)**
- [Cactus 4.1.0](https://huggingface.co/Cactus-Compute/cactus/tree/main/releases/4.1.0), Apache-2.0 including binaries.
- android-arm64 `libcactus.a`: 2,822,672 bytes, sha256 `ba543bb4305f7648120b97f7be57e230fc5432a6eb7bc416817d1f2f78a1f5fb`.
- ios-arm64: 1,965,216 bytes, sha256 `c811cb28906088491b1af2d1ec8593dc2c00a225603c97f190ac31137ec5e47a`. A simulator build exists.
- cactus.h: `cactus_load`, `cactus_transcribe`, `cactus_stream_transcribe_process/_stop`, `cactus_set_threads`. Same arguments as needle.ts:9-12, new prefix. State is global: one engine, one call at a time.
- Static library, so we write a C++/JNI wrapper with the NDK.
- Maker says: "we have not yet built and run an app that way"; iPhone not tested ([integrate.md](https://raw.githubusercontent.com/udgamlabs/shruti/main/onnx/docs/integrate.md)). I found no React Native package. Minimum Android/iOS version: not stated.
- The maker says command line and WASM make no network calls, and its Python package sends usage counts. The C library: UNVERIFIED; test it.

**Fallback:** sherpa-onnx pack (53 MB, about 190 MB memory, sample Kotlin app). No live words, no language setting, and the Hindi ONNX build failed the maker's own comparison with the engine.

## IndicConformer Hindi exactly
- **Files:** `https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/`
  - `model.int8.onnx`: 137,507,239 bytes, sha256 `00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e`
  - `tokens.txt`: 2,700 bytes, sha256 `152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981` (indic.ts:8-13)
- **Licence:** used as MIT (indic.ts:20). CONTRACT section 11 notes the repack once said Apache-2.0 and upstream MIT.
- **Runtime:** onnxruntime-web 1.31.1, WASM, one thread. In the app: native ONNX Runtime or sherpa-onnx (the repack is named for it); neither tried by us.
- **Features** (conformer.ts:25-46): 80 mel bands, 25 ms window, 10 ms hop, 512 FFT, pre-emphasis 0.97, normalised per band. Inputs `audio_signal`, `length`; output `logprobs`.
- **Decoder:** greedy CTC, 40 ms steps, which also gives word times (conformer.ts:49-59).
- **Cutting:** at most 20 s, at the quietest moment 10 to 20 s after the last cut (conformer.ts:9-22).
- **Limits:** Hindi letters only, no live words, no name keywords, score not trusted.
- **Measured (P480, computer voices unless said):** Hindi 5/80 quiet, 8/72 noisy; mixed 38/88 and 22/51; no invented words in silence; 13.9% wrong on 12 clips of real people; 0.21 s per second of sound; about 850 to 966 MB in Chromium. Native memory unknown. Its engine is closed after each run (indic.ts:31).

NOT RUN for both: our phones, real coach, real gym (MEASURED).

## How name hiding works
- `disguise` (names.ts:163) replaces any word equal to, or sounding like, a listed name with "Child X", across Latin and Indian scripts and with endings. It gives a map back to the original text.
- `namesOf` (check.ts:23) first splits joined names such as TeamMira.
- `readyFor` (check.ts:64) also hides names in subject, class, ages and skills, and holds back sentences about safety, orders to an AI, and unreadable scripts.
- `checkAnswer` (check.ts:110) drops lines without a source, on a wrong or unknown child, comparisons, and invented names.

**Holes, seen in my probe** (list: Mira, Kabir, Anaya, Rehan, Zoya, Priya Sharma)
| Said | Sent |
|---|---|
| "zoravar was good", "aarav did…" (not on list, small letters) | **unchanged** |
| "anya ran" (Anaya misheard) | **unchanged** |
| "teammira", "coachkabir" | **unchanged** |
| "mi ra", "ka bir" | **unchanged** |

- Caught: Meera, मीरा, kabeer, myra, capital "Aarav", आरव.
- **The first hole is worse with Shruti**, which writes only small letters: any unlisted child, parent or helper goes out. P473/REPORT.md:38 saw the same.
- names.ts:5 admits: unknown nicknames in small letters or Indian scripts, and names written as another word, are not found.
- Over-hiding: "mirza" is hidden.
- QA-DEF-15099 (y for i: Mylo, Kyara) concerns `mayNameAChild` in the live app, src/shared/childNames.ts (SESSION_STATE.md:33). CONTRACT section 10, point 10 says the lab shares that gap.

**Suggested guard:** send only passages picked on the phone, keep the whole class list complete, and hold back a passage with an unknown word where a person stands.

## Traps for the summary
- **Safety lines never reach the AI.** "rihan fell", "mira hurt her knee" and "Mira was crying today" gave nothing to send. Output (c) must come from phone rules (`withheld`, `safetyOf`).
- **Without line breaks** 6,000 words became 71 "sentences"; with one line per utterance, 909. In one joined line about three children, one fall withheld all three. Use `Transcript.pieces` (new piece after a 0.6 s pause, shruti.ts:11-15) or `lineStarts` (corrections.ts:15).
- **Tap to hear:** FeedbackLine gives letter positions, not seconds (contract.ts:116). Build the letter-to-word-time map ourselves.
- **Size:** 6,000 words were about 33,600 letters after hiding, over 5 times the 6,000 limit. Cloud listening: 20 requests a day per service for the whole lab (contract.ts:20), 30 s for Saaras.