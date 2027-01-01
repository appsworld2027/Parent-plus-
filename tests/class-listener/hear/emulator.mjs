// IndicConformer Hindi through the real app on an emulator that is running, with the build for the emulator only (LISTENER_TEST_SOUND=true). The journey "indic" of scripts/listener/emulator/journeys.mjs, or by hand; never in the unit tests:
//   ANDROID_HOME=... node tests/class-listener/hear/emulator.mjs
// The sound is a computer voice that reads invented Hindi sentences. The engine is the real one, for Intel; the model is fetched from its real address by the tap.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as phone from '../../../scripts/listener/emulator/device.mjs';
import { find, judgeKilled, judgePieces } from '../../../scripts/listener/emulator/judge.mjs';
import { allow, LONG, measure, reach, start, tap, touch, words } from '../coach-voice/emulator.mjs';
import { RATE, wav } from '../coach-voice/sounds.mjs';

const HOME = `/data/data/${phone.PACKAGE}`, FOLDER = `${HOME}/no_backup/indic`, NOW = `${HOME}/no_backup/indic-now.json`, BROKE = `${HOME}/no_backup/indic-broke.json`;
const SHA = ['00da0b531b40ca5e85047d228be4737d3d2b2a7c3b02cb47b43c74a512a7db3e', '152e58dc9469feb8f74fb006245616ad7cd91b3f7a5ace72ec53f970db10c981'];
/** Model and signs. */
export const INDIC_BYTES = 137_507_239 + 2_700;
/** The emulator lacks what the engine asks for: nothing is proved, and nothing is lowered for it. */
export class Lacking extends Error {}

const SENTENCES = ['सब बच्चे एक लाइन में खड़े हो जाओ।', 'बहुत अच्छा, अब दाएं हाथ से गेंद पकड़ो।', 'पानी पीकर वापस मैदान में आना।'];
/** Of these the real model hears four to six with this voice on a computer, cut anywhere and through AAC (31 Dec 2026); three are asked for. */
const ANCHORS = ['लाइन', 'खड़े', 'हाथ', 'गेंद', 'मैदान', 'पानी'], HINDI = /[\u0900-\u097F]/;

/** The button that offers this engine's download. Another engine may rightly offer its own on the same screen. */
export const OFFER = /^Get it and use it\b.*IndicConformer Hindi/;

/** What an utterance says: the app keeps it word by word (Paper.kt). One way of writing the letters with a dot below. @param {{ words: { text: string }[] }} u */
export const saidIn = u => u.words.map(w => w.text).join(' ').normalize('NFC');
/** The anchors that stand in it. @param {string} said */
export const anchorsIn = said => ANCHORS.filter(a => said.includes(a.normalize('NFC')));

/** About 12 s, which the app plays again and again. */
function hindi() {
  const dir = mkdtempSync(join(tmpdir(), 'hindi-')), raw = join(dir, 'raw.wav'), still = Buffer.alloc(RATE * 2);
  const parts = SENTENCES.map(text => { execFileSync('espeak-ng', ['-v', 'hi', '-s', '150', '-w', raw, text]); return execFileSync('ffmpeg', ['-v', 'error', '-i', raw, '-f', 's16le', '-ac', '1', '-ar', String(RATE), 'pipe:1'], { maxBuffer: 1 << 26 }); });
  const file = join(dir, 'class.wav'); wav(file, Buffer.concat(parts.flatMap(p => [still, p]))); return file;
}

