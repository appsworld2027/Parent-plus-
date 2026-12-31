# Class listener: facts, engines (31 Dec 2026, read by an agent; UNVERIFIED means what it says)

**VERDICT**
- Shruti is not an ONNX model. sherpa-onnx and onnxruntime cannot open the lab's file.
- Run the lab's exact file with its maker's own C engine (`libcactus.a`) behind a small JNI wrapper in the recording service.
- Use sherpa-onnx or ORT only in step C, for IndicConformer, voice detection and coach voice.
- **Blocker to plan for:** the engine has no android-x86_64 build, but our APK and emulator use x86_64.

"Measured here" means this Linux x86 server, 31 Dec, in scratch. No phone was used: **every M36, iPhone 15 and OnePlus figure is NOT RUN**.

## 1. Which Shruti
- The lab uses `shruti.cact`: 29,546,527 bytes, sha256 `b189e954…`, revision `29e4af5a` (`admin/voice-lab/hear/shruti.ts:7`). I downloaded it and the hash matches.
- Input is 16 kHz float samples passed directly. The engine makes its own features (`needle.ts:21,27`), so there is no feature code to port. Language and keywords go in as text.
- 55M parameters, 4-bit weights, Apache-2.0: https://huggingface.co/udgamlabs/Shruti

## 2. Engines for Shruti

| | Cactus native | sherpa-onnx + Shruti-ONNX | ORT directly | ort-web / WebView |
|---|---|---|---|---|
| Same file | **Yes** | No: other export, 53 MB | No: 32 or 53 MB export | No for ort-web. The lab's `needle.wasm` reads the file |
| Names as keywords | Yes | Not in its docs | Not in its docs | needle: yes |
| Word times | Yes | **0 returned here** | UNVERIFIED | needle: yes |
| Memory | 80 MB on a phone (maker) | 342 MB here, 20 s pieces | 32 MB build about 1 GB; int8 about 120 MB (maker) | Lab page: 294 MB for 20 s (`hear-MEASURED.md`) |
| Speed, 1 thread, here | 0.10 of real time | 0.09 to 0.10 | not measured | 0.16 (lab) |
| Native library, arm64 | **2.5 MB, 1.1 MB zipped** (test build) | AAR size UNVERIFIED | 36.3 MB, 13.7 MB zipped (1.32.0) | none |

- The Shruti-ONNX maker says: "On a phone the original engine is faster and lighter". Also: no streaming in the sherpa pack, and cut to 30 s or the text can repeat. Its Hindi build is marked "FAIL" on their own parity test. https://huggingface.co/udgamlabs/Shruti-ONNX
- **WebView in the background:** I would not rely on it for an hour with the screen locked. UNVERIFIED, my judgement.
- `onnxruntime-react-native` is at 1.24.3. `react-native-sherpa-onnx` 0.4.4 downloads its native libraries at build time and also refers to ffmpeg and libarchive prebuilts. RN 0.88 support of both is UNVERIFIED. Audio should not pass through JS anyway, so prefer our own Expo module in Kotlin.

**Cactus facts**
- Files: https://huggingface.co/Cactus-Compute/cactus, `releases/4.2.2/android-arm64/` (`cactus.h`, `libcactus.a`). Also `ios-arm64` and `ios-sim-arm64`. Apache-2.0.
- I found no C or C++ source in the public GitHub repo, only prebuilt binaries. Pin them by hash.
- **Link test passed:** JNI stub + `libcactus.a` with NDK r27b and `-static-libstdc++`, no undefined symbols. CI uses the same NDK 27.1.12297006 (`scripts/install-android-sdk.py:80`). The library has not been loaded on a device.
- arm64 object: no `socket`, `connect` or `getaddrinfo` references. The maker describes telemetry for the Python package only.
- The API has no model handle, so treat it as one global instance: one worker thread, calls one at a time.
- Calls needed: `cactus_load`, `cactus_set_threads`, `cactus_transcribe(pcm, n, language, keywords, 1, out, cap)`.

