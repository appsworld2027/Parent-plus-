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

## IndicConformer Hindi (tried once, not built in)
`https://huggingface.co/daxpatel235/sherpa-onnx-indicconformer-hi-ctc-int8/resolve/a8ffc1367991f55519533c4f83f5bc383a7a35a4/` `model.int8.onnx`, 137,507,239 bytes, sha256 `00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e`; `tokens.txt`, 2,700 bytes, sha256 `152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981`. Licence of this repack: MIT.
- Works in Chromium under the same header. Real people (12 FLEURS clips): 13.9% wrong words. Computer voices: Hindi 13 of 138, mixed 66 of 126. No invented words in 9 clips without speech. 0.19 s for each second of sound, 720 MB of memory (1.1 GB with 60 s at once, so cut to 20 s).
- Needs three files of onnxruntime-web 1.31.1 at our own address: `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.mjs`, `ort-wasm-simd-threaded.wasm` (14.8 MB). P457 decides. Sound features, decoding and the worker that ran: `hear-indic/`.

## After the second shift (P466, 30 Dec 2026)
- By hand, on the joined page in Chromium: the real model and the real `needle.wasm`, handed over as bytes to a worker with `connect-src 'none'`: loaded, answered ("No speech" for `e2e/fixtures/voice-sample.wav`), ready again 0.4 s after a reload. The numbers above come from the same engine and calls, before the files were fetched by the page. NOT RUN again with voices.
- Left for IndicConformer: `onPhone` in `hear/phone.ts` takes any list of checked files (model, tokens, `ort-wasm-simd-threaded.wasm`) and `browserParts(program)` gives the worker its name, but `worker.ts` always loads `needle.js`: let it look at its name. Trial in `hear-indic/` ran as a module worker under the old header; with files handed over as bytes and `connect-src 'none'` NOT RUN. Cutting to 20 s: NOT TESTED. It must not start when the page opens and should end after a run (720 MB).
