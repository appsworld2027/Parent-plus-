// Class listener, track 1: the judge of the emulator journeys. It must refuse a recording with a hole, a silent microphone, a request nobody asked for, and a journey that did not run.
import { describe, expect, it } from 'vitest';
import { find, judgeCall, judgePieces, judgeTones, judgeTraffic, nodes, tones, verdict } from '../../../scripts/listener/emulator/judge.mjs';

const five = (n: number, change: (p: { file: string; from: number; to: number; silenced: boolean }, i: number) => object = () => ({})) => Array.from({ length: n }, (_, i) => { const p = { file: `${String(i + 1).padStart(6, '0')}.aac`, from: i * 5, to: i * 5 + 5, silenced: false }; return { ...p, ...change(p, i) }; });
const RATE = 16000;
const sound = (seconds: number, beeps: number[], hz = 1000) => { const a = new Int16Array(seconds * RATE); for (let i = 0; i < a.length; i++) { const t = i / RATE; a[i] = 300 * Math.sin(t * 2 * Math.PI * 210) + (beeps.some(b => t >= b && t < b + 0.5) ? 9000 * Math.sin(t * 2 * Math.PI * hz) : 0); } return a; };

describe('the judge of the emulator journeys', () => {
  it('SHELL-30 finds a button by its test name or its words, and where to touch it', () => {
    const list = nodes('<hierarchy><node text="Start class" resource-id="start-class" content-desc="" enabled="true" bounds="[10,20][110,60]"/><node text="" resource-id="com.android.permissioncontroller:id/permission_allow_foreground_only_button" content-desc="While &amp; using" enabled="false" bounds="[0,0][2,2]" /></hierarchy>');
    expect(find(list, 'start-class')).toMatchObject({ text: 'Start class', x: 60, y: 40, enabled: true });
    expect(find(list, /^start class$/i)?.id).toBe('start-class');
    expect(find(list, 'permission_allow_foreground_only_button')).toMatchObject({ desc: 'While & using', enabled: false });
    expect(find(list, 'stop-class')).toBeUndefined(); expect(nodes('')).toEqual([]);
  });
  it('SHELL-31 one hour of pieces without a hole passes; a hole, an overlap, a silent piece, too little or nothing does not', () => {
    expect(judgePieces(five(720), { seconds: 3600 })).toEqual([]);
    expect(judgePieces(five(720).filter((_, i) => i !== 300), { seconds: 3600 })).toEqual([expect.stringContaining('1500')]);
    expect(judgePieces(five(720, (p, i) => i === 9 ? { from: p.from - 2 } : {}), { seconds: 3600 })).toHaveLength(1);
    expect(judgePieces(five(720, (_, i) => i === 5 ? { silenced: true } : {}), { seconds: 3600 })).toEqual([expect.stringContaining('silenced')]);
    expect(judgePieces(five(700), { seconds: 3600 })).toEqual([expect.stringContaining('3500')]);
    expect(judgePieces([], { seconds: 10 })).toEqual(['no piece at all']);
  });
  it('SHELL-32 a call: the silence is written down and the recording goes on after it', () => {
    const call = { from: 30, to: 50 };
    expect(judgeCall(five(20, p => ({ silenced: p.from >= 30 && p.from < 50 })), call)).toEqual([]);
    expect(judgeCall(five(20), call)).toEqual([expect.stringContaining('not written down')]);
    expect(judgeCall(five(10, p => ({ silenced: p.from >= 30 })), call)).toEqual([expect.stringContaining('after the call')]);
  });
  it('SHELL-33 the tones of the sound file are heard at their times; a lost stretch and an empty microphone are found', () => {
    const at = tones(sound(65, [5, 25, 45]), RATE, 1000);
    expect(at.map(t => Math.round(t))).toEqual([5, 25, 45]);
    expect(judgeTones(at, { every: 20, count: 3 })).toEqual([]);
    expect(judgeTones([5, 25, 44], { every: 20, count: 3 })).toEqual([expect.stringContaining('19')]);
    expect(judgeTones([5, 25], { every: 20, count: 3 })).toEqual([expect.stringContaining('2 of 3')]);
    expect(tones(new Int16Array(RATE * 10), RATE, 1000)).toEqual([]);
  });
  it('SHELL-34 a request nobody asked for is a fault, one to a strange host or too big for words too, and any packet past the proxy always', () => {
    expect(judgeTraffic({ past: 0, requests: [] })).toEqual([]);
    expect(judgeTraffic({ past: 7, requests: [] })).toEqual([expect.stringContaining('7 packets')]);
    expect(judgeTraffic({ past: 0, requests: [{ host: 'a.example', up: 9 }] })).toEqual([expect.stringContaining('nobody asked')]);
    const allowed = { hosts: ['a.example'], up: 20_000 };
    expect(judgeTraffic({ past: 0, requests: [{ host: 'a.example', up: 900 }] }, allowed)).toEqual([]);
    expect(judgeTraffic({ past: 7, requests: [{ host: 'a.example', up: 900 }] }, allowed)).toEqual([expect.stringContaining('7 packets')]);
    expect(judgeTraffic({ past: 0, requests: [{ host: 'b.example', up: 900 }] }, allowed)).toEqual([expect.stringContaining('b.example')]);
    expect(judgeTraffic({ past: 0, requests: [{ host: 'a.example', up: 90_000 }] }, allowed)).toEqual([expect.stringContaining('90000')]);
    expect(judgeTraffic({ past: NaN, requests: [] })).toEqual([expect.stringContaining('not measured')]);
  });
  it('SHELL-35 all asked journeys must pass: FAIL, NOT RUN and a missing one are no pass', () => {
    const r = (name: string, status: string) => ({ name, status });
    expect(verdict(['a', 'b'], [r('a', 'PASS'), r('b', 'PASS')])).toBe(0);
    for (const s of ['FAIL', 'NOT RUN']) expect(verdict(['a', 'b'], [r('a', 'PASS'), r('b', s)])).toBe(1);
    expect(verdict(['a', 'b'], [r('a', 'PASS')])).toBe(1); expect(verdict([], [])).toBe(1);
  });
});
