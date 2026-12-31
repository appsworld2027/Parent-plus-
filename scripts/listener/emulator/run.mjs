// Runs the asked journeys (JOURNEYS=start,short,...; "all" is every one) on the emulator and writes artifacts/emulator/results.json. Ends well only when every one of them passed.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as phone from './device.mjs';
import { JOURNEYS, NotRun, perform } from './journeys.mjs';
import { appChanged, verdict } from './judge.mjs';
import { startProxy } from './proxy.mjs';

const said = (process.env.JOURNEYS || 'start').split(',').map(s => s.trim()).filter(Boolean), asked = said.includes('all') ? Object.keys(JOURNEYS) : said;
const unknown = asked.filter(n => !Object.hasOwn(JOURNEYS, n)); if (unknown.length) throw new Error(`Unknown journeys: ${unknown.join(', ')}. There are: ${Object.keys(JOURNEYS).join(', ')}`);
const built = JSON.parse(readFileSync('artifacts/listener-build.json', 'utf8')); if (built.testSound !== true) throw new Error('This APK cannot take a sound file: only the one built for the emulator can.');
const git = (/** @type {string[]} */ ...args) => execFileSync('git', args, { encoding: 'utf8' }).trim(), head = git('rev-parse', 'HEAD');
if (built.sourceSha !== head) { // an APK of an earlier run: only if it is the same app
  git('fetch', '-q', '--depth=1', 'origin', built.sourceSha);
  const other = appChanged(git('diff', '--name-only', built.sourceSha, head).split('\n').filter(Boolean)); if (other.length) throw new Error(`This APK was built from ${built.sourceSha}; since then the app may have changed: ${other.slice(0, 10).join(', ')}`);
}
const emulator = await phone.boot(), proxy = await startProxy(8900), others = await startProxy(8899), /** @type {{ name: string, status: string, faults: string[], seconds: number, requests: import('./proxy.mjs').Request[], others: string[] }[]} */ results = [];
const about = { apk: built.sourceSha, journeys: head, android: phone.shell('getprop ro.build.version.release'), page: phone.shell('getconf PAGE_SIZE') };
try {
  phone.install('artifacts/CoachPlus-ClassListener-EMULATOR-ONLY.apk');
  for (const name of asked) {
    const since = Date.now(); let status = 'PASS', faults = /** @type {string[]} */ ([]);
    try { phone.fresh(); await phone.watchTraffic(proxy, 8899); phone.adb('logcat', '-c'); faults = await perform(name, { proxy, since }); if (faults.length) status = 'FAIL'; }
    catch (e) { status = e instanceof NotRun ? 'NOT RUN' : 'FAIL'; faults = [String(e instanceof Error ? e.message : e)]; }
    if (status !== 'PASS') { try { phone.photo(`${name}-at-the-end`); writeFileSync(join(phone.OUT, `${name}-crash.txt`), phone.adb('logcat', '-d', '-b', 'crash')); phone.why(name); } catch { /* the emulator is gone; the result says so */ } }
    try { phone.bringHome(name); } catch { /* the same */ }
    const seen = proxy.seen.filter(r => r.at >= since); results.push({ name, status, faults, seconds: Math.round((Date.now() - since) / 1000), requests: seen, /** Android's and Google's own programs, for information only. */ others: [...new Set(others.seen.filter(r => r.at >= since).map(r => r.host))] });
    console.log(`${status}  ${name}  ${faults.join('; ')}`);
    writeFileSync(join(phone.OUT, 'results.json'), JSON.stringify({ ...about, results }, null, 2));
  }
} finally { proxy.close(); others.close(); emulator.stop(); }
process.exit(verdict(asked, results));
