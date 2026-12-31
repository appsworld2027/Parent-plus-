// The emulator, driven through adb.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { field, find, nodes, packetsPast, packetsTried, trafficRules, tryOutRule, TRY_OUT, userOf } from './judge.mjs';

export const PACKAGE = 'com.parentplus.coach.listener';
export const OUT = join(import.meta.dirname, '../../../artifacts/emulator');
const READER = '/data/local/tmp/screen.jar', SDK = process.env.ANDROID_HOME ?? '', ADB = join(SDK, 'platform-tools/adb');
export const wait = (/** @type {number} */ seconds) => new Promise(done => { setTimeout(done, seconds * 1000); });
const run = (/** @type {string} */ program, /** @type {string[]} */ args, timeout = 60_000) => execFileSync(program, args, { encoding: 'utf8', maxBuffer: 1 << 28, timeout, stdio: ['ignore', 'pipe', 'pipe'] });
export const adb = (/** @type {string[]} */ ...args) => run(ADB, args, 180_000);
export const shell = (/** @type {string} */ command) => adb('shell', command).trim();
/** The same, when the command may fail: '' then. */
export const maybe = (/** @type {string} */ command) => { try { return shell(command); } catch { return ''; } };
/** Asks again until there is an answer. @template T @param {string} what @param {number} seconds @param {() => T | Promise<T>} look @returns {Promise<NonNullable<T>>} */
export async function until(what, seconds, look) {
  const end = Date.now() + seconds * 1000;
  for (;;) { const got = await look(); if (got) return got; if (Date.now() > end) throw new Error(`${what}: not within ${seconds} s`); await wait(1); }
}

/** Root, asked for until the phone really gives it: right after the start its door can still be closed, and `adb root` starts that door anew. */
export async function asRoot(seconds = 120) {
  const end = Date.now() + seconds * 1000; let said = '';
  for (;;) {
    try { said = run(ADB, ['root'], 20_000).trim(); await wait(3); run(ADB, ['wait-for-device'], 20_000); const uid = shell('id -u'); if (uid === '0') return; said += ` (the shell is user ${uid || 'unknown'})`; } catch (e) { said = String(e instanceof Error ? e.message : e); }
    if (Date.now() > end) throw new Error(`the emulator did not give root within ${seconds} s: ${said.trim()}`);
    await wait(2);
  }
}

export async function boot() {
  mkdirSync(OUT, { recursive: true });
  const log = createWriteStream(join(OUT, 'emulator.log'));
  const emulator = spawn(join(SDK, 'emulator/emulator'), ['-avd', 'listener', '-no-window', '-no-snapshot', '-no-boot-anim', '-gpu', 'swiftshader_indirect', '-accel', 'on', '-camera-back', 'none', '-camera-front', 'none'], { stdio: ['ignore', 'pipe', 'pipe'] });
  emulator.stdout.pipe(log); emulator.stderr.pipe(log);
  let ended = false; emulator.on('exit', () => { ended = true; });
  adb('start-server');
  await until('the emulator is ready', 600, () => { if (ended) throw new Error(`the emulator ended: ${readFileSync(join(OUT, 'emulator.log'), 'utf8').slice(-1500)}`); return maybe('getprop sys.boot_completed') === '1'; });
  await asRoot();
  for (const s of ['window_animation_scale', 'transition_animation_scale', 'animator_duration_scale']) shell(`settings put global ${s} 0`);
  shell('settings put secure stylus_handwriting_enabled 0'); // its first-time help would cover the form
  shell('settings put system screen_off_timeout 1800000'); // only a journey turns the screen off
  adb('push', join(SDK, 'screen.jar'), READER);
  await until('the screen of the emulator can be read', 60, () => { try { return screen().length > 0; } catch (e) { if (/ClassNotFound|NoSuchMethod|NoClassDef/.test(String(e))) throw e; return false; } });
  return { stop: () => { try { adb('emu', 'kill'); } catch { emulator.kill(); } } };
}

export const install = (/** @type {string} */ apk) => { adb('install', '-r', apk); };
/** The class, from a file in place of the microphone (listener/modules/recorder/README.md; only in the APK built for the emulator). After fresh(), which wipes it, and before "Start". The emulator's own microphone gives only zeros. @param {string} file */
export function giveSound(file) {
  adb('push', file, `/sdcard/Android/data/${PACKAGE}/files/test-sound.wav`);
  // What root puts there belongs to root; the app must be able to read it, as if it had made it.
  shell(`chown -R ${userOf(shell(`pm list packages -U ${PACKAGE}`), PACKAGE)}:ext_data_rw /data/media/0/Android/data/${PACKAGE}`);
}
/** As new: no permission, no class, nothing asked before. */
export const fresh = () => { shell(`pm clear ${PACKAGE}`); };
export const open = () => { shell(`am start -W -n ${PACKAGE}/.MainActivity`); };
export const pid = () => maybe(`pidof ${PACKAGE}`);
/** What is on the screen now, read by our own Screen.java, also while it moves. `uiautomator dump` fails without a word while a class is recorded and leaves an old screen in its file.
 * Between two windows there is none for a moment, so it asks five times; then it is an error: an empty screen would pass for one on which nothing stands. */
