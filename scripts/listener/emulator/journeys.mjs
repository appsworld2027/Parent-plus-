// The journeys of docs/product/class-listener/ORDER.md, "DONE WHEN". Each gives its faults; none is a pass.
// They touch the app by the test names below and read its folder as CONTRACT.md lays it out. While a part is missing in the build a journey that needs it is NOT RUN, never a pass.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LAB } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { MODEL_BYTES, VOICE_STEPS, walk } from '../../../tests/class-listener/coach-voice/emulator.mjs';
import { makeSounds } from '../../../tests/class-listener/coach-voice/sounds.mjs';
import { INDIC_BYTES, Lacking, walkIndic } from '../../../tests/class-listener/hear/emulator.mjs';
import * as phone from './device.mjs';
import { asked, find, judgeCall, judgeChosen, judgeInCall, judgeInstrument, judgeKilled, judgePieces, judgeTones, judgeTraffic, tones, tonesDue } from './judge.mjs';

/** Test names (testID) the screens carry for these journeys. */
export const IDS = { start: 'start-class', record: 'start-recording', stop: 'stop-class', time: 'listening-time', summary: 'summary', shell: 'listener-shell' };
/** The number of the notice "Recording stopped" (Notices.kt). */
const STOPPED_NOTICE = 7302;
/** Words that say that a recording ended or was cut off. */
const STOPPED = /stopped|cut off|interrupted|ended early/i, REFUSED = /without the microphone|microphone is not allowed/i;
/** What the form before a class must have, by the words a screen reader says. Invented. */
const FORM = /** @type {[RegExp, string][]} */ ([[/^class$/i, 'Test class'], [/^names of the children/i, 'Zorvan']]);
export class NotRun extends Error {}

const EVERY = 20, FIRST = 1;
/** 20 s: a tone of 1000 Hz after one second, then an invented adult voice made by the computer. The recorder plays it again and again, from the start of the recording. Made anew each time and never kept. */
function soundFile() {
  const dir = mkdtempSync(join(tmpdir(), 'class-')), wav = join(dir, 'class.wav');
  const said = ['Zorvan, keep your knees soft. Good, Zorvan, that jump was higher than last week.', 'Now everybody, two lines, and pass the ball to the left.', 'Mirelka found the serve hard today. We try it again on Thursday.'];
  const parts = said.map((text, i) => { const f = join(dir, `${i}.wav`); execFileSync('espeak-ng', ['-v', 'en-gb', '-s', '160', '-w', f, text]); return f; });
  // The still seconds are sound of their own: ffmpeg's adelay only moves the clock, and the seconds are gone in the file.
  const tone = `aevalsrc='if(between(t,${FIRST},${FIRST}.5),0.25*sin(2*PI*1000*t),0)':s=16000:d=${EVERY}[t]`, still = 'anullsrc=r=16000:cl=mono,atrim=0:3[q]';
  const voices = parts.map((_, i) => `[${i}]aresample=16000[v${i}]`).join(';');
  execFileSync('ffmpeg', ['-v', 'error', ...parts.flatMap(p => ['-i', p]), '-filter_complex', `${tone};${still};${voices};[q][v0][v1][v2]concat=n=4:v=0:a=1,apad=whole_dur=${EVERY},atrim=0:${EVERY}[s];[t][s]amix=inputs=2:duration=first:normalize=0[o]`, '-map', '[o]', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav]);
  return wav;
}

async function begin() {
  phone.open(); await phone.see(IDS.shell, 60);
  if (!find(phone.screen(), IDS.start)) { await phone.wait(5); if (!find(phone.screen(), IDS.start)) throw new NotRun(`this build has no "${IDS.start}": recorder or screens are missing`); }
}
/** From the list of classes through the form to the tap on "Start". */
async function ask() {
  await phone.tap(IDS.start);
  for (const [name, words] of FORM) await phone.write(name, words);
  await phone.reach(IDS.record); phone.photo('form'); await phone.tap(IDS.record);
}
/** Start, and say yes to what Android asks. @returns {Promise<string>} the class */
async function record() {
  const before = phone.classes(); await ask();
  return await phone.until('a class is being recorded', 60, async () => {
    const list = phone.screen(), yes = asked(list);
    if (yes) { console.log(`${new Date().toISOString()} Android asks; tapping ${yes.id} at ${Math.round(yes.x)},${Math.round(yes.y)}`); phone.shell(`input tap ${Math.round(yes.x)} ${Math.round(yes.y)}`); return null; }
    if (!find(list, IDS.stop)) return null; // Android asks about notices when the recording already runs; until that is answered it covers the button
    const id = phone.classes().find(c => !before.includes(c));
    return id && phone.pieces(id).length ? id : null;
  });
}
const stop = async () => { await phone.tap(IDS.stop); await phone.wait(5); };

