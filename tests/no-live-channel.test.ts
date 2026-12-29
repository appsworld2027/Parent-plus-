// The web app comes without Supabase's live channel, 66 KB that nothing uses (metro.config.js, PR #965). Whoever begins to use it must take the stand-in out first: this test says so before a coach finds out.
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as standIn from '../src/auth/noLiveChannel';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
const USES = /\.\s*(channel|removeChannel|removeAllChannels|getChannels|realtime)\s*[(.!?]|RealtimeC(hannel|lient)|postgres_changes/;
describe('the live channel', () => {
  it('nothing in the app uses it; to use it, take the stand-in out of metro.config.js', () => { expect(['App.tsx', ...files('src')].filter(f => f !== 'src/auth/noLiveChannel.ts' && USES.test(readFileSync(f, 'utf8')))).toEqual([]); });
  it('the search finds a use', () => { for (const s of ["supabase.channel('x')", 'supabase!.removeChannel(c)', 'supabase.realtime.setAuth()', 'client\n  .channel(name)']) expect(s, s).toMatch(USES); });
  it('used all the same, it says so instead of staying silent', () => { expect(() => new standIn.RealtimeClient().channel()).toThrow(/metro\.config\.js/); });
  it('has everything the installed Supabase asks of it: a new version that asks for more fails here', () => {
    const made = readFileSync('node_modules/@supabase/supabase-js/dist/index.mjs', 'utf8'), asked = [...new Set([...made.matchAll(/this\.realtime\.(\w+)/g)].map(m => m[1]))]; expect(asked).toContain('setAuth');
    for (const name of asked) expect(standIn.RealtimeClient.prototype, name).toHaveProperty(name);
    const taken = [...made.matchAll(/import \{([^}]*)\} from "@supabase\/realtime-js"/g)].flatMap(m => m[1].split(',').map(x => x.trim())); expect(taken).toEqual(['RealtimeClient']);
  });
  it('the web takes the stand-in, a phone app the real one', () => {
    // By itself, as Metro reads it: Expo's settings do not load inside the test runner.
    const say = "const find = require('./metro.config.js').resolver.resolveRequest, to = (n, on) => find({ resolveRequest: () => ({ filePath: 'real' }) }, n, on).filePath; console.log(JSON.stringify([to('@supabase/realtime-js', 'web'), to('@supabase/realtime-js', 'android'), to('@supabase/auth-js', 'web')]))";
    const ran = spawnSync('node', ['-e', say], { encoding: 'utf8' }); expect(ran.status, ran.stderr).toBe(0); const [web, phone, other] = JSON.parse(ran.stdout.trim().split('\n').at(-1)!);
    expect(web).toMatch(/src\/auth\/noLiveChannel\.ts$/); expect(phone).toBe('real'); expect(other).toBe('real');
  });
});