/** @param {{ tapping?: () => void, got?: () => void }} [tell] right before the tap that gets the model; the model is there @returns {Promise<string[]>} faults */
export async function walkIndic(tell = {}) {
  const faults = /** @type {string[]} */ ([]), seen = /** @type {Record<string, unknown>} */ ({}); mkdirSync(phone.OUT, { recursive: true }); measure();
  const must = (/** @type {unknown} */ ok, /** @type {string} */ what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) faults.push(what); };
  const note = (/** @type {string} */ name, /** @type {unknown} */ value) => { seen[name] = value; console.log(`  ${name}: ${value}`); writeFileSync(join(phone.OUT, 'indic.json'), JSON.stringify(seen, null, 2)); };
  const free = () => /MemAvailable:\s+(\d+) kB/.exec(phone.maybe('cat /proc/meminfo'))?.[1], uses = () => /TOTAL PSS:\s+(\d+)/.exec(phone.maybe(`dumpsys meminfo ${phone.PACKAGE}`))?.[1];
  const files = () => phone.maybe(`find ${FOLDER} -type f`).split('\n').filter(Boolean);
  const lacks = () => { const why = words().find(w => /MB of free memory|too little memory/.test(w)); if (why) { note('lacks', `${why}; ${free()} kB available`); throw new Lacking(`the emulator has too little memory for it: "${why}", ${free()} kB available`); } };
  /** Records a class in Hindi with it. */
  const record = async (/** @type {string} */ name) => {
    const before = phone.classes(); await start(); await phone.write(/^class$/i, name); await phone.write(/^names of the children/i, 'Zorvan');
    await tap(/^Hindi$/); await reach(/^IndicConformer Hindi/); lacks(); await tap(/^IndicConformer Hindi/); await tap('start-recording');
    return phone.until('a class is recorded', LONG, () => (allow() || !find(phone.screen(), 'stop-class') ? null : phone.classes().find(c => !before.includes(c) && phone.pieces(c).length)));
  };
  const heard = (/** @type {string} */ id) => phone.kept(`classes/${id}/words-indic.jsonl`).split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
  const text = (/** @type {string} */ id) => heard(id).map(saidIn).join(' ');
  const transcript = async (/** @type {string} */ photo) => { await tap(/^Transcript$/); await reach(HINDI); must(await reach(/IndicConformer Hindi.*sherpa-onnx/), 'the transcript names IndicConformer as the engine that ran'); phone.photo(photo); };

  console.log('missing'); phone.fresh(); note('free before, kB', free()); await start(); await reach(/^IndicConformer Hindi/); lacks();
  must(await reach(/Hindi only\. It first needs a file of 138 MB/), 'what it needs is said while the files are not there'); must(!files().length, 'nothing is fetched before the tap'); phone.photo('indic-missing');

  console.log('download'); const get = await reach(/^Get it and use it \(138 MB\)\. IndicConformer Hindi$/); tell.tapping?.(); touch(get); await phone.wait(5);
  await phone.until('both files are there', 1500, async () => { if (files().length === 2 && !files().some(f => f.endsWith('.part')) && !words().some(w => /^Downloading/.test(w))) return true; if (words().some(w => /download did not finish/.test(w))) throw new Error('the download did not finish'); await phone.wait(8); return null; }); // seldom, because the proxy stands still while this program looks
  tell.got?.(); const sums = files().map(f => phone.shell(`sha256sum ${f}`).split(' ')[0]).sort(); must(sums.join() === [...SHA].sort().join(), 'both files are whole and right');
  await reach(/^IndicConformer Hindi/); lacks(); must(!words().some(w => OFFER.test(w)), 'then it can be chosen and is not offered again'); phone.photo('indic-ready');

  console.log('class'); phone.giveSound(hindi()); const id = await record('Zorvans');
  await phone.until('75 s are recorded', 300, () => (phone.pieces(id).at(-1)?.to ?? 0) >= 75); note('free while it hears, kB', free()); note('the app while it hears, kB', uses()); phone.photo('indic-listening');
  await tap('stop-class'); await phone.until('the recorder has ended', LONG, () => !/isForeground=true/.test(phone.maybe(`dumpsys activity services ${phone.PACKAGE}`)));
  const end = phone.pieces(id).at(-1)?.to ?? 0; await phone.until('all is heard', 300, () => (heard(id).at(-1)?.to ?? 0) > end - 15); await phone.wait(5);
  const all = heard(id), said = text(id); note('words', said.slice(0, 600)); note('piece by piece', JSON.stringify(phone.pieces(id).length)); note('the engine', phone.kept(`classes/${id}/hear-indic.json`).slice(0, 600));
  must(JSON.parse(phone.kept(`classes/${id}/class.json`)).engine === 'indic', 'the class was started with it'); must(all.length > 3 && all.every(u => HINDI.test(saidIn(u)) && !/[a-z]/i.test(saidIn(u))), 'every utterance is in Hindi letters');
  const known = anchorsIn(said); must(known.length >= 3, `words of the sound are in it: ${known.join(', ')}`);
  must(!phone.maybe(`ls ${HOME}/files/classes/${id}`).includes('words-stand-in'), 'no other engine wrote words'); faults.push(...judgePieces(phone.pieces(id), { seconds: 75 })); must(!phone.maybe(`ls ${NOW}`), 'no marker of a crash is left');
  if (!words().some(w => /^Transcript$/.test(w))) { phone.shell(`am force-stop ${phone.PACKAGE}`); phone.open(); await phone.see('listener-shell', LONG); await tap(/^Open Zorvans/); }
  await transcript('indic-transcript');

  // 9: the phone ends the app for want of memory; the phone writes down the same for a plain kill from outside. 11: a crash of C++. Both while the engine works, in the middle of a class.
  for (const [signal, name, why] of /** @type {[number, string, RegExp][]} */ ([[9, 'Mirelka', /ended the app for want of memory while IndicConformer worked, so it rests/], [11, 'Tavisha', /IndicConformer broke the app off, so it rests/]])) {
    console.log(`signal ${signal}`); try { const cut = await record(name); await phone.until('words are written', 240, () => (phone.pieces(cut).at(-1)?.to ?? 0) >= 40 && heard(cut).length > 1);
    const pid = phone.pid(); phone.shell(`n=0; while [ ! -f ${NOW} ] && [ $n -lt 2000000 ]; do n=$((n+1)); done; kill -${signal} ${pid}`); const at = Date.now(), stood = phone.maybe(`cat ${NOW}`); note(`the marker after signal ${signal}`, stood);
    must(stood.includes(cut), `the app died while the engine worked on this class (${signal})`); await phone.wait(10); must(phone.pid() !== pid, 'that process is gone');
    const kept = phone.pieces(cut), before = text(cut); faults.push(...judgePieces(kept, { seconds: 45 }), ...judgeKilled({ at, classFile: phone.kept(`classes/${cut}/class.json`), pieces: kept })); note(`recorded until, signal ${signal}`, kept.at(-1)?.to);
    // as a coach does, and as in the journey "killed": the recorder's service came back and closed the class, and a stop by force would throw away what it has to say
    phone.open(); await phone.see('listener-shell', LONG); await reach(new RegExp(`^Open ${name}`)); phone.photo(`indic-cut-${signal}`);
    must(words().some(w => /The phone closed the app, so the recording was cut off/.test(w)), 'plain words say that the class was cut off'); must(phone.pieces(cut).length >= kept.length && text(cut) === before && HINDI.test(before), 'the sound and the words until then are there');
    await tap(new RegExp(`^Open ${name}`)); await transcript(`indic-cut-${signal}-transcript`);
    await start(); must(await reach(why), 'the engine rests, with its reason'); phone.photo(`indic-rests-${signal}`); must(!words().some(w => OFFER.test(w)), 'and offers no download');
    } catch (e) { if (e instanceof Lacking) throw e; must(false, `signal ${signal}: ${e instanceof Error ? e.message : e}`); phone.photo(`indic-${signal}-failed`); } // the other death is looked at all the same
    phone.shell(`am force-stop ${phone.PACKAGE}; rm -f ${BROKE}`); // for the next one: as after a new version of the app
  }
  phone.open(); await phone.see('listener-shell', LONG); return faults;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const found = await walkIndic(); console.log(found.length ? `FAIL: ${found.join('; ')}` : 'PASS'); process.exit(found.length ? 1 : 0); }
