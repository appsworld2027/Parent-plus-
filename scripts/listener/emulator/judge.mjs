// Judges what the emulator journeys bring home. Pure functions, held by tests/class-listener/shell/emulator-judge.test.ts. Each gives a list of faults; an empty list is a pass.

const plain = (/** @type {string} */ s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&');

/** What is on the screen, from `uiautomator dump`. @param {string} xml */
export const nodes = xml => [...xml.matchAll(/<node\s([^>]*?)\/?>/g)].map(([, attributes = '']) => {
  const a = (/** @type {string} */ name) => plain(new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes)?.[1] ?? '');
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = (a('bounds').match(/-?\d+/g) ?? []).map(Number);
  return { id: a('resource-id'), kind: a('class'), text: a('text'), desc: a('content-desc'), enabled: a('enabled') === 'true', x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
});
/** By test name (with or without the package before it) or by its words. @param {ReturnType<typeof nodes>} list @param {string | RegExp} what */
export const find = (list, what) => list.find(n => typeof what === 'string' ? n.id === what || n.id.endsWith(`:id/${what}`) : what.test(n.text) || what.test(n.desc));

/** Does its middle stand clear of the clock above and of the line for the gesture below (the last 2.6 % of 2400)? The last button of a page comes to rest at 92.4 %, and never higher. @param {{ y: number }} n @param {number} height of the screen */
export const touchable = (n, height) => n.y > height * 0.06 && n.y < height * 0.95;

/** The "yes" of a question Android asks, if one is on the screen. @param {ReturnType<typeof nodes>} list */
export const asked = list => ['permission_allow_foreground_only_button', 'permission_allow_button'].map(id => find(list, id)).find(Boolean);

/** A field to write in, never the word above it that reads the same. @param {ReturnType<typeof nodes>} list @param {RegExp} what */
export const field = (list, what) => find(list.filter(n => n.kind.endsWith('EditText')), what);

/** missing: seconds of it that were not heard; silenced: more than half of it. @typedef {{ file: string, from: number, to: number, silenced: boolean, missing: number }} Piece */
const EDGE = 0.1;
/** @param {Piece[]} pieces */
const missing = pieces => Math.round(pieces.reduce((sum, p) => sum + p.missing, 0) * 10) / 10;
/** Pieces follow each other without a hole up to at least `seconds`, less 10 s to start and stop. @param {Piece[]} pieces @param {{ seconds: number, silenced?: boolean }} want */
export function judgePieces(pieces, { seconds, silenced = false }) {
  const first = pieces[0], last = pieces.at(-1), faults = /** @type {string[]} */ ([]);
  if (!first || !last) return ['no piece at all'];
  pieces.forEach((p, i) => { if (!Number.isFinite(p.from) || !Number.isFinite(p.to) || p.to <= p.from || typeof p.silenced !== 'boolean') faults.push(`piece ${i + 1} does not say from when to when, or whether it was silenced`); else if (!Number.isFinite(p.missing) || p.missing < 0 || p.missing > p.to - p.from + EDGE) faults.push(`piece ${i + 1} does not say how much of it was not heard`); });
  if (faults.length) return faults; // a comparison with nothing is never true, so it would pass
  if (first.from > EDGE) faults.push(`the first piece starts at ${first.from} s`);
  pieces.forEach((p, i) => { const before = pieces[i - 1]; if (before && Math.abs(p.from - before.to) > EDGE) faults.push(`a hole or overlap: one piece ends at ${before.to} s, the next starts at ${p.from} s`); });
  if (last.to < seconds - 10) faults.push(`only ${last.to} s of ${seconds} s`);
  const quiet = pieces.filter(p => p.silenced).length, lost = missing(pieces);
  if ((quiet || lost > 0) && !silenced) faults.push(`${lost} s were not heard, ${quiet} pieces were silenced`);
  return faults;
}
/** The process was killed at `at` (milliseconds): how much of the class is lost. @param {{ at: number, classFile: string, pieces: Piece[] }} seen classFile: class.json as it stands */
export function judgeKilled({ at, classFile, pieces }) {
  let started = NaN;
  try { started = Date.parse(JSON.parse(classFile).startedAt); } catch { /* said below */ }
  if (!Number.isFinite(started)) return ['class.json is missing or does not say when the class started: what was lost cannot be judged'];
  const lost = (at - started) / 1000 - (pieces.at(-1)?.to ?? NaN);
  return Math.abs(lost) <= 12 ? [] : [`more than a few seconds were lost: ${Math.round(lost)} s between the last piece and the kill`];
}
/** No journey chooses an AI, so the class must stand there with the fixed rules: only then does "no request" speak for the way the app is set at first. @param {string} classFile class.json as it stands */
export function judgeChosen(classFile) {
  let ai; try { ai = JSON.parse(classFile).ai; } catch { return ['class.json is missing or cannot be read: which AI was chosen is not known']; }
  return ai === 'rules' ? [] : [`nobody chose an AI, but the class has ${ai || 'none told'} and not the fixed rules`];
}
/** Android silences the microphone a moment after the call is taken and gives it back a moment after it ends. */
const LAG = 5;
/** @param {Piece[]} pieces @param {{ from: number, to: number, seconds: number }} call from, to: seconds of the class, rather too wide; seconds: how long the call was, by the clock */
export function judgeCall(pieces, call) {
  if (!(call.seconds > 0)) return ['how long the call was is not known'];
  const faults = [], meets = (/** @type {Piece} */ p) => p.from < call.to && p.to > call.from, lost = missing(pieces.filter(meets)), other = missing(pieces.filter(p => !meets(p)));
  if (lost && Math.abs(lost - call.seconds) > LAG) faults.push(`${lost} s are written down as silent, but the call was ${Math.round(call.seconds)} s`);
  if (other) faults.push(`${other} s were silent outside the call`);
  if (!pieces.some(p => p.silenced && meets(p))) faults.push('the silence of the call is not written down');
  if (!pieces.some(p => !p.silenced && p.from >= call.to)) faults.push('no sound was recorded after the call');
  return faults;
}
/** The phone itself says that it is in a call: Android silences the microphones of all other apps in this mode only, so without it the journey proves nothing. @param {string} dump `dumpsys audio` */
export function judgeInCall(dump) {
  const mode = /^- Actual mode = (\S*)$/m.exec(dump.replaceAll('\r', ''))?.[1];
  return mode === 'MODE_IN_CALL' ? [] : [`the phone was not in a call: its sound mode was ${mode || 'not told'}`];
}

/** When a tone of `hz` begins, in seconds: windows of 50 ms in which that tone carries most of the energy. @param {Int16Array} pcm @param {number} rate @param {number} hz */
export function tones(pcm, rate, hz) {
  const size = Math.round(rate / 20), k = 2 * Math.cos(2 * Math.PI * hz / rate), /** @type {number[]} */ found = [];
  let on = false, off = 0;
  for (let w = 0; (w + 1) * size <= pcm.length; w++) {
    let a = 0, b = 0, energy = 0;
    for (let i = w * size; i < (w + 1) * size; i++) { const s = pcm[i] ?? 0, c = s + k * a - b; b = a; a = c; energy += s * s; }
    const share = energy > size * 2500 ? (a * a + b * b - k * a * b) / (energy * size / 2) : 0; // quieter than 50 of 32768 is no tone
    if (share > 0.6) { if (!on) found.push(w * size / rate); on = true; off = 0; } else if (on && ++off >= 4) on = false;
  }
  return found;
}
/** How many tones a recording of `seconds` must hold when they stand at `first`, `first + every`, ... One in its last two seconds may be cut off and is not asked for. @param {number} seconds @param {{ every: number, first: number }} file */
export const tonesDue = (seconds, { every, first }) => Math.max(0, Math.ceil((seconds - first - 1) / every));
/** first: where the first tone stands in the recording. Then each must also stand at its own place, and one more at the very end is allowed. @param {number[]} heard @param {{ every: number, count: number, within?: number, first?: number }} want */
export function judgeTones(heard, { every, count, within = 0.3, first }) {
  const at = first === undefined ? heard : heard.filter(t => t < first + count * every - 1);
  const faults = at.length === count ? [] : [`${at.length} of ${count} tones heard`];
  at.forEach((t, i) => { const step = t - (at[i - 1] ?? NaN), whole = Math.max(1, Math.round(step / every)) * every; if (i && Math.abs(step - whole) > within) faults.push(`${step.toFixed(2)} s between two tones, not ${whole}`); });
  const off = first === undefined ? [] : at.filter(t => Math.abs(t - first - Math.max(0, Math.round((t - first) / every)) * every) > within);
  if (off.length) faults.push(`${off.length} tones not at its place, the first at ${off[0]?.toFixed(2)} s`);
  return faults;
}

/** What `am instrument` says: only "OK" with at least one test is a pass; a crash or no test at all is none. @param {string} said */
export const judgeInstrument = said => /^OK \([1-9]\d* tests?\)$/m.test(said) && !/FAILURES|INSTRUMENTATION_FAILED|crashed/i.test(said) ? [] : [`the test on the phone did not pass: ${said.trim().slice(-600) || 'no answer'}`];

/** The app's user number from `pm list packages -U`: of exactly this package, because a wrong number would watch somebody else and pass everything. @param {string} list @param {string} name */
export function userOf(list, name) {
  const uid = list.split('\n').map(l => /^package:(\S+) uid:(\d+)$/.exec(l.trim())).find(m => m?.[1] === name)?.[2];
  if (!uid || Number(uid) < 10_000) throw new Error(`no user number of its own for ${name}`);
  return uid;
}
/** What the phone does with a packet that leaves it. The app's requests to the shared proxy are turned to its own proxy; all else it sends is counted. Told apart by user number alone: no address is let through or left out.
 * @param {string} uid @param {{ own: number, others: number }} ports @returns {{ program: string, rule: string }[]} */
export const trafficRules = (uid, { own, others }) => [
  { program: 'iptables -t nat', rule: `-p tcp -d 10.0.2.2 --dport ${others} -m owner --uid-owner ${uid} -j DNAT --to-destination 10.0.2.2:${own}` },
  { program: 'iptables', rule: '-o lo -j RETURN' },
  { program: 'iptables', rule: `-p tcp -d 10.0.2.2 --dport ${own} -j RETURN` },
  { program: 'iptables', rule: `-m owner --uid-owner ${uid} -j RETURN` },
  { program: 'ip6tables', rule: '-o lo -j RETURN' },
  { program: 'ip6tables', rule: `-m owner --uid-owner ${uid} -j RETURN` },
];

/** The try-out's own rule, put before the counting rule and taken away after it: a packet of the app's user to a port nobody listens on. So the counter of the app is never touched by it. @param {string} uid */
export const tryOutRule = uid => `-p tcp -d 10.0.2.2 --dport ${TRY_OUT} -m owner --uid-owner ${uid} -j RETURN`;
export const TRY_OUT = 9;
/** The lines of `iptables -L <chain> -v -x -n`, without the two of its head. @param {string} list */
const rulesOf = list => list.split('\n').slice(2).map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean);
/** Every packet: all protocols, all cards, all addresses. IPv6 may leave out the "--". */
const ANY = '(?:all|0) (?:-- )?\\* \\* (?:0\\.0\\.0\\.0|::)/0 (?:0\\.0\\.0\\.0|::)/0';
/** Packets of the app that went past the proxy, from the lists of OUTPUT and of our chain. NaN when the watch is dead: the way into the chain is not the first rule of OUTPUT, or there is not exactly one rule that counts all the app sends. @param {string} output @param {string} chain */
export function packetsPast(output, chain) {
  if (!new RegExp(`^\\d+ \\d+ listener ${ANY}$`).test(rulesOf(output)[0] ?? '')) return NaN;
  const counts = rulesOf(chain).flatMap(l => new RegExp(`^(\\d+) \\d+ RETURN ${ANY} owner UID match \\S+$`).exec(l)?.[1] ?? []);
  return counts.length === 1 ? Number(counts[0]) : NaN;
}
/** Packets the try-out's own rule met. @param {string} chain */
export const packetsTried = chain => Number(rulesOf(chain).find(l => / owner UID match /.test(l) && new RegExp(` tcp dpt:${TRY_OUT}\\b`).test(l))?.split(' ')[0] ?? 0);

