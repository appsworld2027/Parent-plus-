// @vitest-environment happy-dom
// V6.6-CHG-32 and the pieces both sheets share (src/v6/record/parts.tsx): Record in the middle of the bar opens the sheet and is no tab (V6-R-75); no way to save a video or photo (V6-R-78);
// the picture is covered while the coach is away; every line says where it comes from (V6-R-80); reduced motion and paused rings stand still.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BottomBar, RecordHere } from '../../src/ui/v6/bars';
import { CaptureSheet, FilmBox, RoundControl, SkillLabel, SoundBar, SourceLabel, Steps, SwitchRow, clock, type Source } from '../../src/v6/record/parts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root;
const show = async (node: React.ReactNode) => { await act(async () => { root.render(node); }); };
const button = (name: string) => [...document.querySelectorAll<HTMLElement>('[role=button],button,[role=switch]')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === name)!;
const press = async (name: string) => { await act(async () => { button(name).click(); }); };
beforeEach(() => { host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

it('the bar has Home, Classes, Record, Students and Feedback; Record opens its sheet, moves no tab and is never the page the coach is on', async () => {
  const record = vi.fn(), tab = vi.fn(); await show(<RecordHere.Provider value={record}><BottomBar tab="today" onTab={tab} /></RecordHere.Provider>);
  const all = [...host.querySelectorAll('[role=button],button')]; expect(all.map(b => b.textContent)).toEqual(['Home', 'Classes', 'Record', 'Students', 'Feedback']);
  expect(all[2].getAttribute('aria-label')).toBe('Record anything: audio, video, photo, file or words'); expect(all.map(b => b.getAttribute('aria-current'))).toEqual(['page', null, null, null, null]);
  await press('Record anything: audio, video, photo, file or words'); expect(record).toHaveBeenCalledTimes(1); expect(tab).not.toHaveBeenCalled();
});
it('the sheet says where the coach is in Capture, Review, Keep, and closes from the cross', async () => {
  const close = vi.fn(); await show(<CaptureSheet size="half" step={1} onClose={close}><Steps at={2} /></CaptureSheet>);
  expect([...document.querySelectorAll('[aria-current=step]')].map(e => e.textContent)).toEqual(['Review', 'Keep']); await press('Close'); expect(close).toHaveBeenCalledTimes(1);
});
it('a sheet that asks a question has no three steps', async () => { await show(<CaptureSheet size="half" title="x" onClose={() => undefined} />); expect(document.querySelector('[aria-current=step]')).toBeNull(); });
it('a video has no controls of the browser and no menu, and tells when it has played to its end', async () => {
  const ended = vi.fn(), discard = vi.fn(), again = vi.fn(); await show(<FilmBox kind="video" uri="blob:x" seconds={12} onDiscard={discard} again="Record again" onAgain={again} onEnded={ended} />);
  const v = document.querySelector('video')!; expect(v.controls).toBe(false); expect(v.getAttribute('controlslist')).toBe('nodownload nofullscreen noremoteplayback'); expect((v as { disablePictureInPicture?: boolean }).disablePictureInPicture).toBe(true);
  expect(host.querySelector('a,[download]')).toBeNull(); const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); v.dispatchEvent(menu); expect(menu.defaultPrevented).toBe(true);
  expect(host.textContent).toContain('0:00 / 0:12'); expect(ended).not.toHaveBeenCalled(); await act(async () => { v.dispatchEvent(new Event('ended')); }); expect(ended).toHaveBeenCalledTimes(1);
  await press('Discard'); await press('Record again'); expect([discard.mock.calls.length, again.mock.calls.length]).toEqual([1, 1]);
});
it('the picture is covered and out of reach of a screen reader while the coach looks away, and comes back', async () => {
  await show(<FilmBox kind="photo" uri="blob:x" onDiscard={() => undefined} again="Take again" onAgain={() => undefined} />); const covered = () => !!document.querySelector('[data-testid=v6-film-cover]');
  expect(covered()).toBe(false); await act(async () => { window.dispatchEvent(new Event('blur')); }); expect(covered()).toBe(true); expect(document.querySelector('img')!.closest('[aria-hidden=true]')).not.toBeNull();
  await act(async () => { window.dispatchEvent(new Event('focus')); }); expect(covered()).toBe(false);
});
it('each source has its own words, and AI says the second', async () => {
  const all: Source[] = ['said', 'wrote', 'added', 'tapped', 'moment', 'ai_saw', 'ai_heard', 'ai_idea']; await show(<>{all.map(s => <SourceLabel key={s} source={s} />)}<SourceLabel source="ai_saw" at={6} /></>);
  expect([...host.querySelectorAll('[data-testid^=v6-source-]')].map(e => e.textContent)).toEqual(['You said', 'You wrote', 'You added', 'You tapped', 'From Record', 'AI saw, you checked', 'Heard in the video', 'AI idea', 'AI saw · 0:06']);
});
it('a skill is said in words, not in signs', async () => { await show(<><SkillLabel skill="Balance" value="up" /><SkillLabel skill="Focus" value="work" /></>); expect([...host.querySelectorAll('[role=img]')].map(e => e.getAttribute('aria-label'))).toEqual(['Balance, going well', 'Focus, needs practice']); });
it('a sound that is not here cannot be played', async () => { await show(<SoundBar sound={null} seconds={75} />); expect(button('Play').getAttribute('aria-disabled')).toBe('true'); expect(host.textContent).toContain('0:00 / 1:15'); });
it('the switch says its state', async () => { const change = vi.fn(); await show(<SwitchRow title="T" sub="S" on={false} onChange={change} />); expect(button('TS').getAttribute('aria-checked')).toBe('false'); await press('TS'); expect(change).toHaveBeenCalledWith(true); });
it('the ring turns fast while recording and stands still on pause; reduced motion stops all of them', async () => {
  const kinds: (string | null)[] = []; for (const turning of ['slow', 'fast', 'off'] as const) { await show(<RoundControl kind="stop" label="Stop" turning={turning} onPress={() => undefined} />); kinds.push(host.querySelector('[data-testid=v6-ring]')!.getAttribute('data-v6ring')); }
  expect(kinds).toEqual(['round', 'fast', 'still']); const css = document.getElementById('v6-ring')!.textContent!; expect(css).toContain('[data-v6ring=still]{animation-play-state:paused}'); expect(css).toMatch(/prefers-reduced-motion:reduce\)\{\[data-v6ring\]\{animation:none!important/);
});
it('writes times as V6 does', () => { expect([0, 6.9, 75, 180].map(clock)).toEqual(['0:00', '0:06', '1:15', '3:00']); });
