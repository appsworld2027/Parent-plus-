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

/** A field to write in, never the word above it that reads the same. @param {ReturnType<typeof nodes>} list @param {RegExp} what */
export const field = (list, what) => find(list.filter(n => n.kind.endsWith('EditText')), what);

/** @typedef {{ file: string, from: number, to: number, silenced: boolean }} Piece */
const EDGE = 0.1;
/** Pieces follow each other without a hole up to at least `seconds`, less 10 s to start and stop. @param {Piece[]} pieces @param {{ seconds: number, silenced?: boolean }} want */
export function judgePieces(pieces, { seconds, silenced = false }) {
  const first = pieces[0], last = pieces.at(-1), faults = [];
  if (!first || !last) return ['no piece at all'];
  if (first.from > EDGE) faults.push(`the first piece starts at ${first.from} s`);
  pieces.forEach((p, i) => { const before = pieces[i - 1]; if (before && Math.abs(p.from - before.to) > EDGE) faults.push(`a hole or overlap: one piece ends at ${before.to} s, the next starts at ${p.from} s`); });
  if (last.to < seconds - 10) faults.push(`only ${last.to} s of ${seconds} s`);
  const quiet = pieces.filter(p => p.silenced).length;
  if (quiet && !silenced) faults.push(`${quiet} pieces were silenced`);
  return faults;
}
/** @param {Piece[]} pieces @param {{ from: number, to: number }} call seconds of the class */
export function judgeCall(pieces, call) {
  const faults = [];
  if (!pieces.some(p => p.silenced && p.from < call.to && p.to > call.from)) faults.push('the silence of the call is not written down');
  if (!pieces.some(p => !p.silenced && p.from >= call.to)) faults.push('no sound was recorded after the call');
  return faults;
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
/** @param {number[]} at @param {{ every: number, count: number, within?: number }} want */
export function judgeTones(at, { every, count, within = 0.3 }) {
  const faults = at.length === count ? [] : [`${at.length} of ${count} tones heard`];
  at.forEach((t, i) => { const step = t - (at[i - 1] ?? NaN), whole = Math.max(1, Math.round(step / every)) * every; if (i && Math.abs(step - whole) > within) faults.push(`${step.toFixed(2)} s between two tones, not ${whole}`); });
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

/** past: packets of the app, by its user number, that did not go through the proxy. up: bytes sent in one connection. @param {{ past: number, requests: { host: string, up: number }[] }} seen @param {{ hosts: string[], up: number }} [allowed] */
export function judgeTraffic({ past, requests }, allowed) {
  if (!Number.isFinite(past)) return ['the traffic of the app was not measured'];
  const faults = past ? [`${past} packets went past the proxy`] : [];
  for (const r of requests) {
    if (!allowed) faults.push(`a request to ${r.host} that nobody asked for`);
    else if (!allowed.hosts.includes(r.host)) faults.push(`a request to ${r.host}`);
    else if (r.up > allowed.up) faults.push(`${r.up} bytes to ${r.host}, more than words need`);
  }
  return faults;
}

/** The exit code: 0 only when every asked journey ran and passed. @param {string[]} asked @param {{ name: string, status: string }[]} results */
export const verdict = (asked, results) => asked.length && asked.every(name => results.some(r => r.name === name && r.status === 'PASS')) && results.every(r => r.status === 'PASS') ? 0 : 1;
