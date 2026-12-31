// What the iPhone half may never do, read from its source (docs/product/class-listener/CONTRACT.md, "Privacy, as a test"). The Swift tests beside this file run on a Mac.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../../..'), read = (f: string) => readFileSync(join(root, f), 'utf8');
const swift = (dir: string): string[] => readdirSync(join(root, dir)).filter(f => f !== 'Vendor').flatMap(f => (statSync(join(root, dir, f)).isDirectory() ? swift(join(dir, f)) : f.endsWith('.swift') ? [join(dir, f)] : []));
const recorder = swift('listener/modules/recorder/ios'), hear = swift('listener/modules/hear/ios'), types = read('listener/core/types.ts');
const members = (type: string) => [...types.split(`export type ${type} = {`)[1].split('\n};')[0].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|;|\n)\s*([a-zA-Z]+)\(/g)].map(m => m[1]);

describe('class listener, iPhone half', () => {
  it('has no way out of the phone', () => {
    for (const f of [...recorder, ...hear]) expect(read(f), f).not.toMatch(/https?:|URLSession|URLRequest|NWConnection|CFSocket|import (Network|WebKit|CloudKit|MultipeerConnectivity)|UIPasteboard|UIActivityViewController/);
  });
  it('writes nothing into a log', () => { for (const f of [...recorder, ...hear]) expect(read(f), f).not.toMatch(/\b(print|debugPrint|NSLog|os_log|dump)\(|Logger\(/); });
  it('opens the microphone in one place only', () => {
    expect([...recorder, ...hear].filter(f => /inputNode|AVAudioRecorder|AVCaptureSession|installTap/.test(read(f)))).toEqual(['listener/modules/recorder/ios/Phone/Microphone.swift']);
    for (const f of hear) expect(read(f), f).not.toMatch(/AVAudioEngine|AVAudioSession|SFSpeechRecognizer|CaptureInputSequenceProvider/);
  });
  it('keeps files out of the backup and writable behind a locked screen', () => {
    const s = read('listener/modules/recorder/ios/Core/Folder.swift'); expect(s).toContain('isExcludedFromBackup = true'); expect(s).toContain('completeUntilFirstUserAuthentication'); expect(s).not.toMatch(/FileProtectionType\.complete\b/);
  });
  it.each([['Recorder', 'listener/modules/recorder/ios/ListenerRecorderModule.swift', 16], ['Hearing', 'listener/modules/hear/ios/ListenerHearModule.swift', 6]])('answers every call of %s', (type, file, least) => {
    const all = members(type), calls = all.filter(m => !/^on[A-Z]/.test(m)); expect(calls.length).toBeGreaterThanOrEqual(least);
    for (const m of calls) expect(read(file)).toContain(`AsyncFunction("${m}")`); for (const m of all.filter(x => /^on[A-Z]/.test(x))) expect(read(file)).toMatch(new RegExp(`Events\\([^)]*"${m}"`));
  });
  it('reads the languages from the phone, never from the matching call alone', () => {
    const s = read('listener/modules/hear/ios/Core/Apple.swift'); expect(s).toContain('supportedLocales'); expect(s).toContain('installedLocales'); expect(s).not.toContain('supportedLocale(equivalentTo');
  });
  it('takes the engine and the model by hash, the model of the Voice lab', () => {
    const s = read('scripts/listener/ios-fetch.sh'), lab = read('admin/voice-lab/hear/shruti.ts'); expect(s.match(/^get .* [0-9a-f]{64}$/gm)).toHaveLength(5);
    expect(s).toContain(/SHRUTI: Model = \{ url: '([^']+)'/.exec(lab)![1]); expect(s).toContain(/SHRUTI: Model = .*?sha256: '([^']+)'/.exec(lab)![1]);
    expect(read('listener/modules/hear/ios/.gitignore')).toContain('Vendor/');
  });
  it('never asks for a Mac that costs money', () => { const w = read('.github/workflows/android-preview.yml'); expect(w).not.toMatch(/xlarge|macos-.*large/); });
});
