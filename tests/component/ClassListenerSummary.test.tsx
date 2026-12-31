// @vitest-environment happy-dom
// The class listener's summary on the screen: moments behind the limit stay one tap away and counted (docs/product/class-listener/CONTRACT.md, decision 23c). Invented names.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Summary as Made } from '../../listener/core/types';
import { Summary } from '../../listener/screens/Summary';
import type { Player } from '../../listener/screens/player';
import { MORE } from '../../listener/summary';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });
const made = (dropped: Made['dropped']): Made => ({ classId: 'c1', engine: 'shruti', ai: 'rules', lines: [], nothingHeard: [], dropped, sent: [], ms: 1, note: null });
const play = vi.fn(), still = { key: null, at: 0, playing: false, failed: false }, player: Player = { get: () => still, on: () => () => undefined, play, pause: () => undefined, close: () => undefined };
const show = async (dropped: Made['dropped']) => { await act(async () => { root.render(<Summary info={{ id: 'c1', name: 'Little Stars', plan: '', skills: [], children: ['Mira'], engine: 'shruti', ai: 'rules', language: 'hinglish', startedAt: '2026-12-31T10:00:00Z' }} words={null} summaries={[made(dropped)]} older={[]} shown="rules" onShow={() => undefined} writing={null} failed={null} canWrite={false} ratings={[]} onRatings={() => undefined} onWrite={() => undefined} player={player} cloud={{ state: 'unasked', ais: [], say: null, ask: async () => undefined, signIn: async () => undefined, signOut: async () => undefined }} />); }); };
const press = async (label: string) => { const b = [...host.querySelectorAll('[aria-label]')].find(x => x.getAttribute('aria-label')!.startsWith(label)); expect(b, label).toBeTruthy(); await act(async () => { (b as HTMLElement).click(); }); };
it('counts what is behind the limit, opens with one tap, and plays its moment', async () => {
  await show([{ text: 'his arms are stiff', why: MORE, from: 65, to: 67 }, { text: 'zor se maaro', why: MORE, from: 90, to: 91 }, { text: 'the wuggle', why: 'not understood', from: 5, to: 6 }]);
  expect(host.textContent).toContain('More to look at: 2'); expect(host.textContent).toContain('See what our checks removed: 1 line'); expect(host.textContent).not.toContain('his arms are stiff');
  await press('More to look at: 2'); expect(host.textContent).toContain('his arms are stiff'); expect(host.textContent).toContain('zor se maaro'); expect(host.textContent).not.toContain('the wuggle');
  await press('Hear the moment at'); expect(play).toHaveBeenCalledWith(expect.any(String), 65, 67);
});
it('is not there when nothing is behind the limit', async () => { await show([{ text: 'the wuggle', why: 'not understood', from: 5, to: 6 }]); expect(host.textContent).not.toContain('More to look at'); });
