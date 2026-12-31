// The engine for the coach's voice comes from its maker by hash, like Shruti's.
import { execFileSync } from 'node:child_process'; import { readFileSync } from 'node:fs'; import { join } from 'node:path';
import { expect, it } from 'vitest';
import { FILES, VOICE_FILES, VOICE_FOLDER } from '../../../scripts/listener/fetch-native.mjs';
it('one fixed version, with length and hash, never in Git, beside its licences', () => {
  expect(VOICE_FILES.map(f => f.path).sort()).toEqual(['assets/onnxruntime-LICENSE.txt', 'assets/sherpa-onnx-LICENSE.txt', 'sherpa-onnx.aar']);
  for (const f of VOICE_FILES) { expect(f.url).toMatch(/^https:\/\/(?:github\.com\/k2-fsa\/sherpa-onnx\/releases\/download\/v1\.13\.8\/|raw\.githubusercontent\.com\/[\w-]+\/[\w-]+\/v[\d.]+\/LICENSE$)/); expect(f.sha256).toMatch(/^[0-9a-f]{64}$/); expect(f.bytes).toBeGreaterThan(0); execFileSync('git', ['check-ignore', '-q', join(VOICE_FOLDER, f.path)]); }
  expect(FILES.some(f => f.path.includes('sherpa'))).toBe(false);
});
it('the app takes only the parts it uses', () => { const g = readFileSync('listener/modules/coach-voice/android/build.gradle', 'utf8'); expect(g).toContain('sherpa-onnx.aar'); expect(g).not.toMatch(/c-api|armeabi|https?:/); });
