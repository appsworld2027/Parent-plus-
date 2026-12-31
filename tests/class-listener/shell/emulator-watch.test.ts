// Class listener, track 1: the watch over the app's traffic on the emulator, tried out against a phone made of text. The code under test is the real one; only adb is played.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const APP = 'com.parentplus.coach.listener', UID = '10213';
/** The played phone: its tables, their counters, and what the app sends by itself. */
const phone = vi.hoisted(() => ({
  chains: {} as Record<string, { rules: { text: string; packets: number }[]; jump: string }>, said: [] as string[], open: true, onOpen: () => {}, onTry: () => {}, network: true, proxy: { port: 8900, seen: [] as { at: number; host: string; up: number; down: number }[] },
  table: (t: string) => (phone.chains[t] ??= { rules: [], jump: '' }),
  /** A packet of the app past the proxy, or of the try-out: it counts in the first rule that meets it. */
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
      } else if (c.startsWith('pm list')) out = 'package:com.parentplus.coach.listener uid:10213';
      else if (c.startsWith('am start')) { phone.open = true; phone.onOpen(); }
      else if (c.startsWith('pidof')) out = phone.open ? '4711' : '';
      else if (c.startsWith('dumpsys window')) out = `mCurrentFocus=Window{1 u0 ${phone.open ? 'com.parentplus.coach.listener/.MainActivity' : 'launcher'}}`;
      else if (c.startsWith('dumpsys connectivity')) out = `Active default network: ${phone.network ? '101' : 'none'}`;
      else if (c.startsWith('cmd connectivity airplane-mode')) phone.network = c.endsWith('disable');
      else if (c.startsWith('uiautomator')) out = 'ok';
    }
    return out;
  },
}));
vi.mock('node:child_process', () => ({
  spawn: () => ({ kill() {}, unref() {} }),
  execFileSync: (_: string, args: string[]) => args[0] === 'shell' ? phone.shell(args[1]!) : args.includes('/data/local/tmp/ui.xml') ? '<node resource-id="listener-shell" text="" bounds="[0,0][1,1]"/>' : '',
  execFile: (_: string, args: string[], __: object, done: (e: null, out: string) => void) => {
    const port = Number(/10\.0\.2\.2 (\d+)/.exec(args[1]!)?.[1]);
    if (port === 8899) phone.proxy.seen.push({ at: Date.now(), host: 'control.invalid', up: 0, down: 0 }); else { phone.send('iptables', port); phone.onTry(); }
    done(null, 'ended with 0');
  },
}));
vi.mock('node:fs', async real => ({ ...await real<typeof import('node:fs')>(), writeFileSync: () => {}, mkdirSync: () => {} }));
const { past, watchTraffic } = await import('../../../scripts/listener/emulator/device.mjs');
const { ALLOWED, JOURNEYS, perform } = await import('../../../scripts/listener/emulator/journeys.mjs');

const HOME = ALLOWED.hosts[0]!;
/** Lets the time pass until it is done. */
const through = async <T>(work: Promise<T>) => { let over = false; const end = work.then(v => ({ v }), (e: unknown) => ({ e })).finally(() => { over = true; }); while (!over) await vi.advanceTimersByTimeAsync(500); const got = await end; if ('e' in got) throw got.e; return got.v; };
const ask = (host: string, up: number, after = 0) => { const go = () => { phone.proxy.seen.push({ at: Date.now(), host, up, down: 0 }); }; if (after) setTimeout(go, after * 1000); else go(); };
const world = () => ({ proxy: phone.proxy, since: Date.now() });
beforeEach(() => { vi.useFakeTimers(); Object.assign(phone, { chains: {}, said: [], open: true, network: true, onOpen: () => {}, onTry: () => {} }); phone.proxy.seen.length = 0; });
afterEach(() => { vi.useRealTimers(); delete JOURNEYS['planted']; });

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
  const told = async (journey: () => Promise<string[]>) => { await through(watchTraffic(phone.proxy, 8899)); JOURNEYS['planted'] = journey; const from = Date.now(), faults = await through(perform('planted', world())); expect(Date.now() - from).toBeGreaterThanOrEqual(30_000); return faults; };
  expect(await told(async () => [])).toEqual([]);
  expect(await told(async () => ['its own'])).toEqual(['its own']);
  expect(await told(async () => { ask('late.example', 10, 25); return []; })).toEqual([expect.stringContaining('late.example')]);
  expect(await told(async () => { setTimeout(() => phone.send('ip6tables', 443), 25_000); return []; })).toEqual([expect.stringContaining('1 packets')]);
  expect(await told(async () => { phone.open = false; return []; })).toEqual([expect.stringContaining('not open')]);
  expect(await told(async () => { phone.table('iptables').jump = ''; return []; })).toEqual([expect.stringContaining('not measured')]);
  const run = readFileSync('scripts/listener/emulator/run.mjs', 'utf8'); expect(run).toContain('await perform(name, '); expect(run).not.toMatch(/JOURNEYS\[name\]/);
});
it('SHELL-45 the limit holds for the whole journey: less than half a piece of sound to our own server, in one connection or in twenty', async () => {
  const told = async (...ups: number[]) => { phone.proxy.seen.length = 0; await through(watchTraffic(phone.proxy, 8899)); JOURNEYS['planted'] = async () => { for (const up of ups) ask(HOME, up); return []; }; return through(perform('planted', world())); };
  expect(await told(7_900)).toEqual([]); expect(await told(...Array(20).fill(300))).toEqual([]);
  expect(await told(10_000)).toEqual([expect.stringContaining(`10000 bytes to ${HOME}`)]);
  expect(await told(...Array(20).fill(1_000))).toEqual([expect.stringContaining(`20000 bytes to ${HOME}`)]);
});
it('SHELL-46 "start" on an app that sends to a strange host, or straight past the proxy, is no pass', async () => {
  const start = async (plant: () => void) => { phone.proxy.seen.length = 0; phone.onOpen = () => {}; await through(watchTraffic(phone.proxy, 8899)); phone.onOpen = plant; return through(perform('start', world())); };
  expect(await start(() => {})).toEqual([]);
  expect(await start(() => ask('b.example', 5))).toEqual([expect.stringContaining('b.example')]);
  expect(await start(() => phone.send('iptables', 443))).toEqual([expect.stringContaining('1 packets')]);
});