export function screen() {
  let said = '';
  for (let i = 0; i < 5; i++) {
    try { said = adb('exec-out', `CLASSPATH=/system/framework/uiautomator.jar:${READER} app_process /system/bin Screen 2>&1`); } catch (e) { said = String(e); }
    const xml = /<screen>.*<\/screen>/s.exec(said)?.[0]; if (xml) return nodes(xml);
  }
  throw new Error(`the screen cannot be read: ${said.trim().slice(0, 600) || 'no answer'}`);
}
export const see = (/** @type {string | RegExp} */ what, seconds = 30) => until(`on the screen: ${what}`, seconds, () => find(screen(), what));
export const tap = async (/** @type {string | RegExp} */ what, seconds = 30) => { const n = await see(what, seconds); shell(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`); };
/** Scrolls down until it is on the screen. @param {string | RegExp} what */
export async function reach(what, look = () => find(screen(), what)) {
  for (let i = 0; i < 15; i++) { if (look()) { await wait(1); return until(`on the screen: ${what}`, 15, look); } shell('input swipe 540 1700 540 900 400'); await wait(1); }
  photo('not-reached'); throw new Error(`not on this page: ${what}`);
}
/** Into the field a screen reader calls so, in place of what stands there. @param {RegExp} name @param {string} words */
export async function write(name, words) {
  const at = await reach(name, () => field(screen(), name)); shell(`input tap ${Math.round(at.x)} ${Math.round(at.y)}`); await wait(1);
  // The form is filled in from the last class. The keyboard connects anew when a field gets empty, and a letter that comes just then is lost ("irelka", run 53030747732).
  if (at.text) { shell(`input keyevent KEYCODE_MOVE_END; input keyevent ${Array(at.text.length).fill('KEYCODE_DEL').join(' ')}`); await until(`${name} is empty`, 15, () => field(screen(), name)?.text === ''); await wait(2); }
  shell(`input text '${words.replaceAll(' ', '%s')}'`);
  await until(`"${words}" in ${name}`, 15, () => screen().some(n => n.kind.endsWith('EditText') && n.text === words));
  // The keyboard covers the lower half, and what is under it still counts as on the screen: a tap would hit a key. "Back" closes only the keyboard while it is open.
  const open = () => /mInputShown=true/.test(maybe('dumpsys input_method'));
  if (open()) { shell('input keyevent KEYCODE_BACK'); await until('the keyboard is closed', 10, () => !open()); await wait(1); }
}
export function photo(/** @type {string} */ name) {
  writeFileSync(join(OUT, `${name}.png`), execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28, timeout: 60_000 }));
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify(screen().filter(n => n.text || n.desc || n.id), null, 1));
}

/** Android and Google's own programs use the proxy at `others`. What the app itself sends there is turned to a proxy of its own (`own`) by its user number; anything of it that goes elsewhere is counted, IPv4 and IPv6.
 * Before a journey both are tried out as the app's user: a check that sees nothing would else pass everything. @param {{ port: number, seen: import('./proxy.mjs').Request[], proven?: boolean }} own proven: seen to work, right before this journey @param {number} others */
export async function watchTraffic(own, others) {
  own.proven = false; shell(`settings put global http_proxy 10.0.2.2:${others}`);
  const uid = userOf(shell(`pm list packages -U ${PACKAGE}`), PACKAGE), chains = ['iptables -t nat', 'iptables', 'ip6tables'];
  for (const c of chains) { maybe(`${c} -D OUTPUT -j listener`); maybe(`${c} -F listener`); maybe(`${c} -X listener`); shell(`${c} -N listener && ${c} -I OUTPUT 1 -j listener`); }
  for (const { program, rule } of trafficRules(uid, { own: own.port, others })) shell(`${program} -A listener ${rule}`);
  // Android gives an app that is not open no network, so the app must be open for the try-out. What it sends by itself meanwhile stays on the list.
  open(); await until('the app is open', 60, pid); await wait(3);
  // Not with shell(): that stops this program, and with it the proxy that must answer.
  const send = (/** @type {string} */ words, /** @type {number} */ port) => new Promise(done => { execFile(ADB, ['shell', `su ${uid} sh -c "printf '${words}' | timeout 5 nc -w 2 10.0.2.2 ${port}" 2>&1; echo "ended with $?"`], { timeout: 20_000 }, (e, out) => done((out || String(e)).trim())); });
  const first = await send('CONNECT control.invalid:443 HTTP/1.1\\r\\n\\r\\n', others);
  await until(`the proxy sees what the app sends (${first})`, 10, () => own.seen.some(r => r.host === 'control.invalid')); own.proven = true;
  // A counter of its own for the try-out. That of the app is never set back: what it holds is real traffic.
  const tryOut = tryOutRule(uid); shell(`iptables -I listener 1 ${tryOut}`);
  const second = await send('x', TRY_OUT);
  await until(`the counter sees what goes past the proxy (${second})`, 10, () => packetsTried(listed('iptables', 'listener')) > 0);
  shell(`iptables -D listener ${tryOut}`); // from now on that port counts like every other
  shell(`am force-stop ${PACKAGE}`);
  if (past() !== 0) throw new Error(Number.isNaN(past()) ? 'the traffic of the app is not measured' : `${past()} packets of the app went past the proxy as it opened, before the journey`);
  own.seen.splice(0, own.seen.length, ...own.seen.filter(r => r.host !== 'control.invalid'));
}
const listed = (/** @type {string} */ program, /** @type {string} */ chain) => maybe(`${program} -L ${chain} -v -x -n`);
/** Packets past the proxy since watchTraffic(), IPv4 and IPv6; NaN when one of the two is not measured. */
export const past = () => ['iptables', 'ip6tables'].reduce((sum, t) => sum + packetsPast(listed(t, 'OUTPUT'), listed(t, 'listener')), 0);
/** Numbers of the notices the app has posted now. Not from `dumpsys notification`: the channel "Recording stopped" stands there as soon as a recording starts. */
export const notices = () => maybe('cmd notification list').split('\n').map(l => l.trim().split('|')).filter(k => k[1] === PACKAGE).map(k => Number(k[2]));
/** What Android says of its sound now: the mode, who records and who is silenced. Kept beside the results. @param {string} name @returns {string} `dumpsys audio` */
export function sound(name) {
  const said = maybe('dumpsys audio');
  writeFileSync(join(OUT, `${name}-sound.txt`), [said, maybe('dumpsys media.audio_policy'), maybe('dumpsys telecom')].join('\n\n=====\n\n')); return said;
}
/** After a journey that did not pass: Android's own log since the journey began, and its windows and touches. Invented voices and names only. @param {string} name */
export const why = name => { writeFileSync(join(OUT, `${name}-log.txt`), [maybe('logcat -d -v time -b main,system,events'), maybe('dumpsys window windows'), maybe('dumpsys input')].join('\n\n=====\n\n')); };
export const inFront = () => maybe('dumpsys window | grep mCurrentFocus').includes(PACKAGE);
/** @param {boolean} on */
export const network = async on => { shell(`cmd connectivity airplane-mode ${on ? 'disable' : 'enable'}`); await until(`the network is ${on ? 'back' : 'off'}`, 90, () => (on ? /Active default network: \d/ : /Active default network: none/).test(maybe('dumpsys connectivity'))); };
/** Is the screen off now? */
export const dark = () => /mWakefulness=(Asleep|Dozing)/.test(maybe('dumpsys power'));
export const lock = async () => { shell('input keyevent KEYCODE_SLEEP'); await until('the screen is off', 15, dark); };
export const unlock = async () => { shell('input keyevent KEYCODE_WAKEUP'); await wait(1); shell('wm dismiss-keyguard'); await wait(1); };

/** The app's own folder, read as root. @param {string} path */
export const kept = path => maybe(`cat /data/data/${PACKAGE}/files/${path}`);
export const classes = () => maybe(`ls /data/data/${PACKAGE}/files/classes`).split(/\s+/).filter(Boolean);
/** @param {string} id @returns {import('./judge.mjs').Piece[]} a last line cut off by a kill is left out */
export const pieces = id => kept(`classes/${id}/pieces.jsonl`).split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
/** What a journey leaves on the phone: every class with its pieces, words and meters, and the app's notices. Invented voices and names only. @param {string} name */
export function bringHome(name) {
  const all = classes().map(id => ({ id, files: Object.fromEntries(maybe(`ls /data/data/${PACKAGE}/files/classes/${id}`).split(/\s+/).filter(f => /\.jsonl?$/.test(f)).map(f => [f, kept(`classes/${id}/${f}`)])) }));
  writeFileSync(join(OUT, `${name}-kept.json`), JSON.stringify({ classes: all, posted: notices(), notices: maybe(`dumpsys notification --noredact | grep -A40 ${PACKAGE}`) }, null, 1));
}
/** All pieces of a class, joined, as sound. @param {string} id @returns {Int16Array} */
export function heard(id) {
  const aac = execFileSync(ADB, ['exec-out', `cat /data/data/${PACKAGE}/files/classes/${id}/*.aac`], { maxBuffer: 1 << 28, timeout: 180_000 });
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-f', 'aac', '-i', 'pipe:0', '-f', 's16le', '-ac', '1', '-ar', '16000', 'pipe:1'], { input: aac, maxBuffer: 1 << 29, timeout: 300_000 });
  return new Int16Array(new Uint8Array(raw).buffer);
}
