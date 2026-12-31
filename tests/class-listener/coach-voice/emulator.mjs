// The coach's voice through the real app on an emulator that is running, with the build for the emulator only (LISTENER_TEST_SOUND=true). By hand, never in the unit tests:
//   ANDROID_HOME=... node tests/class-listener/coach-voice/emulator.mjs <folder with the sounds> [step,step,...]
// The sounds (WAV, PCM16, one channel, 16 kHz, computer voices, never in Git): coach0, coach1, coach2 (the three sentences), other2 (the third in another voice), class.wav and class.json ([{ from, to, voice }], who speaks when).
// The engine that hears words does not run on an Intel emulator, so the words of the class are put in by this program, at the seconds of class.json. Everything else is the app's own.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as phone from '../../../scripts/listener/emulator/device.mjs';
import { find } from '../../../scripts/listener/emulator/judge.mjs';

const [, , sounds = '', only] = process.argv, HOME = `/data/data/${phone.PACKAGE}`, MODEL = `${HOME}/no_backup/coach-voice-model/voice-model.onnx`, VOICE = `${HOME}/files/coach-voice`;
const SHA256 = '98daf9bcf1c8abf3db374fec4c27a5eda7c58705bb3f180d057b085a72a88bb5';
const LONG = 600, faults = /** @type {string[]} */ ([]);
const must = (/** @type {unknown} */ ok, /** @type {string} */ what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) faults.push(what); };
const put = (/** @type {string} */ name) => { phone.adb('push', join(sounds, `${name}.wav`), `/data/local/tmp/s.wav`); phone.shell(`mkdir -p /sdcard/Android/data/${phone.PACKAGE}/files && cp /data/local/tmp/s.wav /sdcard/Android/data/${phone.PACKAGE}/files/test-sound.wav`); };
/** Scrolls until it is on the screen. @param {RegExp | string} what */
async function reach(what, seconds = LONG, way = 1) {
  return phone.until(`on the screen: ${what}`, seconds, async () => { const n = find(phone.screen(), what); if (n && n.y > 100 && n.y < 1180) return n; phone.shell(way > 0 ? 'input swipe 360 1000 360 350 700' : 'input swipe 360 350 360 1000 700'); await phone.wait(1); return null; });
}
const tap = async (/** @type {RegExp | string} */ what, seconds = LONG, way = 1) => { const n = await reach(what, seconds, way); phone.shell(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`); };
/** Its label carries the same words; the field itself comes after it. @param {RegExp} what @param {string} text */
async function write(what, text) { await reach(what); const n = phone.screen().filter(x => what.test(x.desc)).at(-1); if (!n) throw new Error(`no field ${what}`); phone.shell(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`); await phone.wait(3); phone.shell(`input text ${text}`); phone.shell('input keyevent KEYCODE_ESCAPE'); await phone.wait(2); }
async function start() { phone.shell(`am force-stop ${phone.PACKAGE}`); phone.open(); await phone.see('listener-shell', LONG); await tap('start-class', LONG); }
const card = async () => { await start(); return reach(/^The coach’s voice$/); };
const words = () => phone.screen().map(n => n.text || n.desc).filter(Boolean);
const allow = async () => { const n = find(phone.screen(), 'permission_allow_foreground_only_button'); if (n) phone.shell(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`); };
/** Reads sentence n with the sound of that name; gives what the app says next. @param {string} name @param {RegExp} then */
async function read(name, then) { put(name); await tap(/^Read this sentence$/); return phone.until(`after ${name}: ${then}`, LONG, async () => { await allow(); return find(phone.screen(), then); }); }

/** @type {Record<string, () => Promise<void>>} */
const STEPS = {
  /** Linked, and greyed out with its reason while the model is not there. Nothing is fetched before the tap. */
  async missing() {
    phone.fresh(); await card(); await reach(/needs a file of 30 MB/); phone.photo('voice-missing');
    must(!words().some(w => /^Read the three sentences$/.test(w)), 'without the model the sentences cannot be read'); must(!phone.maybe(`ls ${MODEL}`), 'nothing is fetched before the tap');
  },
  async download() {
    await card(); await tap(/^Get the file$/); await reach(/^Read the three sentences$/, 900); phone.photo('voice-ready');
    must(phone.shell(`sha256sum ${MODEL}`).startsWith(SHA256), 'the model is on the phone, whole and right');
  },
  /** One wrong byte: refused before use, thrown away, and the reason said. */
  async damaged() {
    if (!phone.shell(`sha256sum ${MODEL}`).startsWith(SHA256)) throw new Error('the model is not right to begin with'); const kept = phone.shell(`cp -p ${MODEL} /data/local/tmp/model && stat -c %u ${MODEL}`); phone.shell(`printf x | dd of=${MODEL} bs=1 seek=1000 conv=notrunc 2>/dev/null`);
    await card(); await tap(/^Read the three sentences$/); must(await read('coach0', /damaged/), 'a damaged model is refused with its reason'); must(!words().some(w => /Call to function/.test(w)), 'in our own words alone'); phone.photo('voice-damaged'); must(!phone.maybe(`ls ${MODEL}`), 'and thrown away');
    phone.shell(`cp /data/local/tmp/model ${MODEL} && chown ${kept}:${kept} ${MODEL} && restorecon ${MODEL}; rm /data/local/tmp/model`);
  },
  async sentences() {
    await card(); await tap(/^Read the three sentences$/);
    must(await read('coach0', /^Sentence 2 of 3/), 'sentence 1'); must(await read('coach1', /^Sentence 3 of 3/), 'sentence 2');
    must(await read('other2', /does not sound like the voice/), 'the third sentence in another voice is refused'); phone.photo('voice-other');
    must(await read('coach2', /^The voice is known/), 'sentence 3'); phone.photo('voice-known');
    const files = phone.shell(`ls -A ${VOICE}`).split(/\s+/); must(files.join() === 'voice.json', `only the voice print is kept: ${files}`);
    must(JSON.parse(phone.shell(`cat ${VOICE}/voice.json`)).print.length === 512, 'it is 512 numbers');
    must(!phone.maybe(`find ${HOME} -newer ${MODEL} -name '*.wav' -o -newer ${MODEL} -name '*.pcm' -o -newer ${MODEL} -name '*.aac'`), 'no sound of the sentences on the disk');
  },
  /** Records the class with the app, puts words at the known seconds, opens it twice. */
  async marks() {
    const said = /** @type {{ from: number, to: number, voice: string }[]} */ (JSON.parse(readFileSync(join(sounds, 'class.json'), 'utf8'))), end = Math.max(...said.map(s => s.to));
    put('class'); await start(); await write(/^Class$/, 'Zorvans'); await write(/^Names of the children, invented\. With/, 'Zorvan');
    await tap('start-recording'); const id = await phone.until('a class is recorded', LONG, async () => { await allow(); return phone.classes().find(c => phone.pieces(c).length); });
    await phone.until('the whole sound is recorded', 600, () => (phone.pieces(id).at(-1)?.to ?? 0) > end + 1);
    await tap('stop-class'); await phone.until('the recorder has ended', LONG, () => !/isForeground=true/.test(phone.maybe(`dumpsys activity services ${phone.PACKAGE}`))); await phone.wait(5);
    phone.shell(`am force-stop ${phone.PACKAGE}`); const dir = `${HOME}/files/classes/${id}`, own = phone.shell(`stat -c %u ${dir}`), at = `${dir}/words-stand-in.jsonl`, first = JSON.parse(phone.shell(`head -n 1 ${at}`));
    const lines = [...said, { from: said[0].from, to: said[0].from + 2, voice: 'unsure' }].map((s, i) => JSON.stringify({ ...first, id: `seed-${i}`, from: s.from, to: s.to, text: `seed words ${i}`, words: [{ text: 'seed', from: s.from, to: s.to, score: 0.9 }], voice: null })).join('\n') + '\n';
    const here = join(mkdtempSync(join(tmpdir(), 'words-')), 'w'); writeFileSync(here, lines); phone.adb('push', here, '/data/local/tmp/w'); phone.shell(`cp /data/local/tmp/w ${at} && chown ${own}:${own} ${at} && restorecon ${at}; rm -f ${dir}/voices-*`);
    const open = async () => { phone.shell(`am force-stop ${phone.PACKAGE}`); phone.open(); await phone.see('listener-shell', LONG); await tap(/^Open Zorvans/); };
    await open(); const marks = await phone.until('the marks are written', 600, () => { const t = phone.maybe(`cat ${dir}/voices-stand-in.json`); return t ? JSON.parse(t).voices : null; });
    console.log(`  marks: ${JSON.stringify(marks)}`); said.forEach((s, i) => must(marks[`seed-${i}`] === s.voice, `${s.voice} from ${s.from} to ${s.to} s: ${marks[`seed-${i}`]}`)); must(marks[`seed-${said.length}`] === 'unsure', 'two seconds are never guessed');
    must(createHash('sha256').update(phone.adb('exec-out', 'cat', at)).digest('hex') === createHash('sha256').update(lines).digest('hex'), 'the words file is the same byte for byte');
    await open(); await tap(/transcript/i); await reach(/· Coach$/); phone.photo('voice-marks'); must(words().some(w => /· Not the coach$/.test(w)) || await reach(/· Not the coach$/), 'the marks stand in the transcript');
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
execFileSync('mkdir', ['-p', phone.OUT]); const asked = only ? only.split(',') : ['missing', 'download', 'damaged', 'sentences', 'marks', 'crash', 'remove', 'sentences', 'everything'];
for (const name of asked) { console.log(name); try { await STEPS[name](); } catch (e) { must(false, `${name}: ${e instanceof Error ? e.message : e}`); try { phone.photo(`voice-${name}-failed`); } catch { /* the emulator is gone */ } } }
console.log(faults.length ? `FAIL: ${faults.length}` : 'PASS'); process.exit(faults.length ? 1 : 0);