**Speed**
- Maker, Galaxy F62 (Exynos 9825, 6 GB), with this same model file: 60 s in 9.5 s on 2 threads, 80 MB. 4 threads: 12.6 s. **8 threads: 65.8 s, slower than real time.** Set 2 explicitly. Source: `eval/phone_benchmark.json` in the Shruti repo.
- Estimate, not measured: at that rate an hour of sound costs about 9.5 minutes of 2-core work before skipping silence.
- Here, 10 minutes in one call: 57 s, 141 MB.
- **Do not use the streaming call.** Here 60 s took 49 s streamed in 1 s chunks, against 6 s in one call. Cut at a pause (about 10 to 25 s, hard limit 30 s) and transcribe each piece once. Text then appears per piece.
- The lab saw invented words on two non-speech recordings, and a sentence lost after a pause (`hear-MEASURED.md`). Its tests also found that cutting at pauses and re-hearing gaps **added** invented words. So test voice detection + Shruti as its own variant; do not assume it helps.

**x86_64 gap**
- The APK is built for, and checked to contain, both `arm64-v8a` and `x86_64` (`scripts/build-android-preview.py:18`, `build_support.py:21`). Cactus offers android arm64, armv7 and riscv64 only.
- Options: (a) an x86_64 stub, Shruti greyed out with the reason, and the emulator proves recording, crash, call and lock while a fake engine feeds the transcript; (b) also use `needle.wasm` in a WebView on x86_64 only, with the same model file; (c) an arm64-only APK on an emulator with ARM translation, UNVERIFIED.
- I recommend (a), plus real-model tests on Linux with the maker's linux-x86_64 binary. That works: I ran it.

## 3. Phone
- **M36:** Exynos 1380 (4x A78 at 2.4 GHz + 4x A55), **6 or 8 GB RAM**, 5,000 mAh. https://m.gsmarena.com/samsung_galaxy_m36_5g-13967.php, notebookcheck.net. Which RAM the founder has is unknown: read it with `ActivityManager.MemoryInfo`.
- **Battery:** no trustworthy figure found. The app's own report must measure it. If hot (`PowerManager` thermal status), pause the words and keep recording.

## 4. 16 KB pages
- Google Play: apps targeting Android 15+ must support it, and updates without it are blocked from **1 February 2027**. https://developer.android.com/guide/practices/page-sizes
- That is a Play rule. For our sideloaded APK the real question is the phone's page size; the M36's is UNVERIFIED (`getconf PAGE_SIZE`). Build aligned anyway.
- Checked with readelf: my Cactus test build and both ORT 1.32.0 arm64 libraries are 0x4000 aligned. sherpa-onnx sets the flag in `CMakeLists.txt:270` (its published AAR not inspected).
- NDK 27 needs `-Wl,-z,max-page-size=16384` and `common-page-size=16384`.

## 5. IndicConformer Hindi
- Lab file: `daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8`, revision `a8ffc136…`, `model.int8.onnx` 137,507,239 bytes + `tokens.txt` 2,700 bytes. **Not gated, MIT.** Hashes in `indic.ts:11-12`.
- The original (`ai4bharat/indicconformer_stt_hi_hybrid_ctc_rnnt_large`, 523 MB .nemo) is MIT but **gated (auto-approve)**. The 600M multilingual one is also gated. `nmukthap/vertexvoice-indic` `hi/` is ungated, Apache-2.0, about 137 MB.
- sherpa-onnx opens the lab file unchanged as NeMo CTC and returns timestamps, so `conformer.ts` need not be ported.
- Native here, 1 thread: load 0.9 s, 263 MB. **10 s pieces: 428 MB peak, 0.115 of real time. 20 s pieces: 618 MB, 0.131.** The browser needed about 900 MB. Use pieces of 10 s or less.
- Lab wrong words, Indic against Shruti: Hindi noisy **8 against 20** of 72; Hindi quiet 5 against 2 of 80; mixed quiet 38 against 29 of 88; mixed noisy 22 against 31 of 51. No invented words in the lab.
- The Shruti maker reports 88 invented words on 100 silent clips for the fp32 IndicConformer, so gate it with voice detection too.
- It writes English in Hindi letters.
- Run it after class or on a chosen piece first. Offer it live only if enough memory is free. Never load it beside other heavy models.

