// @vitest-environment happy-dom
// V6.6-CHG-41: Recordings and one recording as the coach uses them. Fictional names only; a stand-in keeps the rules of my_captures, change_capture and delete_capture.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import type { CaptureOut } from '../../src/contracts/classReview';
import { listOf } from '../../src/v6/record/recordings/model';
import { ListView, OneView, type OneViewProps } from '../../src/v6/record/recordings/views';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); }); afterEach(() => { act(() => root.unmount()); host.remove(); });
const out = (more: Partial<CaptureOut> = {}): CaptureOut => ({ id: 'c1', revision: 1, session_id: 's1', batch_id: 'b1', class_name: 'Beginners', starts_at: '2026-12-21T10:30:00Z', students: [], mode: 'video', purpose: 'class', title: 'A drawing moment', words: 'Good', points: [], seconds: 12, activity_key: null, activity_name: null, has_sound: true, from_file: false, share: null, with_ai: false, created_at: '2026-12-21T11:40:00Z', ...more });
const all = () => [...host.querySelectorAll<HTMLElement>('button,[role=button]')], named = (n: string) => all().find(e => (e.getAttribute('aria-label') ?? e.textContent) === n), tap = (n: string) => act(async () => { const b = named(n); if (!b) throw new Error(`No "${n}" in ${host.textContent}`); b.click(); }), said = () => host.textContent ?? '';
const rows = [out(), out({ id: 'c2', mode: 'photo', seconds: null, has_sound: false, title: 'Photo, Beginners' })];

describe('the list', () => {
  it('only what waits here: said, with a way to ask for the rest', async () => { const rest = vi.fn(); await act(async () => { root.render(<ListView list={listOf(rows, [])} onRest={rest} timezone="Asia/Kolkata" onOpen={vi.fn()} onRecord={vi.fn()} />); }); expect(said()).toContain('The rest could not be loaded'); await tap('Try again'); expect(rest).toHaveBeenCalledTimes(1); });
  it('opens a recording, and shows one kind when asked', async () => { const open = vi.fn(); await act(async () => { root.render(<ListView list={listOf(rows, [])} timezone="Asia/Kolkata" onOpen={open} onRecord={vi.fn()} />); }); await tap('Photo'); expect(said()).not.toContain('A drawing moment'); expect(named('Photo')!.getAttribute('aria-pressed')).toBe('true'); await tap('All'); await act(async () => { all().find(b => b.textContent!.includes('A drawing moment'))!.click(); }); expect(open).toHaveBeenCalledWith('c1'); });
  it('empty: it says how to begin', async () => { const record = vi.fn(); await act(async () => { root.render(<ListView list={[]} timezone="Asia/Kolkata" onOpen={vi.fn()} onRecord={record} />); }); expect(said()).toContain('Nothing recorded yet'); await tap('Record something'); expect(record).toHaveBeenCalled(); });
});
const sound = new Blob(['s'], { type: 'audio/webm' });
async function one(more: Partial<CaptureOut> = {}, given: Partial<OneViewProps> = {}, over: object = {}) { const p = { sound, timezone: 'Asia/Kolkata', busy: false, onDownload: vi.fn(), onRemoveSound: vi.fn(), onDelete: vi.fn(), onOnlyWords: vi.fn(), onAgain: vi.fn(), ...given }; await act(async () => { root.render(<OneView r={{ ...listOf([out(more)], [])[0], ...over }} {...p} />); }); return p; }
describe('one recording', () => {
  it('the sound of a video: play and remove, never download', async () => { const p = await one(); expect(named('Play')).toBeTruthy(); expect(said()).not.toContain('Download'); await tap('Remove only the sound'); expect(p.onRemoveSound).not.toHaveBeenCalled(); expect(said()).toContain('Your words and links stay. This can’t be undone.'); await tap('Remove original'); expect(p.onRemoveSound).toHaveBeenCalledTimes(1); });
  it('a sound recorded as audio can be downloaded', async () => { const p = await one({ mode: 'audio' }); await tap('Download original'); expect(p.onDownload).toHaveBeenCalled(); expect(named('Remove only the original')).toBeTruthy(); });
  it('deleting asks once and says what stays', async () => { const p = await one(); await tap('Delete'); expect(said()).toContain('Lines already saved in a class review stay there.'); await tap('Cancel'); expect(p.onDelete).not.toHaveBeenCalled(); await tap('Delete'); await tap('Delete'); expect(p.onDelete).toHaveBeenCalledTimes(1); });
  it('on another phone the sound is not there and it says where it is', async () => { await one({}, { sound: null }); expect(said()).toContain('only on the phone you recorded with'); expect(named('Remove only the sound')).toBeFalsy(); });
  it('a point opens the words behind it', async () => { await one({ points: [{ body: 'You gave short cues', source: 'ai_heard', quote: 'One step, then stop' }] }); expect(said()).not.toContain('One step, then stop'); await act(async () => { [...host.querySelectorAll<HTMLElement>('[aria-expanded]')].find(b => b.textContent!.includes('Heard in the video'))!.click(); }); expect(said()).toContain('“One step, then stop”'); });
  it('nothing about parents or the academy; what was said in a video has no place', async () => { await one(); expect(said()).toContain('Not shared with parents or your academy'); expect(said()).not.toContain('What was said'); });
  it('refused for a child: kept without one, or tried again', async () => { const onWithoutChild = vi.fn(), p = await one({ mode: 'audio' }, { onWithoutChild }, { state: 'refused', hint: 'child' }); await tap('Keep it without a child'); expect(onWithoutChild).toHaveBeenCalledTimes(1); await tap('Try again'); expect(p.onAgain).toHaveBeenCalledTimes(1); });
  it('refused for an agreement and there are no words of the coach: only trying again is offered', async () => { await one({ mode: 'photo', has_sound: false }, { onOnlyWords: undefined }, { state: 'refused', hint: 'agreement' }); expect(named('Keep only my words')).toBeUndefined(); expect(named('Try again')).toBeTruthy(); });
  it('on another phone nothing says that the sound is on this one', async () => { for (const mode of ['audio', 'video'] as const) { await one({ mode }, { sound: null }); expect(said()).toContain('The sound is not on this phone'); expect(said()).not.toContain('on this device'); } });
  it('and leads to the picture, where it can be taken back (15038)', async () => { const onShared = vi.fn(); await one({ mode: 'photo', share: 'x', has_sound: false }, { onShared }); await act(async () => { all().find(b => b.textContent!.includes('its picture is with a parent'))!.click(); }); expect(onShared).toHaveBeenCalledWith('x'); await one({ mode: 'photo', has_sound: false }, { onShared }); expect(all().some(b => b.textContent!.includes('Photo deleted'))).toBe(false); });
  it('a picture that is with a parent is said, and deleting waits for it', async () => { await one({ mode: 'photo', share: 'x', has_sound: false }); expect(said()).not.toContain('Not shared with parents'); expect(said()).toContain('its picture is with a parent'); });
  it('not saved later on: the words are there, and the coach keeps only them or tries again', async () => { const p = await one({ mode: 'photo', has_sound: false }, {}, { state: 'refused', hint: 'agreement' }); expect(host.querySelector('[role=alert]')!.textContent).toContain('a parent has not agreed'); await tap('Keep only my words'); expect(p.onOnlyWords).toHaveBeenCalled(); });
});