/** What a journey says of the one download it tapped: when it tapped, when the file was there, what the app had sent until then, and how big the file is. @typedef {{ from: number, to: number, sent: number, bytes: number }} Tapped */
/** Where the model of the coach's voice comes from: its address, and the store of the same house it is sent on to, whose name changes with the region. */
export const fromHub = (/** @type {string} */ host) => host === 'huggingface.co' || host.endsWith('.hf.co');
/** Bytes sent in one connection that only asks for a file: the handshake (about 2 kB) and a signed address (about 1.3 kB). Not enough for a second of sound (4 kB). */
const ASKS = 6000;
/** Faults of the tapped download itself, and the requests that are not part of it. @template {{ host: string, up: number, plain?: boolean, at?: number, down?: number }} R @param {R[]} requests @param {Tapped} tapped */
function judgeTapped(requests, tapped) {
  if (!Number.isFinite(tapped.to)) return { faults: ['the download that was tapped did not end'], rest: requests };
  const its = requests.filter(r => !r.plain && fromHub(r.host) && r.at !== undefined && r.at >= tapped.from && r.at <= tapped.to && r.up >= 0 && r.up <= ASKS), faults = [];
  if (its.reduce((sum, r) => sum + (r.down ?? 0), 0) < tapped.bytes) faults.push('the download that was tapped was not seen whole: the traffic was not watched');
  const later = its.reduce((sum, r) => sum + r.up, 0) - tapped.sent; if (its.length && later > 200) faults.push(`${later} bytes more were sent where the download came from, after it was there`); // the end of a connection takes some bytes
  return { faults, rest: requests.filter(r => !its.includes(r)) };
}