/** @typedef {{ proxy: { seen: import('./proxy.mjs').Request[], proven?: boolean, alive: () => boolean }, since: number, tapped?: import('./judge.mjs').Tapped }} World tapped: the one download a journey tapped */
/** What the app sent. The limit that stays: what is inside a request is encrypted; here that hides nothing, because none at all may leave. @param {World} world */
const traffic = world => judgeTraffic({ past: phone.past(), proxy: world.proxy.proven === true && world.proxy.alive(), requests: world.proxy.seen.filter(r => r.at >= world.since), ...(world.tapped && { tapped: world.tapped }) });
/** Seconds the app is watched after a journey. */
const AFTER = 30;
/** While adb or ffmpeg is waited for, this program stands still, and with it the proxy: what the app sent then is only written down afterwards. So first a wait in which the proxy works, the app still open, then the judgement. @param {World} world */
async function quiet(world) {
  await phone.wait(AFTER);
  return [...(phone.pid() && phone.inFront() ? [] : [`the app is not open ${AFTER} s after the journey`]), ...traffic(world)];
}
/** Seconds the app is watched when the network is back. It never sends a second time by itself (listener/gate/gate.ts), so what comes late is a request that began before: at most 20 s for renewing the sign-in (admin/voice-lab/session.ts), then the longest clock of the gate, 65 s for a piece of sound. The 30 s after every journey come on top. */
export const LATE = 20 + Math.max(...Object.values(LAB.pageMs)) / 1000;
/** Records the sound file for `seconds`. @param {number} seconds @param {(id: string) => Promise<void>} during */
async function hear(seconds, during = async () => {}) {
  phone.giveSound(soundFile()); await begin(); const id = await record(), from = Date.now();
  const chosen = judgeChosen(phone.kept(`classes/${id}/class.json`)); if (chosen.length) throw new Error(chosen.join('; '));
  await during(id); await phone.wait(Math.max(0, seconds - 5 - (Date.now() - from) / 1000));
  return id;
}
/** @param {string} id @param {number} seconds */
const judged = (id, seconds) => { const list = phone.pieces(id), file = { every: EVERY, first: FIRST }; return [...judgePieces(list, { seconds }), ...judgeTones(tones(phone.heard(id), 16000, 1000), { ...file, count: tonesDue(list.at(-1)?.to ?? 0, file) })]; };
const RUNNING = () => /isForeground=true/.test(phone.maybe(`dumpsys activity services ${phone.PACKAGE}`));

