import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const heard = vi.hoisted(() => ({ calls: [] as unknown[][], ears: new Map<string, (v: any) => void>(), name: '' }));
vi.mock('expo-modules-core', () => ({ requireNativeModule: (name: string) => { heard.name = name; return new Proxy({}, { get: (_t, key: string) => key === 'addListener'
  ? (event: string, f: (v: any) => void) => { heard.ears.set(event, f); return { remove: () => heard.ears.delete(event) }; }
  : async (...args: unknown[]) => { heard.calls.push([key, ...args]); return key; } }); } }));
import { recorder } from '../../../listener/modules/recorder';

const HOME = join(__dirname, '../../../listener/modules/recorder'), MAIN = join(HOME, 'android/src/main');
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]);
const kotlin = files(MAIN).filter(f => f.endsWith('.kt')).map(f => ({ f: f.slice(MAIN.length), text: readFileSync(f, 'utf8') }));
const all = kotlin.map(k => k.text).join('\n'), manifest = readFileSync(join(MAIN, 'AndroidManifest.xml'), 'utf8');

describe('the face of the recorder', () => {
  afterEach(() => { heard.calls.length = 0; });
  it('gives each call to the phone with the same words', async () => {
    expect(heard.name).toBe('ListenerRecorder');
    await recorder.start('c1'); await recorder.cut('c1', 1.5, 3); await recorder.play('c1', 7); await recorder.play('c1', 7, 9); await recorder.write('c1', 'ratings.json', '[]'); await recorder.drop('c1', 'cut-0-1000.wav'); await recorder.removeAll();
    expect(heard.calls).toEqual([['start', 'c1'], ['cut', 'c1', 1.5, 3], ['play', 'c1', 7, null], ['play', 'c1', 7, 9], ['write', 'c1', 'ratings.json', '[]'], ['drop', 'c1', 'cut-0-1000.wav'], ['removeAll']]);
  });
  it('tells the status and the place that is played, until it is told to stop', () => {
    const states: string[] = [], places: unknown[] = [];
    const a = recorder.onStatus(s => states.push(s.state)), b = recorder.onPlay((at, playing) => places.push([at, playing]));
    heard.ears.get('status')!({ state: 'silenced' }); heard.ears.get('play')!({ at: 12.5, playing: true }); a(); b();
    expect(states).toEqual(['silenced']); expect(places).toEqual([[12.5, true]]); expect(heard.ears.size).toBe(0);
  });
  it('asks the phone only for functions and events that its Kotlin part has', () => {
    const module = kotlin.find(k => k.f.endsWith('ListenerRecorderModule.kt'))!.text, has = [...module.matchAll(/AsyncFunction\("(\w+)"\)/g)].map(m => m[1]).sort();
    expect(has).toEqual(Object.keys(recorder).filter(k => !k.startsWith('on')).sort()); expect(module).toContain('Events("status", "play")'); expect(module).toContain('Name("ListenerRecorder")');
  });
});

describe('the Android part, read as text', () => {
  it('records in the foreground as a microphone, visible, and nobody outside can start it', () => {
    expect(manifest).toMatch(/foregroundServiceType="microphone"/); expect(manifest).toMatch(/exported="false"/); expect(all).toContain('FOREGROUND_SERVICE_TYPE_MICROPHONE'); expect(all).toContain('.addAction(0, "Stop"');
  });
  it('opens the microphone in one place only', () => { expect(kotlin.filter(k => /AudioRecord\.Builder|MediaRecorder\(/.test(k.text)).map(k => k.f)).toEqual(['/java/expo/modules/listenerrecorder/MicSource.kt']); });
  it('has no way to the network and writes no log', () => {
    expect(manifest).not.toContain('INTERNET'); expect(all).not.toMatch(/java\.net|okhttp|HttpURL|https?:\/\/|WebSocket|Socket\(/); expect(all).not.toMatch(/android\.util\.Log|\bLog\.[a-z]\(|println|printStackTrace/);
  });
  it('takes a sound file in place of the microphone only in a build with the test flag', () => {
    expect(readFileSync(join(HOME, 'android/build.gradle'), 'utf8')).toMatch(/\?: 'false'\)\.toString\(\) == 'true'/);
    expect(all.match(/if \(!BuildConfig\.TEST_SOUND\) null/g)).toHaveLength(1); expect(all.match(/WavSource\(/g)).toHaveLength(2); // its class and the one use, in TestSound
  });
  it('tells the engines and the cutter the same end, with the delay of the encoder taken off', () => {
    const recordings = kotlin.find(k => k.f.endsWith('/Recordings.kt'))!.text, module = kotlin.find(k => k.f.endsWith('ListenerRecorderModule.kt'))!.text;
    expect(recordings).toContain('Long = end(dir(context, classId))'); expect(recordings).toContain('Long = Stretch.end(dir, delay)'); expect(module).toContain('Wav.cut(dir, from, to, Recordings.end(dir))');
  });
  it('says nothing of the class in its notices', () => { expect(kotlin.find(k => k.f.endsWith('Notices.kt'))!.text).not.toMatch(/classId|\bid\b|\.name\b/); });
});