## 6. Skipping silence

| | Silero | WebRTC |
|---|---|---|
| Licence | MIT | BSD (UNVERIFIED) |
| Size | 2.2 MB + ORT or sherpa | 158 KB, no ORT (android-vad README) |
| Cost | here 0.26 s per 60 s | much less |
| Accuracy | MCC 0.72 | 0.41 (small 1.1 h test, https://arxiv.org/abs/2601.17270) |

- **Step A:** WebRTC or a simple loudness gate, set lenient, to avoid shipping ORT. **Step C:** Silero through sherpa-onnx, already loaded for the other models.
- Neither tells coach from children: children's speech counts as speech. Skipping only skips transcription; the recording stays whole.

## 7. Coach against children

| Model | Size | Notes |
|---|---|---|
| **3D-Speaker CAM++ en_voxceleb 16k** | 29.6 MB | 7.2M params, EER 0.65% on VoxCeleb1-O; toolkit Apache-2.0. First choice |
| 3D-Speaker ERes2Net en | 26.5 MB | alternative |
| WeSpeaker ResNet34-LM | 26.5 MB | licence UNVERIFIED |
| WeSpeaker CAM++ | 29.3 MB | same |
| NeMo SpeakerNet / TitaNet-small | 23.4 / 40.3 MB | licence UNVERIFIED |

- Ready ONNX files: https://huggingface.co/csukuangfj/speaker-embedding-models (ungated, but **no licence on the card**; cite the original projects). ECAPA is not in that collection and has about twice CAM++'s parameters: skip it.
- Measured here, CAM++: 512 numbers, 122 MB for the whole process, 0.035 s per 2 s window.
- **2 s windows are too short.** On one 16 s clip with two speakers, windows probably from the same person scored 0.21 to 0.74 and different people 0.06 to 0.34: they overlap.
- Adult-trained models lose accuracy on children: https://arxiv.org/html/2402.15214v1

**Threshold approach (proposal, untested)**
1. Record three sentences, at least 4 s of speech each. Reject a noisy or clipped take.
2. Average the normalised embeddings. Take the lowest of the three leave-one-out scores.
3. Score whole speech pieces of 3 s or more.
4. Give three answers: "coach" / "not sure" / "other". Start at about 0.5 and 0.3 and shift by that lowest score. Tune on the founder's adult test, not on these starting guesses.
5. **Mark only, never drop words.** Report results with and without it, as the order asks.
6. Store only the embedding and the sample, on the phone, with a delete button.

## 8. Getting models onto the phone, free
- **Shruti: bundle it in the APK** (+29.5 MB). It works offline at once, with no download failure in the 1-hour test. Check SHA-256 at first start.
- **IndicConformer and CAM++: download after a tap**, as in `model.ts`: pinned revision, resume by Range, SHA-256 before use, saved in app-private files. Range works on Hugging Face (206 seen).
- Hugging Face "rate limited" this server three times today, and the lab saw it once. Its documented limit is 3,000 file requests per 5 minutes per IP, subject to change: https://huggingface.co/docs/hub/rate-limits
- **Fallback mirror:** a GitHub Release in our public repo. Under 2 GiB per file, no bandwidth limit: https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases. Apache and MIT allow it with LICENSE and NOTICE. Do not commit models to git.
- Model download is the only network use here. No sound leaves the phone.

## 9. Order I recommend
- **A:** Cactus 4.2.2 JNI, 2 threads, bundled Shruti, pieces of 30 s or less, x86_64 stub.
- **C:** sherpa-onnx (tag v1.13.8 exists; PyPI has 2.0.4, which I tested) for Silero, CAM++ and IndicConformer.
- First thing to measure on the M36: real-time factor, peak memory, battery and heat over 60 minutes.

Scratch: (scratch, gone) (`j.cpp` link test, `t.py` sherpa timings).