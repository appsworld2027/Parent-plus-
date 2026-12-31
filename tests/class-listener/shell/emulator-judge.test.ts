// Class listener, track 1: the judge of the emulator journeys. It must refuse a recording with a hole, a silent microphone, a request nobody asked for, and a journey that did not run.
import { describe, expect, it } from 'vitest';
import { appChanged, asked, field, judgeInstrument, find, judgeCall, judgeChosen, judgeInCall, judgeKilled, judgePieces, judgeTones, judgeTraffic, tonesDue, nodes, packetsPast, packetsTried, tones, touchable, trafficRules, userOf, verdict } from '../../../scripts/listener/emulator/judge.mjs';

const five = (n: number, change: (p: { file: string; from: number; to: number; silenced: boolean; missing: number }, i: number) => object = () => ({})) => Array.from({ length: n }, (_, i) => { const p = { file: `${String(i + 1).padStart(6, '0')}.aac`, from: i * 5, to: i * 5 + 5, silenced: false, missing: 0 }; const made = { ...p, ...change(p, i) }; return made.silenced && !made.missing ? { ...made, missing: 5 } : made; });
const RATE = 16000;
const sound = (seconds: number, beeps: number[], hz = 1000) => { const a = new Int16Array(seconds * RATE); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = 300 * Math.sin(t * 2 * Math.PI * 210) + (beeps.some(b => t >= b && t < b + 0.5) ? 9000 * Math.sin(t * 2 * Math.PI * hz) : 0); } return a; };