/** @type {Record<string, (world: World) => Promise<string[]>>} */
export const JOURNEYS = {
  /** The shell starts and stays. */
  async start() {
    phone.open(); await phone.see(IDS.shell, 60); await phone.wait(5); phone.photo('start');
    const first = phone.pid(); await phone.wait(10);
    return [...(!first || phone.pid() !== first ? ['the app did not stay open'] : []), ...(phone.inFront() ? [] : ['the app is not in front'])];
  },
  /** The recorder's own test of the phone's sound writer and reader (PhoneCodecTest), built beside the APK. */
  async codec() {
    const apk = join(phone.OUT, '../CoachPlus-ClassListener-codec-test.apk'); if (!existsSync(apk)) throw new NotRun('this build has no codec test: the recorder is missing');
    phone.adb('install', '-r', '-t', apk);
    const said = phone.shell('am instrument -w expo.modules.listenerrecorder.test/androidx.test.runner.AndroidJUnitRunner'); writeFileSync(join(phone.OUT, 'codec.txt'), said);
    phone.open(); // to be watched afterwards like every other journey
    return judgeInstrument(said);
  },
  /** Three minutes, locked the whole time but for the first and the last seconds. */
  short: () => locked(180),
  /** The process dies in the middle: at most a few seconds are lost, and the app says so. */
  async killed() {
    let last = 0;
    const id = await hear(75, async () => { await phone.wait(60); last = Date.now(); phone.shell(`kill -9 ${phone.pid()}`); });
    const kept = phone.pieces(id), faults = [...judgePieces(kept, { seconds: 60 }), ...judgeKilled({ at: last, classFile: phone.kept(`classes/${id}/class.json`), pieces: kept })];
    await phone.wait(5); const told = phone.notices().includes(STOPPED_NOTICE);
    phone.open(); await phone.wait(8); phone.photo('killed');
    if (!phone.screen().some(n => STOPPED.test(n.text + n.desc)) && !told) faults.push('neither the app nor a notice says that the recording stopped');
    if (phone.pieces(id).length < kept.length) faults.push('pieces are gone after opening again');
    return faults;
  },
  /** A call comes, is taken for 20 s and ends. */
  async call() {
    const span = { from: 0, to: 0, seconds: 0 }; let during = '';
    const id = await hear(100, async c => {
      const now = () => phone.pieces(c).at(-1)?.to ?? 0;
      await phone.wait(30); phone.adb('emu', 'gsm', 'call', '5550100'); await phone.wait(4); phone.adb('emu', 'gsm', 'accept', '5550100'); const taken = Date.now(); span.from = now();
      await phone.wait(10); during = phone.sound('call'); await phone.wait(10); phone.photo('call'); phone.adb('emu', 'gsm', 'cancel', '5550100'); span.seconds = (Date.now() - taken) / 1000; span.to = now() + 10;
    });
    phone.open(); await stop(); phone.photo('after-call');
    return [...judgeInCall(during), ...judgePieces(phone.pieces(id), { seconds: 100, silenced: true }), ...judgeCall(phone.pieces(id), span)];
  },
  /** No network at all: recording is not touched by it. Then the network comes back with the app open, and what comes late is seen (LATE). */
  async offline(world) {
    let faults = /** @type {string[]} */ ([]);
    try { await phone.network(false); const id = await hear(60); await stop(); phone.photo('offline'); faults = [...judged(id, 60), ...traffic(world).map(f => `without a network: ${f}`)]; } finally { await phone.network(true); }
    await phone.wait(LATE); return faults;
  },
  /** The microphone is refused: no recording, plain words, no crash. */
  async refused() {
    await begin(); await ask(); await phone.tap('permission_deny_button', 30); await phone.wait(3);
    if (find(phone.screen(), 'permission_deny_button')) await phone.tap('permission_deny_button'); // the notice is asked for too
    await phone.wait(5); phone.photo('refused');
    const list = phone.screen(), faults = phone.pid() ? [] : ['the app is gone'];
    if (!list.some(n => REFUSED.test(n.text + n.desc))) faults.push('the app does not say that it needs the microphone');
    if (phone.classes().some(c => phone.pieces(c).length)) faults.push('something was recorded all the same');
    return faults;
  },
  /** The coach's voice, from the greyed-out card to "Delete all" (tests/class-listener/coach-voice/emulator.mjs). With `indic` the one journey in which a request may leave: the model, after the tap. */
  voice: world => walk(makeSounds(), VOICE_STEPS, download(world, MODEL_BYTES)),
  /** IndicConformer Hindi: the real download, a class in Hindi, and two deaths of the app in the middle of its work (tests/class-listener/hear/emulator.mjs). */
  async indic(world) {
    try { return await walkIndic(download(world, INDIC_BYTES)); } catch (e) { if (e instanceof Lacking) throw new NotRun(e.message); throw e; }
  },
  /** The same as `short`, for one hour. */
  hour: () => locked(3600),
};

/** The one download a journey taps. @param {World} world @param {number} bytes */
const download = (world, bytes) => ({
  tapping() { world.tapped = { from: Date.now(), to: NaN, sent: 0, bytes }; },
  got() { if (world.tapped) Object.assign(world.tapped, { to: Date.now(), sent: world.proxy.seen.filter(r => r.at >= world.since).reduce((sum, r) => sum + r.up, 0) }); },
});

/** @param {number} seconds */
async function locked(seconds) {
  const notes = /** @type {string[]} */ ([]);
  const look = (/** @type {string} */ when) => { if (!phone.dark()) notes.push(`the phone was not locked ${when}`); if (!RUNNING()) notes.push(`no visible service while the screen is locked, ${when}`); };
  const id = await hear(seconds, async () => { await phone.lock(); await phone.wait(20); look('20 s after it was locked'); });
  look('right before it was unlocked'); await phone.unlock(); phone.photo('unlocked'); await stop(); phone.photo('after');
  writeFileSync(join(phone.OUT, 'meters.jsonl'), phone.kept(`classes/${id}/meters.jsonl`));
  return [...notes, ...judged(id, seconds)];
}
/** A journey and the judgement of the traffic, which none can leave out. @param {string} name @param {World} world @returns {Promise<string[]>} */
export async function perform(name, world) { const faults = await /** @type {(world: World) => Promise<string[]>} */ (JOURNEYS[name])(world); return [...faults, ...await quiet(world)]; }
