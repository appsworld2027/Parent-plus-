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
it('the sentences borrow the microphone, and a class waits for it only on its own thread', () => {
  const R = 'listener/modules/recorder/android/src/main/java/expo/modules/listenerrecorder', recordings = readFileSync(`${R}/Recordings.kt`, 'utf8'), service = readFileSync(`${R}/RecorderService.kt`, 'utf8'), voices = readFileSync('listener/modules/coach-voice/android/src/main/java/expo/modules/listenercoachvoice/CoachVoices.kt', 'utf8');
  expect(recordings).toMatch(/fun claim.*running = id; lender\.take\(\)/); expect(recordings).toMatch(/fun release.*running = null; lender\.back\(\)/);
  expect(service).toMatch(/ClassRecorder\(id, dir, \{ Recordings\.alone\(\); /); expect(service.match(/Recordings\.alone/g)).toHaveLength(1);
  const enrol = voices.slice(voices.indexOf('fun enrol'), voices.indexOf('fun mark')); expect(enrol.indexOf('Recordings.borrow()')).toBeGreaterThan(0); expect(enrol.indexOf('MicSource(c)')).toBeGreaterThan(enrol.indexOf('Recordings.borrow()')); expect(enrol).toContain('loan.recalled');
});