const OURS = 'own.supabase.example';
describe('the judge of the emulator journeys', () => {
  it('SHELL-30 finds a button by its test name or its words, and where to touch it', () => {
    const list = nodes('<hierarchy><node text="Start class" resource-id="start-class" content-desc="" enabled="true" bounds="[10,20][110,60]"/><node text="" resource-id="com.android.permissioncontroller:id/permission_allow_foreground_only_button" content-desc="While &amp; using" enabled="false" bounds="[0,0][2,2]" /></hierarchy>');
    expect(find(list, 'start-class')).toMatchObject({ text: 'Start class', x: 60, y: 40, enabled: true });
    expect(find(list, /^start class$/i)?.id).toBe('start-class');
    expect(find(list, 'permission_allow_foreground_only_button')).toMatchObject({ desc: 'While & using', enabled: false });
    expect(find(list, 'stop-class')).toBeUndefined(); expect(nodes('')).toEqual([]);
  });
  it('SHELL-71 the last button of a page can be touched where it comes to rest, right above the line for the gesture; under that line and under the clock nothing can', () => {
    // "Start" at the very end of the form, 1080 x 2400 (run 53023085009): it never comes higher, so a limit of 92 % never found it.
    expect(touchable({ y: 2216.5 }, 2400)).toBe(true); expect(touchable({ y: 236 }, 2400)).toBe(true);
    for (const y of [2301, 2368, 2400, 100, 0]) expect(touchable({ y }, 2400), String(y)).toBe(false);
  });
  it('SHELL-40 writes into the field and not on the word above it: a space typed there would press the button "Back"', () => {
    const list = nodes('<node text="Class" class="android.widget.TextView" bounds="[0,0][100,20]"/><node text="" content-desc="Class" class="android.widget.EditText" bounds="[0,30][100,70]"/>');
    expect(field(list, /^class$/i)?.y).toBe(50); expect(field(list.slice(0, 1), /^class$/i)).toBeUndefined();
  });
  it('SHELL-51 a question of Android is answered also after the recording began: the one about notices comes last and would cover "Stop"', () => {
    const screen = (...ids: string[]) => nodes(ids.map(id => `<node resource-id="${id}" bounds="[0,0][10,10]"/>`).join('')), id = 'com.android.permissioncontroller:id/';
    expect(asked(screen(`${id}permission_allow_foreground_only_button`, `${id}permission_deny_button`))?.id).toBe(`${id}permission_allow_foreground_only_button`);
    expect(asked(screen(`${id}permission_allow_button`, `${id}permission_deny_button`))?.id).toBe(`${id}permission_allow_button`);
    expect(asked(screen('stop-class'))).toBeUndefined();
  });
  it('SHELL-31 one hour of pieces without a hole passes; a hole, an overlap, a silent piece, too little or nothing does not', () => {
    expect(judgePieces(five(720), { seconds: 3600 })).toEqual([]);
    expect(judgePieces(five(720).filter((_, i) => i !== 300), { seconds: 3600 })).toEqual([expect.stringContaining('1500')]);
    expect(judgePieces(five(720, (p, i) => i === 9 ? { from: p.from - 2 } : {}), { seconds: 3600 })).toHaveLength(1);
    expect(judgePieces(five(720, (_, i) => i === 5 ? { silenced: true } : {}), { seconds: 3600 })).toEqual([expect.stringContaining('silenced')]);
    expect(judgePieces(five(700), { seconds: 3600 })).toEqual([expect.stringContaining('3500')]);
    expect(judgePieces([], { seconds: 10 })).toEqual(['no piece at all']);
  });
  it('SHELL-47 a piece that does not say from when to when, or whether it was silenced, is a fault: a comparison with nothing would pass', () => {
    for (const gone of ['from', 'to', 'silenced']) for (const i of [0, 7, 19]) expect(judgePieces(five(20, (_, n) => n === i ? { [gone]: undefined } : {}), { seconds: 100 }).join(), `${gone} of piece ${i}`).toMatch(/does not say/);
    expect(judgePieces(five(20, (_, n) => n === 7 ? { to: null, from: '35' } : {}), { seconds: 100 }).join()).toMatch(/does not say/);
    expect(judgePieces(five(20, (p, n) => n === 19 ? { to: p.from } : {}), { seconds: 90 }).join()).toMatch(/does not say/);
  });
  it('SHELL-65 what a piece says was not heard counts, also when it is less than half of the piece and so not called silenced; a piece that does not say it is a fault', () => {
    expect(judgePieces(five(20, (_, i) => i === 7 ? { missing: 2.4 } : {}), { seconds: 100 })).toEqual([expect.stringContaining('2.4 s')]);
    expect(judgePieces(five(20, (_, i) => i % 5 === 0 ? { missing: 0.5 } : {}), { seconds: 100 })).toEqual([expect.stringContaining('2 s')]);
    expect(judgePieces(five(20, (_, i) => i === 7 ? { missing: 2.4 } : {}), { seconds: 100, silenced: true })).toEqual([]);
    for (const missing of [undefined, null, NaN, '0', -1, 5.5]) for (const silenced of [false, true]) expect(judgePieces(five(20, (_, i) => i === 7 ? { missing } : {}), { seconds: 100, silenced }).join(), String(missing)).toMatch(/does not say/);
  });
  it('SHELL-48 after a kill at most a few seconds are lost; without class.json, or without its start in it, that cannot be said and is a fault', () => {
    const startedAt = '2026-12-31T07:00:00.000Z', at = Date.parse(startedAt) + 66_000, pieces = five(12), classFile = JSON.stringify({ startedAt });
    expect(judgeKilled({ at, classFile, pieces })).toEqual([]);
    expect(judgeKilled({ at: at + 20_000, classFile, pieces })).toEqual([expect.stringContaining('26 s')]);
    expect(judgeKilled({ at: at - 40_000, classFile, pieces })).toHaveLength(1);
    for (const bad of ['', '{}', '{"startedAt":', 'null', '{"startedAt":""}', '{"startedAt":null}', '{"startedAt":"soon"}']) expect(judgeKilled({ at, classFile: bad, pieces }), bad).toEqual([expect.stringContaining('class.json')]);
    expect(judgeKilled({ at, classFile, pieces: [] })).toHaveLength(1); expect(judgeKilled({ at, classFile, pieces: five(12, () => ({ to: undefined })) })).toHaveLength(1);
  });
  it('SHELL-64 a class for which nobody chose an AI stands there with the fixed rules; another AI, or none told, is a fault', () => {
    expect(judgeChosen('{"ai":"rules"}')).toEqual([]);
    for (const ai of ['groq-feedback', 'cloudflare-feedback', 'phone-ai']) expect(judgeChosen(JSON.stringify({ ai })), ai).toEqual([expect.stringContaining(ai)]);
    for (const file of ['{}', '{"ai":null}']) expect(judgeChosen(file), file).toEqual([expect.stringContaining('none told')]);
    for (const file of ['', '{', 'null']) expect(judgeChosen(file), file).toEqual([expect.stringContaining('not known')]);
  });
  it('SHELL-62 "call" proves something only while the phone itself is in a call: ringing, no call, and no answer are faults', () => {
    const dump = (mode: string) => `Ringer mode: \n- mode (internal) = NORMAL\n## Audio mode: \n- Requested mode = MODE_IN_CALL\n- Actual mode = ${mode}\n- Mode owner: \n`;
    expect(judgeInCall(dump('MODE_IN_CALL'))).toEqual([]);
    for (const mode of ['MODE_NORMAL', 'MODE_RINGTONE', 'MODE_IN_CALL_2', '']) expect(judgeInCall(dump(mode)), mode).toEqual([expect.stringContaining('not in a call')]);
    expect(judgeInCall('')).toEqual([expect.stringContaining('not in a call')]);
  });
  it('SHELL-32 a call: the silence is written down and the recording goes on after it', () => {
    const call = { from: 30, to: 50, seconds: 20 };
    expect(judgeCall(five(20, p => ({ silenced: p.from >= 30 && p.from < 50 })), call)).toEqual([]);
    expect(judgeCall(five(20), call)).toEqual([expect.stringContaining('not written down')]);
    expect(judgeCall(five(10, p => ({ silenced: p.from >= 30 })), call)).toEqual([expect.stringContaining('after the call')]);
  });
  it('SHELL-66 a call: the silence is as long as the call was, not one piece of it and not half the class, and it stands nowhere else', () => {
    const silent = (from: number, to: number) => five(24, p => { const missing = Math.max(0, Math.min(p.to, to) - Math.max(p.from, from)); return { missing, silenced: missing > 2.5 }; }), call = { from: 40, to: 70, seconds: 22 };
    expect(judgeCall(silent(41.6, 64.6), call)).toEqual([]); // as Android 17 wrote it down on 31 Dec 2026: 23.0 s
    expect(judgeCall(silent(41.6, 47), call)).toEqual([expect.stringContaining('5.4 s')]);
    expect(judgeCall(silent(41.6, 85), call)).toEqual([expect.stringContaining('28.4 s'), expect.stringContaining('15 s were silent outside the call')]);
    expect(judgeCall([...silent(41.6, 64.6).slice(0, 20), ...five(24, () => ({ missing: 2 })).slice(20)], call)).toEqual([expect.stringContaining('outside the call')]);
    for (const seconds of [undefined, NaN, 0]) expect(judgeCall(silent(41.6, 64.6), { ...call, seconds: seconds as number }), String(seconds)).toEqual([expect.stringContaining('how long the call was')]);
  });
  it('SHELL-33 the tones of the sound file are heard at their times; a lost stretch and an empty microphone are found', () => {
    const at = tones(sound(65, [5, 25, 45]), RATE, 1000);
    expect(at.map(t => Math.round(t))).toEqual([5, 25, 45]);
    expect(judgeTones(at, { every: 20, count: 3 })).toEqual([]);
    expect(judgeTones([5, 25, 44], { every: 20, count: 3 })).toEqual([expect.stringContaining('19')]);
    expect(judgeTones([5, 25], { every: 20, count: 3 })).toEqual([expect.stringContaining('2 of 3')]);
    expect(tones(new Int16Array(RATE * 10), RATE, 1000)).toEqual([]);
  });
  it('SHELL-54 tones count from the start of the recording: each must stand at its own second, and how many there must be comes from the length of the recording', () => {
    const want = (seconds: number) => ({ every: 20, first: 1, count: tonesDue(seconds, { every: 20, first: 1 }) });
    for (const [seconds, count] of [[0, 0], [1.9, 0], [2.1, 1], [20, 1], [21.4, 1], [22.1, 2], [185, 10], [3605, 181]] as const) expect(want(seconds).count, `${seconds} s`).toBe(count);
    expect(judgeTones(tones(sound(65, [1, 21, 41, 61]), RATE, 1000), want(65))).toEqual([]);
    // Two seconds lost before the first tone: the steps are right, the places are not.
    expect(judgeTones([19, 39, 59], want(60))).toEqual([expect.stringContaining('not at its place')]);
    expect(judgeTones([1, 21], want(60))).toEqual([expect.stringContaining('2 of 3')]);
    // One that has just begun when the recording ends may be heard or not.
    expect(judgeTones([1, 21, 41, 61], want(61.6))).toEqual([]); expect(judgeTones([1, 21, 41], want(61.6))).toEqual([]);
  });
  it('SHELL-34 no journey signs in or taps, so every request is a fault, of any size and to any host, our own server too; and any packet past the proxy', () => {
    const watched = { past: 0, proxy: true };
    expect(judgeTraffic({ ...watched, requests: [] })).toEqual([]);
    expect(judgeTraffic({ ...watched, past: 7, requests: [] })).toEqual([expect.stringContaining('7 packets')]);
    for (const up of [1, 900, 7500, 90_000]) expect(judgeTraffic({ ...watched, requests: [{ host: OURS, up }] })).toEqual([expect.stringMatching(new RegExp(`${up} bytes to ${OURS}.*nobody asked`))]);
    expect(judgeTraffic({ ...watched, requests: [{ host: OURS, up: 1 }, { host: 'b.example', up: 1 }] })).toHaveLength(2);
    expect(judgeTraffic({ ...watched, past: NaN, requests: [] })).toEqual([expect.stringContaining('not measured')]);
  });
  it('SHELL-69 the one download a coach taps is let through by its host, its time and its size; everything else stays a fault, and a download nobody saw is one too', () => {
    const tapped = { from: 1_000, to: 9_000, sent: 5_000, bytes: 29_000_000 }, hub = { at: 1_100, host: 'huggingface.co', up: 2_000, down: 7_000 }, store = { at: 1_900, host: 'us.aws.cdn.hf.co', up: 3_000, down: 29_600_000 };
    const judge = (requests: object[], t: object | null = tapped) => judgeTraffic({ past: 0, proxy: true, requests: requests as never, ...(t && { tapped: t as never }) });
    expect(judge([hub, store])).toEqual([]);
    expect(judge([hub, store], null)).toHaveLength(2);
    expect(judge([hub, store], { ...tapped, to: NaN }).join()).toMatch(/did not end/);
    for (const at of [999, 9_001]) expect(judge([hub, store, { ...hub, at }]).join(), `at ${at}`).toMatch(/huggingface\.co.*nobody asked/);
    for (const host of ['hf.co.example', 'nothuggingface.co', 'evilhf.co', OURS]) expect(judge([hub, store, { ...hub, host }]).join(), host).toMatch(/nobody asked/);
    expect(judge([hub, { ...store, up: 7_500 }]).join()).toMatch(/7500 bytes to us\.aws\.cdn\.hf\.co/);
    expect(judge([hub, { ...store, plain: true }]).join()).toMatch(/without encryption/);
    expect(judge([{ ...hub, up: 2_900 }, store]).join()).toMatch(/900 bytes more/); // sent later over a connection that stayed open
    expect(judge([]).join()).toMatch(/not seen/); expect(judge([hub, { ...store, down: 1_000 }]).join()).toMatch(/not seen/);
    expect(judgeTraffic({ past: 3, proxy: true, requests: [hub, store] as never, tapped })).toEqual([expect.stringContaining('3 packets')]);
  });
  it('SHELL-49 a request of unknown size is a fault, not 0', () => {
    for (const up of [undefined, NaN, null, '900', -5000]) expect(judgeTraffic({ past: 0, proxy: true, requests: [{ host: OURS, up: up as number }] }), String(up)).toEqual([expect.stringContaining('unknown size')]);
  });
  it('SHELL-59 an empty list is no pass by itself: without a proxy that was seen to work the traffic was not watched', () => {
    for (const proxy of [false, undefined, null, 'yes']) expect(judgeTraffic({ past: 0, proxy: proxy as boolean, requests: [] }), String(proxy)).toEqual([expect.stringContaining('proxy did not run')]);
  });
  it('SHELL-60 an APK from an earlier run is taken only while nothing but the journeys, tests and documents changed since', () => {
    expect(appChanged(['scripts/listener/emulator/judge.mjs', 'tests/class-listener/shell/workflow.test.ts', 'docs/README.md', '.github/workflows/android-preview.yml'])).toEqual([]);
    for (const f of ['listener/App.tsx', 'package-lock.json', 'scripts/listener/build-android.py', 'config/public-client.json', 'supabase/functions/_shared/a.ts', 'admin/voice-lab/session.ts', 'anything/new.ts']) expect(appChanged(['docs/a.md', f])).toEqual([f]);
  });
  it('SHELL-50 the counter is read only where every packet comes by: the chain first in OUTPUT, one rule for all the app sends; as the phone and as a newer iptables print it', () => {
    const head = 'Chain X\n pkts bytes target prot opt in out source destination\n', jump = (any: string, all = 'all  --') => `${head}  12  900 listener   ${all}  *      *       ${any}            ${any}           \n  5 5 fw_OUTPUT  all  --  *      *       ${any}            ${any}\n`;
    const rule = (n: number, any: string, all = 'all  --') => `${head}   3  90 RETURN     ${all}  *      lo      ${any}            ${any}\n   ${n}  90 RETURN     ${all}  *      *       ${any}            ${any}            owner UID match 10213\n`;
    for (const any of ['0.0.0.0/0', '::/0']) for (const all of ['all  --', '0    --', 'all    ']) { expect(packetsPast(jump(any, all), rule(0, any, all)), all).toBe(0); expect(packetsPast(jump(any, all), rule(41, any, all))).toBe(41); }
    const v4 = '0.0.0.0/0', good = rule(0, v4), lines = jump(v4).trimEnd().split('\n');
    for (const [why, output] of Object.entries({ none: '', 'no jump': head, 'another before it': [...lines.slice(0, 2), lines[3], lines[2]].join('\n'), 'only one card': jump(v4).replace('*      *', '*      wlan0'), 'only tcp': jump(v4, 'tcp  --'), 'only one port': jump(v4).replace(/ +\n/, ' tcp dpt:443\n') })) expect(packetsPast(output, good), why).toBeNaN();
    for (const [why, chain] of Object.entries({ none: '', 'no rule': head, 'only a port': good.replace('owner UID', 'tcp dpt:9 owner UID'), 'only tcp': good.replace(/all  --  \*      \*/, 'tcp  --  *      *') })) expect(packetsPast(jump(v4), chain), why).toBeNaN();
    expect(packetsTried(`${head}   2 90 RETURN     tcp  --  *      *       ${v4}            10.0.2.2             tcp dpt:9 owner UID match 10213\n${good}`)).toBe(2); expect(packetsTried(good)).toBe(0);
  });
  it('SHELL-37 the user number is that of our own package, not of one with a name like it, and never one of the system', () => {
    const name = 'com.parentplus.coach.listener', list = `package:${name}.other uid:10111\npackage:com.google.android.gms uid:10112\npackage:${name} uid:10213`;
    expect(userOf(list, name)).toBe('10213');
    for (const bad of ['', `package:${name}.other uid:10111`, `package:${name} uid:1000`, `package:${name}`]) expect(() => userOf(bad, name), bad).toThrow('no user number');
  });
  it('SHELL-38 nothing our app sends can be hidden: whatever the address, it lands at its own proxy or is counted; only another program is left out', () => {
    type Packet = { uid: string; to: string; port: number; proto?: string; v6?: boolean };
    const APP = '10213', rules = trafficRules(APP, { own: 8900, others: 8899 });
    /** Walks a packet through the rules, in their order, as the phone does. */
    const goes = (p: Packet) => {
      const packet = { proto: 'tcp', ...p }, meets = (rule: string) => {
        const [head = '', then = ''] = rule.split(' -j '), left = head.replace(/-o (\S+)|-p (\S+)|-d (\S+)|--dport (\d+)|-m owner --uid-owner (\d+)/g, '').trim();
        if (left) throw new Error(`the test does not know "${left}"`);
        const says = (flag: string, is: string) => { const m = new RegExp(`${flag} (\\S+)`).exec(head); return !m || m[1] === is; };
        return says('-o', packet.to === '127.0.0.1' ? 'lo' : 'wlan0') && says('-p', packet.proto) && says('-d', packet.to) && says('--dport', String(packet.port)) && says('--uid-owner', packet.uid) ? then : '';
      };
      if (!p.v6) for (const r of rules.filter(x => x.program === 'iptables -t nat')) { const then = meets(r.rule); if (then) { const [to = '', port] = then.split(' ').at(-1)!.split(':'); packet.to = to; packet.port = Number(port); break; } }
      const hit = rules.filter(x => x.program === (p.v6 ? 'ip6tables' : 'iptables')).find(r => meets(r.rule));
      return packet.to === '10.0.2.2' && packet.port === 8900 ? 'own proxy' : hit?.rule.includes('--uid-owner') ? 'counted' : 'not ours';
    };
    expect(goes({ uid: APP, to: '10.0.2.2', port: 8899 })).toBe('own proxy');
    // Google's addresses too, and every way round the proxy: straight, QUIC, DNS, another port of the proxy's machine, IPv6
    for (const p of [{ to: '142.250.1.1', port: 443 }, { to: '142.250.1.1', port: 443, proto: 'udp' }, { to: '8.8.8.8', port: 53, proto: 'udp' }, { to: '10.0.2.2', port: 9 }, { to: '10.0.2.2', port: 8899, proto: 'udp' }, { to: '2a00:1450::1', port: 443, v6: true }]) {
      expect(goes({ uid: APP, ...p }), JSON.stringify(p)).toBe('counted'); expect(goes({ uid: '10112', ...p }), `another program, ${JSON.stringify(p)}`).toBe('not ours');
    }
    expect(goes({ uid: '10112', to: '10.0.2.2', port: 8899 })).toBe('not ours');
    expect(rules.map(r => r.rule).join()).not.toMatch(/google|DROP|REJECT/i);
  });
  it('SHELL-39 the test on the phone passes only when it says so and there was one', () => {
    expect(judgeInstrument('expo.modules.listenerrecorder.PhoneCodecTest:.\n\nTime: 21.3\n\nOK (1 test)\n')).toEqual([]);
    for (const bad of ['', 'OK (0 tests)', 'FAILURES!!!\nTests run: 1,  Failures: 1', 'INSTRUMENTATION_FAILED: x/y', 'OK (1 test)\nProcess crashed.']) expect(judgeInstrument(bad), bad).toHaveLength(1);
  });
  it('SHELL-35 all asked journeys must pass: FAIL, NOT RUN and a missing one are no pass', () => {
    const r = (name: string, status: string) => ({ name, status });
    expect(verdict(['a', 'b'], [r('a', 'PASS'), r('b', 'PASS')])).toBe(0);
    for (const s of ['FAIL', 'NOT RUN']) expect(verdict(['a', 'b'], [r('a', 'PASS'), r('b', s)])).toBe(1);
    expect(verdict(['a', 'b'], [r('a', 'PASS')])).toBe(1); expect(verdict([], [])).toBe(1);
  });
});
