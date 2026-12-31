// Fetches Shruti's engine (Cactus, made for phones) and its model from their makers into listener/modules/hear/native/, which Git ignores.
//   node scripts/listener/fetch-native.mjs           what the app needs
//   node scripts/listener/fetch-native.mjs --linux   also the engine for Linux, for the proof on a computer (tests/class-listener/hear/real/)
// Every file is known by its length and its sha256. A file that differs is refused and nothing of it stays on the disk; a file that is there and right is not fetched again.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FOLDER = join(dirname(fileURLToPath(import.meta.url)), '../../listener/modules/hear/native');
const CACTUS = 'https://huggingface.co/Cactus-Compute/cactus/resolve/d5ad8824d2f5305114f9b2eceb1e7c682b4edfc1/releases/4.2.2';
const SHRUTI = 'https://huggingface.co/udgamlabs/Shruti/resolve/29e4af5a84e9cd9361f161f6ee7f1b137e2c1072';
/** @type {{ path: string, url: string, bytes: number, sha256: string, only?: 'linux' }[]} */
export const FILES = [
  { path: 'include/cactus.h', url: `${CACTUS}/android-arm64/cactus.h`, bytes: 1878, sha256: '79d1afac0ae2945590b55253de71a69c4e8ac79bd4e7d5d53bafd4ece36bab1b' },
  { path: 'lib/arm64-v8a/libcactus.a', url: `${CACTUS}/android-arm64/libcactus.a`, bytes: 3455054, sha256: 'c46f6455475f7af2c03490ad4f2723f5fe928c90096e1b23aaec4b00493b59ea' },
  { path: 'lib/linux-x86_64/libcactus.a', url: `${CACTUS}/linux-x86_64/libcactus.a`, bytes: 3476298, sha256: '293170536a490f556aceb51834244d88572366236c7bc8554af1523f6a1b9b63', only: 'linux' },
  { path: 'assets/shruti.cact', url: `${SHRUTI}/shruti.cact`, bytes: 29546527, sha256: 'b189e954aaed4a9fd41acbad3ac05e486381e96325b22a4c695b9ea5153d7065' },
  // Engine and model are both Apache-2.0 with the same licence text; the app has to carry it and the notice.
  { path: 'assets/shruti-LICENSE.txt', url: `${CACTUS}/LICENSE`, bytes: 11358, sha256: 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30' },
  { path: 'assets/shruti-NOTICE.txt', url: `${SHRUTI}/NOTICE`, bytes: 1031, sha256: '4e2e035dfd9a58c597cb81e5d644635ce8fd2ebbd51e44cc22b8bc5bf4da8110' },
];

/** The engine for the coach's voice (sherpa-onnx, Apache-2.0, with ONNX Runtime, MIT) and the licences the app carries. The voice model itself is got on the phone, after a tap. */
export const VOICE_FOLDER = join(FOLDER, '../../coach-voice/native');
/** @type {{ path: string, url: string, bytes: number, sha256: string, only?: 'linux' }[]} */
export const VOICE_FILES = [
  { path: 'sherpa-onnx.aar', url: 'https://github.com/k2-fsa/sherpa-onnx/releases/download/v1.13.8/sherpa-onnx-1.13.8.aar', bytes: 50129134, sha256: '633c24321e06b1fe79feafa03ea16cbc0f8a286641e2da3559bac91bdb13bd96' },
  { path: 'assets/sherpa-onnx-LICENSE.txt', url: 'https://raw.githubusercontent.com/k2-fsa/sherpa-onnx/v1.13.8/LICENSE', bytes: 11358, sha256: 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30' },
  { path: 'assets/onnxruntime-LICENSE.txt', url: 'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.28.2/LICENSE', bytes: 1073, sha256: '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c' },
];

const right = (f, body) => body.length === f.bytes && createHash('sha256').update(body).digest('hex') === f.sha256;

async function bodyOf(f, get, wait, patience) {
  for (let turn = 1; ; turn++) {
    let answer, why;
    try { answer = await get(f.url, { signal: AbortSignal.timeout(patience) }); if (answer.ok) return Buffer.from(await answer.arrayBuffer()); why = `answer ${answer.status}`; } catch (e) { why = String(e?.cause?.message ?? e?.message ?? e); }
    const later = !answer || answer.ok || answer.status === 429 || answer.status >= 500;
    if (!later || turn === 6) throw new Error(`${f.path}: the maker's host did not give it (${why})`);
    await wait(turn * 10_000);
  }
}

export async function fetchAll({ files = FILES, to = FOLDER, linux = false, get = (url, how) => fetch(url, how), /** Milliseconds for one try. */ patience = 180_000, wait = ms => new Promise(r => setTimeout(r, ms)), say = () => {} } = {}) {
  for (const f of files) {
    if (f.only === 'linux' && !linux) continue;
    const place = join(to, f.path);
    if (existsSync(place)) { if (right(f, readFileSync(place))) { say(`there     ${f.path}`); continue; } rmSync(place); }
    const body = await bodyOf(f, get, wait, patience);
    if (!right(f, body)) throw new Error(`${f.path}: this is not the file we know (length or sha256 differs), so it is refused`);
    mkdirSync(dirname(place), { recursive: true });
    // Under its own name only when it is whole.
    writeFileSync(`${place}.part`, body); renameSync(`${place}.part`, place); say(`fetched   ${f.path}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { await fetchAll({ linux: process.argv.includes('--linux'), say: t => console.log(t) }); await fetchAll({ files: VOICE_FILES, to: VOICE_FOLDER, say: t => console.log(t) }); } catch (e) { console.error(e.message); process.exit(1); }
}
