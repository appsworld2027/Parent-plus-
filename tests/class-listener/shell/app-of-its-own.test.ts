// Class listener, track 1: the test app stands beside the live app and never inside it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../../..'), app = join(root, 'listener');
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const run = (cwd: string, args: string[], env = {}) => execFileSync('node', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, EXPO_NO_TELEMETRY: '1', EXPO_NO_DOTENV: '1', EXPO_OFFLINE: '1', ...env } });
const config = (cwd: string, env = {}) => JSON.parse(run(cwd, [join(root, 'node_modules/expo/bin/cli'), 'config', '--json', '--full'], env)) as { exp: Record<string, any> };
const linked = (cwd: string, platform: string) => (JSON.parse(run(cwd, [join(root, 'node_modules/expo-modules-autolinking/bin/expo-modules-autolinking.js'), 'resolve', '-p', platform, '--json'])).modules as { packageName: string }[]).map(m => m.packageName).sort();

describe('the live app does not know the test app', () => {
  it('SHELL-01 the live app keeps its package and its microphone block, also as a preview', () => {
    for (const [variant, name] of [['', 'com.parentplus.coach'], ['preview', 'com.parentplus.coach.preview']]) {
      const { android } = config(root, { PARENTPLUS_BUILD_VARIANT: variant }).exp;
      expect(android.package).toBe(name);
      expect(android.blockedPermissions).toContain('android.permission.RECORD_AUDIO');
      expect(JSON.stringify(android)).not.toMatch(/FOREGROUND_SERVICE_MICROPHONE|coach\.listener/);
    }
  }, 60_000);
  it('SHELL-02 nothing of listener/ is linked into the live app, on either phone, and nothing in its code names it', () => {
    for (const platform of ['android', 'apple']) {
      const names = linked(root, platform);
      expect(names).toContain('expo-secure-store');
      expect(names.filter(n => /listener|recorder|hear/i.test(n))).toEqual([]);
    }
    expect(existsSync(join(root, 'modules'))).toBe(false); // the folder Expo would link by itself
    for (const file of ['package.json', 'app.json', 'app.config.js', 'index.ts', 'App.tsx', 'metro.config.js']) expect(readFileSync(join(root, file), 'utf8'), file).not.toMatch(/listener\//);
    let found = ''; try { found = execFileSync('git', ['grep', '-lE', "['\"][./]*\\.\\./listener/", '--', 'src', 'App.tsx', 'index.ts'], { cwd: root, encoding: 'utf8' }); } catch (e) { expect((e as { status: number }).status).toBe(1); }
    expect(found).toBe('');
  }, 60_000);
});

describe('the test app', () => {
  it('SHELL-03 has a name and a package of its own, asks only for what a recording needs, and takes part in no backup', () => {
    const { name, android, ios } = config(app).exp;
    expect([name, android.package, ios.bundleIdentifier]).toEqual(['Coach Plus Preview', 'com.parentplus.coach.listener', 'com.parentplus.coach.listener']);
    expect([...android.permissions].sort()).toEqual(['FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_MICROPHONE', 'INTERNET', 'POST_NOTIFICATIONS', 'RECORD_AUDIO', 'WAKE_LOCK'].map(p => `android.permission.${p}`));
    expect(android.allowBackup).toBe(false);
    expect(ios.infoPlist.NSMicrophoneUsageDescription).toBeTruthy();
  }, 60_000);
  it('SHELL-08 has a higher number than the test app before it, so that it installs over that one and the recorded classes stay', () => {
    // Raised by one for every test app the founder gets. The first (run 52948630289) had number 1.
    const GIVEN = 1, { version, android } = config(app).exp; expect(android.versionCode).toBeGreaterThan(GIVEN); expect(Number.isInteger(android.versionCode)).toBe(true); expect(version).not.toBe('0.1.0');
  }, 60_000);
  it('SHELL-04 uses the packages of the root: the same versions, none that the root lacks, no second install', () => {
    const own = json(join(app, 'package.json')), live = json(join(root, 'package.json'));
    expect(Object.keys(own.dependencies)).toContain('expo');
    for (const [name, version] of Object.entries(own.dependencies)) expect(version, name).toBe(live.dependencies[name]);
    expect(own.devDependencies).toBeUndefined(); expect(own.workspaces).toBeUndefined();
    expect(existsSync(join(app, 'node_modules'))).toBe(false); expect(existsSync(join(app, 'package-lock.json'))).toBe(false);
  });
  it('SHELL-05 the packager looks at the test app, the packages and the shared code, and not at the live app', () => {
    const metro = JSON.parse(run(app, ['-p', "const c = require('./metro.config.js'); JSON.stringify({ projectRoot: c.projectRoot, watchFolders: c.watchFolders })"]));
    expect(metro.projectRoot).toBe(app);
    expect([...metro.watchFolders].sort()).toEqual(['admin/voice-lab', 'config', 'node_modules', 'supabase/functions'].map(f => join(root, f)));
  });
  it('SHELL-06 phone to phone copies are refused too: allowBackup alone does not stop them since Android 12', () => {
    const { RULES } = createRequire(import.meta.url)(join(app, 'plugins/no-backup.js')) as { RULES: string };
    for (const way of ['cloud-backup', 'device-transfer']) {
      const part = RULES.split(`<${way}>`)[1]!.split(`</${way}>`)[0]!;
      for (const domain of ['root', 'file', 'database', 'sharedpref', 'external', 'device_root', 'device_file', 'device_database', 'device_sharedpref']) expect(part, `${way} ${domain}`).toContain(`<exclude domain="${domain}" path="."/>`);
      expect(part).not.toContain('<include');
    }
  });
});
