// @vitest-environment happy-dom
// P336, 13749: my own answers of a server, one after the other, for an open photo or video. File storage is a stand-in. P330_OUT=<folder> npx vitest run -c testing/v6/p336/media.vitest.mts
import { appendFileSync } from 'node:fs';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import { ClassMedia } from '../../../src/parent/ClassMedia';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const say = (...x: unknown[]) => appendFileSync(process.env.P330_OUT + '/media.txt', x.join(' ') + '\n');
type A = { data: unknown; error: unknown } | 'never';
const row = (kind = 'photo') => ({ data: { object_path: 'a/b.jpg', kind }, error: null }), GONE: A = { data: null, error: null };
async function scene(name: string, kind: 'photo' | 'video', then: A, wantGone: boolean, how: 'wait' | 'tap' | 'other' = 'wait', signs: 'ok' | 'gone' = 'ok') {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] }); let now: A = row(kind) as A, asked = 0, sig: 'ok' | 'gone' = 'ok';
  const client = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => { asked++; return now === 'never' ? new Promise(() => undefined) : Promise.resolve(now); } }) }) }), storage: { from: () => ({ createSignedUrl: async () => sig === 'ok' ? { data: { signedUrl: 'https://files.example.test/x?t=' + asked }, error: null } : { data: null, error: { statusCode: '404', message: 'Object not found' } } }) } };
  const host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host), settle = async () => { for (let i = 0; i < 20; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); await new Promise<void>(r => setImmediate(r)); }); }, pass = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await settle(); };
  await act(async () => { root.render(<ClassMedia ids={['m1', 'm2']} busy={false} client={client as never} />); }); await settle(); const btn = (i: number) => host.querySelectorAll('[role=button],button')[i] as HTMLElement, seen = () => !!host.querySelector('img,video');
  await act(async () => { btn(0).click(); }); await settle(); const opened = seen(); now = then; sig = signs; let at = -1;
  if (how === 'tap') { await act(async () => { btn(0).click(); }); await settle(); if (!seen()) at = 0; } else for (let s = 5; s <= 90 && at < 0; s += 5) { await pass(5000); if (!seen()) at = s; }
  const text = [...host.querySelectorAll('[role=alert]')].map(e => e.textContent).join(' / '), ok = opened && (wantGone ? at >= 0 && at <= 30 : at < 0); say(ok ? 'ok  ' : 'LOOK', name, '| opened', opened, '|', at < 0 ? 'still there after 90 s' : `gone after ${at} s`, '| says:', text || '-', '| asked', asked); await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); return ok;
}
test('13749', async () => { let bad = 0; const n = async (...a: Parameters<typeof scene>) => { if (!await scene(...a)) bad++; };
  await n('still allowed, photo', 'photo', row() as A, false); await n('still allowed, video', 'video', row('video') as A, false);
  await n('withdrawn, photo', 'photo', GONE, true); await n('withdrawn, video', 'video', GONE, true); await n('withdrawn, tapped again', 'photo', GONE, true, 'tap');
  await n('question refused 42501', 'photo', { data: null, error: { code: '42501', message: 'permission denied for table class_media' } }, true); await n('question refused, tapped again', 'photo', { data: null, error: { code: '42501', message: 'x' } }, true, 'tap');
  await n('no line', 'photo', { data: null, error: { message: 'Failed to fetch' } }, false); await n('server down 500', 'photo', { data: null, error: { code: 'XX000', message: 'boom' } }, false); await n('sign-in ran out', 'photo', { data: null, error: { code: 'PGRST301', message: 'JWT expired' } }, false); await n('no answer at all', 'photo', 'never', false);
  await n('withdrawn while the file is gone too', 'photo', GONE, true, 'wait', 'gone'); await n('control: the server still says yes, a tap opens it again', 'photo', row() as A, false, 'tap');
  say('not as expected:', bad); expect(bad).toBe(0); }, 60000);
