// @vitest-environment happy-dom
// The one button that lets sound out: the sentence before the press, one tap for one press, nothing without it.
import React, { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SendPiece } from '../../../../listener/gate/SendPiece';
import type { EngineId, Tap } from '../../../../listener/core/types';
import { fakeRecorder, signedIn } from '../../../class-listener/gate/support';
import { close, off, one, press, show, text } from './screen';

const GROQ = ['groq-whisper'] as EngineId[];
afterEach(close);
const put = async (more: Partial<Parameters<typeof SendPiece>[0]> = {}) => { const r = fakeRecorder(), onTap = vi.fn<(t: Tap) => void>(); await show(<SendPiece recorder={r.recorder} classId="k1" from={10} to={40} engines={GROQ} goesTo={['Whisper on Groq']} busy={false} onTap={onTap} {...more} />); return { r, onTap }; };

describe('Send this piece', () => {
  it('says before the press that the piece leaves the phone, how much and to whom, also to a screen reader', async () => {
    const { r, onTap } = await put(); expect(text()).toContain('This piece leaves your phone'); expect(text()).toContain('30 seconds of sound go to: Whisper on Groq'); expect(one('button', /^Send this piece/).getAttribute('aria-label')).toContain('This piece leaves your phone');
    expect(onTap).not.toHaveBeenCalled(); expect(r.read).toEqual({ cut: 0, bytes: 0 });
  });
  it('a press gives one tap for this piece and these engines, and the gate takes it once', async () => {
    const w = await signedIn(), { r, onTap } = await put({ from: 0, to: 2 }); await press('button', /^Send this piece/); expect(onTap).toHaveBeenCalledOnce(); const tap = onTap.mock.calls[0][0]; expect(tap).toEqual({ classId: 'k1', from: 0, to: 2, engines: GROQ }); expect(r.read.cut).toBe(0);
    expect(await w.gate.sound(tap, 'groq-whisper', 'en')).not.toHaveProperty('ok'); expect(await w.gate.sound(tap, 'groq-whisper', 'en')).toEqual({ ok: false, code: 'NO_TAP' }); expect(w.calls).toHaveLength(1);
  });
  it.each([['while something is sent', { busy: true }], ['with no engine', { engines: [], goesTo: [] }]])('%s it cannot be pressed', async (_n, more) => { const { onTap } = await put(more); const b = one('button', /^Send/); expect(off(b)).toBe(true); await act(async () => { b.click(); }); expect(onTap).not.toHaveBeenCalled(); });
  it('a piece that is too long, or an engine of the phone, gives no tap', async () => { const a = await put({ from: 0, to: 200 }); await press('button', /^Send this piece/); expect(a.onTap).not.toHaveBeenCalled(); const b = await put({ engines: ['shruti'] }); await press('button', /^Send this piece/); expect(b.onTap).not.toHaveBeenCalled(); });
});
