// Class listener, track 1: the watch over the app's traffic on the emulator, tried out against a phone made of text. The code under test is the real one; only adb is played.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LAB } from '../../../supabase/functions/_shared/voice-lab/contract.ts';

const APP = 'com.parentplus.coach.listener', UID = '10213';
/** The played phone: its tables, their counters, and what the app sends by itself. */
const phone = vi.hoisted(() => ({
  /** The played app: which screen, what is written, when the recording began and ended, and the sound file it was given. */
  pkg: 'com.parentplus.coach.listener',
  app: { at: 'plain', fields: {} as Record<string, string>, into: '', from: 0, to: 0, file: '', used: '' },
  things: [] as { id: string; desc: string; go: () => void }[],
  draw(): string {
    const a = phone.app, shell = { id: 'listener-shell', desc: '', go: () => {} };
    phone.things = a.at === 'plain' ? [shell] : a.at === 'list' ? [shell, { id: 'start-class', desc: '', go: () => { a.at = 'form'; } }]
      : a.at === 'form' ? [shell, ...['Class', 'Names of the children'].map(desc => ({ id: '', desc, go: () => { a.into = desc; } })), { id: 'start-recording', desc: '', go: () => { Object.assign(a, { at: 'live', from: Date.now(), used: a.file }); } }]
      : a.at === 'live' ? [shell, { id: 'stop-class', desc: '', go: () => { Object.assign(a, { at: 'after', to: Date.now() }); } }] : [shell];
    return phone.things.map((t, i) => `<node resource-id="${t.id}" class="${t.desc ? 'android.widget.EditText' : 'x'}" text="${a.fields[t.desc] ?? ''}" content-desc="${t.desc}" bounds="[0,${i * 100}][100,${i * 100 + 100}]"/>`).join('');
  },
  /** Numbers of the notices the app has posted. The channel "Recording stopped" stands in `dumpsys notification` as soon as a recording starts. */
  notices: [] as number[],
  /** `adb root`: how often it still refuses (right after the start the phone closes the door), and who the shell is. */
  root: { refuses: 0, uid: '0', asked: 0 },
  /** What Android's own `uiautomator dump` left in its file: while a class is recorded the clock moves, it never gets its still second, gives up with exit code 0 and leaves the old file. */
  left: '',
  /** Is the screen on? What Android says of it, and every time it was asked while a class ran, in seconds of the class. */
  awake: true, service: true, looked: [] as { at: number; awake: boolean }[],
  length: () => phone.app.from ? Math.floor(((phone.app.to || Date.now()) - phone.app.from) / 5000) * 5 : 0,
  chains: {} as Record<string, { rules: { text: string; packets: number }[]; jump: string }>, said: [] as string[], open: true, onOpen: () => {}, onTry: () => {}, network: true, proxy: { port: 8900, proven: false, up: true, alive: () => phone.proxy.up, seen: [] as { at: number; host: string; up: number; down: number }[] },
  table: (t: string) => (phone.chains[t] ??= { rules: [], jump: '' }),
  /** A packet of the app past the proxy, or of the try-out: it counts in the first rule that meets it. */
  reader: () => `<screen>${phone.draw()}</screen>`,
  send(t: string, port: number) { const r = phone.table(t).rules.find(x => /--uid-owner/.test(x.text) && (!/--dport/.test(x.text) || x.text.includes(`--dport ${port} `))); if (r && phone.table(t).jump) r.packets++; },
  shell(line: string): string {
    phone.said.push(line); let out = '';
    for (const c of line.split(' && ')) {
      const m = /^(ip6?tables(?: -t nat)?) -(\w) (\w+) ?(.*)$/.exec(c), any = c.startsWith('ip6') ? '::/0' : '0.0.0.0/0';
      if (m) {
        const [, program = '', verb, chain, rest = ''] = m, t = phone.table(program);
        if (verb === 'F') t.rules = []; else if (verb === 'Z') t.rules.forEach(r => { r.packets = 0; });
        else if (verb === 'A') t.rules.push({ text: rest, packets: 0 });
        else if (verb === 'I' && chain === 'OUTPUT') t.jump = '           7      420 listener   all  --  *      *       ANY            ANY           '.replaceAll('ANY', any);
        else if (verb === 'I') t.rules.unshift({ text: rest.replace(/^1 /, ''), packets: 0 });
        else if (verb === 'D') { if (chain === 'OUTPUT') t.jump = ''; else t.rules = t.rules.filter(r => r.text !== rest); }
        else if (verb === 'L') out += ['Chain X', '    pkts      bytes target     prot opt in     out     source               destination', ...(chain === 'OUTPUT' ? [t.jump, `      99     9900 fw_OUTPUT  all  --  *      *       ${any}            ${any}`] : t.rules.map(r => `    ${r.packets}   60 RETURN     ${r.text.includes('tcp') ? 'tcp' : 'all'}  --  *      ${r.text.includes('-o lo') ? 'lo' : '*'}       ${any}            ${/-d (\S+)/.exec(r.text)?.[1] ?? any}            ${(p => p ? `tcp dpt:${p} ` : '')(/--dport (\d+)/.exec(r.text)?.[1])}${(u => u ? `owner UID match ${u}` : '')(/--uid-owner (\d+)/.exec(r.text)?.[1])}`))].join('\n');
      } else if (c === 'id -u') out = phone.root.asked > phone.root.refuses ? phone.root.uid : '2000';
      else if (c.startsWith('pm list')) out = 'package:com.parentplus.coach.listener uid:10213';
      else if (c.startsWith('am start')) { phone.open = true; phone.onOpen(); }
      else if (c.startsWith('pidof')) out = phone.open ? '4711' : '';
      else if (c === 'input keyevent KEYCODE_SLEEP') phone.awake = false;
      else if (c === 'input keyevent KEYCODE_WAKEUP') phone.awake = true;
      else if (c === 'dumpsys power') { out = `  mWakefulness=${phone.awake ? 'Awake' : 'Asleep'}\n  mWakefulnessChanging=false`; phone.looked.push({ at: (Date.now() - phone.app.from) / 1000, awake: phone.awake }); }
      else if (c.startsWith('dumpsys activity services')) out = `isForeground=${phone.service}`;
      else if (c.startsWith('dumpsys window')) out = `mCurrentFocus=Window{1 u0 ${phone.open ? 'com.parentplus.coach.listener/.MainActivity' : 'launcher'}}`;
      else if (c.startsWith('dumpsys connectivity')) out = `Active default network: ${phone.network ? '101' : 'none'}`;
      else if (c.startsWith('cmd connectivity airplane-mode')) phone.network = c.endsWith('disable');
      else if (c.startsWith('uiautomator')) { if (phone.app.at === 'live') out = 'ERROR: could not get idle state.'; else phone.left = phone.draw(); }
      else if (c.startsWith('dumpsys notification')) out = `pkg=${phone.pkg} NotificationChannel{mId='listener-stopped', mName=Recording stopped}`;
      else if (c === 'cmd notification list') out = ['0|com.other|7302|null|10001', ...phone.notices.map(n => `0|${phone.pkg}|${n}|null|10213`)].join('\n');
      else if (c.startsWith('kill -9')) Object.assign(phone.app, { at: 'list', to: Date.now() });
      else if (c.endsWith('class.json')) out = JSON.stringify({ startedAt: new Date(phone.app.from).toISOString(), ai: 'rules' });
      else if (c.startsWith('pm clear')) Object.assign(phone.app, { fields: {}, from: 0, to: 0, file: '', used: '' });
      else if (c.startsWith('input tap')) phone.things[Math.floor(Number(c.split(' ')[3]) / 100)]?.go();
      else if (c.startsWith('input text')) phone.app.fields[phone.app.into] = (phone.app.fields[phone.app.into] ?? '') + /'(.*)'/.exec(c)![1]!.replaceAll('%s', ' '); // as Android: behind what stands there
      else if (/^input keyevent KEYCODE_MOVE_END; input keyevent (KEYCODE_DEL ?)+$/.test(c)) phone.app.fields[phone.app.into] = (phone.app.fields[phone.app.into] ?? '').slice(0, -c.match(/KEYCODE_DEL/g)!.length);
      else if (/^ls .*\/classes$/.test(c)) out = phone.app.from ? 'c1' : '';
      else if (c.endsWith('pieces.jsonl')) out = Array.from({ length: phone.length() / 5 }, (_, i) => JSON.stringify({ file: `${i}.aac`, from: i * 5, to: i * 5 + 5, silenced: false, missing: 0 })).join('\n');
    }
    return out;
  },
}));
vi.mock('node:child_process', () => ({
  spawn: () => ({ kill() {}, unref() {} }),
  execFileSync: (program: string, args: string[]) => {
    if (args[0] === 'shell') return phone.shell(args[1]!);
    if (args[0] === 'root' && ++phone.root.asked <= phone.root.refuses) throw new Error('adb: unable to connect for root: closed');
    if (args.includes('/data/local/tmp/ui.xml')) return phone.left;
    if (args[0] === 'exec-out' && args[1]!.includes('app_process')) return phone.reader();
    if (args[0] === 'push') { phone.said.push(args.join(' ')); if (args[2] === '/sdcard/Android/data/com.parentplus.coach.listener/files/test-sound.wav') phone.app.file = args[1]!; }
    // The recording read back: the tones of the sound file, if the app had one when it began.
    if (program === 'ffmpeg' && args.includes('pipe:0')) { const a = new Int16Array(phone.length() * 16_000); if (phone.app.used) for (let i = 0; i < a.length; i++) { const t = i / 16_000 % 20; if (t >= 1 && t < 1.5) a[i] = 9000 * Math.sin(t * 2 * Math.PI * 1000); } return Buffer.from(a.buffer); }
    return '';
  },
  execFile: (_: string, args: string[], __: object, done: (e: null, out: string) => void) => {
    const port = Number(/10\.0\.2\.2 (\d+)/.exec(args[1]!)?.[1]);
    if (port === 8899) phone.proxy.seen.push({ at: Date.now(), host: 'control.invalid', up: 0, down: 0 }); else { phone.send('iptables', port); phone.onTry(); }
    done(null, 'ended with 0');
  },
}));
vi.mock('node:fs', async real => ({ ...await real<typeof import('node:fs')>(), writeFileSync: () => {}, mkdirSync: () => {} }));
const { asRoot, past, screen, watchTraffic, write } = await import('../../../scripts/listener/emulator/device.mjs');
const { JOURNEYS, LATE, perform } = await import('../../../scripts/listener/emulator/journeys.mjs');