/** No journey signs in, asks for a summary or taps Compare, so not one request may leave, of any size, to our own server neither (P546, 31 Dec 2026). The one request a journey needs, the download it taps ("voice"), it names itself (`tapped`).
 * past: packets of the app, by its user number, that did not go through the proxy. proxy: it was seen to work before the journey and still runs; else an empty list says nothing. up: bytes sent in one connection.
 * @param {{ past: number, proxy: boolean, requests: { host: string, up: number, plain?: boolean, at?: number, down?: number }[], tapped?: Tapped }} seen */
export function judgeTraffic({ past, proxy, requests, tapped }) {
  if (proxy !== true) return ['the proxy did not run: the traffic of the app was not measured'];
  if (!Number.isFinite(past)) return ['the traffic of the app was not measured'];
  const own = tapped ? judgeTapped(requests, tapped) : { faults: [], rest: requests }, faults = [...(past ? [`${past} packets went past the proxy`] : []), ...own.faults];
  const sums = /** @type {Map<string, { up: number, connections: number }>} */ (new Map());
  for (const r of own.rest) {
    if (r.plain) faults.push(`a request without encryption to ${r.host}, ${r.up} bytes`);
    else if (!Number.isFinite(r.up) || r.up < 0) faults.push(`a request to ${r.host} of unknown size`);
    else { const s = sums.get(r.host) ?? { up: 0, connections: 0 }; sums.set(r.host, { up: s.up + r.up, connections: s.connections + 1 }); }
  }
  for (const [host, s] of sums) faults.push(`${s.up} bytes to ${host} in ${s.connections} connections that nobody asked for`);
  return faults;
}

/** Of the files that changed since an APK was built: those that may make it another app. Everything counts but what surely is not in it. @param {string[]} files */
export const appChanged = files => files.filter(f => !/^(?:scripts\/listener\/emulator|tests|docs|\.github)\//.test(f));

/** The exit code: 0 only when every asked journey ran and passed. @param {string[]} asked @param {{ name: string, status: string }[]} results */
export const verdict = (asked, results) => asked.length && asked.every(name => results.some(r => r.name === name && r.status === 'PASS')) && results.every(r => r.status === 'PASS') ? 0 : 1;
