// Trial, not shipped: IndicConformer Hindi as our classic worker would run it. All files come as bytes; the program is imported as the worker starts. Numbers: ../hear-MEASURED.md
import { features, decode, readTokens } from './asr.mjs';
const lib = import('/admin/voice/onnx/ort.wasm.bundle.min.mjs'); let ses, tok, ort;
self.onmessage = async ({ data: m }) => { try { const t = performance.now(); ort = await lib;
  if (m.do === 'load') { const leaks = []; for (const u of ['/leak', 'https://huggingface.co/leak']) try { await fetch(u, { mode: 'no-cors' }); leaks.push(u); } catch {}
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = m.files[2]; tok = readTokens(new TextDecoder().decode(m.files[1])); ses = await ort.InferenceSession.create(m.files[0], { executionProviders: ['wasm'] }); return postMessage({ id: m.id, is: 'done', ms: performance.now() - t, leaks }); }
  const x = features(m.samples), r = (await ses.run({ audio_signal: new ort.Tensor('float32', x.data, [1, 80, x.T]), length: new ort.Tensor('int64', [BigInt(x.T)], [1]) })).logprobs, words = decode(r.data, r.dims[1], 257, tok);
  postMessage({ id: m.id, is: 'done', words: words.map(w => ({ text: w.word, from: w.from, to: w.to })), ms: performance.now() - t });
} catch (e) { postMessage({ id: m.id, is: 'failed', code: String(e?.stack ?? e) }); } };
