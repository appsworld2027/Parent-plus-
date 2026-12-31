// The coach's voice through the real app on an emulator that is running, with the build for the emulator only (LISTENER_TEST_SOUND=true). The journey "voice" of scripts/listener/emulator/journeys.mjs, or by hand; never in the unit tests:
//   ANDROID_HOME=... node tests/class-listener/coach-voice/emulator.mjs [step,step,...]
// The sounds are made by sounds.mjs: the three sentences, the third in another voice, and a class of which is known who speaks when.
// The engine that hears words does not run on an Intel emulator, so the words of the class are put in by this program, at the seconds of class.json. Everything else is the app's own.
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as phone from '../../../scripts/listener/emulator/device.mjs';
import { asked, find } from '../../../scripts/listener/emulator/judge.mjs';
import { makeSounds } from './sounds.mjs';

const HOME = `/data/data/${phone.PACKAGE}`, MODEL = `${HOME}/no_backup/coach-voice-model/voice-model.onnx`, VOICE = `${HOME}/files/coach-voice`;
const SHA256 = '98daf9bcf1c8abf3db374fec4c27a5eda7c58705bb3f180d057b085a72a88bb5';
export const MODEL_BYTES = 29_596_979;
export const LONG = 300;
let sounds = '', faults = /** @type {string[]} */ ([]), told = /** @type {{ tapping?: () => void, got?: () => void }} */ ({});
let size = { x: 0, y: 0 };
/** Before the first `reach`. */
export function measure() { const [, x = 0, y = 0] = (/(\d+)x(\d+)\s*$/.exec(phone.shell('wm size')) ?? []).map(Number); if (!x || !y) throw new Error('the size of the screen is not known'); size = { x, y }; }
const must = (/** @type {unknown} */ ok, /** @type {string} */ what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) faults.push(what); };
const put = (/** @type {string} */ name) => phone.giveSound(join(sounds, `${name}.wav`));
export const touch = (/** @type {{ x: number, y: number }} */ n) => phone.shell(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`);
/** Scrolls until it is on the screen, away from the bars of the phone. @param {RegExp | string} what */
export async function reach(what, seconds = LONG, pause = 1) {
  const x = Math.round(size.x / 2), low = Math.round(size.y * 0.75), high = Math.round(size.y * 0.35); let way = 1, before = '';
  return phone.until(`on the screen: ${what}`, seconds, async () => {
    const list = phone.screen(), n = find(list, what); if (n && n.y > size.y * 0.06 && n.y < size.y * 0.92) return n;
    const now = JSON.stringify(list.map(i => [i.text, i.desc, i.y])); if (now === before) way = -way; before = now; // the end of the page: back the other way
    phone.shell(`input swipe ${x} ${way > 0 ? low : high} ${x} ${way > 0 ? high : low} 500`); await phone.wait(pause); return null;
  });
}
export const tap = async (/** @type {RegExp | string} */ what, seconds = LONG) => touch(await reach(what, seconds));
export async function start() { phone.shell(`am force-stop ${phone.PACKAGE}`); phone.open(); await phone.see('listener-shell', LONG); await tap('start-class', LONG); }
const card = async () => { await start(); return reach(/^The coach’s voice$/); };
export const words = () => phone.screen().map(n => n.text || n.desc).filter(Boolean);
/** Yes to what Android asks: the microphone, and once a class runs the notices. */
export const allow = () => { const n = asked(phone.screen()); if (n) touch(n); return !!n; };
/** Files of sound the app keeps, those of its classes too. */
const kept = () => phone.maybe(`find ${HOME} -name '*.wav' -o -name '*.pcm' -o -name '*.aac'`).split('\n').sort().join('\n');
/** Reads sentence n with the sound of that name; gives what the app says next. @param {string} name @param {RegExp} then */
async function read(name, then) { put(name); await tap(/^Read this sentence$/); return phone.until(`after ${name}: ${then}`, LONG, async () => { allow(); return find(phone.screen(), then); }); }

/** @type {Record<string, () => Promise<void>>} */
const STEPS = {
  /** Linked, and greyed out with its reason while the model is not there. Nothing is fetched before the tap. */
  async missing() {
    phone.fresh(); await card(); await reach(/needs a file of 30 MB/); phone.photo('voice-missing');
    must(!words().some(w => /^Read the three sentences$/.test(w)), 'without the model the sentences cannot be read'); must(!phone.maybe(`ls ${MODEL}`), 'nothing is fetched before the tap');
  },
  async download() {
    await card(); const get = await reach(/^Get the file$/); told.tapping?.(); touch(get); await phone.wait(5);
    await reach(/^Read the three sentences$/, 600, 5); told.got?.(); phone.photo('voice-ready'); // while this program looks, the proxy stands still: so it looks seldom
    must(phone.shell(`sha256sum ${MODEL}`).startsWith(SHA256), 'the model is on the phone, whole and right');
  },
  /** One wrong byte: refused before use, thrown away, and the reason said. */
  async damaged() {
    if (!phone.shell(`sha256sum ${MODEL}`).startsWith(SHA256)) throw new Error('the model is not right to begin with'); const kept = phone.shell(`cp -p ${MODEL} /data/local/tmp/model && stat -c %u ${MODEL}`); phone.shell(`printf x | dd of=${MODEL} bs=1 seek=1000 conv=notrunc 2>/dev/null`);
    await card(); await tap(/^Read the three sentences$/); must(await read('coach0', /damaged/), 'a damaged model is refused with its reason'); must(!words().some(w => /Call to function/.test(w)), 'in our own words alone'); phone.photo('voice-damaged'); must(!phone.maybe(`ls ${MODEL}`), 'and thrown away');
    phone.shell(`cp /data/local/tmp/model ${MODEL} && chown ${kept}:${kept} ${MODEL} && restorecon ${MODEL}; rm /data/local/tmp/model`);
  },
  /** What was read but not finished goes: by "Not now", by a restart, and by leaving the page while the app listens, which keeps Start grey. */
  async unfinished() {
    const files = () => phone.maybe(`ls -A ${VOICE}`).trim(), gone = (/** @type {string} */ how) => phone.until(`nothing is left after ${how}`, 60, () => !files()).then(() => must(true, `nothing is left after ${how}`));
    const first = async () => { await card(); await tap(/^Read the three sentences$/); must(await read('coach0', /^Sentence 2 of 3/), 'one sentence is read'); must(files() === 'sentence-0.json', `and kept until the third: ${files()}`); };
    await first(); await tap(/^Not now$/); await gone('“Not now”');
    await first(); phone.shell(`am force-stop ${phone.PACKAGE}`); must(files() === 'sentence-0.json', 'a closed app deletes nothing by itself'); phone.open(); await phone.see('listener-shell', LONG); await gone('a restart');
    await card(); put('class'); await tap(/^Read the three sentences$/); await tap(/^Read this sentence$/); must(await reach(/^A sentence is being listened to/, 20, 0), 'Start is greyed out with its reason'); phone.photo('voice-listening'); // it stands beside Start, below the card
    await tap(/^Back$/); await phone.see('listener-shell', LONG); await phone.wait(12); must(!files(), 'nothing is left after leaving the page while it listened');
  },
  async sentences() {
    const before = kept(); await card(); await tap(/^Read the three sentences$/);
    must(await read('coach0', /^Sentence 2 of 3/), 'sentence 1'); must(await read('coach1', /^Sentence 3 of 3/), 'sentence 2');
    must(await read('other2', /does not sound like the voice/), 'the third sentence in another voice is refused'); phone.photo('voice-other');
    must(await read('coach2', /^The voice is known/), 'sentence 3'); phone.photo('voice-known');
    const files = phone.shell(`ls -A ${VOICE}`).split(/\s+/); must(files.join() === 'voice.json', `only the voice print is kept: ${files}`);
    must(JSON.parse(phone.shell(`cat ${VOICE}/voice.json`)).print.length === 512, 'it is 512 numbers');
    must(kept() === before, 'no sound of the sentences on the disk');
  },
  /** Records the class with the app, puts words at the known seconds, opens it twice. */
  async marks() {
    const said = /** @type {{ from: number, to: number, voice: string }[]} */ (JSON.parse(readFileSync(join(sounds, 'class.json'), 'utf8'))), end = Math.max(...said.map(s => s.to));
    put('class'); await start(); await phone.write(/^class$/i, 'Zorvans'); await phone.write(/^names of the children/i, 'Zorvan');
    await phone.reach('start-recording'); await phone.tap('start-recording'); const id = await phone.until('a class is recorded', LONG, () => (allow() || !find(phone.screen(), 'stop-class') ? null : phone.classes().find(c => phone.pieces(c).length)));
    await phone.until('the whole sound is recorded', 600, () => (phone.pieces(id).at(-1)?.to ?? 0) > end + 1);
    await tap('stop-class'); await phone.until('the recorder has ended', LONG, () => !/isForeground=true/.test(phone.maybe(`dumpsys activity services ${phone.PACKAGE}`))); await phone.until('the stand-in has written words', 120, () => phone.maybe(`head -n 1 ${HOME}/files/classes/${id}/words-stand-in.jsonl`)); await phone.wait(5);
    phone.shell(`am force-stop ${phone.PACKAGE}`); const dir = `${HOME}/files/classes/${id}`, own = phone.shell(`stat -c %u ${dir}`), at = `${dir}/words-stand-in.jsonl`, first = JSON.parse(phone.shell(`head -n 1 ${at}`));
    const lines = [...said, { from: said[0]?.from ?? 0, to: (said[0]?.from ?? 0) + 2, voice: 'unsure' }].map((s, i) => JSON.stringify({ ...first, id: `seed-${i}`, from: s.from, to: s.to, text: `seed words ${i}`, words: [{ text: 'seed', from: s.from, to: s.to, score: 0.9 }], voice: null })).join('\n') + '\n';
    const here = join(mkdtempSync(join(tmpdir(), 'words-')), 'w'); writeFileSync(here, lines); phone.adb('push', here, '/data/local/tmp/w'); phone.shell(`cp /data/local/tmp/w ${at} && chown ${own}:${own} ${at} && restorecon ${at}; rm -f ${dir}/voices-*`);
    const open = async () => { phone.shell(`am force-stop ${phone.PACKAGE}`); phone.open(); await phone.see('listener-shell', LONG); await tap(/^Open Zorvans/); };
    await open(); const marks = await phone.until('the marks are written', 600, () => { const t = phone.maybe(`cat ${dir}/voices-stand-in.json`); return t ? JSON.parse(t).voices : null; });
    console.log(`  marks: ${JSON.stringify(marks)}`); said.forEach((s, i) => must(marks[`seed-${i}`] === s.voice, `${s.voice} from ${s.from} to ${s.to} s: ${marks[`seed-${i}`]}`)); must(marks[`seed-${said.length}`] === 'unsure', 'two seconds are never guessed');
    must(createHash('sha256').update(phone.adb('exec-out', 'cat', at)).digest('hex') === createHash('sha256').update(lines).digest('hex'), 'the words file is the same byte for byte');
    await open(); await tap(/^Transcript$/); await reach(/· Coach$/); phone.photo('voice-marks'); must(words().some(w => /· Not the coach$/.test(w)) || await reach(/· Not the coach$/), 'the marks stand in the transcript');
  },
  /** The app dies as in a crash of C++ (signal 11) while the marker of the engine's work stands: it rests, and says why. */
  async crash() {
    await start(); const pid = phone.pid();
    phone.shell(`printf '${pid} 0' > ${HOME}/no_backup/coach-voice-now; chown $(stat -c %u:%g ${HOME}/no_backup) ${HOME}/no_backup/coach-voice-now; restorecon ${HOME}/no_backup/coach-voice-now; kill -11 ${pid}`); await phone.wait(15);
    await card(); must(await reach(/It broke the app off on this phone/), 'after a crash of C++ it is greyed out with its reason'); phone.photo('voice-rests'); phone.shell(`rm -f ${HOME}/no_backup/coach-voice-rests`);
  },
  async remove() {
    await card(); await tap(/^Delete the voice sample$/); await tap(/^Delete$/); await reach(/^Read the three sentences$/); phone.photo('voice-removed');
    must(!phone.maybe(`ls -A ${VOICE}`), 'the sample is gone'); must(phone.maybe(`ls ${MODEL}`), 'the model stays');
  },
  /** After `sentences` again. */
  async everything() {
    must(phone.maybe(`ls ${VOICE}/voice.json`), 'there is a sample before'); must(phone.classes().length, 'there is a class before');
    phone.shell(`am force-stop ${phone.PACKAGE}`); phone.open(); await phone.see('listener-shell', LONG); await tap(/^Delete all$/); await tap(/^Delete everything$/); await phone.until('no class is left', LONG, () => !phone.classes().length);
    await phone.wait(3); must(!phone.maybe(`ls -A ${VOICE}`), 'Delete all clears the sample'); must(phone.maybe(`ls ${MODEL}`), 'the model stays: it is nobody’s voice'); phone.photo('voice-all-gone');
  },
};
/** What the journey "voice" does. `damaged` and `crash` are left to a run by hand: they passed on Android 11 (P557, 31 Dec 2026). */
export const VOICE_STEPS = ['missing', 'download', 'unfinished', 'sentences', 'marks', 'remove', 'sentences', 'everything'];
/** @param {string} from the folder of makeSounds() @param {string[]} steps @param {{ tapping?: () => void, got?: () => void }} [tell] tapping: right before the tap that gets the model; got: the model is there. @returns {Promise<string[]>} faults */
export async function walk(from, steps, tell = {}) {
  sounds = from; faults = []; told = tell; mkdirSync(phone.OUT, { recursive: true });
  measure();
  for (const name of steps) {
    console.log(name); const step = STEPS[name]; if (!step) throw new Error(`no step ${name}`);
    try { await step(); } catch (e) { must(false, `${name}: ${e instanceof Error ? e.message : e}`); try { phone.photo(`voice-${name}-failed`); } catch { /* the emulator is gone */ } if (name === 'download') break; /* nothing after it can be */ }
  }
  return faults;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const found = await walk(makeSounds(), process.argv[2]?.split(',') ?? ['missing', 'download', 'damaged', 'sentences', 'marks', 'crash', 'remove', 'sentences', 'everything']);
  console.log(found.length ? `FAIL: ${found.length}` : 'PASS'); process.exit(found.length ? 1 : 0);
}