const HOME = 'own.supabase.example';
/** Lets the time pass until it is done. */
const through = async <T>(work: Promise<T>) => { let over = false; const end = work.then(v => ({ v }), (e: unknown) => ({ e })).finally(() => { over = true; }); while (!over) await vi.advanceTimersByTimeAsync(500); const got = await end; if ('e' in got) throw got.e; return got.v; };
const ask = (host: string, up: number, after = 0) => { const go = () => { phone.proxy.seen.push({ at: Date.now(), host, up, down: 0 }); }; if (after) setTimeout(go, after * 1000); else go(); };
const world = () => ({ proxy: phone.proxy, since: Date.now() });
beforeEach(() => { vi.useFakeTimers(); Object.assign(phone, { awake: true, service: true, looked: [], chains: {}, said: [], open: true, network: true, onOpen: () => {}, onTry: () => {}, app: { at: 'plain', fields: {}, into: '', from: 0, to: 0, file: '', used: '' } }); phone.proxy.seen.length = 0; Object.assign(phone.proxy, { up: true, proven: false }); phone.notices = []; });
afterEach(() => { vi.useRealTimers(); delete JOURNEYS['planted']; });

it('SHELL-63 root is asked for until the phone gives it: a door still closed after the start is no end, a phone that never gives it is a clear one', async () => {
  const ask = async (refuses: number, uid = '0') => { phone.root = { refuses, uid, asked: 0 }; const due = Date.now() + 150_000; try { await through(asRoot()); return { asked: phone.root.asked, said: '' }; } catch (e) { expect(Date.now()).toBeLessThan(due); return { asked: phone.root.asked, said: String(e) }; } };
  expect(await ask(0)).toEqual({ asked: 1, said: '' });
  expect(await ask(3)).toEqual({ asked: 4, said: '' });
  expect((await ask(1e9)).said).toMatch(/root.*unable to connect for root: closed/s);
  expect((await ask(0, '2000')).said).toMatch(/root.*2000/s); // "adb root" ended well, but it is not root
});
it('SHELL-72 writes in place of what stands in the field: from the second class on the form is filled in from the last one', async () => {
  Object.assign(phone.app, { at: 'form', fields: { Class: 'Zorvans' } });
  await through(write(/^class$/i, 'Mirelka')); expect(phone.app.fields['Class']).toBe('Mirelka');
  await through(write(/^names of the children/i, 'Zorvan')); expect(phone.app.fields['Names of the children']).toBe('Zorvan');
});
it('SHELL-41 the try-out has a rule and a counter of its own: the counter of the app stays 0 and is never set back', async () => {
  await through(watchTraffic(phone.proxy, 8899));
  expect(past()).toBe(0); expect(phone.said.filter(l => / -Z/.test(l))).toEqual([]); expect(phone.proxy.seen).toEqual([]);
  // after the try-out that port is counted like every other
  phone.send('iptables', 9); expect(past()).toBe(1); phone.send('ip6tables', 443); expect(past()).toBe(2);
});
it('SHELL-42 real traffic of the app during the try-out is not wiped: as it opens, and while the try-out runs, IPv4 and IPv6', async () => {
  for (const t of ['iptables', 'ip6tables']) for (const when of ['onOpen', 'onTry'] as const) {
    Object.assign(phone, { chains: {}, onOpen: () => {}, onTry: () => {}, [when]: () => phone.send(t, 443) });
    await expect(through(watchTraffic(phone.proxy, 8899)), `${t} ${when}`).rejects.toThrow('1 packets of the app went past the proxy');
  }
});
it('SHELL-43 a dead watch is no 0: without the way into the chain or without the counting rule nothing was measured, IPv4 and IPv6', async () => {
  for (const t of ['iptables', 'ip6tables']) {
    await through(watchTraffic(phone.proxy, 8899)); expect(past()).toBe(0);
    phone.table(t).jump = ''; expect(past(), `${t}, no jump`).toBeNaN();
    await through(watchTraffic(phone.proxy, 8899)); phone.table(t).rules = []; expect(past(), `${t}, no rule`).toBeNaN();
  }
});
it('SHELL-44 after EVERY journey the app is watched for 30 s more: a late request, a late packet and an app that closed are faults', async () => {
  const told = async (journey: () => Promise<string[]>) => { await through(watchTraffic(phone.proxy, 8899)); JOURNEYS['planted'] = journey; const due = Date.now() + 30_000, faults = await through(perform('planted', world())); expect(Date.now()).toBeGreaterThanOrEqual(due); return faults; };
  expect(await told(async () => [])).toEqual([]);
  expect(await told(async () => ['its own'])).toEqual(['its own']);
  expect(await told(async () => { ask('late.example', 10, 25); return []; })).toEqual([expect.stringContaining('late.example')]);
  expect(await told(async () => { setTimeout(() => phone.send('ip6tables', 443), 25_000); return []; })).toEqual([expect.stringContaining('1 packets')]);
  expect(await told(async () => { phone.open = false; return []; })).toEqual([expect.stringContaining('not open')]);
  expect(await told(async () => { phone.table('iptables').jump = ''; return []; })).toEqual([expect.stringContaining('not measured')]);
  const run = readFileSync('scripts/listener/emulator/run.mjs', 'utf8'); expect(run).toContain('await perform(name, '); expect(run).not.toMatch(/JOURNEYS\[name\]/);
});
it('SHELL-45 no journey signs in or taps: 1 byte, 7,500 bytes of sound or many small requests to our own server are faults, and so is a proxy that was not seen to work or has ended', async () => {
  const told = async (...ups: number[]) => { phone.proxy.seen.length = 0; await through(watchTraffic(phone.proxy, 8899)); JOURNEYS['planted'] = async () => { for (const up of ups) ask(HOME, up); return []; }; return through(perform('planted', world())); };
  expect(await told()).toEqual([]);
  for (const ups of [[1], [7_500], Array(20).fill(300) as number[]]) expect(await told(...ups)).toEqual([expect.stringContaining(`${ups.reduce((a, n) => a + n, 0)} bytes to ${HOME}`)]);
  phone.proxy.up = false; expect(await told()).toEqual([expect.stringContaining('proxy did not run')]); phone.proxy.up = true;
  expect(await told()).toEqual([]); phone.proxy.proven = false; expect(await through(perform('planted', world()))).toEqual([expect.stringContaining('proxy did not run')]);
});
it('SHELL-46 "start" on an app that sends to a strange host, or straight past the proxy, is no pass', async () => {
  const start = async (plant: () => void) => { phone.proxy.seen.length = 0; phone.onOpen = () => {}; await through(watchTraffic(phone.proxy, 8899)); phone.onOpen = plant; return through(perform('start', world())); };
  expect(await start(() => {})).toEqual([]);
  expect(await start(() => ask('b.example', 5))).toEqual([expect.stringContaining('b.example')]);
  expect(await start(() => phone.send('iptables', 443))).toEqual([expect.stringContaining('1 packets')]);
});
it('SHELL-56 "offline" watches as long as a request that began without a network can still live: 20,000 bytes at 33 s and at the very end are seen', async () => {
  // The app sends nothing a second time by itself, so its longest clocks say how late something can come: the sign-in is renewed, then the piece goes.
  const signIn = Math.max(...[...readFileSync('admin/voice-lab/session.ts', 'utf8').matchAll(/AbortSignal\.timeout\(([\d_]+)\)/g)].map(m => Number(m[1]!.replaceAll('_', '')))); expect(signIn).toBeGreaterThan(0);
  expect(LATE * 1000).toBeGreaterThanOrEqual(signIn + Math.max(...Object.values(LAB.pageMs)));
  const offline = async (late?: number) => {
    phone.proxy.seen.length = 0; Object.assign(phone, { open: true, network: true, onOpen: () => {} }); phone.shell('pm clear x'); await through(watchTraffic(phone.proxy, 8899)); phone.app.at = 'list';
    let due = 0; const back = setInterval(() => { if (phone.network || due) { if (phone.network && due < 0) { due = Date.now(); if (late) ask(HOME, 20_000, late); clearInterval(back); } } else due = -1; }, 100);
    try { return await through(perform('offline', world())); } finally { clearInterval(back); }
  };
  expect(await offline()).toEqual([]);
  for (const s of [5, 33, 84]) expect(await offline(s), `${s} s after the network came back`).toEqual([expect.stringContaining('20000 bytes')]);
});
it('SHELL-57 the class comes from a sound file that is on the phone after it was wiped and before "Start", and that the app may read; without it the journey is no pass', async () => {
  const run = async () => { phone.shell('pm clear x'); await through(watchTraffic(phone.proxy, 8899)); phone.app.at = 'list'; phone.said.length = 0; return through(perform('offline', world())); };
  expect(await run()).toEqual([]);
  const at = (what: RegExp) => phone.said.findIndex(l => what.test(l)), push = at(/^push .*test-sound\.wav$/), own = at(/^chown -R 10213:/), typed = at(/^input text/);
  expect(push).toBeGreaterThanOrEqual(0); expect(own).toBeGreaterThan(push); expect(typed).toBeGreaterThan(own); expect(at(/^pm clear/)).toBe(-1);
  const shell = phone.shell; phone.shell = line => { if (line.startsWith('chown')) phone.app.file = ''; return shell(line); };
  try { expect(await run()).toEqual([expect.stringMatching(/^0 of \d tones/)]); } finally { phone.shell = shell; }
});
it('SHELL-58 the screen that is read is the one of now, also while it moves; one that cannot be read is an error, never an old screen and never an empty one', () => {
  phone.app.at = 'form'; expect(screen().map(n => n.id)).toContain('start-recording');
  phone.app.at = 'live'; expect(screen().map(n => n.id)).toEqual(['listener-shell', 'stop-class']);
  const reader = phone.reader, good = reader();
  try {
    for (const bad of ['', 'Error: no window', `<screen>${phone.draw()}`]) { phone.reader = () => bad; expect(() => screen(), bad).toThrow('the screen cannot be read'); }
    let n = 0; phone.reader = () => (++n < 3 ? 'Error: no window' : good); expect(screen()).toHaveLength(2); // between two windows there is none for a moment
  } finally { phone.reader = reader; }
});
it('SHELL-61 "killed": the channel "Recording stopped" is there from the start and says nothing; only a posted notice of the app, or its screen, does', async () => {
  const number = Number(/STOPPED = ([\d_]+)/.exec(readFileSync('listener/modules/recorder/android/src/main/java/expo/modules/listenerrecorder/Notices.kt', 'utf8'))![1]!.replace('_', '')); expect(number).toBe(7302);
  const killed = async (...notices: number[]) => { phone.shell('pm clear x'); phone.app.at = 'list'; phone.notices = notices; return through(JOURNEYS['killed']!(world())); };
  expect(await killed()).toEqual([expect.stringContaining('neither the app nor a notice')]);
  expect(await killed(7301)).toEqual([expect.stringContaining('neither the app nor a notice')]);
  expect(await killed(7302)).toEqual([]);
});
/** A journey with the screen off, on a phone on which something happens at a second of the class. The sound is left out: 3,600 s of it are not what is asked here. */
const lockedRun = async (name: string, at = 0, then = () => {}) => {
  Object.assign(phone, { awake: true, service: true, looked: [] }); phone.shell('pm clear x'); phone.app.at = 'list'; const shell = phone.shell; phone.shell = line => { if (line.startsWith('chown')) phone.app.file = ''; return shell(line); };
  const watch = setInterval(() => { if (at && phone.app.from && Date.now() - phone.app.from >= at * 1000) { then(); at = 0; } }, 1000);
  try { return (await through(JOURNEYS[name]!(world()))).filter(f => !/tones heard/.test(f)); } finally { clearInterval(watch); phone.shell = shell; }
};
it('SHELL-67 "hour" is an hour and "short" three minutes: so long is recorded, and the screen is off from the first seconds to the last', async () => {
  for (const [name, seconds] of [['short', 180], ['hour', 3600]] as const) {
    expect(await lockedRun(name), name).toEqual([]); expect(phone.length(), name).toBeGreaterThanOrEqual(seconds - 10);
    const off = phone.looked.filter(l => !l.awake).map(l => l.at); expect(Math.min(...off), name).toBeLessThan(30); expect(Math.max(...off), name).toBeGreaterThanOrEqual(seconds - 10);
  }
}, 60_000);
it('SHELL-68 a phone that woke up, or a service that went, is a fault: seen after 20 s and again right before the phone is unlocked', async () => {
  const wake = () => { phone.awake = true; }, gone = () => { phone.service = false; };
  expect(await lockedRun('short', 15, wake)).toEqual([expect.stringMatching(/not locked.*20 s/), expect.stringMatching(/not locked.*before/)]);
  expect(await lockedRun('short', 100, wake)).toEqual([expect.stringMatching(/not locked.*before/)]);
  expect(await lockedRun('short', 100, gone)).toEqual([expect.stringMatching(/no visible service.*before/)]);
});
it('SHELL-70 a journey that taps a download names it itself: only then, and only for what came between the tap and its end', async () => {
  const told = async (tell: boolean, late?: number) => {
    phone.proxy.seen.length = 0; await through(watchTraffic(phone.proxy, 8899));
    JOURNEYS['planted'] = async w => { const from = Date.now(); ask('huggingface.co', 2_000); phone.proxy.seen.at(-1)!.down = 30_000_000; if (tell) w.tapped = { from, to: Date.now(), sent: 2_000, bytes: 29_000_000 }; if (late) ask('huggingface.co', 2_000, late); return []; };
    return through(perform('planted', world()));
  };
  expect(await told(true)).toEqual([]); expect(await told(false)).toEqual([expect.stringContaining('nobody asked')]); expect(await told(true, 20)).toEqual([expect.stringContaining('nobody asked')]);
});
