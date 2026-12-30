# Words on the phone: measured by hand (P460, 30 Dec 2026)

Computer voices and invented names; a server's processor, one thread. **Real voices, a phone, Safari, a real gym: NOT RUN.** CI never fetches a model.

## Shruti (built in)
Real model and engine through our own worker in Chromium, under the header of CONTRACT section 7, once with a true download from the maker (redirected to `us.aws.cdn.hf.co`, going on after a stop is allowed there). No request while it listens.

| 42 recordings of `testing/v6/ai-measure` | Wrong words | With 30 names as keywords |
|---|---|---|
| English, quiet / noisy | 30 of 174 / 19 of 92 | 20 of 174 / not measured on the final code |
| Hindi, quiet / noisy | 4 of 80 / 14 of 72 | 4 of 80 / not measured on the final code |
| Mixed, quiet / noisy | 32 of 88 / 30 of 51 | 32 of 88 / 30 of 51 |
| Nobody speaks, 3 rooms (voices backwards) | 20 invented words in 2 rooms, none in digital silence and faint hiss | more invented words |

- About 1.5 s for 9 s of sound, 31 s for 180 s; memory 68 to 98 MiB. Live: about 1 s behind.
- It can leave out a whole sentence after a pause (1 recording of 48). Cutting at pauses (20 to 53 invented words) or hearing the gap again (invented words in 3 of 17 noisy recordings) is worse, so neither is done: the page says where there was sound and no word.
- A live talk is closed at a pause after 5 s, at the latest after 15 s; without that it falls further behind with every second.

## IndicConformer Hindi (first trial; built in since, see the end)
`https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/` `model.int8.onnx`, 137,507,239 bytes, sha256 `00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e`; `tokens.txt`, 2,700 bytes, sha256 `152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981`. Licence of this repack: MIT.
- Works in Chromium under the same header. Real people (12 FLEURS clips): 13.9% wrong words. Computer voices: Hindi 13 of 138, mixed 66 of 126. No invented words in 9 clips without speech. 0.19 s for each second of sound, 720 MB of memory (1.1 GB with 60 s at once, so cut to 20 s).
- Needs three files of onnxruntime-web 1.31.1 at our own address: `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.mjs`, `ort-wasm-simd-threaded.wasm` (14.8 MB).

## After the second shift (P466, 30 Dec 2026)
- By hand, on the joined page in Chromium: the real model and the real `needle.wasm`, handed over as bytes to a worker with `connect-src 'none'`: loaded, answered ("No speech" for `e2e/fixtures/voice-sample.wav`), ready again 0.4 s after a reload. The numbers above come from the same engine and calls, before the files were fetched by the page. NOT RUN again with voices.

## IndicConformer against Shruti on the same recordings (P480, 30 Dec 2026): it passes
Made by `hear-indic/measure.mts` in Chromium under the two headers of vercel.json: files handed over as bytes, a classic worker with `connect-src 'none'`. Fresh computer voices (Piper), so Shruti's numbers differ a little from the first table. No names typed. A phone, Safari, real voices: NOT RUN.

| | IndicConformer | Shruti |
|---|---|---|
| Wrong words, Hindi quiet / noisy | 5 of 80 / **8 of 72** | **2 of 80** / 20 of 72 |
| Wrong words, mixed quiet / noisy | 38 of 88 / **22 of 51** | **29 of 88** / 31 of 51 |
| Nobody speaks, 3 recordings | **no words** | 22 invented words in 2 of them |
| Engine start, files already there | 1.7 s | **0.1 s** |
| Time for each second of sound | 0.21 s | **0.16 s** |
| 20 s at once: time, most memory of the page | 4.6 to 4.9 s, 846 to 854 MB | **3.6 s, 294 MB** |
| 60 s at once | 20 to 27 s (two runs), 1,222 MB | **13.5 s, 353 MB** |

- Better in noise and silence, worse in memory, quiet and mixed speech. Not worse in every respect, so it is offered for Hindi.
- Two program files are enough, not three: `ort.wasm.bundle.min.mjs` (77,024 bytes, sha256 `51bd7168175767324ab0acfcfc4ca94a096a3826e3ebac9ccc4f195eb865f8dd`) and `ort-wasm-simd-threaded.wasm` (14,848,852 bytes, sha256 `4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d`), MIT, Microsoft. The program is loaded with `import()` as the worker starts; the wasm is given as `env.wasm.wasmBinary`. Licence of the model: MIT, AI4Bharat.
- The maker's host refuses anonymous downloads for a while when one address asks often (seen once, "rate limit"); the page then says DOWNLOAD.


## IndicConformer in the page (P481, 30 Dec 2026): built in
By hand in Chromium on a server, through the real page under the headers of vercel.json, with a true download from the maker: `npx playwright test -c testing/voice-lab/hear-indic/hand.config.ts`. Computer voices. **A phone, Safari, real voices, a real gym: NOT RUN.**

| | |
|---|---|
| Opening the page and tab b | nothing asked of the maker, no engine started, 157 MB |
| Download and first start after the tap | 5.5 s on a fast line; most memory 966 MB |
| 74 s of Hindi, quiet and noisy, in pieces | 12 of 152 words wrong (each recording alone: 13 of 152), 18.5 s, most memory 888 MB |
| 180 s | 44 s, most memory 821 MB |
| Four seconds after a run | 208 to 219 MB: the worker has ended |
| Asked while it listens | only our own two program files for the next worker, and our own server for the state of the cloud engines; no sound |

**The cut.** Eight long recordings of 21 to 45 s (Hindi and mixed, quiet and noisy, with pauses and with the pauses taken out), wrong words together: uncut 146, at the quietest moment **141**, exactly every 20 s 151; heard half a second longer on both sides 149, one second longer 148. So: quietest moment, no overlap. Measured with the trial code of the same rule, before it went into `hear/conformer.ts`. Few recordings: this shows no loss, not a gain. Without any pause a cut can still go through a word.
Other settings of the engine (memory arena, memory pattern, fewer optimisations) do not lower its 439 MB for 20 s; pieces of 10 s would save about 70 MB.
The recordings of `measure.mts` again, voices made anew: Hindi 6 of 80 and 8 of 72 (noise), mixed 38 of 88 and 23 of 51, no word where nobody spoke; 60 s now 889 MB, not 1,222. The page says "about 900 MB", as measured there.
