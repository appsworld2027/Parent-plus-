// Class listener, track 1: the three jobs of the test app stand beside the present Android preview, which stays the default and as it was.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { unlinked } from '../../../scripts/listener/build-linked.mjs';

const text = readFileSync('.github/workflows/android-preview.yml', 'utf8');
const job = (name: string) => { const part = text.split(new RegExp(`^  ${name}:$`, 'm'))[1]; expect(part, name).toBeDefined(); return part!.split(/^  [a-z][\w-]*:$/m)[0]!; };

describe('the Android preview workflow', () => {
  it('SHELL-20 is started by hand only, and without a choice it is the preview of the live app', () => {
    const on = text.slice(text.indexOf('on:'), text.indexOf('permissions:'));
    expect(on).toContain('workflow_dispatch:'); expect(on).not.toMatch(/^ {2}(push|pull_request\w*|schedule):/m);
    expect(on).toMatch(/default: preview\n/); expect(on).toContain('options: [preview, listener-android, listener-emulator, listener-ios]');
    expect(job('build')).toMatch(/if: .*inputs\.job == 'preview' \|\| !inputs\.job/);
  });
  it('SHELL-21 the present job does every step it did, in the same order', () => {
    const steps = ['actions/checkout@v5', 'npm ci', 'npm run check', 'python3 scripts/test_android_installer.py', 'python3 scripts/test_apk_architectures.py', 'node scripts/check-live-auth.mjs', 'python3 scripts/install-android-sdk.py', 'python3 scripts/build-android-preview.py', 'name: CoachPlus-Preview\n', 'name: preview-validation'];
    let at = -1; for (const s of steps) { const next = job('build').indexOf(s, at + 1); expect(next, s).toBeGreaterThan(at); at = next; }
    expect(job('build')).not.toContain('listener');
  });
  it('SHELL-22 the jobs of the test app read the repository, write nothing to it, and hold no key', () => {
    for (const name of ['listener-android', 'listener-emulator', 'listener-ios']) {
      expect(job(name), name).toMatch(/permissions:\n {6}contents: read\n(?! {6}\w+: write)/);
      expect(job(name), name).not.toMatch(/secrets\.|: write|continue-on-error|\|\| true/);
for (const line of job(name).split('\n').filter(l => l.includes('${{ inputs.'))) expect(line, name).toMatch(/^ {6}JOURNEYS: |^ {10}run-id: /); // what is typed at the start reaches a script only as a variable
    }
  });
  it('SHELL-23 the APK job checks its tests and the APK, without the full check of the live app', () => {
    const android = job('listener-android');
    for (const s of ['npx vitest run tests/class-listener', 'python3 tests/class-listener/shell/test_build_checks.py', 'npm run typecheck', 'python3 scripts/listener/build-android.py', 'name: CoachPlus-ClassListener-APK', 'if-no-files-found: error']) expect(android, s).toContain(s);
    expect(android).not.toContain('npm run check\n');
  });
  it('SHELL-24 the emulator has hardware help and runs the very APK that was built; the iPhone job calls the script of its track', () => {
    const emulator = job('listener-emulator');
    for (const s of ['/dev/kvm', 'needs: listener-android', 'scripts/listener/emulator/run.mjs', 'if: always()']) expect(emulator, s).toContain(s);
    expect(job('listener-ios')).toContain('runs-on: xcode-27'); expect(job('listener-ios')).toContain('bash scripts/listener/ios-compile.sh');
    expect(job('listener-ios')).toContain('node scripts/listener/build-linked.mjs apple');
  });
});
it('SHELL-26 a build without the recorder or the hearing linked in is refused, by the names both phones share', () => {
  const both = JSON.stringify({ modules: [{ packageName: 'recorder', modules: [{ name: null, class: 'ListenerRecorderModule' }] }, { packageName: 'hear', modules: [{ name: null, class: 'ListenerHearModule' }] }] });
  expect(unlinked(both)).toEqual([]);
  expect(unlinked(both.replace('ListenerHearModule', 'Other'))).toEqual(['ListenerHearModule']);
  expect(unlinked('{"modules":[]}')).toEqual(['ListenerRecorderModule', 'ListenerHearModule']);
});
it('SHELL-25 the checks of the APK refuse what they must', () => {
  execFileSync('python3', ['tests/class-listener/shell/test_build_checks.py'], { stdio: 'pipe' });
});
